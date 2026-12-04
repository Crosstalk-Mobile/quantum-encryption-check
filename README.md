# [Quantum Encryption Check for Firefox](https://addons.mozilla.org/firefox/addon/quantum-encryption-check/)

**[➜ Install from Firefox Add-ons](https://addons.mozilla.org/firefox/addon/quantum-encryption-check/)** · Free · No data collected · Built by [Crosstalk Mobile](https://crosstalkmobile.com)

See at a glance if the site you're on uses post-quantum encryption. A shield in your Firefox toolbar turns green when the connection is quantum-safe and red when it isn't.

![Quantum Encryption Check: Is this site quantum-safe?](docs/hero-banner.png)

## What it shows

| Shield | Meaning |
|---|---|
| 🟢 Green | The connection uses post-quantum key exchange (X25519 + ML-KEM-768 hybrid) |
| 🔴 Red | Classical key exchange only, or plain HTTP with no encryption |
| ⚪ Gray | Nothing to check, such as `about:` pages |

Click the shield for the full connection details: key exchange group, TLS version, cipher, signature scheme, certificate issuer and Encrypted ClientHello status.

When you land on a site that isn't quantum-safe, the panel opens on its own, once per site per session. If the tab is in the background, you get a desktop notification instead. One checkbox turns alerts off.

<p>
  <img src="docs/screenshot-green.png" width="49%" alt="Green shield on a quantum-safe site, with connection details">
  <img src="docs/screenshot-red.png" width="49%" alt="Red shield on a site using classical encryption only">
</p>

## Why post-quantum encryption matters

When your browser connects to a site, the two sides agree on a secret key. Most sites still do this with elliptic-curve math, which a large enough quantum computer could solve.

No quantum computer today can do that. The risk is **harvest now, decrypt later**: someone records encrypted traffic today and decrypts it once the hardware exists. That matters for data that stays sensitive for years, like medical, legal or business records.

The fix is ML-KEM, a key exchange method designed to resist quantum computers. NIST published it as a federal standard (FIPS 203) in August 2024. Firefox, Chrome and Cloudflare already use a hybrid of ML-KEM and the classical method, so a connection stays protected even if one of the two turns out to be weak. This extension shows you which sites have made the switch.

## Install

**From Firefox Add-ons (recommended):** [addons.mozilla.org/firefox/addon/quantum-encryption-check](https://addons.mozilla.org/firefox/addon/quantum-encryption-check/)

**From GitHub:** download the signed `.xpi` from the [latest release](https://github.com/Crosstalk-Mobile/quantum-encryption-check/releases/latest), then in Firefox open `about:addons`, click the gear icon and choose **Install Add-on From File…** This is the same Mozilla-signed build as the store version, but it won't update automatically.

**From source**, for testing or auditing:

1. Clone this repo.
2. Open `about:debugging#/runtime/this-firefox` in Firefox.
3. Click **Load Temporary Add-on…** and pick `manifest.json`.

Requires Firefox 140 or later on desktop.

## How it works

Firefox already knows how each connection is secured. The extension asks Firefox for that information with [`webRequest.getSecurityInfo()`](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/webRequest/getSecurityInfo) and checks the negotiated key exchange group. Groups containing ML-KEM, or its earlier Kyber drafts, count as post-quantum.

| File | Purpose |
|---|---|
| [`background.js`](background.js) | Reads TLS info for each top-level page, sets the toolbar icon, handles alerts |
| [`popup/`](popup/) | The panel you see when you click the shield |
| [`icons/`](icons/) | Status shields and extension icons |
| [`manifest.json`](manifest.json) | Extension metadata and permissions |

There is no build step, bundler or third-party code. The files in this repo are exactly what ships in the extension.

## Privacy and permissions

The extension collects no data. Nothing about the sites you visit leaves your browser.

| Permission | Why it's needed |
|---|---|
| `webRequest`, `webRequestBlocking`, `<all_urls>` | `getSecurityInfo()` only works inside a blocking `onHeadersReceived` listener. The listeners never modify, block or redirect requests. They only read connection info. |
| `notifications` | Alerts for sites that aren't quantum-safe |
| `storage` | Remembers the alerts on/off setting, locally |

The only network request the extension makes on its own: for tabs that were already open when it started, it sends one `HEAD` request (no cookies) to that same site to read the connection.

## Try it

| Page | Expected result |
|---|---|
| https://pq.cloudflareresearch.com/ | Green shield |
| https://tls-v1-2.badssl.com:1012/ | Red shield, panel opens automatically |
| http://neverssl.com/ | Red shield, "Not encrypted" |

## Contributing and security

Issues and pull requests are welcome.

Found a security problem? Please report it privately through [crosstalkmobile.com](https://crosstalkmobile.com) instead of opening a public issue.

## License

The source code is licensed under the [Mozilla Public License 2.0](LICENSE).

**Trademarks:** The Crosstalk Mobile name and logo, and the name "Quantum Encryption Check", are trademarks of Crosstalk Mobile and are not covered by the MPL 2.0 license. If you distribute a modified version, please give it a different name and remove the Crosstalk Mobile branding.

---

Built by [Crosstalk Mobile](https://crosstalkmobile.com), a 5G mobile internet provider.
