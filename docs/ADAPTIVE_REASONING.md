# Adaptive Logic Mode

The **Reasoning** tab in Threadlamp 1.22.1 beta 1 lets you review the effort requested for the next response, select that effort in ChatGPT, and prepare one continuation. Existing profiles start with the feature off. A new adaptive conversation, a replacement conversation and a fresh heartbeat each begin in Instant. High is the ceiling. The assistant requests a level according to the work ahead. Threadlamp applies the renewal rules and your holds.

## Run one conversation

1. Choose a conversation in the **local extension dashboard**. Open **Reasoning → Profile settings and usage observations**. Enable **Allow per-chat adaptive enrollment**. Start or Upgrade applies to the selected conversation. Other agents continue their automatic follow-ups and scheduled heartbeats. The separate all-chat resource holds apply across the profile.
2. Choose **Start in Instant** for a new assignment, or **Upgrade current task in Instant** at a reviewed boundary of an existing assignment. Resolve existing input, delivery or recovery holds first. Review the current chat and select Instant in ChatGPT.
3. Choose the mode you actually see in the dashboard’s observed-mode field, check the confirmation box, and select **Confirm mode and prepare message**. Copy the prepared message into the selected chat. Check the mode and destination immediately before you submit it yourself. Use **I verified delivery** once the message appears in that conversation.
4. Once the response finishes, paste its final control lines, including SUMMARY and any BRIEF, into **Completed assistant response**. Verify the chat and select **Read completed control**. The panel shows the requested mode, your last observation and any hold. A request for the same level needs a fresh confirmation of the visible setting. You can leave the picker as it is.
5. If the mode is unknown, unavailable, or above High, record the observation or decline the request. Keep the conversation held until the permitted setting can be confirmed. Use **Pause adaptive work** to suspend the pending decision.

One prepared submission can be outstanding across the profile. This prevents two tabs from relying on an assumption about whether the provider shares its picker state. The owner controls the final click in ChatGPT. A change after preparation requires you to verify the text was never sent, reconcile it, and prepare again.

## Response markers

| Final line | Next step |
| --- | --- |
| `[[LOGIC:CONTINUE]]` | In Instant, prepare the normal follow-up. While elevated, allow one reminder turn. A second consecutive omission requires Instant. |
| `[[LOGIC:CONTINUE:INSTANT]]` | Request Instant for the next response. |
| `[[LOGIC:CONTINUE:MEDIUM]]` | Request or renew Medium for one response. |
| `[[LOGIC:CONTINUE:HIGH]]` | Request or renew High for one response. |
| `[[LOGIC:WAIT:15m]]` | Wait for an existing operation. A whole number from 1 to 120 sets the earliest status check. A due check follows the same omission policy. |
| `[[LOGIC:USER_INPUT]]` | Hold until the owner answers in the chat and confirms **I supplied the requested input**. |
| `[[LOGIC:IDLE]]` | End the cycle. A due, enabled heartbeat stages a fresh Instant cycle. IDLE creates an hourly schedule for a saved chat that has none. Existing paused and disabled schedules keep their settings. |

End the completed reply with one exact control on its own line. Put a single `[[LOGIC:SUMMARY: …]]` line of up to 600 characters immediately before it. Give an operational reason for an effort change. For USER_INPUT, place a `[[LOGIC:BRIEF: …]]` line of up to 240 characters before SUMMARY. An invalid or absent summary leaves the control actionable. Multiple operative controls, trailing prose or an unsupported suffix hold the request for review.

For example, after diagnosing conflicting test results in High, the assistant can request routine verification in Instant.

```text
[[LOGIC:SUMMARY: The two test environments used different configuration files. Rerun the corrected fixture in Instant.]]
[[LOGIC:CONTINUE:INSTANT]]
```

The reminder, expiry notice and next queued instruction travel in the same ordinary follow-up. A mode observation consumes no follow-up. The dashboard commits the count and removes the reserved queue head when you verify delivery.

## Recovery, handoff and rollback

If the dashboard closes, the extension reloads or submission is interrupted, check the intended chat’s last user message and draft. Select **I verified delivery** if it was submitted or **I verified it was never sent** if you can establish that. If the outcome is ambiguous, leave it held. Threadlamp preserves the queue reservation and remembers the last confirmed mode. A reload does not redisplay an outstanding prepared message.

To continue in a replacement chat, open the destination in the same project. Under **Continue in a new chat**, select the source and transfer its checkpoint and queue. Confirm Instant there. If the project landing page acquires a saved conversation URL after you submit, use **Bind landing-page submission to this saved chat** in the same tab before confirming delivery. Check the project, source and destination yourself. Only the last reported checkpoint and source reference carry task context, so ask for missing work history if necessary.

Before a pilot, export your existing settings from extension Options and make a backup of the closed pilot browser profile. **Download encrypted recovery copy** in the Reasoning profile settings preserves the adaptive ledger, queue reservations and heartbeat schedules for local recovery review. Protect the passphrase and file. The encrypted snapshot uses the same 256 KiB plaintext limit as settings backups. A full closed-profile backup covers larger stores. The settings importer is for settings only.

For rollback, suspend managed work, pause the schedules and reconcile any outstanding submission. Record the last verified task and mode. Disable the feature while its holds are still available. An enrolled chat stays fenced against legacy sends in this version. For a software downgrade, close the pilot browser and restore its pre-pilot profile with the matching prior release. Preserve the candidate recovery copy for reviewing subsequent work. Starting an older version against a live pilot profile would lose the new hold checks. Never replay a potentially delivered message during rollback.

## Status and usage

The panel shows the requested next level, the last owner-confirmed selection and its observation time. Backend effort is unknown. Elevated streak and total count owner-acknowledged messages prepared for Medium or High. The selection timestamp includes idle time. Counters and history describe local activity. They do not measure cost or tokens.

You can enter a percentage from an official usage meter, its category, whether it means used or remaining, and the reset time if known. Observations older than one hour are marked stale. Without an entry the panel shows **Allowance unknown**. Choose **Provider limit reached** to hold managed work.

This release provides the owner-assisted workflow. Automatic extraction and picker control for the adaptive workflow require a documented, authorized integration. The API reasoning guide describes API requests. [OpenAI Terms of Use](https://openai.com/policies/terms-of-use/) · [OpenAI API reasoning guide](https://developers.openai.com/api/docs/guides/reasoning/)
