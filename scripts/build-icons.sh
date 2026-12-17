#!/usr/bin/env bash
# Renders the icon set into assets/icons/ from scripts/render-icon.html: one vermilion 聴 hanko, drawn from
# the outlined glyph in js/glyph.js, so no font is involved. The icons are committed; run this again only
# when the hanko changes. Requires Chrome and ImageMagick (for favicon.ico).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
source "$ROOT/scripts/lib/headless.sh"
find_chrome
find_magick
OUT="$ROOT/assets/icons"
mkdir -p "$OUT"
serve_repo "$ROOT"
trap 'kill "$SERVER_PID" 2>/dev/null || true' EXIT

icon() {
  local kind="$1" px="$2" file="$3" page title
  page="$(dump "http://127.0.0.1:$PORT/scripts/render-icon.html?kind=$kind&px=$px")"
  title="$(printf '%s' "$page" | title_of)"
  if [ "$title" != "ok" ]; then echo "error: $file did not render: ${title:-no title}" >&2; exit 1; fi
  printf '%s' "$page" | sed -n 's/.*<pre id="png">data:image\/png;base64,\([^<]*\)<\/pre>.*/\1/p' \
    | node -e "process.stdout.write(Buffer.from(require('fs').readFileSync(0, 'utf8').trim(), 'base64'))" > "$OUT/$file"
  echo "  → assets/icons/$file"
}

echo "rendering icons…"
icon favicon 16 favicon-16.png
icon favicon 32 favicon-32.png
icon favicon 48 favicon-48.png
icon scene 180 apple-touch-icon.png
icon scene 192 icon-192.png
icon scene 512 icon-512.png
icon maskable 512 icon-maskable-512.png
"${MAGICK[@]}" "$OUT/favicon-16.png" "$OUT/favicon-32.png" "$OUT/favicon.ico"
echo "done."
