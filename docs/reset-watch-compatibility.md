# Reset Watch compatibility

Tested on Linux x64 on 31 December 2026 with T3 Code Desktop [0.1.16](https://github.com/pingdotgg/t3code/releases/tag/v0.1.16) and [0.1.18](https://github.com/pingdotgg/t3code/releases/tag/v0.1.18). Each version has its own frontend build. Other desktop releases need separate verification.

## Desktop and web

Both desktop versions opened their matching production builds in clean profiles. On 0.1.16 the desktop app loaded the folder installed by T3 Extensions. A separate custom frontend probe on 0.1.18 read the public status endpoint from `t3code://app` and received HTTP 200 with v1 JSON. The live API also worked in Chromium on loopback. The Limits layout and account interactions were tested with simulated accounts, without signing in.

- [ElectronProtocol](../apps/desktop/src/electron/ElectronProtocol.ts) registers the desktop origins for Fetch and CORS. Its connection policy permits HTTPS. The [desktop window](../apps/desktop/src/window/DesktopWindow.ts) retains sandboxing and context isolation with Node integration off.
- The [status client](../packages/client-runtime/src/resetWatchClient.ts) uses an absolute URL. A relative `/api` request would target T3. Chromium's request headers contained no cookie, authorization or referrer. Upstream [desktop header handling](../apps/desktop/src/window/RemoteRequestHeaders.ts) can remove the custom scheme's Origin header.
- The API returned `Access-Control-Allow-Origin: *` with no origin, with both desktop origins and with localhost and loopback origins. It advertised four hours of browser freshness. The client skips the browser HTTP cache and keeps a five-minute in-memory cache instead. Upstream caches may still delay updates.

## Repeat the checks

1. Load the [built directory](../README.md#install-from-source) in a matching desktop version. Keep the desktop bridge and hash routing enabled.
2. Open **Usage → Limits** with a Codex subscription reporting usage. Check that multiple accounts share one public card and hiding Codex removes it.
3. In the Network panel, inspect the GET to `https://codex-resets.com/api/v1/status`. Check the status and response headers without copying cookies, credentials or account data.
4. Block just that URL and reopen Limits after the cache expires. Verify a cached or unavailable message and usable personal quota bars. Unblock the URL and choose **Retry**.
5. Use **View → Restore Bundled Frontend** to revert. If cross-origin access stops working, leave browser protections enabled and use the attribution link to check the source.

## Build the 0.1.16 package

The 0.1.16 build uses the same card, translations and client as the [0.1.18 source build](../README.md#install-from-source). The older release has a different package export map and predates the upstream pooled-limits browser test. From the root of this repository, use Git, Bash, jq and the pinned pnpm version to apply just the runtime changes to a clean snapshot.

```bash
set -euo pipefail
dest=$(mktemp -d ../reset-watch-016-XXXXXX)
git archive 64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff | tar -xf - -C "$dest"
git diff 54edf6af83e72fefa86c2977afdd762b9075101c 475bc1e02f -- \
  apps/web/src packages/client-runtime/src ':!**/*.browser.test.tsx' | git -C "$dest" apply -
runtime=packages/client-runtime/package.json
jq -s '.[0] * {exports: (.[1].exports | with_entries(select(.key | startswith("./reset-"))))}' \
  "$dest/$runtime" "$runtime" > "$dest/$runtime.new"
mv "$dest/$runtime.new" "$dest/$runtime"
(
  cd "$dest"
  pnpm --filter @t3tools/web... --filter . --filter ./scripts... --filter ./oxlint-plugin-t3code install --frozen-lockfile
  cd apps/web
  T3CODE_WEB_SOURCEMAP=0 pnpm exec vp build
)
npx t3extensions use "$dest/apps/web/dist"
```

The final command installs the local build into the CLI's active folder. For an isolated test, set `T3EXT_HOME` to an empty directory first. When preparing an archive for distribution, include the [MIT notice](../LICENSE) alongside `index.html` and keep `third-party-licenses.json`. Verify the SHA-256 of each archive against the matching entry in the [manifest](../t3/t3-reset-watch.json).
