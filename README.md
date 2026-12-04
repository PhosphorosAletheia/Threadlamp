# Threadlamp

**Keep ongoing ChatGPT work in view.**

A Chrome extension from [Phosphoros Research](https://phosphoros-research.pages.dev/).
Threadlamp brings follow-up controls, a prompt queue, scheduled check-ins, and a
dashboard for your open ChatGPT conversations into one local workspace.

**Version 1.24.10 beta 1.** Threadlamp uses your existing ChatGPT session and plan
allowance. No OpenAI API key is required. It is an independent project and is
not affiliated with, endorsed by, or sponsored by OpenAI.

## Features

- Start Logic Mode to let an agent request Instant, Medium or High for its next response. [Adaptive Logic Mode guide](docs/ADAPTIVE_REASONING.md)
- Send a limited sequence of follow-up messages after responses finish.
- Use Logic Mode to continue, wait, sleep, or ask for your input.
- Queue multiple messages in order, one per automatic turn.
- View conversation status and control each chat from the dashboard.
- Optionally use the full dashboard across your LAN with an authenticated HTTPS helper.
  See [LAN dashboard setup](LAN_DASHBOARD.md).
- Read dashboard summaries directly from Logic Mode responses, without provider requests.
- Rewrite a dashboard draft on demand with OpenRouter’s free router, then review or undo it. OpenRouter cooldown notices appear beside the Rewrite controls and tell you when to retry; agent summaries remain local.
- Keep queued messages across tab, extension, and browser reloads.
- Reattach updated controls without refreshing open chats; inspect and resume automation when ready.
- Schedule per-conversation check-ins, called heartbeats.
- Optionally connect Home Assistant notifications or a local project server.

## Install

Requires **Chrome 116 or newer**.

1. On the repository’s `main` branch, select **Code → Download ZIP** and extract
   the archive into a permanent directory. If you cloned the repository, use
   the checkout directory instead.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Select **Load unpacked**, then choose the directory containing `manifest.json`.
4. Open a ChatGPT conversation and select Threadlamp from Chrome's extensions menu.
5. Enter a follow-up message, set the limit to **1**, and select **Start loop**.

For updates, replace the files in the same directory and reload the existing
extension entry. Version 1.17.0 and later reattach controls without refreshing
loaded chats. Version 1.19.0 restores verified active Logic runs automatically,
without resending the startup prompt. Manual pauses remain paused; drafts, errors
and unverified interrupted sends require review. Tabs running 1.16.4 or earlier
need one safe refresh to install this mechanism. See [update instructions](USER_GUIDE.md#update-backups-and-removal).
Avoid running two copies against the same conversations.

## Beta limitations

Threadlamp depends on ChatGPT's web interface and English control labels. Page
changes can affect completion detection, sending, and conversation rollover.
Review the conversation if delivery is uncertain.

Start Logic Mode once. The first IDLE starts the heartbeat countdown on the saved
schedule, or in one hour for a chat without a schedule. The default timezone is
America/Chicago. Chrome and the chat tab must remain available, and computer
sleep can delay scheduled work.

Follow-up limits apply per cycle. Threadlamp has no total token budget or quota
meter and does not increase your ChatGPT allowance. Review important results and
pause automation when ChatGPT reports a service or usage limit.

## Privacy

Threadlamp processes chat content locally to detect responses and input requests.
Settings, schedules, chat titles/URLs, and short status summaries are stored in
your Chrome profile. There is no publisher analytics or telemetry service.
Optional integrations contact services you configure. Read the
[privacy notice](PRIVACY.md) for data flows, permissions, and deletion controls.

## Documentation

- [User guide](USER_GUIDE.md)
- [Logic Mode protocol](docs/LOGIC_MODE_PROTOCOL.md)
- [Project server integration (localhost or LAN)](SERVER_CONNECTION.md)
- [Changelog](CHANGELOG.md)
- [Security reporting](SECURITY.md)
- [Contributing and building](CONTRIBUTING.md)

## License

Source code and documentation are licensed under the [Mozilla Public License
2.0](LICENSE), except the identity assets described in [BRANDING.md](BRANDING.md).
Copyright (c) 2026 Phosphoros Research and contributors.

ChatGPT and OpenAI are names of their respective owner.

For a manually triggered repair review, run `npm run repair:check` from the source
checkout. It collects private diagnostic evidence without controlling agents or
installing updates. See [Manual repair review](docs/REPAIR.md).
