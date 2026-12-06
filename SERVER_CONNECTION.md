# Connect a project server

[User guide](USER_GUIDE.md#optional-services) · [Setup](#setup) · [Recovery](#recover-a-connection) · [Disconnect](#forget-and-run-setup-again) · [Protocol 1 for developers](#server-contract)

Threadlamp can deliver project server events to an assigned ChatGPT conversation.
This optional integration requires a compatible server on the computer running
Chrome or another computer on your LAN. A companion server is not included.

If your goal is to control Threadlamp from another device, use the [LAN dashboard](LAN_DASHBOARD.md) instead.

## Setup

**Before pairing**, confirm the assistant can configure the intended server. Setup sends real messages, including a one-time token that remains in ChatGPT history. Keep permanent credentials out of chat. For another computer, check [LAN certificate and address requirements](#lan-servers) first.

1. Open the saved ChatGPT conversation that should receive the project's events.
   Finish its current response and clear any draft.
2. In the extension popup, expand **Server connection for this project**.
   Enter `localhost` for this computer or the server's private LAN IPv4 address,
   then select **Set up connection**. Allow Chrome's permission for that host.
3. Threadlamp sends integration instructions to the agent, which configures its
   server and returns a `SERVER_READY` block.
4. Threadlamp verifies the endpoint, pairing, and transport, then sends a
   confirmation prompt. Confirmation ends with `[[LOGIC:IDLE]]`.
5. If the chat was already sleeping, its heartbeat resumes. Otherwise select
   **Start logic** or **Start next cycle** to enable event processing.

**Test the connection.** Submit one disposable form entry. Look for its submission reference in the assigned chat, then verify the server recorded the submission as processed. If only the reference arrived, inspect the server before submitting again.

To suspend delivery, select **Disable** in the connection panel. To change the host, [review pending events and forget the connection](#forget-and-run-setup-again).

The popup verifies the selected conversation and its controller after permission
is granted. If you navigate to another chat or verification fails, no setup is
requested. Reopen the popup in the intended conversation and review its status.
An existing project connection always uses recovery instead of a second setup.

Setup waits for a finished reply; pauses between tool steps do not end the wait.
It allows up to five follow-ups. The 15-minute setup lease renews while
the same chat page and attempt remain active. Abandoned attempts expire.

A draft, manual pause, active task, or request for human input can prevent setup.
The popup reports the specific blocking condition. Resolve it before retrying.
An older USER_INPUT marker does not block an explicit setup in an inactive chat;
a current Logic Mode input wait still does. **Stop** or **Disable** cancels setup
without clearing manual text. The popup displays setup errors.

## LAN servers

Use an address in `10.0.0.0/8`, `172.16.0.0/12`, or `192.168.0.0/16`.
Enter only the IP in **Server host**, without a scheme, port or path. Keep the
address stable, for example with a DHCP reservation. The agent must have tools
and access to configure that server; entering its IP does not grant access.

LAN connections require `wss://` and a certificate trusted by Chrome on the
computer running the extension. The certificate must include the selected IP
in its subject alternative names. The server may provide TLS itself or use a
TLS reverse proxy. Setup asks the agent to configure this and request human
input if access or certificate trust is missing. Plaintext LAN connections,
public IPs, hostnames and IPv6 are not supported in this version.

The popup and local dashboard request permission for the selected host. The
remote dashboard can check existing permission but cannot grant it on another
computer: for a new host, start setup in the extension popup on the Chrome
computer. The LAN dashboard helper and project server are separate connections.

Recovery keeps the selected host and any saved port. Use **Forget connection**
before changing the host. Existing localhost setups keep working unchanged.

## Forget and run setup again

Select **Forget connection** in the popup or dashboard and confirm. This closes
the connection and removes Threadlamp's saved address, pairing credential, setup
attempt, pending server events and completed-event history for that project.
The confirmation displays the pending event count. In-progress or uncertain
deliveries must be resolved first. Ordinary queued chat messages are unaffected.

Forgetting does not stop or delete the server, its files, submissions or data,
and does not delete earlier setup messages from chat history. It does not revoke
Chrome host permission, which another project may share. A fresh setup uses a
new pairing token and instructs the server to replace its old credential while
reusing the existing service and data. Until then, the old credential remains
on the server. The server must retain submissions and processed IDs; events
already acknowledged by Threadlamp may not be sent again after inbox removal.

After Forget, enter the desired host and select **Set up connection**. This runs
initial setup rather than recovery. Late replies from the forgotten attempt
cannot restore its connection.

## Recover a connection

After the current reply finishes, select **Recover connection** in the assigned
chat. Recovery reuses the existing service, port, data, and completed work. If the
agent cannot identify the original service, it requests your input.

Recovery retains saved credentials and pending/processed event IDs. Incomplete
pairing uses a fresh one-time token. Each attempt has a new setup ID; an existing
saved endpoint must remain the same. Recovery is also available when extension
settings have been lost, but it cannot restore lost inbox or processed-event
history. The server must keep its own submission records.

Resolve uncertain event deliveries before recovery. A live setup attempt prevents
a competing attempt, and failed setup messages are not replayed automatically.

## Assignment and persistence

A connection uses the stable `g-p-<32 hex digits>` project identifier and the exact
receiving conversation URL. Project names are labels. Different projects can use
different ports; other chats in the same project do not automatically receive events.

**Assign this chat** moves the binding to the selected saved conversation.
Conversation rollover transfers the binding and pending inbox after Threadlamp
confirms its continuation prompt in the new chat. Unverified rollover blocks
delivery; the server endpoint stays unchanged.

Bindings and events are stored locally in `logicServerLinks`. Completed connections
reconnect after browser or worker restarts using their saved credentials. A
20-second keepalive checks the connection without sending chat messages. Events
wait in the server outbox or extension inbox while the agent is unavailable.

If a chat or extension reload interrupts setup, inspect the conversation and use
**Recover connection**. An ordinary background-worker restart can resume setup
while the original chat page and attempt remain active.

## Server contract

The generated prompt in `server-link.js` is the authoritative, versioned
integration instruction. It supplies project ID, setup ID, a short-lived pairing
token, and the exact permitted `chrome-extension://<id>` WebSocket Origin.

For a server running on the same computer, use this endpoint.

```text
ws://localhost:<fixed-port>/.well-known/continue-loop
```

`127.0.0.1` is also supported for loopback. LAN endpoints use:

```text
wss://<selected-private-IPv4>:<fixed-port>/.well-known/continue-loop
```

Ports must be from 1024 to 65535. Arbitrary hosts or paths, URL credentials,
fragments and query strings are rejected. Loopback servers bind to loopback;
LAN servers or their TLS proxies bind to the selected LAN interface. Both must
validate the exact extension Origin and authenticate the connection. Plain
`ws` is accepted only for loopback; LAN pairing requires TLS because the server
returns the permanent credential during pairing.

All messages are JSON, at most 16 KiB:

- `pair`: extension supplies protocol 1, projectId, setupId, proof, and random
  challenge. The server validates the HMAC proof, generates and persists a random
  credential of at least 32 bytes encoded as hex, consumes the pairing token,
  and returns `paired` with protocol, projectId, setupId, challenge, credential,
  and a server proof that includes the generated credential.
- `auth`: subsequent connections supply protocol, projectId, proof and a
  fresh challenge. The server replies `authenticated` with protocol, projectId,
  challenge and its own proof only after validating the client proof.
- `test`: extension supplies a challenge; server replies `test_ok` with projectId
  and challenge. This generates no business event.
- `ping`: extension supplies a challenge; server replies `pong` with that
  challenge.
- `event`: server supplies projectId, eventId, eventType `form_submitted`, and
  submissionId. IDs must contain 1–128 ASCII letters, digits, `_`, `.`, `:`, or `-`.
  Form contents and arbitrary instructions are not accepted as event payloads.
- `ack`: extension supplies eventId after the event has been persisted. This
  means receipt, not agent completion. Server retries the same event ID until
  ack, retains submissions independently, and tracks completed submission IDs.
- `busy`: extension has 100 pending events; server must retain and retry the
  event with backoff.

Proofs are lowercase hex HMAC-SHA256, keyed by the UTF-8 secret string (not
hex-decoded). Sign the compact UTF-8 JSON array
`[role,projectId,setupId,challenge,credential]`, without whitespace. Pairing uses
the one-time token as key and roles `pair-client` / `pair-server`. Only the server
pairing proof includes the newly generated credential; the client's credential
field is an empty string. Reconnect uses the saved credential as key and roles
`auth-client` / `auth-server`, with both setupId and credential fields empty.
The pairing token and reconnect credential are not sent in client socket frames.
This lets the extension reject a different server that later occupies the port.

The endpoint details are returned in exactly one standalone line from the
assistant's fresh setup response:

```text
[[SERVER_READY:{"protocol":1,"setupId":"<provided ID>","projectId":"<provided project>","endpoint":"ws://localhost:<port>/.well-known/continue-loop"}]]
```

Store the fixed address and event-processing procedure in the agent's persistent
project configuration. The permanent credential belongs in backend configuration
and extension storage, never in chat or HTML. Re-pairing should replace the prior
server credential. Threadlamp's public status omits credentials and pairing tokens.

The one-time pairing token is supplied in the setup conversation and remains in
chat history. The server consumes it after pairing. Setup requires an agent with
access to the server configuration; missing access pauses setup for user input.

WebSocket upgrades require HTTP/1.1 responses and browser-compatible compression
negotiation. If the server does not support `permessage-deflate`, omit that
response header while accepting otherwise valid upgrades. Preserve Origin and
authentication checks.

## Sending and recovery

While working, an event is appended to the next eligible automatic prompt.
While sleeping, an event starts a Logic Mode cycle and suspends heartbeat
wakeups until IDLE. During a `USER_INPUT` wait, a queued `form_submitted` event
from the server assigned to that chat counts as a user reply. Threadlamp sends
the submission reference and asks the agent to retrieve it and assess whether
it answers the request. Confirmation in chat clears the matching phone
notification. The agent can ask again if it needs more information.

Manual drafts, manual Pause, Stop, errors and the message limit prevent
automatic event sends. Queued dashboard instructions stay separate from a form
reply and can accompany the next eligible automatic prompt.

Each event is claimed durably before editing the composer. It is marked delivered
only after a matching new user turn is observed. Failure before attempting Send
returns it to the queue; failure after Send holds it as uncertain. A worker or
page restart during a claim also holds it. These events appear in the popup:
inspect the chat and select **Already delivered** or **Not sent — retry**.

The extension retains the last 2,000 completed event IDs for duplicate suppression.
The server must also implement durable idempotency by submission ID; this is not
an exactly-once execution guarantee. Form submission success must not depend on
the notification connection being available.

## Updates and testing

Disable server connections before a downgrade and resolve pending or uncertain
events before re-enabling them. Clearing extension storage or uninstalling loses
bindings. Settings exports do not include server credentials or the event inbox.

Repeat the [setup test](#setup) after a server change using a fresh disposable entry.

## Adaptive conversations

In owner-assisted mode, use the Reasoning panel to review a pending response or input request. A project-server wake cannot submit an adaptive continuation. You can give the requested answer directly in the conversation and confirm it locally.
