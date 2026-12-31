#!/usr/bin/env bash
# Validate the web build locally. Keep --dry-run fixed and never pass through arbitrary flags.
set -euo pipefail

if [[ $# != 2 || "$1" != --screenshot || ! -s "$2" || ! -f "$2" ]]; then
  echo "Usage: scripts/reset-watch-package.sh --screenshot <local.webp|local.jpg>" >&2
  exit 1
fi
screenshot="$2"
[[ "$screenshot" == /* ]] || screenshot="$PWD/$screenshot"
cd "$(dirname "$0")/.."

# The CLI checks the root index, symlinks, private files and screenshot format before packing.
exec npx --yes t3extensions@0.6.2 init apps/web/dist --dry-run \
  --name t3-reset-watch --title "T3 Reset Watch" \
  --summary "Public Codex reset announcements and unofficial forecasts in Usage → Limits." \
  --repo https://github.com/pyushjain/t3-reset-watch --github pyushjain \
  --branch main --t3-version 0.1.18 --screenshot "$screenshot" \
  --out t3/t3-reset-watch.json
