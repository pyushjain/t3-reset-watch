<div align="center">

# T3 Reset Watch

**Codex reset announcements, live countdowns, and community forecasts inside T3 Code’s Usage → Limits.**

[![T3 Extensions](https://img.shields.io/badge/T3%20Extensions-%40pyushjain%2Ft3--reset--watch-111827?style=flat-square)](https://t3extensions.com/pyushjain/t3-reset-watch)
[![Release](https://img.shields.io/github/v/release/pyushjain/t3-reset-watch?style=flat-square&color=2563eb)](https://github.com/pyushjain/t3-reset-watch/releases/latest)
[![T3 Code](https://img.shields.io/badge/T3%20Code-0.1.18%20%7C%200.1.16-059669?style=flat-square)](https://t3.codes/docs/custom-frontends)
[![License: MIT](https://img.shields.io/badge/License-MIT-6b7280?style=flat-square)](./LICENSE)

[T3 Extensions Listing](https://t3extensions.com/pyushjain/t3-reset-watch) · [Install](#install) · [How It Works](#reading-the-card) · [Privacy](#privacy--security) · [Build from Source](#build-from-source)

</div>

---

An unofficial custom frontend for [T3 Code Desktop](https://t3.codes) that mounts a single native **Reset Watch** card beneath your Codex quota bars in **Usage → Limits**, powered by [codex-resets.com](https://codex-resets.com). One shared card covers all Codex accounts in the selected environments without touching your personal quota bars or reset controls.

![T3 Reset Watch showing Codex quota bars alongside a separate Reset Watch countdown in Usage → Limits](https://github.com/pyushjain/t3-reset-watch/releases/download/v0.1.0/preview.jpg)

## Install

Install directly from [T3 Extensions](https://t3extensions.com/pyushjain/t3-reset-watch) using Node.js (`npx`). Check **About T3 Code** for your desktop version:

**T3 Code `0.1.18` (latest):**
```sh
npx t3extensions install @pyushjain/t3-reset-watch
```

**T3 Code `0.1.16`:**
```sh
npx t3extensions install @pyushjain/t3-reset-watch --t3-version 0.1.16
```

### Activate in T3 Code Desktop

1. Save any open drafts, then choose **View → Use Custom Frontend…** *(press **Alt** if the menu bar is hidden)*.
2. Paste the folder path printed by the installer *(run `npx t3extensions path` anytime to print it again)*.
3. Review the warning and choose **Trust and Use** if you trust this build.

> [!NOTE]
> T3 Code loads one custom frontend at a time. Your local server, accounts, projects, and conversations remain completely untouched.

### Updating, Rolling Back, and Restoring

| Action | Command / Menu |
| --- | --- |
| Check & install updates | `npx t3extensions update` *(add `--t3-version 0.1.16` on 0.1.16)* |
| Roll back to previous frontend | `npx t3extensions rollback` |
| Restore built-in T3 Code UI | **View → Restore Bundled Frontend** |

## Reading the Card

Reset Watch keeps official announcements, community forecasts, and personal account quotas strictly separate:

| Section | What It Shows | Notes |
| --- | --- | --- |
| **Reset announced** | Scheduled global reset or banked credit with a live local countdown | Switches to *Awaiting confirmation* once the scheduled timestamp passes—never assumes completion |
| **Unofficial forecast** | Active community prediction when no official reset is scheduled | Clearly labeled as unofficial; OpenAI makes no commitment to community forecasts |
| **Personal quota resets** | Unchanged on your existing account bars | Completely independent; Reset Watch never triggers or spends reset credits |

The card appears automatically whenever T3 reports Codex limits and stays hidden otherwise.

## Privacy & Security

- **Zero account data sent**: Requests to the [Codex Resets public status API](https://codex-resets.com/api/docs) use no cookies, credentials, authorization headers, account identifiers, or referrer. The remote service only sees your IP address.
- **Desktop security intact**: Runs strictly within T3 Code’s stock Electron security boundary and CORS rules—no weakened CSP or privilege changes.
- **Polite polling & resilient caching**: Refreshes every 5 minutes, pauses automatically while hidden, honors `Retry-After` backoff, and shows clearly labeled cached data for up to 1 hour if a refresh fails before expiring.
- **Custom frontend trust**: As with any custom frontend, T3 Reset Watch runs inside the T3 Code web UI with access to your workspace session—only trust builds you inspect or verify against [release checksums](https://github.com/pyushjain/t3-reset-watch/releases/latest).

## Project Structure

This repository stays minimal—only the Reset Watch extension sources, tests, translations, manifest, and builder are tracked:

```text
├── build.mjs                      # Sparse-checkout builder & test runner for pinned T3 Code releases
├── t3/t3-reset-watch.json         # T3 Extensions manifest (0.1.18 & 0.1.16 builds + SHA-256)
└── src/
    ├── runtime/
    │   ├── resetWatch.ts          # Shared public reset status types
    │   ├── resetWatchClient.ts    # Typed API client with caching, timeout & Retry-After handling
    │   ├── resetOutlook.ts        # Schedule/forecast precedence & countdown state derivation
    │   └── *.test.ts              # Unit tests for client caching, backoff & outlook boundaries
    ├── web/
    │   ├── useResetWatch.ts       # Visibility-aware React polling & countdown hook
    │   ├── ResetWatchCard.tsx     # Native T3 Usage → Limits card component
    │   └── *.browser.test.tsx     # Chromium integration tests
    ├── translations.json          # Localized strings across 11 languages
    └── usage.patch                # Minimal patch mounting the card in UsageLimitsPooled.tsx
```

## Build from Source

Requires **Git**, **Node.js 26**, **pnpm 12.26.0**, and **tar** on Linux or macOS.

```sh
node build.mjs 0.1.18 --test
npx t3extensions use ./dist/t3-reset-watch-t3-0.1.18.tar.gz
```

Replace `0.1.18` with `0.1.16` to target T3 Code `0.1.16`.

[`build.mjs`](./build.mjs) fetches the pinned [T3 Code](https://github.com/pingdotgg/t3code) commit into a temporary sparse checkout, applies [`src/usage.patch`](./src/usage.patch), copies `src/` and merges [`src/translations.json`](./src/translations.json), optionally runs all client and Chromium browser tests (`--test`), builds the production bundle, and writes a ready-to-install archive into `dist/`.

## Credits & License

- Built on [T3 Code](https://github.com/pingdotgg/t3code) by T3 Tools, Inc. ([Custom Frontends Docs](https://t3.codes/docs/custom-frontends))
- Distributed via [T3 Extensions](https://t3extensions.com/pyushjain/t3-reset-watch)
- Reset status data from [codex-resets.com](https://codex-resets.com/api/docs)

This independent project is unaffiliated with T3 Tools, Inc. or OpenAI. Source code is released under the [MIT License](./LICENSE); upstream [trademark terms](https://github.com/pingdotgg/t3code/blob/v0.1.18/TRADEMARK.md) apply.
