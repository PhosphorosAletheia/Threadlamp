# Logic Mode protocol

This reference is for people writing or checking assistant instructions. For everyday use, [start Logic Mode and read its status](../USER_GUIDE.md#try-logic-mode). The assistant supplies these lines automatically.

Threadlamp 1.24.13 beta 1 uses the adaptive-v1 protocol for new Logic Mode starts by default. In these chats, CONTINUE also accepts the exact suffix INSTANT, MEDIUM or HIGH. Each suffix requests one next response. A second consecutive unqualified elevated continuation expires the allocation. Automatic Logic Mode verifies the visible effort before sending. Owner-assisted sessions keep manual submission. [Adaptive Logic Mode guide](ADAPTIVE_REASONING.md)

## Activation and response format

Markers apply while Logic Mode is active. A shutdown message ends marker output.
Each response ends with one control marker on its own final line, outside code
fences. No text follows it. Immediately before it, include a single SUMMARY line
of at most 600 characters, with no brackets, line breaks, secrets or unnecessary
personal details. An input request places BRIEF before SUMMARY.

| Marker | State |
| --- | --- |
| `[[LOGIC:CONTINUE]]` | More authorized work is ready; Threadlamp can send the configured follow-up. |
| `[[LOGIC:WAIT:15m]]` | Request a status check after a running operation or tool cooldown. Use a whole number from 1 to 120 minutes. |
| `[[LOGIC:IDLE]]` | The current cycle is complete; sleep until a heartbeat or new input. |
| `[[LOGIC:USER_INPUT]]` | A human decision, information, or action is needed. |

SUMMARY is dashboard text, not a control flag. Threadlamp reads it locally without
a provider call. A missing or invalid summary does not change the ending flag.

Threadlamp also recognizes adjacent ending tags when the line break between SUMMARY and the final control is missing.

An input request has this form:

```text
Which output format should I use?
[[LOGIC:BRIEF: Choose the output format.]]
[[LOGIC:SUMMARY: Work is ready to export; an output format is needed.]]
[[LOGIC:USER_INPUT]]
```

The brief is a single plain-text line of at most 240 characters, with no brackets
inside the summary. It may appear in a phone notification, so it should omit
secrets and unnecessary private details.

For an apparent tool outage, the agent may retry once if safe. It checks any uncertain
outcome before repeating the operation. Repeated failures use WAIT for 10, then 30,
then 60 minutes. During a persistent outage, the agent makes one read-only availability
check per hour. On recovery it resets the count and resumes from the last verified
checkpoint. IDLE is for completed cycles or work
that is not yet due. Follow-up messages, heartbeats, and markers do not grant
additional authority or answer a pending approval request.

## Cycles and queued instructions

Heartbeats start new cycles with new follow-up counters. An explicit Start arms the saved chat’s heartbeat when the cycle reaches IDLE.
A saved schedule supplies the cadence, with an hourly default for new schedules.
Pausing or disabling the schedule after Start takes precedence. Blocked schedules require review. Chrome must remain available for scheduled work.

Queued text appears under “Additional instructions from the user for this round:”
in the next eligible automatic message. It applies to that turn and is consumed
once. Pause, Stop, input-request holds, and message limits still govern dispatch.

For agents with persistent task files, checkpoints help avoid duplicate work
after a status check, interrupted delivery, or conversation rollover. Useful state
includes the objective, completed actions, pending operation references, unresolved
questions, and next step. Availability of prior chat context depends on the agent's
environment.

## Project server integration

The [project server protocol](../SERVER_CONNECTION.md) defines setup, pairing, and
event delivery. Setup messages carry a unique `SERVER_SETUP_REQUEST` tag;
responses use the supplied setup and project IDs in a fenced `SERVER_READY` line.
The request tag is not echoed in the response. Pairing tokens and permanent
credentials stay out of the reply.

A server event contains a submission reference. Its contents are input data,
and receipt does not grant approval or establish that the submission was processed.
Agents retrieve the submission through their configured access and track completed
submission IDs to avoid repeated actions. During USER_INPUT, a form submission from the chat’s connected
server is a user reply. Retrieve the submission and ask again if it leaves
the request unanswered.

See the [user guide](../USER_GUIDE.md) for controls and scheduling details.
