# LAN dashboard

[Back to the user guide](USER_GUIDE.md#optional-services) · [Set up the host](#set-up-the-host) · [Connect a device](#connect-from-another-device) · [Disconnect](#disconnect-and-recover)

The optional helper lets you use Threadlamp's dashboard from another computer,
phone, or tablet on your private network. It includes message queues, broadcasts,
Logic Mode controls, heartbeat schedules, and project-server controls. Chrome,
the extension, and the helper must stay running on the host computer.

LAN access is disabled until you pair the extension. The helper uses HTTPS and a
separate sign-in key. Anyone with that key can view dashboard information and
control your agents, including sending prompts and approving work.

If you only need the dashboard on this computer, select **Open agent dashboard** in the extension popup. For events from a project server, follow [Project server connection](SERVER_CONNECTION.md).

## Set up the host

Use the [GitHub source download](README.md#install-threadlamp) or repository checkout. The extension ZIP does not include
the Node helper. Install a supported Node.js LTS release and OpenSSL. Run these
commands from the source directory:

```sh
npm ci --ignore-scripts
npm run lan -- init --host <host-private-IPv4-address>
npm run lan -- start
```

Replace `<host-private-IPv4-address>` with this computer's LAN address. Setup
accepts private IPv4 addresses and binds only to the address you choose. Use a
stable address or DHCP reservation. The defaults are HTTPS port **8443** and
local bridge port **3211**. You can set `--port` and `--bridge-port` during setup.

Setup writes a private directory at `~/.config/threadlamp-lan`. It contains the
TLS certificate and key, configuration, and `pairing.txt`. Open that file locally
to find the dashboard URL, dashboard access key, extension pairing token, and
certificate fingerprint. Do not paste these credentials into chats or commit
them. The dashboard and extension use different keys.

In Threadlamp's extension settings, find **LAN dashboard helper**. Enter the
local bridge port and extension pairing token, then select **Save & connect**.
Allow the requested loopback permission. The status should say the helper is
connected. Pair only one Chrome profile to each helper.

## Reload the paired extension

From the host computer, run this in the source directory with the helper and Chrome running:

```sh
npm run lan -- reload-extension
```

Add `--dir <private-directory>` if you started the helper with a custom configuration directory. When upgrading from an earlier build, restart the helper and click **Reload** on Threadlamp in Chrome's Extensions page once. Future reloads use the command. It waits up to 60 seconds for the restarted extension to reconnect and report its running version. If confirmation times out, check Chrome and the helper connection before trying again.

## Connect from another device

1. Open the HTTPS dashboard URL shown by setup.
2. Setup creates a self-signed certificate. Compare its SHA-256 fingerprint with
   the fingerprint printed on the host before trusting it on your device. Your
   browser or device may require installing/trusting that certificate. Do not
   disable certificate checks globally.
3. Sign in with the **dashboard access key** from `pairing.txt`.
4. Compare a chat title and its status with the local dashboard. Use **Open chat on host** to check the destination on the computer running Chrome. You can verify the connection without sending a prompt.

If a host firewall blocks access, allow the chosen HTTPS port from your trusted
LAN only. The extension bridge stays on `127.0.0.1`; do not forward it. Do not
publish the helper through a router port forward or public tunnel.

The dashboard controls agents in the host's Chrome profile. **Open chat on host**
and **Open settings on host** open those pages on that computer. Sound tests play
there too. Home Assistant and other connection credentials stay in extension
settings; they are not editable through the LAN dashboard.

## Install on Android

The LAN dashboard includes an installable web app with a full-screen launch mode.
Open its HTTPS address in Chrome on your Android device, sign in, then use
**Settings → Install Threadlamp** in the dashboard. Installation is also available
from the sign-in page. When Chrome does not offer a prompt, use its menu:
**Add to Home screen → Install**. Launch Threadlamp from the new home-screen icon.

The phone must trust the HTTPS certificate without a certificate warning. Merely
bypassing a warning does not establish trusted HTTPS for installation. For a private
certificate, verify its fingerprint on the host before installing trust on your
phone; use your device's certificate settings. Never transfer `server-key.pem`,
the extension pairing token, or the entire private helper directory to the phone.
Browser/device support and access to a private LAN origin can affect installation;
if only a browser shortcut is offered, it may not launch full screen. Android
installation must be checked on your actual device.

The installed dashboard follows viewport size changes as system bars or the
keyboard appear and disappear. Its header and footer draw to the viewport edges;
controls retain safe spacing around camera cutouts and system bars.

For a corner camera, choose **Settings → Installed app header → Beside right
camera** or **Beside left camera**. This puts the compact header alongside the
camera instead of leaving a full-width strip above it. The choice is saved only
on this device and applies in portrait mode on screens 360–720 CSS pixels wide.
For a centered or wide notch, keep **Below camera (default)**; use that setting
also if any control is obscured. Landscape and narrower screens keep the full
safe-area layout. A camera cutout can keep a permanent top inset even when the
notification bar is hidden; the compact option avoids reserving that whole row.

After updating, tap **Reload**, then open **Settings → Installed app header**
to choose your camera layout. Changes apply immediately and remain selected
when you reopen the app. **Sign out** is also in Settings.

The app stays on your LAN and uses the same sign-in and session expiry as the
browser dashboard. Chrome, the extension, and the helper still run on the host.
It has no offline command queue, background sync, or service-worker cache of
agent data. Restart the helper after updating its source, then reopen the app;
reloading the extension is unnecessary for a helper-only update.

## Disconnect and recover

- Use **Reload** in the dashboard header to reload the page from full-screen
  mode. It warns before discarding unsent drafts (including other agents' drafts),
  unsaved setup changes, or leaving a pending command. Cancel to save your text
  first. The sign-in page also has **Reload page**. Reloading does not refresh
  host chat tabs or resend commands; inspect an uncertain command before retrying.

- Choose **Settings → Sign out** on a shared device. Sessions expire after 12 hours and
  are invalidated when the helper restarts. Unsent drafts remain on screen after
  expiry so you can save them before choosing **Settings → Sign in again**.
- Choose **Disable LAN access** in extension settings to revoke the bridge, or
  stop the helper with Ctrl+C. Disabling preserves the saved pairing token.
- If a command times out or disconnects, inspect the agent before retrying. The
  helper does not queue commands while offline or replay uncertain commands.
- A verified active Logic run can resume after an extension reload. Pause it first if you want to review it before further sends. Follow the [extension update instructions](USER_GUIDE.md#update-backups-and-removal).
- Upgrading from before 1.21.9? Restart the updated helper and reload the updated extension. Older versions use an incompatible handshake. Both ends can reuse the existing pairing token.
- Setup refuses to overwrite existing credentials. To rotate keys, stop the
  helper and initialize a new private directory using `--dir <new-directory>`.
  Start with that same `--dir`, update the extension pairing, and use the new
  dashboard access key. Old sessions stop working with the old helper stopped.
- Certificates last one year. Generate a new setup and pair again before expiry,
  or replace the certificate and key in the stopped helper's private directory
  with a certificate valid for the configured address. Preserve owner-only key
  permissions and verify the replacement certificate on clients.

The helper does not install a startup service or change your firewall. Run it in
a terminal for the beta. It needs no administrator access. Extension settings
backups do not include the LAN pairing token; keep the private helper directory
secure if you back it up separately.

## Data and transport

Dashboard state, queued message text, summaries, heartbeat prompts, and commands
travel over HTTPS between the device and helper, then over an authenticated
loopback WebSocket to Chrome. The helper keeps sessions and pending requests in
memory. It does not log or save message bodies. The existing extension continues
to store its settings, dashboard history and durable message queues. Rewrite for
agent is available in remote message editors: the browser extension sends only
the chosen draft to OpenRouter using the key saved on the host. API keys are not
sent to the remote dashboard. Summaries are read locally from Logic SUMMARY tags.

The helper accepts an explicit set of dashboard operations. Existing conversation,
page-instance, revision, and command-receipt checks still apply. It cannot serve
arbitrary source/configuration files or proxy arbitrary extension messages.

## Automatic diagnostic file

After updating to a version with diagnostics, restart the helper and reload the
updated extension when your agents can safely be reloaded. The helper automatically
saves a sanitized report every 30 seconds while the paired extension is connected.
The file is `diagnostics/latest.json` under your helper setup directory (the
`--dir` directory, or `~/.config/threadlamp-lan` by default). Its directory is
owner-only and its file permissions are owner read/write. It is not served as a
public web file. Older extensions without diagnostics are not polled for reports.

Use **Settings → Diagnostics** in either dashboard to download a report, disable
recording, or clear it. This does not send messages or restart agents. See the
[user guide](USER_GUIDE.md#diagnostics-and-error-reports) for retention and privacy.

## Adaptive reasoning

The authenticated dashboard can display the selected and requested levels, holds and recent decisions. Open the local extension dashboard to change adaptive settings, export recovery data or prepare a message. [Adaptive Logic Mode guide](docs/ADAPTIVE_REASONING.md)
