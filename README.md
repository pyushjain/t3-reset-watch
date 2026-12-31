# T3 Reset Watch

An unofficial custom frontend for T3 Code Desktop. Open **Usage → Limits** to see Reset Watch below your Codex quota bars. One card covers all Codex accounts in the selected environments.

![Example Codex limits with an announced reset and countdown](https://github.com/pyushjain/t3-reset-watch/releases/download/v0.1.0/preview.jpg)

## Install

Check **About T3 Code**. The [release](https://github.com/pyushjain/t3-reset-watch/releases/latest) supports **0.1.16** and **0.1.18**. Replace `0.1.16` below with your installed version. You need Node.js with `npx`.

```sh
npx t3extensions install https://raw.githubusercontent.com/pyushjain/t3-reset-watch/main/t3/t3-reset-watch.json --t3-version 0.1.16
```

1. Save your drafts. In T3 Code Desktop, choose **View → Use Custom Frontend…**. Press **Alt** if the menu is hidden.
2. Paste the folder printed by the command. Run `npx t3extensions path` to find it again.
3. Choose **Trust and Use** if you trust this build. A custom frontend can read conversations and run commands with your permissions.

T3 Code loads one frontend at a time. Your existing server, accounts and projects stay in place. Use `npx t3extensions update --t3-version 0.1.16` for updates, `npx t3extensions rollback` for the previous install, or **View → Restore Bundled Frontend** for the built-in UI.

## Reading the card

- **Reset announced** shows a scheduled reset or banked credit. When the countdown ends, the card waits for confirmation.
- **Unofficial forecast** shows an active community prediction when no reset is scheduled. OpenAI has made no commitment to that forecast.
- **Personal quota resets** stay on the account bars. The card never spends reset credits.

The card appears when T3 reports Codex limits. It reads the [Codex Resets public API](https://codex-resets.com/api/docs) without credentials, account data or a referrer. The service sees your IP address. Polling pauses while hidden. A failed refresh can show labeled cached data for up to one hour.

## Build from source

Use Git, Node.js 26, pnpm 12.26.0 and tar. On Linux or macOS, run the following from the repository root.

```sh
node build.mjs 0.1.16 --test
npx t3extensions use ./dist/t3-reset-watch-t3-0.1.16.tar.gz
```

The [build script](./build.mjs) fetches a pinned [T3 Code](https://github.com/pingdotgg/t3code) revision into a temporary sparse checkout. It applies the [Limits integration](./src/usage.patch), copies the Reset Watch source, merges the translations and builds the web frontend. The optional `--test` flag runs the client and Chromium tests first. Only the archive remains in `dist/`. Local archive installs require a new build to update.

See [T3 custom frontends](https://t3.codes/docs/custom-frontends) and [T3 Extensions](https://t3extensions.com/). Derived from T3 Code by T3 Tools, Inc. This independent project is unaffiliated with T3 Tools and OpenAI. The [MIT license](./LICENSE) covers source code. Upstream [trademark terms](https://github.com/pingdotgg/t3code/blob/v0.1.18/TRADEMARK.md) apply.
