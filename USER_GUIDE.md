# Threadlamp user guide

New to Threadlamp? [Install it and send one follow-up](README.md#install-threadlamp). You’ll need desktop Chrome, a signed-in ChatGPT tab and a conversation you can use for practice.

**Need to stop a send?** Click **Stop** on a simple loop’s countdown. In a running Logic Mode chat, **Pause** holds the run while you review it. [End the run and check its schedule](#pause-resume-or-stop) or [check a missing or uncertain message](#fix-a-problem).

| Start here | Then try | Look after your setup |
| --- | --- | --- |
| [Find the controls](#find-your-way-around) | [Queue instructions](#queue-instructions) | [Optional services](#optional-services) |
| [Choose how to send](#choose-how-to-send) | [Answer a question](#answer-a-question) | [Update or back up](#update-backups-and-removal) |
| [Try Logic Mode](#try-logic-mode) | [Schedule check-ins](#schedule-check-ins) | [Fix a problem](#fix-a-problem) |
| [Pause, resume or stop](#pause-resume-or-stop) | [Monitor several chats](#monitor-several-chats) | [Collect a private report](#diagnostics-and-error-reports) |

## Find your way around

A **saved chat** has its own conversation address after you send a message. Wait until the conversation has loaded and the address has settled. Use one active tab per conversation. Keep that tab open while Threadlamp is working.

- **Popup** — Select the chat tab, then click Threadlamp in Chrome’s Extensions menu. The controls apply to that tab. You can close the popup while a run continues.
- **In the chat** — Look beside the message box for **Continue** and **Status**. A banner shows progress during a run. It can also show a countdown, a request for your input or the reason a run stopped.
- **Dashboard** — In the popup, click **Open agent dashboard**. An **agent** is a chat Threadlamp tracks in this Chrome profile. Select one on the left. Check the chat title under the project name, expand **Chat link** or choose **Open chat** before acting. Two chats in one project have separate controls.
- **Settings** — Dashboard **Settings** contains sound and diagnostics. Choose **Open settings & backup** there or **Open settings in tab** in the popup for draft rewriting, phone notifications, LAN access and backups.

![Example dashboard with Community garden selected. Its status, Pause and Stop appear above the Prompt queue, Reply, Run setup, Heartbeat and Server tabs.](docs/images/dashboard.png)

### Match the popup to the dashboard

| Task | Popup | Dashboard with a chat selected |
| --- | --- | --- |
| Set the text and limit | **Message to send**, **Number of messages** | **Run setup → Automatic follow-up message**, **Message limit** |
| Repeat that text | **Start loop** | **Run setup → Start simple loop** |
| Send Logic Mode instructions | **Start logic** | **Start Logic Mode** |
| Pick up a stopped Logic run | **Resume** under Logic mode | **Run setup → Resume after reload** or **Resume Logic Mode** beside status |
| End a run | **Stop** for a loop, **Stop logic** for Logic Mode | **Stop** beside status |
| Set a schedule | **Heartbeat for this chat** | **Heartbeat** |

Controls change with the chat’s state. If a button is unavailable, read the status above the tabs and check for a draft, a running answer or a disconnected chat.

## Choose how to send

| What you want | What to do | When it ends |
| --- | --- | --- |
| One progress check | With the run stopped and message box empty, click **Status** beside the chat input. **Continue** asks for another step. | The in-chat button sends once when ready. |
| The same request after each answer | Set a message and a count, then **Start loop**. | The loop stops at the count or when you click **Stop**. |
| Different instructions on later turns | [Add to a Logic Mode queue](#queue-instructions). | Each eligible automatic message takes one entry. Adding text starts no run. |
| A chat that can wait or ask a question | [Start Logic Mode](#try-logic-mode) with an assignment already in the chat. | It can pause for input, reach its limit or finish a cycle and sleep until a check-in. |

You can also open **Run setup → One-time messages** in the dashboard and choose **Send Continue** or **Send Status**. These dashboard buttons use a countdown.

### Repeat a message twice

In the garden chat from the tutorial, open the popup. Enter **Suggest one more name without repeating earlier suggestions.** Set the number to **2** and choose **Start loop**. When the message box is empty and ChatGPT is ready, the first countdown begins. After the first send, Threadlamp waits for the answer to finish before the next one. Check for two new user messages and **2 / 2**.

A simple loop repeats exactly what you entered. It does not read Logic Mode instructions or consume the Logic Mode queue. Set a small limit. Each message uses your regular ChatGPT allowance.

Automatic sends and dashboard sends can show a fresh 15–60 second countdown. Typing in the chat’s own message box during the countdown cancels that pending send. A draft already in the box can leave a run waiting. **Stop or pause before clearing a draft** if you want to prevent the run from proceeding.

## Try Logic Mode

Use this when the next step depends on the answer. Threadlamp sends a startup message asking the assistant to indicate what should happen after each response. The assistant supplies the control lines you may see at the end. You can use the dashboard without typing those lines yourself.

**Before you start**, check whether you want future messages. A **cycle** is one stretch of work. A **heartbeat** is a scheduled message that starts another cycle. When the assistant ends its first cycle with **IDLE**, a saved chat without a schedule can get an hourly check-in. Starting again can reuse a previously paused or disabled schedule. To avoid future messages, [stop the run and verify the schedule](#pause-resume-or-stop) after the example. For a fixed number of sends with no new schedule, choose a simple loop.

1. In a saved practice chat, send the following message yourself and wait for the response.

    > Help me make a sign for our community garden. For now, just acknowledge the task. When I start Logic Mode, ask me to choose a friendly or formal tone. Wait for my answer, then write one short sign and finish. Keep all work in this chat.

2. Open Threadlamp. Set **Message to send** to **Continue with the garden sign.** and **Number of messages** to **2**. This is the follow-up text. The startup message uses its own instructions.
3. For this exercise, uncheck **Continue in a new chat in the same project at the conversation limit**. Check the saved chat and any existing queue before starting. A queued instruction can travel with startup.
4. Select **Start logic** once. Watch the banner. Threadlamp starts at Instant and checks ChatGPT’s visible thinking setting before sending. If it cannot verify the setting, [inspect the banner](#fix-a-problem).
5. Read the reply. If the chat asks for a tone, [answer it](#answer-a-question). If it finishes immediately, read the result and check for a heartbeat. Responses vary. Avoid starting a second run to force a particular outcome.

| What you see | What happens next | What you can do |
| --- | --- | --- |
| CONTINUE | The next eligible follow-up counts toward the limit. | Watch the countdown or pause to review. |
| WAIT or External wait | A timed wait of 1–120 minutes precedes a Status check. That check counts too. | Read the due time. Let it wait or pause. |
| USER_INPUT or Needs input | Automatic follow-ups and scheduled wakeups wait for an answer. | Read the question in full and reply. |
| IDLE, Sleeping or Logic idle | This cycle has ended. An enabled heartbeat can start a new one. | Check the next time. Stop if you are finished. |
| Error or missing control | The chat may need inspection. | Read the latest answer and the banner before resuming. |

Startup, shutdown and manual messages are additional to the follow-up count. A new heartbeat cycle gets a fresh count. A limit of two cannot cap future cycles, tokens or total account usage.

### Answer a question

1. Select the agent showing **Needs input**. Choose **Open chat** and read the full request. A brief notification can omit details.
2. Reply in ChatGPT, or return to **Reply → Your reply** and enter **Use a friendly tone.** Click **Send reply** once when it becomes available. It may be disabled briefly while the banner says **Sending alerts…**. Use one route. **Send configured approval** sends the displayed approval text and can authorize work.
3. Check for the new user message and subsequent response. When the chat reaches IDLE, check its next scheduled time. For this practice run, choose **Stop logic** if still active and verify the heartbeat is disabled.

To hear when a chat needs you, select **Sound when user input is needed** in the popup and choose **Test sound**.

Adding to a queue or dismissing an event leaves the question unanswered. A configured phone reply or a submission to this chat’s connected project server can also supply input. The latter sends a reference so the assistant can retrieve the answer. Review consequential actions yourself.

## Pause, resume or stop

| Situation | Action | What to check |
| --- | --- | --- |
| You need time to review | Click **Pause** in the Logic Mode banner or next to the dashboard status. | Look for a paused status. To continue, use **Resume** on the banner or **Resume Logic Mode** beside status. |
| You want to end a simple loop | Click **Stop**. | The counter stops advancing. An answer already being generated can finish. |
| You want to end Logic Mode | In the popup choose **Stop logic**. | An active run may wait for a free message box and send a shutdown instruction. A sleeping chat stops silently. Check **Heartbeat for this chat** for **Disabled**. |
| You want to keep the run but prevent later wakeups | After Start, use **Heartbeat → Pause schedule** or **Disable** on the dashboard when a schedule exists. | Check that there is no next wakeup. This does not end the current cycle. |
| You want to pick up an interrupted run | Inspect the latest user message and answer. Use **Resume** under Logic mode in the popup. | Resume follows the existing response without repeating startup. A pending continuation can send. A stopped run ending in IDLE can start a new cycle immediately. |

**Start next cycle** in the idle banner and **Next cycle** in the dashboard deliberately send a follow-up. A paused or disabled schedule keeps its setting for this action. **Run heartbeat now** instead uses an enabled schedule’s prompt.

Stopping preserves saved queue entries. Review them before restarting. If you type during a Logic continuation or Status countdown, the pending send is cancelled and the queue stays intact. Send your own message when ready. Threadlamp reads the next answer. If you interrupted startup, check that it never arrived before starting again.

## Queue instructions

Use a saved Logic Mode chat when you want to guide later turns without interrupting the current answer. Open **Prompt queue** in the dashboard or **Show prompt** in the in-chat banner when available.

1. In **New message**, enter **Compare the two names for readability on a sign.** Click **Add to queue**.
2. Enter **Give the winning name a five-word tagline.** Click **Add to queue** again.
3. Check for two numbered entries. The first shows **Next**. On the next eligible automatic send, look for the first instruction appended to the user message. The second remains until another eligible send occurs.
4. To discard an entry, click **Remove** beside it. Use **Clear queue** to discard all pending entries. An entry being prepared cannot be removed. If delivery is unconfirmed, [inspect the chat first](#fix-a-problem).

A chat can finish before using both entries. The queue cannot override a pause, answer a question or extend the message limit. Only entries you added are saved. Reopening the same saved chat in this Chrome profile restores pending entries without starting a run.

Each chat holds up to 100 entries, 8,000 characters each and 80,000 characters combined. The profile limit is two million characters. Remove unneeded entries if storage fills.

### Send instructions to several queues

**Check the audience first.** Search and filters can hide connected recipients. **Message all agents** takes the list of connected agents when you open it. Close it and use individual queues if only some should receive your message.

Enter the instruction and select **Queue for all agents**. Review each result. Duplicate tabs, unavailable chats and full queues can prevent an addition. Inspect uncertain results individually before retrying. A broadcast leaves stopped and paused chats in their current state. Reopen the dialog to review the previous results or choose **New message**.

## Schedule check-ins

Use a heartbeat when the chat has a recurring job. Leave Chrome and the saved chat tab available. A sleeping computer cannot wake for a check-in. Alarms may run late, and an active cycle skips overlapping wakeups.

### Example — weekdays at 9 a.m.

1. Select the intended chat and open **Heartbeat** in the dashboard. Choose **Specific times and weekdays**. Enter **09:00** and check Monday through Friday only. For two visits, use **09:00, 15:00**.
2. Replace **America/Chicago** with your timezone if necessary, such as **Europe/London**. Enter a specific **Heartbeat prompt**, for example **Review the garden checklist in this chat. List items due today, then finish.** Set **Follow-ups per cycle** to **1**.
3. **Save & enable heartbeat** activates the schedule. Check the saved schedule and next time in the popup under **Heartbeat for this chat**. During a run, the next time may appear only after IDLE. For a repeating interval instead, use **Every N minutes** and choose 1–10,080 minutes.
4. To send a real check-in immediately, choose **Run now** only when the chat is idle, enabled and free of drafts or errors. Look for the scheduled message in the chat.
5. To finish the exercise, select **Disable** under Heartbeat. Confirm **Disabled** and no next wakeup. If a cycle is running, stop it separately.

An input request suspends scheduled sends. Once you reply and the cycle reaches IDLE, check the next time again. If you explicitly start Logic Mode later, recheck the schedule even if you disabled it before starting.

## Monitor several chats

Choose **Open agent dashboard** and use the filters to find chats that need input or have errors. **Hide unavailable agents** changes the list only. Uncheck it to show disconnected chats again. **Refresh status** updates the dashboard view.

Read the status words as well as the color. Green includes active, waiting and sleeping chats. Yellow means input is needed, orange indicates an error, blue means paused, red means stopped and gray means unavailable. **Activity** shows up to 300 recent events. **Clear history** removes events while preserving queues, schedules and saved summaries.

### Read a summary or check reasoning

**Last output summary** shows the assistant’s short account of its work. Open the chat to verify results. Threadlamp reads summaries locally without a key. If the latest summary is missing or invalid, the prior summary may remain visible. Check its timestamp. In extension settings, **Clear saved summaries** removes the stored summaries for all chats.

The **effort level** is the thinking setting shown in ChatGPT. The agent list shows it when available. On the local dashboard, **Reasoning** shows recent verified sends and lets you restrict automatic choices. Instant suits routine steps, Medium helps with decisions and High can help with conflicting evidence. The assistant can request another level for its next reply. These counts describe activity, not cost. [See reasoning controls and the optional manual workflow](docs/ADAPTIVE_REASONING.md).

### Continue in a new project chat

In **Run setup**, enable **Continue in a new project chat at the conversation limit** before starting Logic Mode if you want Threadlamp to open a replacement chat when a supported length notice appears.

**Keep the new message box untouched.** Once the new destination and project are verified, Threadlamp can clear text restored in that box and prepare the continuation. It stops if it cannot verify the project. A matching project name alone is insufficient.

After the continuation appears, check the project, the first answer, remaining queue, schedule and any server connection. Ask for missing context if needed. A handoff carries a reference to the original chat and cannot guarantee that the assistant knows the full history or restore usage allowance. [Review an interrupted handoff](docs/RECOVERY.md#conversation-rollover).

## Optional services

All of these are optional. Start with a disposable example. Enter credentials only in the designated local settings or pairing screen. [Check what each service receives](PRIVACY.md#when-data-leaves-the-browser).

### Rewrite a dashboard draft

**Rewrite for agent** sends the selected editor’s draft and rewrite instructions to OpenRouter and a provider chosen by its free router. Remove sensitive details first. Local output summaries work independently.

1. In the popup choose **Open settings in tab → Draft rewriting & local summaries**. Select **Enable draft rewriting**, enter an OpenRouter key locally, then **Save rewrite settings**. Allow access to the OpenRouter site if prompted.
2. In a dashboard editor, type **Make the sign shorter please** and choose **Rewrite for agent**. Review the replacement. No message has been queued or sent to ChatGPT yet.
3. Select **Undo rewrite** to restore the original. Changing chats or editing the text while a request runs prevents a late result from replacing your draft. If a request fails, check the cooldown beside the button. Retry yourself after the indicated time. There is no paid fallback.
4. To disconnect, clear **Enable draft rewriting**, save, then use **Forget API key**. Revoke the key at the provider if needed.

Rewrites use the current editor’s limit of 4,000 or 8,000 characters. Threadlamp allows two simultaneous requests and waits up to 25 seconds for each. An oversized or incomplete result leaves your original text in place.

### Get Home Assistant phone notifications

You need a working Home Assistant instance and a registered mobile notification action. Notifications can include a chat link, title, question or error. Phone approvals and replies can submit real messages. Keep the browser connected.

1. In **Open settings in tab**, select **Enable phone notifications**. Enter your **Home Assistant URL** including the port if needed, with no extra path. Prefer HTTPS and a dedicated non-administrator account.
2. Copy the action name from Home Assistant **Developer tools → Actions**, for example `notify.mobile_app_your_phone`. Enter your long-lived token in the token field. Review **Approve button message** carefully.
3. Choose **Save settings**, allow the requested site access, then **Test connection**. Check **Connection status** before clicking **Send test notification**. This sends a real notification. Confirm it arrives on the intended phone.
4. Turn off notifications and save to pause them. **Forget settings** removes the local configuration. Revoke the token separately in Home Assistant.

### Use another device or connect a project

| Goal | Set up and test | Disconnect |
| --- | --- | --- |
| Control the dashboard on a phone or another computer on your private network | [Pair the LAN dashboard helper](LAN_DASHBOARD.md). Verify its certificate and sign in. Compare a chat title and status with the host before sending anything. | Sign out on the device and choose **Disable LAN access** in extension settings. |
| Deliver events from a compatible project server to one saved project chat | [Set up a project connection](SERVER_CONNECTION.md). Setup puts a one-time token in chat history. Use a disposable submission and verify the chat and server records. | Use **Disable** to suspend it. Review pending events before **Forget connection**. |

## Update, backups and removal

### Save or restore settings

1. In the popup select **Open settings in tab** and scroll to **Encrypted settings backup**.
2. Enter a passphrase of at least 12 characters twice. Choose **Download encrypted backup** and check that the JSON file was saved. Store the passphrase separately. It cannot be recovered.
3. To restore, choose the file under **Encrypted backup file**, enter its passphrase, and click **Unlock encrypted backup**. This validates the file. **Restore unlocked settings** replaces your current settings. Save a copy of those first if you need them.
4. Allow the Home Assistant origin if requested. Verify the restored defaults and test any restored connection.

The encrypted file includes Home Assistant credentials, loop defaults, rollover and sound preferences. It excludes running chats, queues, schedules, summaries, activity, server connections and inboxes, the LAN pairing token and OpenRouter key. The [Reasoning recovery copy](docs/ADAPTIVE_REASONING.md#recovery-handoff-and-rollback) is separate and cannot be imported as a settings backup.

### Update the installed copy

1. Save unsent text and check pending deliveries. Pause runs you want to keep paused. An active Logic run can resume automatically after an extension update.
2. [Download and extract the new source](README.md#install-threadlamp) in a temporary location. Replace the old extension files in the **same installed folder**. Keep `manifest.json` at the same level. If you installed a clone, update that checkout instead.
3. Open `chrome://extensions` and click **Reload** on the existing Threadlamp card. Verify the version and that only one copy is enabled. Restart the LAN helper if you also updated its files.
4. Open the dashboard. Check counts, drafts, queue entries and the next heartbeat for each chat. An active Logic run can continue when Threadlamp verifies the same loaded page, conversation and last message. Paused runs stay paused. A simple loop, a refreshed chat page and a browser restart have different recovery behavior.
5. If a run needs review, inspect the last message first. Use **Resume** to follow an existing Logic answer. [Read the recovery details for older installations](docs/RECOVERY.md#extension-updates).

### Remove Threadlamp

Stop running chats, disable schedules and export settings you want to keep. Revoke any credentials you no longer need. On `chrome://extensions`, choose **Remove** on Threadlamp and confirm. Chrome removes the extension’s local storage. ChatGPT history, phone notifications, downloaded backups and records on connected services remain until you remove them separately.

## Fix a problem

**If delivery is uncertain, check the chat before retrying.** Check the chat title, the last user message and any text still in the message box. A status summary alone cannot confirm delivery.

| What you see | What to do |
| --- | --- |
| Chrome cannot load the extension or the popup is missing | Check the [folder example](README.md#install-threadlamp), the enabled card and the Chrome profile. Open Threadlamp from the Extensions menu on a ChatGPT tab. |
| No agent appears or a control is unavailable | Open the saved chat, wait for it to load, uncheck **Hide unavailable agents** and use **Refresh status**. Check for an answer in progress, a duplicate tab, a draft or an input request. |
| Nothing was sent | Read the banner. A countdown is normal. If the message box contains a draft, pause or stop first and save your text. A queue by itself cannot send. |
| Did it send twice? | Stop further sends and compare the actual user messages. If a queued item marked unconfirmed was delivered, remove it. Only if you establish it was never sent, copy it, remove it and add it again. If unsure, leave it held. |
| Waiting for another chat’s thinking-effort selection | Let that chat finish selecting. The pending send continues automatically. For an unavailable or ambiguous picker, inspect the visible effort and [review reasoning settings](docs/ADAPTIVE_REASONING.md) before resuming. |
| Missing Logic control or the chat needs input | Read the last answer. Answer a pending question directly. If the ending is missing, inspect the work and [expected response format](docs/LOGIC_MODE_PROTOCOL.md) before deciding to start again. |
| A check-in is late | Check the timezone, next time, enabled state and whether Chrome, the computer and the chat were awake. Resolve an input request, error or draft before **Run now**. |
| A chat keeps reloading | **Stop recovery** cancels it. A blank or partially loaded page can retry indefinitely. [Compare connection errors](docs/RECOVERY.md#connection-error-recovery) before sending anything. |
| A project handoff or server setup stopped | Check the destination for a submitted continuation. Never replay it if it arrived. [Review the handoff](docs/RECOVERY.md#conversation-rollover) or [recover the connection](SERVER_CONNECTION.md#recover-a-connection). |
| ChatGPT shows a usage limit | Pause work and review the account notice. Starting a new conversation does not reset the allowance. |

## Diagnostics and error reports

1. Leave the affected chat unchanged. Note the time, browser and extension versions, what you tried and what you expected.
2. Choose **Dashboard → Settings → Diagnostics → Download report**. Keep the JSON private. A paired LAN helper may already have a [recent host report](LAN_DASHBOARD.md#automatic-diagnostic-file).
3. For a public issue, describe the steps using invented examples. Keep reports, chat links, transcripts, credentials and backups out of public issues. For sensitive details use [private reporting](SECURITY.md).

**Record local diagnostics** is on by default. Turning it off keeps existing records. **Clear diagnostics** removes saved diagnostic entries without clearing queues, schedules or activity. Delete downloaded copies separately. [See recorded fields and retention](PRIVACY.md#local-diagnostics).
