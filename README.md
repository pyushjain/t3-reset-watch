# T3 Reset Watch

An unofficial [T3 Code](https://t3.codes) custom frontend. It adds one Reset Watch card below your Codex quota bars in **Usage → Limits**. It uses your installed desktop app, accounts and server.

## Install with npx

Check **About T3 Code** first. The [release](https://github.com/pyushjain/t3-reset-watch/releases/latest) includes builds for **0.1.16** and **0.1.18**. If you use 0.1.18, replace `0.1.16` in the commands below with `0.1.18`. You need Node.js with `npx`. No source checkout or new desktop app is required.

```sh
npx t3extensions install https://raw.githubusercontent.com/pyushjain/t3-reset-watch/main/t3/t3-reset-watch.json --t3-version 0.1.16
```

1. Save any drafts. Only use a frontend you trust. A custom frontend can read conversations, access connected environments and run commands.
2. In T3 Code Desktop, choose **View → Use Custom Frontend…**. Press **Alt** if the menu is hidden on Linux or Windows.
3. Paste the folder printed by the CLI and choose **Trust and Use**. To see the folder again, run `npx t3extensions path`.
4. Open **Usage → Limits** in an environment reporting Codex usage. T3 Code loads one custom frontend at a time. Selecting Reset Watch replaces any other active frontend.

Use `npx t3extensions update --t3-version 0.1.16` to update. To return to the previous CLI installation, run `npx t3extensions rollback`. To return to the built-in UI, choose **View → Restore Bundled Frontend**.

After [T3 Extensions](https://t3extensions.com/) lists the project, you can also install with `npx t3extensions install @pyushjain/t3-reset-watch --t3-version 0.1.16`. The [manifest](./t3/t3-reset-watch.json) URL above works independently of the listing.

If you downloaded an archive directly, run `npx t3extensions use ./t3-reset-watch-t3-0.1.16.tar.gz` from its folder. To enable CLI updates, run the manifest install command above once.

## Reading the card

- **Reset announced** shows a scheduled reset or a banked reset credit. The countdown uses your local clock. When the scheduled time passes, the card waits for confirmation.
- **Unofficial forecast** shows a community prediction only while it is active and no reset is scheduled. The probability may be unknown. OpenAI has made no commitment to that forecast.
- **No reset announced** shows the last reported reset when available. Personal quota windows and the **Use reset** controls still come from T3 Code.

## Install from source

The main branch uses [T3 Code desktop v0.1.18](https://github.com/pingdotgg/t3code/releases/tag/v0.1.18), upstream commit [54edf6af83](https://github.com/pingdotgg/t3code/commit/54edf6af83e72fefa86c2977afdd762b9075101c). T3 Code loads a complete [custom frontend](https://t3.codes/docs/custom-frontends). Building from upstream preserves its native Limits UI and desktop integration. Only the compiled web files go into the install archive. See [compatibility](./docs/reset-watch-compatibility.md) to build for 0.1.16.

Use [Vite+](https://viteplus.dev/guide/) with Node 26.15.1 and pnpm 12.26.0.

```sh
git clone https://github.com/pyushjain/t3-reset-watch.git
cd t3-reset-watch
vp i --frozen-lockfile
cd apps/web
T3CODE_WEB_SOURCEMAP=0 vp build
npx t3extensions use ./dist
```

For live edits, select the absolute path to `apps/web/dist` directly and run `vp build --watch` in `apps/web`, or run `vp run dev:web` from the repository root and select its local URL. Keep `VITE_HTTP_URL` and `VITE_WS_URL` unset so the desktop bridge supplies the connection.

## Privacy and connectivity

The card reads [Codex Resets](https://codex-resets.com) through its [public status API](https://codex-resets.com/api/docs). The request omits credentials, account data and the referrer. Like any direct web request, it reveals your IP address to the service. The frontend keeps successful responses in memory for five minutes and pauses polling while hidden. If a refresh fails, it labels cached data for up to an hour or offers a retry. Account limits continue to work independently. See the [desktop compatibility checks](./docs/reset-watch-compatibility.md).

## Verify and recover

From the repository root, run the focused tests and optionally check packaging with a local screenshot. The dry run uses t3extensions 0.6.2, creates a temporary archive and prints a preview. It does not publish or install anything.

```sh
vp test run packages/client-runtime/src/resetWatchClient.test.ts packages/client-runtime/src/resetOutlook.test.ts apps/web/src/components/usage/UsageLimitsPooled.browser.test.tsx
scripts/reset-watch-package.sh --screenshot /path/to/preview.webp
```

If **Saved frontend unavailable** appears, reinstall the matching build or restart the dev server and reselect it. After a desktop update, restore the bundled frontend until a matching build is available.

Derived from [T3 Code](https://github.com/pingdotgg/t3code) by T3 Tools, Inc. This independent project has no affiliation with T3 Tools or OpenAI. The [MIT license](./LICENSE) covers source code. [Trademark terms](./TRADEMARK.md) apply to upstream branding.
