# T3 Reset Watch

An unofficial [T3 Code](https://t3.codes) custom frontend. Open **Usage → Limits** to see a single Reset Watch card below the quota bars for your Codex accounts. The card appears when the selected environments report Codex limits.

- **Reset announced** shows a scheduled reset or a banked reset credit. The countdown uses your local clock. When the scheduled time passes, the card waits for confirmation.
- **Unofficial forecast** shows a community prediction only while it is active and no reset is scheduled. The probability may be unknown. OpenAI has made no commitment to that forecast.
- **No reset announced** shows the last reported reset when available. Personal quota windows and the **Use reset** controls still come from T3 Code.

## Install from source

This frontend targets [T3 Code desktop v0.1.18](https://github.com/pingdotgg/t3code/releases/tag/v0.1.18), upstream commit [54edf6af83](https://github.com/pingdotgg/t3code/commit/54edf6af83e72fefa86c2977afdd762b9075101c). Check **About T3 Code** before switching. Use [Vite+](https://viteplus.dev/guide/) with Node 26.15.1 and pnpm 12.26.0.

```sh
git clone https://github.com/pyushjain/t3-reset-watch.git
cd t3-reset-watch
vp i --frozen-lockfile
cd apps/web
vp build
```

1. Review the source and save your drafts. A custom frontend runs with your desktop permissions and can read conversations, access connected environments and run commands.
2. In T3 Code, choose **View → Use Custom Frontend…**. Press **Alt** if the menu is hidden on Linux or Windows.
3. Paste the absolute path to `apps/web/dist`, the folder containing `index.html`. Choose **Trust and Use**. The window reloads and remembers your selection.

For live edits, run `vp run dev:web` from the repository root and select its local URL. Keep `VITE_HTTP_URL` and `VITE_WS_URL` unset so the desktop bridge supplies the connection. To rebuild on changes, use `vp build --watch` in `apps/web`.

## Privacy and connectivity

The card reads [Codex Resets](https://codex-resets.com) through its [public status API](https://codex-resets.com/api/docs). The request omits credentials, account data and the referrer. Like any direct web request, it reveals your IP address to the service. The frontend keeps successful responses in memory for five minutes and pauses polling while hidden. If a refresh fails, it labels cached data for up to an hour or offers a retry. Account limits continue to work independently. See the [desktop compatibility checks](./docs/reset-watch-compatibility.md).

## Verify and recover

From the repository root, run the focused tests and optionally check packaging with a local screenshot. The dry run uses t3extensions 0.6.2, creates a temporary archive and prints a preview. It does not publish or install anything.

```sh
vp test run packages/client-runtime/src/resetWatchClient.test.ts packages/client-runtime/src/resetOutlook.test.ts apps/web/src/components/usage/UsageLimitsPooled.browser.test.tsx
scripts/reset-watch-package.sh --screenshot /path/to/preview.webp
```

Use **View → Restore Bundled Frontend** to switch back, even if the page is blank. If **Saved frontend unavailable** appears, rebuild the folder or restart the dev server and reselect it. After a desktop update, use a source revision based on the matching T3 Code release and rebuild. See the [custom frontend guide](https://t3.codes/docs/custom-frontends).

Derived from [T3 Code](https://github.com/pingdotgg/t3code) by T3 Tools, Inc. This independent project has no affiliation with T3 Tools or OpenAI. The [MIT license](./LICENSE) covers source code. [Trademark terms](./TRADEMARK.md) apply to upstream branding.
