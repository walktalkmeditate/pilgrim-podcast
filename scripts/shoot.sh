#!/usr/bin/env bash
# Headless screenshot of the local site for visual checks.
# Writes a small frame page into the git-ignored .shots/ folder (so it is never
# published) that presets the theme and lets widths under Chrome's ~500px
# window minimum work by framing the page at the requested size.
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
cat > .shots/frame.html <<'HTML'
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>frame</title>
<style>html, body { margin: 0; background: #777; } iframe { border: 0; display: block; }</style>
</head>
<body>
<script>
  var q = new URLSearchParams(location.search), target = new URL(q.get('src') || '/', location.origin);
  if (target.origin !== location.origin) throw new Error('frame.html only frames pages from this server');
  try { localStorage.setItem('theme', q.get('theme') || 'dark'); } catch (e) {}
  var frame = document.createElement('iframe');
  frame.width = q.get('w') || 1280;
  frame.height = q.get('h') || 900;
  frame.src = target.pathname + target.search + target.hash;
  document.body.appendChild(frame);
</script>
</body>
</html>
HTML
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --host-resolver-rules="MAP analytics.walktalkmeditate.org ~NOTFOUND" --user-data-dir="$PROFILE" \
  --window-size="$WIN_W,$H" --virtual-time-budget="${BUDGET:-7000}" \
  --screenshot="$PWD/.shots/$NAME.png" "$BASE/.shots/frame.html?w=$W&h=$H&theme=$THEME&src=$SRC" >/dev/null 2>&1
echo ".shots/$NAME.png"
