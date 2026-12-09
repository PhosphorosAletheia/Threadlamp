# Changelog

## 1.24.16 beta 1

- When ChatGPT opens a project composer with no project link, Threadlamp can open the original project page once using the ID saved from the source chat. Hidden messages from the old page no longer block this navigation. The new page must verify the project and claim the handoff before writing or sending.

## 1.24.15 beta 1

- When a length notice opens a new chat without a project ID, Logic Mode can follow a visible link to the original project once. It checks the restored draft before navigating and waits longer for background tabs. The continuation still requires a verified project destination.

## 1.24.14 beta 1

- Logic Mode keeps the project rollover choice after errors and stops. The dashboard uses the saved popup default until a run sets its own choice. The maximum-length notice explains when rollover is off, and local diagnostics record the setting.

## 1.24.13 beta 1

- Built-in prompts now use neutral wording for effort confirmations, Logic Mode instructions, check-ins and server setup. Earlier confirmations still count toward effort renewal.

## 1.24.12 beta 1

- Logic Mode now encourages agents to keep Medium or High through implementation and verification. Follow-ups show how to renew the confirmed level, and existing chats retain their effort history.

## 1.24.11 beta 1

- Resume recognizes a final Logic control immediately after a SUMMARY tag on the same line and honors its requested effort.

## 1.24.10 beta 1

- Logic Mode startup instructions now tell agents how to handle repeated tool failures with 10-, 30-, and 60-minute cooldowns and resume from the last verified checkpoint.

## 1.24.9 beta 1

- Resume can restore automatic reasoning in an eligible saved chat whose latest reply requests a specific effort. It verifies the requested level and follows the existing reply without repeating startup.

## 1.24.8 beta 1

- When a background tab first sees a saved project chat after its first reply, Logic Mode can verify the posted continuation against the active handoff and process the reply.

## 1.24.7 beta 1

- When a background tab wakes after its thinking-effort lock expires, Logic Mode reacquires the picker and verifies the pending step before sending.

## 1.24.6 beta 1

- When another chat is selecting thinking effort, Logic Mode waits and continues the pending send automatically once the picker is available.

## 1.24.5 beta 1

- Background chats recheck the effort picker when a delayed timer wakes. An enabled heartbeat can return to its schedule after a resolved input or picker hold when Logic Mode verifies a completed IDLE response.

## 1.24.4 beta 1

- The agent list shows the visible reasoning level. The Reasoning panel includes automatic agents in its overview and records the verified effort for each observed automatic send.

## 1.24.3 beta 1

- Logic Mode gives agents clearer guidance on requesting more effort when work stalls, choosing a different diagnostic action, and stepping down when the remaining work is routine. Ongoing chats receive a short reminder on follow-ups.

## 1.24.2 beta 1

- Active Logic Mode follow-ups can resume after an extension reload during the send countdown. Background tabs verify the saved conversation when Chrome next runs their timer.

## 1.24.1 beta 1

- Typing in the chat composer cancels a pending send. During a Logic Mode follow-up, Threadlamp waits for your message and reads the next response’s Logic flag. Queued instructions stay queued.

## 1.24.0 beta 1

- Chat errors now automatically capture the visible effort picker, final Logic control and page state for local repair reviews. Picker failures include the attempted step and requested effort.

## 1.23.9 beta 1

- Logic Mode recognizes four-position effort pickers with model-prefixed labels such as **6.2 Instant**. It verifies the level and slider position before changing effort.

## 1.23.8 beta 1

- Logic Mode recognizes the closed **6.2 Instant** picker and rechecks it before sending the startup prompt.

## 1.23.7 beta 1

- The Continue and Status buttons beside the chat input send as soon as ChatGPT is ready. Logic Mode keeps its random send delay.

## 1.23.6 beta 1

- The Logic Mode startup prompt explains when to finish, ask for input, wait, or continue. Ordinary follow-ups now include a short effort note and leave the next outcome open.

## 1.23.5 beta 1

- The chat banner, popup, and dashboard show the time remaining before Threadlamp sends a message.

## 1.23.4 beta 1

- Every message Threadlamp sends to ChatGPT gets a fresh random delay of 15–60 seconds.

## 1.23.3 beta 1

- Start Logic Mode once to start the heartbeat countdown at the first IDLE. It uses the saved schedule or an hourly default.

## 1.23.2 beta 1

- After IDLE, **Start next cycle** sends the configured follow-up and the next queued instruction once.

## 1.23.1 beta 1

- Start Logic Mode now sets up automatic reasoning for the selected chat and includes the permitted effort tags in its first message. A chat with automatic reasoning explicitly turned off keeps its classic prompt.

## 1.23.0 beta 1

- Added per-chat automatic reasoning to Logic Mode. Threadlamp verifies the visible five-position picker, then sends the configured continuation with the next queued instruction. Unknown settings and unconfirmed changes hold the send.

## 1.22.1 beta 1

- Adaptive enrollment now applies to the selected conversation. Other agents continue sending automatic follow-ups and running scheduled heartbeats. Explicit account-wide resource holds still apply.

## 1.22.0 beta 1

- Added the opt-in Reasoning dashboard for owner-assisted Logic Mode. New conversations start in Instant and can request Medium or High. The first omitted elevated renewal gets one reminder turn. A second omission expires it.
- Queue reservations, manual delivery confirmation, resource holds and pending mode requests persist across reloads. The authenticated LAN dashboard can display reasoning status. Mode confirmation and encrypted recovery exports use the local dashboard.

## 1.21.12 beta 1

- After Resume, the banner keeps showing the agent’s request for input while Threadlamp checks for a reply from the connected server.

## 1.21.11 beta 1

- Automatic project handoffs select GPT-6 and verify Pro effort in the updated ChatGPT picker before sending the continuation.

## 1.21.10 beta 1

- Clicking Resume Logic Mode on a completed IDLE turn sends one configured follow-up to start the next cycle. A new IDLE response parks the agent again.

## 1.21.9 beta 1

- Unsent queued instructions survive interrupted sends. A queue item with unknown delivery stays visible for review. New-chat queue transfers use the destination claimed by the handoff.
- Changing the Home Assistant address requires a new access token. The desktop helper and extension now authenticate each other before enabling dashboard controls. Restart the updated helper and reload the updated extension to reconnect with your existing pairing.
- Manual heartbeat runs check the selected tab. Dashboard commands report missing acknowledgements. WAIT is preserved in diagnostic reports, and response monitoring does fewer transcript scans.

## 1.21.8 beta 1

- Reload the paired Chrome extension from the host with `npm run lan -- reload-extension`. The command reports the running version after the extension reconnects.

## 1.21.7 beta 1

- Start or resume Logic Mode directly beside the selected agent’s status on the extension and LAN dashboards. Both controls use the settings in the Run tab.

## 1.21.6 beta 1

- A linked server form can answer a USER_INPUT request. The agent receives the submission reference once delivery is confirmed. Queued dashboard instructions stay pending for a later turn.

## 1.21.5 beta 1

- Keep USER_INPUT paused until an explicit user reply or approval. Server events stay queued instead of resuming the agent or clearing its phone notification.
- Give an unanswered USER_INPUT tag priority over timeout continuation and conversation-limit recovery. Block automatic sends and handoffs while waiting, and distinguish message re-rendering from a new user reply using message IDs.

## 1.21.4 beta 1

- Handle the first delivery timeout in a loaded chat as CONTINUE too. Send the normal configured follow-up without reloading first, while preserving queue handling, message limits, draft protection and send verification.

## 1.21.3 beta 1

- Treat a repeated delivery timeout after reconnection as CONTINUE when the saved chat is loaded and its last send is confirmed. Send the configured follow-up with normal queue handling and message limits, without replaying the interrupted prompt or clicking Retry.
- Keep Stop, draft and chat ownership checks. Block continuation for unconfirmed delivery, other errors or incomplete pages, and keep the recovery monitor from racing the Logic loop.

## 1.21.2 beta 1

- Fix the remaining 60-second pause when a planned recovery reaches a blank or partially loaded page instead of the exact conversation-loading error banner. Retry these pages every 20 seconds without an attempt or total time limit.
- Verify the loaded conversation before resuming Logic Mode, including when a response is still running. Preserve Stop, draft, queue, changed-message and other-error protections.

## 1.21.1 beta 1

- Retry “Could not load this ChatGPT conversation” every 20 seconds until it loads, without an attempt cap or total recovery timeout. Preserve the verified recovery checkpoint during extended outages or browser suspension.
- Show Stop recovery on the page during reconnection. Stop cancels the next reload without sending a prompt. Continue to halt for changed chats, drafts, queued messages or other errors, and verify the recovered conversation before resuming Logic Mode.

## 1.21.0 beta 1

- Recognize ChatGPT's “Could not load this ChatGPT conversation” page during an active Logic run or its recovery. Retry failed loads with up to four additional reloads, spaced 30, 60, 120 and 120 seconds apart, within a ten-minute recovery window.
- Preserve the original conversation, submitted-message verification, settings and count across reloads. Resume by observing the recovered response, without pressing Retry or replaying the interrupted prompt.
- Cancel recovery for drafts, queued instructions, navigation, Stop or other errors. Persist the retry budget across pages and record sanitized load-failure diagnostics.

## 1.20.1 beta 1

- Allow an explicit server setup in an inactive chat when an older response ended with USER_INPUT. Keep active input waits, drafts, pauses, errors and running responses protected.
- Explain the specific condition blocking setup instead of displaying a combined pause/error/draft warning.

## 1.20.0 beta 1

- Set up project servers on a private LAN IPv4 address, with encrypted WebSockets and a certificate trusted by Chrome. Bind setup replies to the selected host and request permission only for that host; existing localhost connections continue to work.
- Add Forget connection to the popup and local/remote dashboards. Clear saved pairing and connection state so initial setup can run again, without deleting the server or its application data. Confirm pending inbox removal and block removal during in-progress or uncertain event delivery.
- Keep recovery on the saved host and port. Ignore late socket messages and setup replies after a connection is forgotten.

## 1.19.3 beta 1

- Bind the popup’s Set up connection and Recover connection buttons to the selected conversation and verified controller revision. Stop if permission is denied, the selected chat changes, or controller verification fails.
- Prevent repeated setup clicks while a request is pending. Never retry a missing setup reply automatically. Existing connections continue to use recovery rather than a second installation.

## 1.19.2 beta 1

- Verify controller liveness inside the chat before replacing it after a failed or slow extension health-check reply. A healthy controller keeps its active Logic run or server recovery monitor.
- Allow an explicit Recover connection request from a completed update pause, without first starting Logic Mode. Keep drafts, active responses, manual pauses, errors and changed destinations blocked.
- Explain how to recover server setup interrupted by a genuine extension reload. Record a bounded reattachment-reason category in private diagnostics; restart the LAN helper to retain this field.

## 1.19.1 beta 1

- Fix queue transfer stopping when ChatGPT changes a temporary conversation URL to its saved URL during handoff verification. Recheck the project, exact submitted prompt and message ID before following that transition.
- Preserve the source queue and its revision until a confirmed transfer. Retry only explicit verification rejections before storage access; never replay an uncertain write or resend the startup prompt.
- Keep changed projects, messages, stopped runs and navigation between saved chats blocked. Distinguish route and ownership failures in private diagnostics. Restart the LAN helper to retain the new ownership failure category.

## 1.19.0 beta 1

- Automatically resume verified active Logic runs after an extension reload without refreshing the chat or resending startup instructions. Preserve counters, follow-up settings, queued messages and WAIT deadlines.
- Keep stopped and manually paused agents inactive. Require review for drafts, existing errors, changed documents/chats and uncertain sends. Block recovery before automatic composer writes so an interrupted send cannot be replayed.
- Restore sleeping heartbeats and ongoing cycles without overriding a deliberately paused or disabled schedule. Avoid repeating input-request alerts when restoring a verified user-input wait.
- Store bounded private recovery checkpoints locally, using message hashes rather than transcripts. Add sanitized recovery events to diagnostics.
- On the first upgrade from an older version, resume agents once to establish checkpoints. Automatic recovery applies on subsequent extension reloads. Restart the LAN helper for the new diagnostic event categories.

## 1.18.2 beta 1

- Retry a new chat’s queue transfer up to two times when page verification explicitly rejects it before storage access. Recheck the same destination and submitted prompt before each attempt; never resend the startup prompt or retry an uncertain queue write.
- Keep changed chats, projects, prompts and stopped controllers blocked. Preserve the queue if verification continues to fail.
- Record the specific document-proof failure and retry attempts in private diagnostics without page contents or identifiers. Restart the LAN helper to retain these new diagnostic details in its report.

## 1.18.1 beta 1

- Fix new-chat handoffs stopping when ChatGPT collapses the submitted prompt behind “Show more.” Exclude its verified display ellipsis from user-message reads without expanding the message or changing its contents.
- Keep genuine ellipses, additional instructions, and project/conversation ownership checks intact.

## 1.18.0 beta 1

- Add `npm run repair:check` for manually triggered repair reviews. Collect a private, sanitized diagnostic snapshot; compare source and runtime versions; group failures without duplicate counts; and flag stale or incomplete evidence.
- Clearly distinguish historical tab observations from live agent status. Missing or invalid reports fail visibly.
- Keep software repair and installation manual: the check never edits source, controls chats, reloads the extension or schedules maintenance.

## 1.17.2 beta 1

- Recover from ChatGPT’s “Error in message stream” alert using the same guarded, single reload as delivery timeouts. Never click Retry or resend the interrupted prompt.
- Detect a stream error that appears after a partial reply has already entered the missing-Logic-flag wait. Preserve manual typing and pauses.
- Verify the saved user message after reload, then monitor ongoing work or process the completed Logic flag. Another error pauses automation and reports it without another reload.
- Record message-stream recovery as a distinct private diagnostic category. Restart the LAN helper to retain the new category.

## 1.17.1 beta 1

- Recover handoff confirmation when ChatGPT saves a new conversation while sender verification is in progress. Retry only an explicitly rejected confirmation, with fresh chat-ownership checks and at most three attempts; never resend the startup prompt or retry an uncertain result.
- Keep different saved chats, projects and replaced documents blocked.
- Fix automatic reconnection rejecting the page identifiers generated by earlier versions. New controllers use UUIDs; existing identifiers remain supported.
- Distinguish handoff trust failures, reconnection trust failures and missing final Logic flags in private diagnostics. Record confirmation retries without message text. Restart the LAN helper to retain the new diagnostic fields.

## 1.17.0 beta 1

- Reattach Threadlamp controls to already-open ChatGPT tabs after an extension reload or update, without refreshing the conversation. Shut down old timers, message listeners and controls before replacing them.
- Preserve saved queues and drafts. Reattached tabs pause automation and enabled heartbeats for review; no prompt or interrupted send is replayed. Use Resume Logic Mode after inspecting the chat and its run settings, and resume its schedule separately when ready.
- Require one safe page refresh for tabs still running versions before 1.17.0. Loading or discarded tabs may need to finish loading or be opened before controls are available.
- Avoid retrying popup commands after a missing reply, since delivery may already have succeeded.

## 1.16.4 beta 1

- Keep queues attached during the new-chat transition from a project landing page through a temporary chat ID to its saved conversation. Preserve queues stored by earlier versions.
- Verify the exact active browser document when sender URL metadata lags behind navigation; different chats, projects and replaced documents remain blocked.
- Retry only the initial queue read if the page changes while it is loading. Queue writes and sends are never automatically retried.
- Include the queue operation and verification failure category in private diagnostics without message text or URLs. Restart the LAN helper to retain these new diagnostic fields in its local report.

## 1.16.3 beta 1

- Show agents waiting on a WAIT timer or external operation with a purple bullet. Agents waiting for user input remain yellow.

## 1.16.2 beta 1

- Show sleeping agents with a light blue bullet. Running agents remain green and paused agents remain blue.

## 1.16.1 beta 1

- Remove obsolete OpenRouter error messages from agent summaries while retaining saved summaries and genuine Logic SUMMARY notices.
- Show the shared OpenRouter rate-limit cooldown beside every Rewrite control. Messages now describe draft rewriting and when to click Rewrite again; completed chat outputs do not retry OpenRouter.

## 1.16.0 beta 1

- Read dashboard summaries from a 600-character `LOGIC:SUMMARY` line before the final control flag; completed responses no longer trigger OpenRouter requests.
- Add explicit Rewrite and Undo controls to dashboard message editors using the existing OpenRouter free router settings. Protect edited drafts and changed agent selections from late results.
- Color agent bullets green for running, yellow for input, orange for errors, red for stopped, blue for paused and gray for unavailable.
- Save queued messages across reloads and browser restarts, transfer them only through verified project handoffs, and persist dequeue before Send to prevent replay after uncertain delivery. Stop preserves the queue; Remove and Clear queue discard entries.
- Record rewrite failure metadata without draft text. Reload the extension and chat tabs when safe, restart the LAN helper, and start Logic Mode with the updated instructions in existing chats. Older versions did not persist queues: preserve any pending entries before this first upgrade.

## 1.15.2 beta 1

- Share a persistent summary cooldown across agents after OpenRouter rate limits.
  Honor Retry-After when supplied, otherwise increase the wait after repeated 429s.
- Report summary timeouts, network failures, cancellations, and invalid responses
  separately. Include request lengths, elapsed time, and HTTP status in private
  diagnostics without recording keys, outputs, or provider response bodies.
- Fix extension-local diagnostic controls being intercepted by the general
  message handler.

## 1.15.1 beta 1

- Check already-visible delivery evidence when a slow new-chat transition crosses
  the send confirmation deadline. A short grace period still requires the exact
  submitted prompt, a unique message ID, and the same project.
- Restore an active or stopped status box if the page removes its DOM element.
  Restoring the notice does not resume automation or resend a prompt.
- Add diagnostic checks for identity rejection, reloads, discarded tabs, and
  restored status boxes without recording message contents.

## 1.15.0 beta 1

- Add local diagnostic events and error snapshots for handoffs, sends, reasoning
  checks, chat identity changes, and reconnection. Reports contain metadata only;
  prompts, replies, titles, URLs, and credentials are excluded.
- Add dashboard Settings controls to download, disable, and clear diagnostics.
- Let the paired LAN helper automatically save the latest diagnostic report in
  its private setup directory, reducing manual Console checks.

## 1.14.5 beta 1

- Clear restored destination drafts during a verified automatic new-chat handoff,
  including stale handoffs with queued instructions from another agent. Build the
  replacement from the source chat and its own queue, then verify High thinking
  and the complete prompt before sending.

## 1.14.4 beta 1

- Preserve paragraphs and line breaks when reading submitted user messages in
  newer ChatGPT layouts, so a verified new-chat handoff is not rejected as changed
  text when its saved URL appears. Project and message-ID checks remain required.

## 1.14.3 beta 1

- Add a saved compact header option beside a left or right corner camera in the
  installed LAN dashboard. Keep the default layout for centered or wide notches.
- Move LAN Sign out and session recovery into Settings.

## 1.14.2 beta 1

- Resize the installed LAN dashboard when the visible viewport changes.
- Draw the header and footer to the screen edges while keeping controls inside
  changing safe-area insets, avoiding a separate blank strip above the header.
- Preserve normal layout during pinch zoom and restore browser sizing on exit.

## 1.14.1 beta 1

- Add a visible Reload control to the LAN dashboard for installed full-screen
  apps, with confirmation before discarding drafts or leaving a pending command.
- Add Reload page to the LAN sign-in screen. Reloading affects only the dashboard.

## 1.14.0 beta 1

- Add Android home-screen installation metadata and full-screen launch mode for
  the LAN dashboard, with launcher icons and installation help.
- Keep dashboard sign-in and command authorization unchanged; installation
  assets contain no agent information and require no offline data cache.

## 1.13.1 beta 1

- Recognize the message IDs in newer ChatGPT page layouts so Logic Mode can
  follow a verified new chat when its permanent URL appears after the first response.
- Handle encoded temporary conversation URLs during that transition.
- Keep ambiguous message identities, changed projects, and unrelated saved-chat
  navigation blocked.

## 1.13.0 beta 1

- Add an optional HTTPS LAN helper with sign-in and full dashboard controls.
- Pair the helper through extension settings; keep the browser bridge on loopback.
- Reuse existing agent identity and command receipt checks, and never replay
  commands after uncertain delivery or a disconnect.
- Preserve unsent dashboard drafts when a LAN session expires.

## 1.12.2 beta 1

- Add a Hide unavailable agents checkbox above the dashboard agent list.
- Remember the visibility setting when reopening the dashboard.

## 1.12.1 beta 1

- Add Run heartbeat now beside the selected idle agent’s status.
- Enable the shortcut only when its heartbeat schedule and chat are ready; retain
  the existing conversation, draft, and duplicate-dispatch checks.

## 1.12.0 beta 1

- Queue multiple messages without replacing unsent entries. Send them in order,
  one per automatic round, with up to 100 messages and 80,000 characters per chat.
- Show pending messages inline in the dashboard and page controls, with individual
  removal, a queue count, and a clear-queue action.
- Add broadcasts as separate queue entries and preserve drafts while queueing.
- Carry remaining entries through verified project handoffs and delayed new-chat
  URL changes. An uncertain send consumes only the attempted entry.

## 1.11.0 beta 1

- Add a Message all agents popup to queue shared instructions across connected agents.
- Append to existing queues, preserve drafts, and show a result for each recipient.
- Skip offline or unavailable agents, full queues, and duplicate conversation tabs.
  Recheck each destination and prevent automatic retries of uncertain deliveries.

## 1.10.1 beta 1

- Keep Logic Mode attached to a newly created conversation when its saved URL
  appears after the startup message has already been delivered.
- Verify the delivered message ID and text before accepting a delayed URL change.
  Changed messages, other projects, and switches between saved chats still stop automation.

## 1.10.0 beta 1

- Add optional OpenRouter last-output summaries to agent cards and the dashboard.
  Each request contains one completed assistant response, through its ending
  Logic tag, rather than the conversation or multiple response cycles.
- Use `openrouter/free` with local API-key settings and optional host access.
- Keep summary requests independent of Logic Mode controls; expose failures,
  deduplicate repeated completions, and reject late updates for older outputs.
- Retain bounded summary records locally, with separate disable, key removal,
  and summary deletion controls. Raw assistant output is not persisted.

## 1.9.13 beta 1

- Allow a verified project-chat continuation to start while its heartbeat schedule
  still belongs to the source conversation. Recheck ownership before writing and sending.
- Move the schedule only after the continuation is confirmed in the new chat;
  ordinary navigation and cancelled handoffs still stop automatic sending.

## 1.9.12 beta 1

- Ignore prior conversation turns retained inside hidden page subtrees when
  reading the active chat or preparing a handoff on a project landing page.
- Continue to reject saved handoff destinations containing hidden history.
- Keep offscreen turns and accessible response labels eligible for message
  detection; a zero-sized element alone does not mean the conversation is empty.

## 1.9.11 beta 1

- Replace a complete restored Threadlamp handoff draft with a fresh continuation
  for the verified source project and conversation. Preserve edited or unrelated drafts.
- Recheck the handoff receipt, destination, and draft before clearing the editor.
- Verify the current browser document when a sender URL differs after navigation,
  keeping alerts and related controls bound to the correct tab and main frame.
- Report the specific readiness check that blocks a handoff instead of always
  attributing a timeout to the project ID.

## 1.9.10 beta 1

- Recover from a delivery timeout with one delayed reload of the same chat,
  without resending the failed prompt or clicking Retry.
- Restore verified Logic Mode settings and counts, observe an active response,
  and process a completed response using its normal Logic flag.
- Recognize timeout pages with no composer or chat turns. Pause visibly if
  reconnection fails, another error appears, or the chat cannot be verified.
- Preserve drafts and queued instructions by pausing instead of reloading when
  either is present.

## 1.9.9 beta 1

- Fix dashboard project names being replaced by the accessibility label
  "Skip to content". Clear previously saved instances of that label and preserve
  valid project names when older chat tabs report it.

## 1.9.8 beta 1

- Keep errors and message-limit stops visible until dismissed.
- Bind handoffs to the source tab or its newly created child, using stable project
  IDs. Existing conversations cannot receive an automatic handoff.
- Prevent duplicate handoff claims and confirm the continuation before moving
  heartbeat schedules or server connections.
- Stop automatic sends and quick prompts when the chat or draft changes.
- Preserve heartbeat schedule identity when a project is renamed.
- Keep phone approvals bound to their original tab and conversation; protect
  simultaneous notification updates and reject redirected notification requests.

## 1.9.7 beta 1

- Fix queued follow-ups stopping before Send when the ChatGPT editor adds an
  empty decorative icon to the draft. Full message text must still match, and
  manual edits, attachments, and unsupported content continue to block sending.

## 1.9.6 beta 1

First public beta of Threadlamp by Phosphoros Research.

- Follow-up loops with message limits and Pause/Stop controls.
- Logic Mode with continue, wait, input-request, and idle states.
- A prompt queue for adding instructions to the next automatic turn.
- A dashboard for conversation status, replies, and schedules.
- Per-conversation heartbeats and project conversation rollover.
- Optional Home Assistant notifications and local server event delivery.
- Encrypted export and import of supported settings.
- Compact dashboard layout with an accessible queue action at intermediate heights.

See the [user guide](USER_GUIDE.md) for controls, scheduling behavior, and backup
coverage, and the [README](README.md#before-you-start) for beta limitations.
