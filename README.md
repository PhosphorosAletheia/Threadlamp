# Threadlamp

Threadlamp is a Chrome extension that sends follow-ups in your open ChatGPT conversations. You can repeat a message a set number of times, add instructions for later, or check which chats need your answer from one dashboard.

**New here?** [Install Threadlamp](#install-threadlamp) and [try one follow-up](#send-one-follow-up). Already installed? [Open the user guide](USER_GUIDE.md) or [fix a problem](USER_GUIDE.md#fix-a-problem).

## Before you start

- Use **desktop Chrome 116 or newer** and sign in to [ChatGPT](https://chatgpt.com/). This beta relies on English page controls. Changes to the site can affect when it detects a reply or sends a message.
- Threadlamp needs access to ChatGPT pages to read the conversation, check the message box and send the messages you request. Those messages use your account’s normal allowance. There is no built-in token budget.
- You can complete this tutorial without a terminal, API key, phone app or server. Start in a disposable chat with no sensitive information.

## Install Threadlamp

1. Open [Threadlamp on GitHub](https://github.com/PhosphorosAletheia/Threadlamp/tree/main). Choose **Code → Download ZIP**.
2. Extract the ZIP into a folder you can leave in place. Open the extracted folder. Can you see both `manifest.json` and `popup.html`? If you only see another folder, open that one. If you cloned the repository, use the checkout folder.
3. Type `chrome://extensions` in Chrome’s address bar and press Enter. Turn on **Developer mode** at the top right.
4. Click **Load unpacked**. Select the folder that directly contains `manifest.json`. Leave the extracted files there so Chrome can load them next time.

    ![Extracted folder example. Select Threadlamp-main, which contains manifest.json and popup.html.](docs/images/folder.png)

5. Look for one enabled **Threadlamp** card showing version **1.24.14**. If Chrome cannot find the manifest, repeat step 4 one folder deeper. If you already have a copy, follow [the update instructions](USER_GUIDE.md#update-backups-and-removal).
6. Open Chrome’s **Extensions** menu (the puzzle piece) and find **Threadlamp**. Click the pin beside it if you want a toolbar shortcut.

## Send one follow-up

This example asks for garden names. You send the first message. Threadlamp sends one more, then stops.

1. Open a fresh ChatGPT conversation. Type **Give me two names for a community garden.** Send it yourself and wait for the reply. Leave the chat’s message box empty.
2. With that tab selected, open **Threadlamp** from Chrome’s toolbar or Extensions menu. The small window that opens is the **popup**.
3. In **Message to send**, replace the existing text with **Suggest one more name and explain it in one sentence.**
4. Set **Number of messages** to **1**. This counts only the extension’s follow-up. Find **Stop** beside **Start loop** so you know where to cancel.

    ![Top of the popup with the garden follow-up, a limit of 1 and the Start loop and Stop buttons.](docs/images/popup.png)

5. Click **Start loop** once. You can close the popup. Keep the chat tab open and watch the banner. Once the chat is ready, a **15–60 second countdown** begins. Leave the message box untouched. To cancel before the send, click **Stop** in the banner.
6. Look for your follow-up as a new user message and **Finished. Sent 1 message.** in the banner. The popup count should be **1 / 1**. ChatGPT may still be answering. This simple loop has ended and created no schedule.

![Example banners. Sending in 0:23 has a Stop button. Finished. Sent 1 message. has a Dismiss button.](docs/images/status.png)

**Unsure whether it sent?** Check the latest user message and any draft before clicking Start again. [Check a missing or uncertain send](USER_GUIDE.md#fix-a-problem).

## What would you like to do next?

| I want to… | Start here |
| --- | --- |
| See several chats and find the one that needs me | [Open the dashboard](USER_GUIDE.md#find-your-way-around) |
| Repeat a prompt or send a single status request | [Choose how to send](USER_GUIDE.md#choose-how-to-send) |
| Let a chat continue, wait or ask me a question | [Try Logic Mode](USER_GUIDE.md#try-logic-mode) |
| Add instructions while a chat works | [Queue instructions](USER_GUIDE.md#queue-instructions) |
| Prevent the next send | [Pause, resume or stop](USER_GUIDE.md#pause-resume-or-stop) |
| Check in at specific times | [Schedule check-ins](USER_GUIDE.md#schedule-check-ins) |
| Use a phone, connect a server or rewrite a draft | [Optional services](USER_GUIDE.md#optional-services) |
| Install an update or save my settings | [Update, backups and removal](USER_GUIDE.md#update-backups-and-removal) |

## Privacy and support

Threadlamp stores settings, queued instructions, schedules and short status records in your Chrome profile. Local diagnostics are on by default. There is no publisher analytics service. Optional connections can share data with services you configure. Review [permissions and data storage](PRIVACY.md) or [report a security concern privately](SECURITY.md).

## About this project

**1.24.14 beta 1** · [Changelog](https://github.com/PhosphorosAletheia/Threadlamp/blob/main/CHANGELOG.md) · [Contributing and building](https://github.com/PhosphorosAletheia/Threadlamp/blob/main/CONTRIBUTING.md) · [Logic Mode reference](docs/LOGIC_MODE_PROTOCOL.md)

Threadlamp is an independent project from [Phosphoros Research](https://phosphoros-research.pages.dev/). It is not affiliated with, endorsed by, or sponsored by OpenAI. ChatGPT and OpenAI are names of their respective owner.

Source code and documentation are licensed under the [Mozilla Public License 2.0](LICENSE), except the identity assets described in [BRANDING.md](BRANDING.md). Copyright (c) 2026 Phosphoros Research and contributors.
