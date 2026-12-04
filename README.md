# Quantum Encryption Check

A Firefox extension that shows if the site you're on uses post-quantum encryption.

A shield in your toolbar changes color for each site:

| Shield | Meaning |
|---|---|
| Green | The connection uses post-quantum key exchange (X25519 + ML-KEM-768 hybrid) |
| Red | Classical key exchange only, or plain HTTP |
| Gray | Nothing to check (browser pages, or no data yet) |

Click the shield for the key exchange group, TLS version, cipher, signature scheme, certificate issuer and Encrypted ClientHello status. When you land on a site that isn't quantum-safe, the panel opens once per site, or you get a desktop notification if the tab is in the background.

Built by [Crosstalk Mobile](https://crosstalkmobile.com), a 5G mobile internet provider.

## Install

- **Firefox Add-ons:** _link coming once the listing is live_
- **From source:** open `about:debugging#/runtime/this-firefox`, click "Load Temporary Add-on…" and pick `manifest.json`.

Requires Firefox 140 or later (desktop).

## How it works

Firefox already knows how each connection is secured. The extension asks Firefox for that information using [`webRequest.getSecurityInfo()`](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/webRequest/getSecurityInfo) and checks the negotiated key exchange group. Groups containing ML-KEM (or its earlier Kyber drafts) count as post-quantum.

| File | Purpose |
|---|---|
| `background.js` | Reads TLS info for each top-level page, sets the toolbar icon, handles alerts |
| `popup/` | The panel you see when you click the shield |
| `icons/` | Status shields and extension icons |

There is no build step. The files in this repo are exactly what ships in the extension.

## Privacy and permissions

The extension collects no data. Nothing about the sites you visit leaves your browser.

| Permission | Why |
|---|---|
| `webRequest`, `webRequestBlocking`, `<all_urls>` | `getSecurityInfo()` only works inside a blocking `onHeadersReceived` listener. The listeners never modify, block or redirect requests. |
| `notifications` | Alerts for sites that aren't quantum-safe |
| `storage` | Remembers the alerts on/off setting |

The only network request the extension makes on its own: for tabs that were already open when it started, it sends one `HEAD` request (no cookies) to that tab's site to read the connection.

## Test pages

- https://pq.cloudflareresearch.com/ should show green
- https://tls-v1-2.badssl.com:1012/ should show red and open the panel
- http://neverssl.com/ should show red ("Not encrypted")

## Security issues

Found a problem? Please report it privately through [crosstalkmobile.com](https://crosstalkmobile.com) instead of opening a public issue. For everything else, issues and pull requests are welcome.

## License

The source code is licensed under the [Mozilla Public License 2.0](LICENSE).

**Trademarks:** The Crosstalk Mobile name and logo, and the name "Quantum Encryption Check", are trademarks of Crosstalk Mobile. They are not covered by the MPL 2.0 license. If you distribute a modified version, please give it a different name and remove the Crosstalk Mobile branding.
