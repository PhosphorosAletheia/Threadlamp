/* Copyright (c) 2026 Phosphoros Research and contributors.
 * SPDX-License-Identifier: MPL-2.0 */
/* Shared allowlist: reports never accept arbitrary text, URLs, or DOM markup. */
(() => {
  "use strict";
  const events = new Set(["loaded", "state", "error", "handoff_prepare", "handoff_claimed", "handoff_verified",
    "draft_cleared", "thinking_verified", "prompt_written", "send_attempt", "send_observed", "handoff_complete", "handoff_receipt_retry",
    "identity_adopted", "identity_rejected", "reconnect_start", "reconnect_restored", "page_hidden", "overlay_restored",
    "summary_start", "summary_ready", "summary_error", "summary_skipped", "rewrite_ready", "rewrite_error", "queue_error", "queue_move_retry", "update_restored", "update_resume_blocked"]);
  const reasons = new Set(["none", "other", "chat_changed", "project_changed", "draft_changed", "high_thinking", "handoff_model", "effort_unconfirmed", "effort_changed", "effort_busy",
    "context_invalidated", "receipt_rejected", "delivery_timeout", "message_stream_error", "conversation_load_failed", "send_unavailable", "handoff_unverified", "handoff_sender", "reconnect_sender", "logic_flag_missing",
    "notification_failed", "server_error", "conversation_limit", "summary_timeout", "summary_network",
    "summary_cancelled", "summary_response", "summary_rate_limit", "summary_cooldown", "summary_access",
    "summary_http", "summary_busy", "summary_size", "summary_settings", "summary_internal", "queue_storage",
    "rewrite_timeout", "rewrite_network", "rewrite_cancelled", "rewrite_rate_limit", "rewrite_access", "rewrite_response", "rewrite_busy", "rewrite_other"]);
  const modes = new Set(["idle", "logic", "loop", "setup"]);
  const phases = new Set(["idle", "starting", "monitoring", "waiting_user", "waiting_external", "waiting", "sleeping", "rolling_over",
    "stopping", "update_paused", "recovery_paused", "reconnecting", "resuming", "arming_heartbeat", "server_setup", "sending"]);
  const numbers = ["runId", "count", "limit", "queueCount", "draftLength", "userLength", "userRenderedLength",
    "expectedLength", "paragraphs", "breaks", "searchIdCount", "wrapperTurns", "inputLength", "durationMs",
    "httpStatus", "activeRequests", "requestOrdinal", "cooldownSeconds", "retryAttempt"];
  const booleans = ["running", "paused", "rolloverEnabled", "hasComposer", "hasUser", "hasAssistant", "generating", "highThinking", "gpt6ProVerified",
    "hasLegacyId", "hasSearchWrapper", "singleSearchUUID", "sourceProjectMatches", "draftMatchesExpected",
    "draftLooksLikeHandoff", "draftHasQueuedInstructions", "draftSourceProjectMatches", "confirmationExpired",
    "sourceIsUnsaved", "submissionPresent", "submissionTextMatches", "submissionTurnChanged", "messageIdPresent",
    "priorMessageIdPresent", "priorMessageIdMatches", "destinationStable", "pageReload", "pageDiscarded", "pagePersisted",
    "responseHeadersReceived"];
  const version = value => typeof value === "string" && /^\d{1,4}\.\d{1,4}\.\d{1,4}(?:\.\d{1,4})?$/.test(value) ? value : "unknown";
  const number = value => Number.isSafeInteger(value) && value >= 0 && value <= Number.MAX_SAFE_INTEGER ? value : 0;
  const ref = value => typeof value === "string" && /^[a-f0-9]{16}$/.test(value) ? value : "";
  function reason(value) {
    const text = String(value || "").slice(0, 2000);
    for (const [code, pattern] of [
      ["effort_unconfirmed", /could not confirm instant, medium, or high|picker did not confirm the requested effort|could not identify the thinking-effort menu/i],
      ["effort_changed", /thinking effort changed before send/i],
      ["effort_busy", /another chat is changing thinking effort/i],
      ["queue_storage", /queue storage error/i],
      ["handoff_sender", /untrusted rollover request/i],
      ["reconnect_sender", /untrusted reconnection request/i],
      ["logic_flag_missing", /no valid final flag/i],
      ["message_stream_error", /error in message stream/i],
      ["conversation_load_failed", /could not load this chatgpt conversation|conversation-load recovery/i],
      ["context_invalidated", /extension context invalidated/i], ["chat_changed", /chat changed|left the scheduled conversation/i],
      ["project_changed", /project (?:changed|ID)|same project|same-project/i], ["draft_changed", /draft|message box/i],
      ["handoff_model", /GPT-6 with Pro effort/i], ["high_thinking", /high|thinking/i], ["receipt_rejected", /receipt|handoff.*(?:expired|cancelled)/i],
      ["delivery_timeout", /delivery timed out|reconnect/i], ["send_unavailable", /send button|accept the message/i],
      ["handoff_unverified", /handoff|continuation.*verified/i], ["notification_failed", /notification|alert/i],
      ["server_error", /server|socket/i], ["conversation_limit", /conversation.*(?:length|long)|maximum length/i]
    ]) if (pattern.test(text)) return code;
    return text ? "other" : "none";
  }
  const effortLabels = ["instant", "medium", "high", "extra high", "pro", "thinking effort", "other", "empty"];
  function capturesFault(event, reason, retryAttempt) {
    return ["error","queue_error","identity_rejected"].includes(event)
      || (event === "reconnect_start" && !(retryAttempt > 1))
      || (event === "state" && reason === "delivery_timeout");
  }
  function faultSnapshot(raw) {
    if (!raw || typeof raw !== "object") return undefined;
    const out = {};
    for (const [key, allowed] of Object.entries({
      mode:[...modes], phase:[...phases], control:["continue","user_input","wait","invalid_wait","idle","missing","absent"],
      notice:["delivery_timeout","message_stream_error","conversation_load_failed","none"],
      stage:["lock","open","read","step","close","before_send"], target:["INSTANT","MEDIUM","HIGH"],
      trigger:effortLabels, status:effortLabels, heading:effortLabels, valueText:effortLabels,
      expanded:["open","closed","unknown"], sliderType:["range","aria"]
    })) if (allowed.includes(raw[key])) out[key] = raw[key];
    for (const key of ["menuCount","sliderCount","statusCount","headingCount","labelIndex","labelTotal"]) {
      if (Number.isInteger(raw[key]) && raw[key] >= 0 && raw[key] <= 32) out[key] = raw[key];
    }
    for (const key of ["min","max","position"]) {
      if (Number.isFinite(raw[key]) && Math.abs(raw[key]) <= 100) out[key] = Math.round(raw[key]*1000)/1000;
    }
    for (const key of ["pageVisible","online","sendEnabled","menuMatched","sliderEnabled","fractional",
      "qualifiedTrigger","sameLocation","sameUserTurn","sameAssistantTurn","settledAndRecognized","sendAttempted"]) {
      if (typeof raw[key] === "boolean") out[key] = raw[key];
    }
    return out;
  }
  function snapshot(input = {}) {
    input = input && typeof input === "object" ? input : {};
    const out = {event: events.has(input.event) ? input.event : "error", reason: reasons.has(input.reason) ? input.reason : "other",
      contentVersion: version(input.contentVersion), mode: modes.has(input.mode) ? input.mode : "idle",
      phase: phases.has(input.phase) ? input.phase : "idle"};
    if (capturesFault(out.event, out.reason, input.retryAttempt) && input.fault) out.fault = faultSnapshot(input.fault);
    for (const key of numbers) if (Number.isInteger(input[key]) && input[key] >= 0 && input[key] <= 10000000) out[key] = input[key];
    for (const key of booleans) if (typeof input[key] === "boolean") out[key] = input[key];
    if (["Q_LOAD", "Q_SAVE", "Q_RESERVE", "Q_SETTLE", "Q_MOVE", "Q_HANDOFF"].includes(input.queueOperation)) out.queueOperation = input.queueOperation;
    if (["invalid_reply", "version_changed", "ping_timeout", "ping_failed"].includes(input.reattachReason)) out.reattachReason = input.reattachReason;
    if (["sender", "route", "document", "ownership", "storage"].includes(input.queueFailure)) out.queueFailure = input.queueFailure;
    if (["unavailable", "missing", "identity", "frame", "top", "route", "tab"].includes(input.queueProof)) out.queueProof = input.queueProof;
    if (Array.isArray(input.frames)) out.frames = input.frames.slice(0,5)
      .filter(frame => frame && frame.file === "content.js" && Number.isInteger(frame.line) && frame.line > 0 && frame.line <= 100000
        && Number.isInteger(frame.column) && frame.column >= 0 && frame.column <= 100000)
      .map(frame => ({file:frame.file, line:frame.line, column:frame.column}));
    return out;
  }
  function entry(input = {}) {
    input = input && typeof input === "object" ? input : {};
    return {...snapshot(input), at:number(input.at), tabId:number(input.tabId), workerVersion:version(input.workerVersion),
      projectRef:ref(input.projectRef), chatRef:ref(input.chatRef), instanceRef:ref(input.instanceRef),
      route:["project", "saved", "other"].includes(input.route) ? input.route : "other"};
  }
  function report(input) {
    if (!input || input.schema !== 1 || !Array.isArray(input.events) || !Array.isArray(input.incidents)) throw new Error("Invalid diagnostic report.");
    const adaptive=input.adaptive;
    const reasoning=adaptive && typeof adaptive.readable==="boolean" ? {adaptive:adaptive.readable ? {
      readable:true,enabled:adaptive.enabled===true,sessions:number(adaptive.sessions),uncertain:number(adaptive.uncertain),
      protocolErrors:number(adaptive.protocolErrors),confirmationFailures:number(adaptive.confirmationFailures)
    } : {readable:false}} : {};
    return {...reasoning,schema:1, generatedAt:number(input.generatedAt), enabled:input.enabled === true, workerVersion:version(input.workerVersion),
      dropped:number(input.dropped), events:input.events.slice(-400).map(entry),
      incidents:input.incidents.slice(-20).map(item => ({at:number(item?.at), tabId:number(item?.tabId),
        reason:reasons.has(item?.reason) ? item.reason : "other",
        events:(Array.isArray(item?.events) ? item.events : []).slice(-40).map(entry)}))};
  }
  const api = {events, reason, capturesFault, snapshot, entry, report, version};
  if (typeof module !== "undefined") module.exports = api;
  else globalThis.ThreadlampDiagnosticSchema = api;
})();
