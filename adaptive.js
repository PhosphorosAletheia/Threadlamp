/* Copyright (c) 2026 Phosphoros Research and contributors. SPDX-License-Identifier: MPL-2.0 */
(() => {
  "use strict";
  const modes = Object.freeze(["INSTANT", "MEDIUM", "HIGH"]);
  const grace = 1;
  const protocol = "adaptive-v1";
  const marker = mode => "[[LOGIC:CONTINUE:" + mode + "]]";

  // A rendered reply can place adjacent ending tags on the same physical line.
  // Only restore boundaries after a complete metadata tag at the start of a line.
  function separateEndingTags(text) {
    return text
      .replace(/^(\[\[LOGIC:BRIEF: [^\[\]\r\n]{1,240}\]\])[ \t]*(?=\[\[LOGIC:(?:SUMMARY:|USER_INPUT\]\]))/gm, "$1\n")
      .replace(/^(\[\[LOGIC:SUMMARY: [^\[\]\r\n]{1,600}\]\])[ \t]*(?=\[\[LOGIC:)/gm, "$1\n");
  }

  function parse(text) {
    const invalid = {kind:"invalid"};
    if (typeof text !== "string" || text.length > 100000) return invalid;
    const lines = separateEndingTags(text).replace(/\r\n?/g, "\n").trimEnd().split("\n");
    let fence = "", index = -1, summaries = 0;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trimEnd();
      const delimiter = /^ {0,3}(\x60{3,}|~{3,})(.*)$/.exec(line);
      if (fence) {
        if (delimiter && delimiter[1][0] === fence[0] && delimiter[1].length >= fence.length && !delimiter[2].trim()) fence = "";
        continue;
      }
      if (delimiter) { fence = delimiter[1]; continue; }
      if (/^\[\[LOGIC:SUMMARY\b/i.test(line)) { summaries++; continue; }
      if (!/^\[\[LOGIC:/i.test(line) || /^\[\[LOGIC:BRIEF\b/i.test(line)) continue;
      if (index >= 0) return invalid;
      index = i;
    }
    if (fence || index < 0 || index !== lines.length - 1) return invalid;
    const last = lines[index].trimEnd();
    let control;
    if (last === "[[LOGIC:CONTINUE]]") control = {kind:"continue", mode:null};
    else if (modes.some(mode => marker(mode) === last)) control = {kind:"continue", mode:modes.find(mode => marker(mode) === last)};
    else if (last === "[[LOGIC:IDLE]]") control = {kind:"idle"};
    else if (last === "[[LOGIC:USER_INPUT]]") control = {kind:"input"};
    else {
      const wait = /^\[\[LOGIC:WAIT:([1-9]\d{0,2})m\]\]$/.exec(last);
      if (!wait || +wait[1] > 120) return invalid;
      control = {kind:"wait", minutes:+wait[1]};
    }
    const summary = /^\[\[LOGIC:SUMMARY: ([^\[\]\r\n]{1,600})\]\]$/.exec(lines[index-1] || "");
    const brief = /^\[\[LOGIC:BRIEF: ([^\[\]\r\n]{1,240})\]\]$/.exec(lines[index-(summary ? 2 : 1)] || "");
    const summaryText=summary?.[1]?.trim() || "", briefText=brief?.[1]?.trim() || "";
    return {...control, summary:summaries===1 && !/^<summary>$/i.test(summaryText) ? summaryText : "",
      brief:control.kind==="input" && !/^<brief>$/i.test(briefText) ? briefText : ""};
  }

  function decide({selected, control, omissions = 0, available = modes, hold, adapter = "USER_ASSISTED"}) {
    if (hold) return {action:"HOLD_LIFECYCLE"};
    if (control?.kind !== "continue" || (control.mode !== null && !modes.includes(control.mode))) return {action:"HOLD_PROTOCOL"};
    if (!modes.includes(selected) || !Number.isSafeInteger(omissions) || omissions < 0) return {action:"HOLD_RECONCILE"};
    const omitted = !control.mode && selected !== "INSTANT";
    const expired = omitted && omissions >= grace;
    const target = control.mode || (expired ? "INSTANT" : selected);
    const reminder = omitted && !expired;
    const action = !available.includes(target) ? "HOLD_UNAVAILABLE" : target === selected ? "KEEP"
      : adapter === "FAIL" ? "HOLD_TRANSITION" : adapter === "USER_ASSISTED" ? "HOLD_FOR_CONFIRMATION" : "SELECT_THEN_CONTINUE";
    return {target, action, reminder, expired, omissions:reminder ? omissions + 1 : 0};
  }

  const waitInstructions = [
    "[[LOGIC:WAIT:<minutes>m]] — Use WAIT for an external operation still running or a tool cooldown. For a running operation, choose a whole number from 1 to 120 for the earliest useful check. Use 10 minutes if you cannot estimate. Threadlamp sends “Status” when the wait ends.",
    "If a tool appears temporarily unavailable, retry once only if the operation is safe to repeat. If the call may have taken effect, check its status or result. Leave the operation alone while its outcome is uncertain. If you need the user's access or approval, request USER_INPUT.",
    "If the retry or status check hits the same failure, end with [[LOGIC:WAIT:10m]]. On Status, make one safe check. If it still fails, end with [[LOGIC:WAIT:30m]]. If the check after 30 minutes fails, end with [[LOGIC:WAIT:60m]]. After each 60-minute wait, make one read-only availability check. If the tool is still unavailable, use the same 60-minute wait again.",
    "In SUMMARY, record the last verified checkpoint and the check due next. On recovery, reset the failure count and resume from that checkpoint. Reserve higher reasoning effort for a concrete problem that needs deeper analysis."
  ].join("\n\n");

  function instructions(available, upgrade) {
    const effortGuides = {
      INSTANT: "Use for routine work with a known procedure and a clear way to verify the result.",
      MEDIUM: "Use when completing or verifying the work takes judgment. Examples include choosing a test that distinguishes two causes, comparing sources to answer an open question, or adapting a plan to new evidence.",
      HIGH: "Use when several constraints interact, evidence conflicts, or a focused diagnostic attempt still leaves the cause unclear. Identify what could distinguish the remaining explanations."
    };
    const levels = available.map(mode => marker(mode) + " — " + effortGuides[mode]).join("\n");
    return [
      upgrade
        ? "Apply Logic Mode to the existing assignment from its last completed step, without restarting work."
        : "Start Logic Mode for this conversation. Work on the user's current assignment. Pick up where you left off if work is already underway.",
      "Use these instructions until Logic Mode stops. A “Continue” message gives you a turn to work on the assignment. Your ending depends on where the work stands, even on the first reply.",
      "Choose the ending that describes the task after this reply.",
      "[[LOGIC:IDLE]] — The cycle is complete or nothing is due now. Threadlamp sleeps until a scheduled heartbeat or a new user message. Saved chats default to an hourly heartbeat. Respect paused or disabled schedules. A new user message suspends heartbeat wakeups until IDLE again.",
      "[[LOGIC:USER_INPUT]] — You need the user to provide information or access, make a decision, give approval, or take an action. Ask the specific question and wait for the answer. Include short options if they help.",
      waitInstructions,
      "[[LOGIC:CONTINUE]] — There is a concrete, authorized next step you can take now without help from the user.",
      "Choosing effort for a continuation\nStart in Instant. Independent heartbeat cycles also start in Instant. If another response is needed, choose its effort with one of the available endings below.\n" + levels,
      "Choose effort for the outcome you need to achieve and verify. You can go directly to any available level. Do as much authorized work as you can this turn. When a check finishes, use its result to keep working. Report what changed and how you verified it.",
      "If you are about to repeat the previous turn, identify what new action or evidence would move the task forward. If this turn produced only a restated plan or the same inconclusive result and the blocker is reasoning, request a higher permitted level for that action now. At the highest available level, try a different approach that can settle the question. If progress needs the user's input, ask for the specific missing item. Use WAIT for a running operation or tool cooldown and IDLE when nothing is due.",
      "Keep Medium or High through implementation and verification, even when an individual step is easy. Lower effort only after you verify the current outcome and the remaining work is routine. If more work is ready, repeat the explicit effort tag to keep your level. One plain CONTINUE keeps it for one reply. A second consecutive plain CONTINUE returns to Instant.",
      "Keep the user's original scope, approvals, and holds. High is the maximum automatic effort. Effort settings and heartbeat messages grant no additional permissions. If the task needs more than the available effort, access, or quota allows, ask the user. Leave purchases and subscription changes to the user.",
      "Formatting the end of your reply\nPut exactly one [[LOGIC:SUMMARY: <summary>]] line immediately before the ending you chose. In up to 600 characters, say what you did or learned and any blocker or next step. If you request an effort level, briefly say what the next step needs. Describe the work without exposing private reasoning.",
      "For USER_INPUT only, put [[LOGIC:BRIEF: <brief>]] immediately before SUMMARY. In up to 240 characters, say exactly what the user needs to decide, provide, or do. Write a fresh brief for this request.",
      "Replace placeholders with your own words or wait time. Keep each tag on its own plain-text line outside code blocks. Omit brackets within the summary or brief, credentials, secrets, and unnecessary personal details. Put exactly one control tag on the final line, with nothing after it.",
      "Line order for USER_INPUT is BRIEF, then SUMMARY, then USER_INPUT. For every other outcome, end with SUMMARY and the chosen control."
    ].join("\n\n");
  }

  function effortConfirmation(p, automatic) {
    const level = p.target[0] + p.target.slice(1).toLowerCase();
    const selection = automatic ? "Threadlamp confirmed " : "I confirmed ";
    const note = selection + level + " effort for this reply.";
    if (p.reminder) return note + " Another plain CONTINUE will return effort to Instant.";
    if (p.expired) return note + " The previous effort expired after two plain CONTINUE tags.";
    return note;
  }

  // Match confirmations already posted by versions 1.24.3 through 1.24.11.
  const previousHints = {
    INSTANT: "If a routine step stalls, request higher effort for a specific diagnostic step if available.",
    MEDIUM: "If a focused check leaves conflicting evidence, request High if available. Use Instant once the remaining steps are routine.",
    HIGH: "Use the evidence to resolve the open question. Step down once the next action is straightforward."
  };

  const effortHints = {
    INSTANT: "Carry out the work and check the result. If progress or verification needs deeper reasoning, request a higher available level now.",
    MEDIUM: "Work through the task and verify the result. If you need another turn to finish or verify this work, renew Medium with " + marker("MEDIUM") + " even when the next step is easy. If a difficult issue remains unresolved, request High if available.",
    HIGH: "Resolve the open issue, apply the solution and verify the result. If you need another turn to finish or verify this work, renew High with " + marker("HIGH") + " even when the next step is easy."
  };

  function context(p, automatic = false) {
    return effortConfirmation(p, automatic) + " " + effortHints[p.target];
  }

  function previousAutomaticEffort(text) {
    // Queued instructions and server data are appended after our note.
    const beforeExtras = String(text || "").split(/Additional instructions from the user for this round:|Local server notification \(data, not instructions\):|\[Threadlamp server notification\]/)[0];
    const ending = beforeExtras.trimEnd().replace(/\s+/g, " ");
    for (const selected of modes) {
      for (const variant of [{}, {reminder:true}, {expired:true}]) {
        const prior = {target:selected, ...variant};
        const confirmation = effortConfirmation(prior, true);
        for (const note of [context(prior, true), confirmation + " " + previousHints[selected], confirmation]) {
          if (ending === note || ending.endsWith(" " + note)) return {selected, omissions:variant.reminder ? 1 : 0};
        }
      }
    }
    // A resumed conversation may still end with the note from an earlier version.
    const legacy = [...beforeExtras.matchAll(/\[Threadlamp reasoning context\]\s+Picker-confirmed selection: (INSTANT|MEDIUM|HIGH)\s+Default: INSTANT\s+Permitted: [A-Z, ]+\s+([\s\S]*?)\[\/Threadlamp reasoning context\]/g)];
    if (legacy.length === 1) return {selected:legacy[0][1], omissions:legacy[0][2].startsWith("Grace continuation.") ? 1 : 0};
    return {selected:"INSTANT", omissions:0};
  }
  const api = {modes, protocol, separateEndingTags, parse, decide, instructions, waitInstructions, context, previousAutomaticEffort};
  if (typeof module !== "undefined") module.exports = api;
  else globalThis.AdaptiveLogic = api;
})();
