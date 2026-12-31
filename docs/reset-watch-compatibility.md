# Reset Watch compatibility

Tested on Linux x64 on 31 December 2026 with the [official T3 Code v0.1.18 desktop](https://github.com/pingdotgg/t3code/releases/tag/v0.1.18). Other desktop releases need separate verification.

## Desktop and web

The stock desktop app opened the production build in a clean profile. A separate custom frontend probe in the same desktop release read the public status endpoint from `t3code://app` and received HTTP 200 with v1 JSON. The live API also worked in Chromium on loopback. The Limits layout and account interactions were tested with simulated accounts, without signing in.

- [ElectronProtocol](../apps/desktop/src/electron/ElectronProtocol.ts) registers the desktop origins for Fetch and CORS. Its connection policy permits HTTPS. The [desktop window](../apps/desktop/src/window/DesktopWindow.ts) retains sandboxing and context isolation with Node integration off.
- The [status client](../packages/client-runtime/src/resetWatchClient.ts) uses an absolute URL. A relative `/api` request would target T3. Chromium's request headers contained no cookie, authorization or referrer. Upstream [desktop header handling](../apps/desktop/src/window/RemoteRequestHeaders.ts) can remove the custom scheme's Origin header.
- The API returned `Access-Control-Allow-Origin: *` with no origin, with both desktop origins and with localhost and loopback origins. It advertised four hours of browser freshness. The client skips the browser HTTP cache and keeps a five-minute in-memory cache instead. Upstream caches may still delay updates.

## Repeat the checks

1. Load the [built directory](../README.md#install-from-source) in a matching desktop version. Keep the desktop bridge and hash routing enabled.
2. Open **Usage → Limits** with a Codex subscription reporting usage. Check that multiple accounts share one public card and hiding Codex removes it.
3. In the Network panel, inspect the GET to `https://codex-resets.com/api/v1/status`. Check the status and response headers without copying cookies, credentials or account data.
4. Block just that URL and reopen Limits after the cache expires. Verify a cached or unavailable message and usable personal quota bars. Unblock the URL and choose **Retry**.
5. Use **View → Restore Bundled Frontend** to revert. If cross-origin access stops working, leave browser protections enabled and use the attribution link to check the source.
