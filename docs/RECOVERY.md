# Recover an interrupted chat

[Back to troubleshooting](../USER_GUIDE.md#fix-a-problem) · [Connection errors](#connection-error-recovery) · [Queue conflicts](#queue-conflicts) · [Project handoffs](#conversation-rollover) · [Older installations](#extension-updates)

Start with the chat’s last user message. If it matches the message you intended, leave it in place and check the response. If the result is unclear, keep the run paused. Restarting can submit another message.

## Connection error recovery

During an active Logic run, Threadlamp keeps a temporary record of the conversation and last send. The exact page alert determines the next action. Quoting an error in a reply does not trigger recovery.

| Alert | What to expect |
| --- | --- |
| **Message delivery timed out. Please try again.** in a loaded chat | Once the previous user message has appeared, Threadlamp can send a new continuation with the next queued instruction. This counts toward the limit. It never clicks Retry or repeats the interrupted prompt. Drafts, navigation, Stop and other errors can prevent it. |
| **Error in message stream** with Retry | Threadlamp waits 30 seconds before one initial reload. A repeated stream error can pause the run. |
| **Could not load this ChatGPT conversation** on an empty page | Recovery starts after 20 seconds. A blank, partially loaded or still failing page can reload every 20 seconds without an attempt cap. Use **Stop recovery** in the banner or **Stop** in the dashboard to cancel without a shutdown prompt. |

If the page loads while Threadlamp waits, it checks the chat before reloading again. A draft or queued instruction can block a reload to protect your work. Once the page loads, Threadlamp checks the URL and the identity and text of the last submitted message. A mismatch after a minute of verification pauses the run.

A verified recovery restores the count and settings, then watches an answer in progress or follows the completed response. Reloading consumes no follow-up. A manual page refresh can leave a recent checkpoint paused for review. An inactive checkpoint expires after ten minutes. Active recovery keeps its checkpoint for the browser session until it finishes or is cancelled.

## Queue conflicts

If another tab or a storage error prevents sending, save drafts and check which tab owns the conversation. Keep one active tab for that chat. After inspecting the latest delivery, reload the correct saved chat if needed and review its queue before resuming.

During a handoff, remaining entries move to the verified destination. Before the destination has its own saved address, the queue belongs to that tab. Closing the browser at that point can leave entries retained but unavailable to a different unsaved tab. Inspect the destination before attempting another handoff.

## Conversation rollover

If the original chat stopped at its length limit, first check that no continuation was sent. With the limit notice still visible and no draft in the original chat, open the extension popup, check **Continue in a new chat in the same project at the conversation limit**, review the message limit and choose **Resume** once. This starts a new message count and attempts the verified project handoff.

If the new chat shows the right project name but still contains the previous follow-up, leave it unsent. Threadlamp can follow a verified project link or, when the project controls agree and no link is available, open the project page using the original chat’s saved project ID. It never sends from the unidentified start page. If the handoff already stopped, check for delivery and use the original conversation’s **Resume** steps above.

1. Check which project and conversation are open. A supported length notice can start a new chat in the same project. A project name alone cannot verify a destination. Threadlamp needs the project identifier and a fresh chat.
2. Leave the new message box alone. The handoff can clear restored text and rebuild the continuation from the source chat and its queue. A changed prompt, expired handoff or unverifiable project can stop the send. Read the banner for the failed check.
3. Check for the continuation in the new chat. A long prompt can be collapsed behind **Show more**. A late conversation address is acceptable if the delivered message and project match. A missing or mismatched message needs review.
4. If the continuation arrived, read the first response and check for missing context. Verify the queue, schedule and project connection separately. The schedule stays with the source until the destination send is observed.
5. If an older installation reported **Untrusted rollover request** after delivery, preserve drafts and update first. Inspect the saved destination and choose **Resume** there if needed. Never start the same handoff again after confirming delivery.

## Extension updates

For the current installation procedure, see [Update, backups and removal](../USER_GUIDE.md#update-backups-and-removal).

Keep an unpacked extension at the same path and reload its existing entry to
preserve its identity. From version 1.17.0 onward, reloading or updating the
extension automatically reattaches controls to loaded ChatGPT tabs without
refreshing those pages. The conversation can keep generating, and existing
drafts and saved queues remain in place.

From version 1.19.0, active Logic runs resume automatically after an
extension reload when Threadlamp can verify the same browser document, saved
conversation and last submitted message. It monitors a response still running,
or processes the completed Logic flag without resending the startup prompt.
Follow-up settings, message counts and remaining WAIT deadlines are preserved. If an update lands during a Continue or Status countdown, Threadlamp can verify the saved turn and start a fresh countdown. A background tab may take longer to resume while Chrome throttles its timers.
An agent waiting for your reply continues waiting; a sleeping agent keeps its
heartbeat schedule. Saved queued messages stay in order.

Deliberately paused or stopped agents remain paused or stopped. A draft, page
error, changed conversation, missing checkpoint or interrupted send that cannot
be confirmed leaves the agent paused for review. Inspect the chat, then use
**Resume** in the popup or **Resume after reload** in the dashboard. These actions
do not resend the startup prompt. Automatic update recovery applies to Logic
Mode in the same loaded page, not browser restarts, page refreshes or Loop mode.

If an extension reload interrupts local-server setup or recovery, wait for the
agent's response to finish and inspect it, then choose **Recover connection**.
This restarts recovery of the existing integration without first starting Logic
Mode. A draft, active response, unresolved error or ordinary manual pause still
blocks recovery. Healthy controllers stay attached if a status-check reply is
lost or delayed.

**Upgrading from before 1.19.0:** earlier versions did not save update checkpoints.
Reload the extension and resume the agents once. Subsequent extension reloads
can recover their verified runs automatically. Restart the LAN helper to retain
the new recovery event categories in its private diagnostic reports.

**First upgrade from 1.16.4 or earlier:** refresh each designated chat once when
safe to install the new shutdown mechanism. Later extension reloads can use
reattachment. Loading tabs must finish loading; discarded tabs must be opened.
The popup can retry attachment without refreshing the page. If a tab cannot be
attached safely, it explains that a manual refresh is needed. Do not run old and
beta copies of the extension together.
