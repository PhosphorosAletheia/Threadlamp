# Adaptive Logic Mode

[Try Logic Mode](../USER_GUIDE.md#try-logic-mode) · [Automatic controls](#automatic-logic-mode) · [Manual confirmation](#owner-assisted-sessions) · [Recovery](#recovery-handoff-and-rollback)

Use automatic mode if you want Threadlamp to check and change the visible effort setting before a send. Choose an owner-assisted session only if you want to verify each selection and submit each message yourself.

## Automatic Logic Mode

Choose **Start logic** in the popup or **Start Logic Mode** on the dashboard. Threadlamp prepares automatic reasoning for that conversation and includes the permitted effort tags in its first message. **Resume Logic Mode** reads the current response without sending the startup instructions again. The local **Reasoning** panel lets you restrict available levels or switch to owner-assisted controls.

To restrict the available levels, open the local dashboard, select a chat and expand **Reasoning → Profile settings and usage observations**. Review **Permit Medium**, **Permit High** and **Resource policy**. Select **Save profile settings**. These profile choices can affect other managed chats. Verify the selected chat’s level and last automatic send in **Reasoning**.

A new cycle starts at Instant. When the composer already shows **6.2 Instant**, Threadlamp verifies that label again immediately before sending. When a completed response ends with `[[LOGIC:CONTINUE:MEDIUM]]` or `[[LOGIC:CONTINUE:HIGH]]`, Threadlamp opens that chat’s visible picker, selects the requested level and sends the configured follow-up, including the next queued instruction. The slider must settle on the matching numbered level and the closed control must show that level at Send. If the picker is above High, ambiguous or unresponsive, inspect the banner and resume after resolving it. An explicit pause or a request for user input still holds the chat. Use the regular dashboard or popup controls to operate the run.

If another chat is using the effort picker, the banner shows that Logic Mode is waiting. The pending send continues automatically when the picker is free.

Each conversation is enrolled separately. To switch an existing assisted session, first reconcile any prepared message. Stop the assisted session at a reviewed boundary, then enable automatic reasoning for that chat. To return to ordinary Logic Mode, stop the automatic run and choose **Turn off automatic reasoning for this chat**.

## Owner-assisted sessions

1. Choose a conversation in the **local extension dashboard**. Open **Reasoning → Profile settings and usage observations**. Enable **Allow per-chat adaptive enrollment** and click **Save profile settings**. Start or Upgrade applies to the selected conversation. Other agents continue their automatic follow-ups and scheduled heartbeats. The separate all-chat resource holds apply across the profile.
2. Choose **Start in Instant** for a new assignment, or **Upgrade current task in Instant** at a reviewed boundary of an existing assignment. Resolve existing input, delivery or recovery holds first. Review the current chat and select Instant in ChatGPT.
3. Choose the mode you actually see in the dashboard’s observed-mode field, check the confirmation box, and select **Confirm mode and prepare message**. Copy the prepared message into the selected chat. Check the mode and destination immediately before you submit it yourself. Use **I verified delivery** once the message appears in that conversation.
4. Once the response finishes, paste its final control lines, including SUMMARY and any BRIEF, into **Completed assistant response**. Verify the chat and select **Read completed control**. The panel shows the requested mode, your last observation and any hold. A request for the same level needs a fresh confirmation of the visible setting. You can leave the picker as it is.
5. If the mode is unknown, unavailable, or above High, record the observation or decline the request. Keep the conversation held until the permitted setting can be confirmed. Use **Pause adaptive work** to suspend the pending decision.

One prepared submission can be outstanding across the profile. This prevents two tabs from relying on an assumption about whether the provider shares its picker state. The owner controls the final click in ChatGPT. A change after preparation requires you to verify the text was never sent, reconcile it, and prepare again.

## Response markers

This table describes the owner-assisted workflow. In automatic mode the extension reads the ending and handles the next eligible send. See the [automatic controls](../USER_GUIDE.md#try-logic-mode) for what to expect.

| Final line | Next step |
| --- | --- |
| `[[LOGIC:CONTINUE]]` | In Instant, prepare the normal follow-up. While elevated, allow one reminder turn. A second consecutive omission requires Instant. |
| `[[LOGIC:CONTINUE:INSTANT]]` | Request Instant for the next response. |
| `[[LOGIC:CONTINUE:MEDIUM]]` | Request or renew Medium for one response. |
| `[[LOGIC:CONTINUE:HIGH]]` | Request or renew High for one response. |
| `[[LOGIC:WAIT:15m]]` | Wait for an existing operation or a tool cooldown. A whole number from 1 to 120 sets the earliest status check. A due check follows the same omission policy. |
| `[[LOGIC:USER_INPUT]]` | Hold until the owner answers in the chat and confirms **I supplied the requested input**. |
| `[[LOGIC:IDLE]]` | End the cycle. A due, enabled heartbeat stages a fresh Instant cycle. IDLE creates an hourly schedule for a saved chat that has none. Existing paused and disabled schedules keep their settings. |

End the completed reply with one exact control on its own line. Put a single `[[LOGIC:SUMMARY: …]]` line of up to 600 characters immediately before it. Give an operational reason for an effort change. For USER_INPUT, place a `[[LOGIC:BRIEF: …]]` line of up to 240 characters before SUMMARY. An invalid or absent summary leaves the control actionable. Multiple operative controls, trailing prose or an unsupported suffix hold the request for review.

Use **Instant** for routine work with a clear way to verify the result. Use **Medium** when the next step requires a choice, such as designing a test to distinguish two causes. Use **High** when evidence conflicts or a focused test leaves several interacting causes unresolved. An agent can request any permitted level directly.

For example, if a test fails twice with the same result, a third identical run adds little. In Medium, the agent might compare the two environments. If their configuration agrees but the results still conflict, High may help isolate the interaction. Keep High while applying and verifying the fix, even if running the test itself is easy.

```text
[[LOGIC:SUMMARY: The two test environments used different configuration files. I corrected the fixture and need to verify it in both environments.]]
[[LOGIC:CONTINUE:HIGH]]
```

A normal follow-up carries the configured message, the confirmed effort, and a reminder to do the work and check the result. Medium and High confirmations show the exact renewal tag. Lower effort once the current outcome is verified and only routine work remains. The agent chooses its ending according to the work. A reminder or expiry adds one sentence when applicable. Any queued instruction follows the effort note. A mode observation consumes no follow-up. The dashboard commits the count and removes the reserved queue head when you verify delivery.

## Recovery, handoff and rollback

If the dashboard closes, the extension reloads or submission is interrupted, check the intended chat’s last user message and draft. Select **I verified delivery** if it was submitted or **I verified it was never sent** if you can establish that. If the outcome is ambiguous, leave it held. Threadlamp preserves the queue reservation and remembers the last confirmed mode. A reload does not redisplay an outstanding prepared message.

To continue in a replacement chat, open the destination in the same project. Under **Continue in a new chat**, select the source and transfer its checkpoint and queue. Confirm Instant there. If the project landing page acquires a saved conversation URL after you submit, use **Bind landing-page submission to this saved chat** in the same tab before confirming delivery. Check the project, source and destination yourself. Only the last reported checkpoint and source reference carry task context, so ask for missing work history if necessary.

Before a pilot, export your existing settings from extension Options and make a backup of the closed pilot browser profile. **Download encrypted recovery copy** in the Reasoning profile settings preserves the adaptive ledger, queue reservations and heartbeat schedules for local recovery review. Protect the passphrase and file. The encrypted snapshot uses the same 256 KiB plaintext limit as settings backups. A full closed-profile backup covers larger stores. The settings importer is for settings only.

For rollback, suspend managed work, pause the schedules and reconcile any outstanding submission. Record the last verified task and mode. Disable the feature while its holds are still available. An enrolled chat stays fenced against legacy sends in this version. For a software downgrade, close the pilot browser and restore its pre-pilot profile with the matching prior release. Preserve the candidate recovery copy for reviewing subsequent work. Starting an older version against a live pilot profile would lose the new hold checks. Never replay a potentially delivered message during rollback.

## Status and usage

An automatic agent’s card shows the current picker level when readable. In **Reasoning**, the overview counts an automatic session as Unknown when its picker is unavailable. The detail view keeps the last automatic send’s verified level and time, a count for each level, and recent send history. Medium and High both count toward the elevated streak. An Instant send resets it. Counts start with sends observed in 1.24.4 and carry over during an automatic same-project handoff.

For owner-assisted sessions the panel shows the requested next level, the last owner-confirmed selection and its observation time. Backend effort is unknown. Elevated streak and total count owner-acknowledged messages prepared for Medium or High. The selection timestamp includes idle time. Counters and history describe local activity. They do not measure cost or tokens.

You can enter a percentage from an official usage meter, its category, whether it means used or remaining, and the reset time if known. Observations older than one hour are marked stale. Without an entry the panel shows **Allowance unknown**. Choose **Provider limit reached** to hold managed work.

The automatic workflow uses the visible four- or five-position ChatGPT picker. For an effort change, the level name must agree with the settled slider position. Its confirmation describes the setting shown in that chat. [OpenAI Terms of Use](https://openai.com/policies/terms-of-use/) · [OpenAI API reasoning guide](https://developers.openai.com/api/docs/guides/reasoning/)
