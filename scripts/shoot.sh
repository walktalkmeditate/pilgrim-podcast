#!/usr/bin/env bash
# scripts/shoot.sh — headless screenshot of the local site for visual checks.
# Goes through scripts/frame.html so the theme can be preset and widths under
# Chrome's ~500px window minimum still work.
# Usage: scripts/shoot.sh NAME [PAGE] [WIDTH] [HEIGHT] [THEME]
set -euo pipefail
NAME="$1"; PAGE="${2:-/}"; W="${3:-1280}"; H="${4:-900}"; THEME="${5:-dark}"
BASE="${BASE:-http://localhost:8000}"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
SRC="$(python3 -c 'import sys, urllib.parse; print(urllib.parse.quote(sys.argv[1], safe=""))' "$PAGE")"
WIN_W=$(( W < 500 ? 500 : W ))
PROFILE="$(mktemp -d)"
trap 'rm -rf "$PROFILE"' EXIT
mkdir -p .shots
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --user-data-dir="$PROFILE" \
  --window-size="$WIN_W,$H" --virtual-time-budget="${BUDGET:-7000}" \
  --screenshot="$PWD/.shots/$NAME.png" "$BASE/scripts/frame.html?w=$W&h=$H&theme=$THEME&src=$SRC" >/dev/null 2>&1
echo ".shots/$NAME.png"
