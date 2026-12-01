/* Copyright (c) 2026 Phosphoros Research and contributors. SPDX-License-Identifier: MPL-2.0 */
(() => {
  "use strict";
  const modes = Object.freeze(["INSTANT", "MEDIUM", "HIGH"]);
  const grace = 1;
  const protocol = "adaptive-v1";
  const marker = mode => "[[LOGIC:CONTINUE:" + mode + "]]";

  function parse(text) {
    const invalid = {kind:"invalid"};
    if (typeof text !== "string" || text.length > 100000) return invalid;
    const lines = text.replace(/\r\n?/g, "\n").trimEnd().split("\n");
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

  function instructions(available, upgrade) {
    return [
      upgrade ? "Continue the existing assignment from its current checkpoint. Apply these updated Logic Mode instructions without restarting any work." :
        "Start Logic Mode for this conversation. Preserve the assigned task, authority boundaries and completed work.",
      "Start in Instant. Select mode only for the next authorized phase. Respect provider limits and owner holds. Never buy credits or change subscriptions. Use the lowest sufficient reasoning for the next phase. Use Instant for routine retrieval, tools, tests and validated procedures. Consider Medium for unfamiliar diagnosis and High for conflicting evidence or difficult synthesis. Duration or volume alone does not justify elevation. Verify results. Missing access, credentials, data, authorization or quota require a hold.",
      "End each response with exactly one of these controls on its own final line outside code fences. Nothing follows it.",
      ["[[LOGIC:CONTINUE]]", ...available.map(marker), "[[LOGIC:WAIT:<minutes>m]]", "[[LOGIC:USER_INPUT]]", "[[LOGIC:IDLE]]"].join("\n"),
      "A CONTINUE suffix requests the next response's mode. Explicitly renew an elevated mode each time it is needed. Request a lower mode when routine execution remains. Plain CONTINUE while elevated gets one reminder turn. A second omission expires the allocation. High is the ceiling. If it is insufficient, request owner input.",
      "WAIT is only for an external operation already underway. Use a whole number from 1 through 120 for its earliest useful status check. IDLE ends a completed cycle. The next independent heartbeat starts in Instant. USER_INPUT holds for the owner's reply. Never invent work to fill a cycle.",
      "Immediately before the control put [[LOGIC:SUMMARY: <summary>]] on its own line. Replace the placeholder with at most 600 characters of operational results, next work and the reason for a mode request. For USER_INPUT also put [[LOGIC:BRIEF: <brief>]] immediately before SUMMARY, with a specific question of at most 240 characters. Keep both to one line without internal brackets, secrets or unnecessary personal information. Do not disclose private reasoning. Mode requests grant no task permissions."
    ].join("\n\n");
  }
  function context(p, available, automatic = false) {
    const explanation = p.expired ? "The previous elevated allocation expired after two omissions. Continue from the last completed step in Instant."
      : p.reminder ? "Grace continuation. Reassess the remaining work and explicitly renew elevated effort if necessary. Another omission expires it."
      : "Explicitly request elevated effort for each response that needs it. Return to Instant for routine work.";
    return "[Threadlamp reasoning context]\n" + (automatic ? "Picker-confirmed selection: " : "Owner-confirmed selection: ") + p.target + "\nDefault: INSTANT\nPermitted: " + available.join(", ") + "\n" + explanation + (automatic ? "\nFor the next phase, end with one permitted control: " + available.map(marker).join(" or ") + ". Plain CONTINUE uses the renewal rule." : "") + "\n[/Threadlamp reasoning context]";
  }
  const api = {modes, protocol, parse, decide, instructions, context};
  if (typeof module !== "undefined") module.exports = api;
  else globalThis.AdaptiveLogic = api;
})();
