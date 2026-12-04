# Security Policy

## Supported versions

Security fixes go into the latest release only. Update to the newest version from [Firefox Add-ons](https://addons.mozilla.org/firefox/addon/quantum-encryption-check/) or the [latest GitHub release](https://github.com/Crosstalk-Mobile/quantum-encryption-check/releases/latest) before reporting.

| Version | Supported |
|---|---|
| Latest release | Yes |
| Older releases | No |

## Reporting a vulnerability

Please report security problems privately. Don't open a public issue.

1. **Preferred:** use GitHub's private reporting form. Go to the [Security tab](https://github.com/Crosstalk-Mobile/quantum-encryption-check/security) and click **Report a vulnerability**.
2. **Alternative:** contact us through [crosstalkmobile.com](https://crosstalkmobile.com) and mention "Quantum Encryption Check security report".

Include:

- What the problem is and what an attacker could do with it
- Steps to reproduce, and the Firefox version you used
- A proof of concept, if you have one

## What to expect

- We confirm we received your report within 5 business days.
- We keep you updated while we investigate and fix it.
- Once a fix ships, we credit you in the release notes, unless you'd rather stay anonymous.

## Scope

In scope: the code in this repository, including the extension's handling of web pages, messages and connection data.

Out of scope:

- Weaknesses in Firefox itself or in the TLS libraries it uses. Report those to [Mozilla](https://www.mozilla.org/security/).
- A site showing the "wrong" color because of how that site configures its server. The extension reports what Firefox negotiated.
- Issues that need a malicious extension or local access to the computer that's already installed.
