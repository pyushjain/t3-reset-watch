// Bootstrap the pinned T3 web workspace before any project dependencies exist.
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

const releases = {
  "0.1.16": "64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff",
  "0.1.18": "54edf6af83e72fefa86c2977afdd762b9075101c",
};
const [version, option, ...extra] = process.argv.slice(2);
if (!Object.hasOwn(releases, version) || (option && option !== "--test") || extra.length) {
  console.error("Usage: node build.mjs <0.1.16|0.1.18> [--test]");
  process.exit(1);
}

const root = import.meta.dirname;
const work = mkdtempSync(join(root, ".build-"));
const web = "apps/web/src/components/usage";
const runtime = "packages/client-runtime";
const env = { ...process.env, APP_VERSION: version, T3CODE_WEB_SOURCEMAP: "0" };
delete env.VITE_HTTP_URL;
delete env.VITE_WS_URL;

function run(command, ...args) {
  execFileSync(command, args, { cwd: work, env, stdio: "inherit" });
}

function extendJSON(path, entries) {
  const file = join(work, path);
  const json = JSON.parse(readFileSync(file, "utf8"));
  const target = path.endsWith("/package.json") ? json.exports : json;
  for (const [key, value] of Object.entries(entries)) {
    if (Object.hasOwn(target, key)) throw new Error(`Unexpected existing key ${key} in ${path}`);
    target[key] = value;
  }
  writeFileSync(file, JSON.stringify(json, null, 2) + "\n");
}

try {
  run("git", "init", "--quiet");
  run("git", "remote", "add", "origin", "https://github.com/pingdotgg/t3code.git");
  run(
    "git",
    "sparse-checkout",
    "set",
    "--no-cone",
    "/*",
    "!/*/",
    "/apps/web/",
    "/packages/",
    "/scripts/",
    "/patches/",
    "/oxlint-plugin-t3code/",
    "/infra/task-cache/src/",
    "/assets/prod/t3-black-web-apple-touch-180.png",
    "/third-party-licenses/",
    "/native/libghostty-vt/LICENSE",
    "/apps/server/src/device/deviceToolVersions.json",
    "/apps/server/package.json",
    "/apps/desktop/package.json",
  );
  run(
    "git",
    "fetch",
    "--quiet",
    "--depth=1",
    "--filter=blob:none",
    "--no-tags",
    "origin",
    releases[version],
  );
  run("git", "checkout", "--quiet", "--detach", releases[version]);
  run("git", "apply", join(root, "src/usage.patch"));
  cpSync(join(root, "src/runtime"), join(work, runtime, "src"), { recursive: true });
  cpSync(join(root, "src/web"), join(work, web), { recursive: true });
  extendJSON(`${runtime}/package.json`, {
    "./reset-watch": "./src/resetWatch.ts",
    "./reset-watch-client": "./src/resetWatchClient.ts",
    "./reset-outlook": "./src/resetOutlook.ts",
  });
  const translations = JSON.parse(readFileSync(join(root, "src/translations.json"), "utf8"));
  for (const [locale, messages] of Object.entries(translations)) {
    extendJSON(`apps/web/src/i18n/translations/${locale}.json`, messages);
  }

  run(
    "pnpm",
    "--filter",
    "@t3tools/web...",
    "--filter",
    ".",
    "--filter",
    "./scripts...",
    "--filter",
    "./oxlint-plugin-t3code",
    "install",
    "--frozen-lockfile",
  );
  if (option === "--test") {
    const browserTest = `${web}/ResetWatchCard.browser.test.tsx`;
    // 0.1.16 exported these contracts from the package root.
    if (version === "0.1.16") {
      const file = join(work, browserTest);
      writeFileSync(
        file,
        readFileSync(file, "utf8").replaceAll(/@t3tools\/contracts\/\w+/g, "@t3tools/contracts"),
      );
    }
    run("pnpm", "--dir", "apps/web", "exec", "playwright", "install", "--only-shell", "chromium");
    run(
      "pnpm",
      "exec",
      "vp",
      "test",
      "run",
      `${runtime}/src/resetWatchClient.test.ts`,
      `${runtime}/src/resetOutlook.test.ts`,
      browserTest,
    );
  }
  run("pnpm", "--dir", "apps/web", "exec", "vp", "build");
  copyFileSync(join(root, "LICENSE"), join(work, "apps/web/dist/LICENSE"));
  const archive = `t3-reset-watch-t3-${version}.tar.gz`;
  run("tar", "-czf", archive, "-C", "apps/web/dist", ".");
  mkdirSync(join(root, "dist"), { recursive: true });
  renameSync(join(work, archive), join(root, "dist", archive));
  console.log(`Built dist/${archive}`);
} finally {
  rmSync(work, { recursive: true, force: true });
}
