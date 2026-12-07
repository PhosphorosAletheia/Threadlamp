# Threadlamp privacy notice

Publisher: [Phosphoros Research](https://phosphoros-research.pages.dev/).
Applies to Threadlamp 1.24.14 beta 1. Updated December 6, 2026.

[User guide](USER_GUIDE.md) · [What leaves Chrome](#when-data-leaves-the-browser) · [Permissions](#permissions) · [Delete data](#control-and-deletion)

Threadlamp reads the ChatGPT tab and submits messages through your account. Local diagnostics are on by default. You can [turn recording off or clear reports](USER_GUIDE.md#diagnostics-and-error-reports). The dashboard works without pairing a device or sharing drafts with a rewrite provider.

## Data handled

Threadlamp runs inside your Chrome profile. It reads the visible ChatGPT page,
including conversation content, composer state, titles, URLs and control markers,
to decide whether a requested follow-up can be sent and to display status.
There is no extension-operated publisher telemetry, advertising or analytics server.

| Data | Use and location |
| --- | --- |
| Loop prompts, limits and preferences | Saved in local extension storage. |
| Chat URLs/titles, project labels, status and short input-request summaries | Used in the dashboard; bounded agent/event records are stored locally. |
| Scheduled prompts, times, timezone and dispatch state | Stored locally for heartbeats across background-worker restarts. |
| Pending prompt queues and drafts | Added queue text is stored in trusted local extension storage until consumed or cleared. Conversation/project identities and revision records remain to reject stale writes. Handoff receipts can also carry queues in session storage. Unsubmitted editor drafts remain in the dashboard/tab. |
| OpenRouter API key and local output summaries | The optional rewrite key is stored locally. Up to 100 conversation records retain the latest locally extracted SUMMARY, source, ending tag, timestamps/status and up to 30 completion hashes. Full outputs are not persisted or sent to a provider. Rewrite drafts/results are transient and are not stored by the rewrite service. A shared rate-limit cooldown stores its expiry and backoff count. |
| Home Assistant address, notification action and access token | Stored locally only if configured; used to contact that service. |
| Project server bindings, credentials, setup state and event identifiers | Stored locally if configured; used for pairing and routed event delivery. |
| Logic reconnection checkpoints | Tab/conversation identity, follow-up settings and count, and a hash of the last user message ID and text are held in extension session storage. No transcript is saved; up to 100 recent checkpoints are retained and expire after ten minutes of inactivity outside an active recovery attempt. |
| Extension-update checkpoints | Up to 100 recent records are stored in trusted local extension storage: browser document and conversation identity, run settings/count/phase, WAIT deadline, pause/error state and hashes of the last user message and assistant response. No transcript is stored. Records older than 24 hours are ineligible and pruned on checkpoint activity; tab closure removes its record. Checkpoints are not included in settings exports. |
| Pending phone actions and rollover records | Held in extension session storage, with some notification-routing metadata stored locally. |

The dashboard does not archive complete conversation transcripts. Short excerpts
from assistant input requests and error/status details can nevertheless contain
sensitive information. Recent events are capped at 300 and agent records at 100;
these bounds are counts, not automatic time-based deletion periods.

## When data leaves the browser

- **ChatGPT:** requested prompts, follow-ups, queued instructions, replies and
  setup messages are submitted through your signed-in ChatGPT page. OpenAI's
  applicable terms and privacy practices govern its processing.
- **OpenRouter, when you click Rewrite:** only the selected dashboard editor's draft
  and rewriting instructions are sent to OpenRouter and a provider selected by
  `openrouter/free`. The API key authenticates the request. Conversation responses,
  summaries, other editors and other queued messages are not included. Provider
  retention/training policies apply. Rewriting requires an enabled setting and
  optional host access; existing OpenRouter settings are reused on upgrade.
- **Home Assistant, if enabled:** your configured instance receives authentication
  and notification requests containing chat links, titles, brief requests, status
  or errors. Its mobile notification delivery may involve push service providers.
  Approve/Reply actions return through Home Assistant and can be sent to ChatGPT.
- **Project server, if enabled:** authentication, project/setup identifiers and
  event acknowledgments are exchanged with your configured loopback server or a private LAN server over a trusted TLS connection.
  A one-time pairing token is intentionally included in its ChatGPT setup prompt;
  it remains in chat history even after the server consumes it. The permanent
  credential is stored locally and is not intentionally included in chat.
- **Links you choose to open:** the lab website and other documentation sites
  receive ordinary browser requests. The extension does not fetch remote fonts,
  logos or executable code to render its interface.

Phosphoros Research does not receive your chat content through a built-in telemetry
channel. Information you voluntarily submit in an issue or support report is
separate; public GitHub issues are visible to everyone.

## Storage and security

Chrome extension storage is not encrypted by this extension. Tokens are restricted
to trusted extension contexts, but anyone with sufficient access to your browser
profile or operating system may be able to read them. Protect your device.

An optional downloaded settings backup is encrypted locally with AES-256-GCM and
PBKDF2-SHA-256. It includes the Home Assistant access token. Your passphrase is not
saved or sent; loss of it makes that backup unrecoverable. The backup omits several
other data categories, including the OpenRouter key and summaries; see [settings backup coverage](USER_GUIDE.md#save-or-restore-settings).

## Permissions

| Permission | Reason |
| --- | --- |
| `activeTab` | Interact with the active ChatGPT tab from the popup. |
| `storage` | Save preferences, schedules, integration records and bounded history. |
| `offscreen` | Play locally generated notification sounds. |
| `scripting` | Reattach bundled page scripts to an eligible active chat when needed. |
| `alarms` | Schedule heartbeat wakeups and reconnect an enabled LAN bridge. |
| ChatGPT host access | Read page state and submit the requested chat controls. |
| Optional HTTP/HTTPS hosts | Request user-selected Home Assistant site access, loopback or private LAN access for project connections, loopback access for the LAN helper, or OpenRouter access for draft rewriting. The declaration permits configurable hosts; access is requested at setup. |

## Control and deletion

Pause/stop automation and disable schedules to prevent future automatic work.
Clear dashboard event history through its UI. Use **Forget settings** for Home
Assistant and remove project connections when no longer needed. Disable draft
rewriting and use **Forget API key** or **Clear saved summaries** in Settings to
remove the OpenRouter key or local summary results. Use Remove or Clear queue in each chat to delete its saved queued text. Dashboard event clearing does not
remove summary records. Revoke credentials
at their originating services. Uninstall removes extension-managed local storage;
delete downloaded backups and service-side messages/records separately.

For a privacy question, use the repository's issue tracker with a nonsensitive
description. For a vulnerability, follow [SECURITY.md](SECURITY.md). Never publish
credentials, chat URLs, transcripts, backup files or diagnostic dumps in an issue.

## Optional LAN dashboard

When enabled, the paired helper receives dashboard state, queued messages,
summaries, schedules, and control requests over a loopback connection. Signed-in
LAN devices receive this information over HTTPS. The helper stores credentials
and TLS material in a private host directory; sessions and requests stay in
memory. It does not log or persist message bodies. The extension stores its
pairing token in local extension storage, excluded from settings exports.
See [LAN setup](LAN_DASHBOARD.md) for access and retention details.

## Local diagnostics

Error snapshots include recognized Logic control types, known page-error categories,
button states and effort-picker measurements. Picker labels come from a fixed
vocabulary. Unrecognized labels are recorded as `other`.

Diagnostic recording is enabled by default and can be disabled or cleared from
Dashboard Settings. It stores only allowlisted metadata: versions, timestamps,
tab IDs, anonymized project/chat references, automation states, error categories,
extension code locations, counts, lengths, boolean check results, and allowlisted queue operation/failure categories. Rewrite
request metadata includes elapsed time, input length, cooldown and categorized
errors; provider response bodies are excluded. Earlier summary-request metadata
may remain until diagnostics are cleared or expire. It excludes
prompt and response text, queued instructions, titles, raw project/chat IDs, full
URLs, credentials, and arbitrary page or Console content. No diagnostic report is
sent to an external analytics service.

The extension retains at most 400 recent events and 20 error snapshots of up to
40 events each; entries older than seven days are pruned on access. If the optional
LAN helper is paired and running, it receives a sanitized report over its existing
authenticated loopback connection every 30 seconds and overwrites one private
`diagnostics/latest.json` file inside its setup directory. This file can outlive
browser disconnection; clear it through the dashboard while connected or delete
that file locally. Downloaded reports remain wherever you save them. Anyone who
can read a report can see the timing and technical state of your automation, even
though the conversation text and raw identifiers are omitted.

## Adaptive reasoning records

The feature stores local conversation references, mode observations, counters, pending delivery records, bounded decision history and the latest SUMMARY and BRIEF. Pasted responses are parsed locally. The authenticated LAN dashboard can display reasoning status and the saved summaries. Adaptive input, prepared messages and quota observations are outside the OpenRouter rewrite workflow. A local recovery export encrypts the saved ledger, queued instructions and schedules with your passphrase.
