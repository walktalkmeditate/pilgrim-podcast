#!/usr/bin/env bash
# Renders the link cards into _site/og/: site.png and ep-N.png for every episode. Each is drawn by
# scripts/render-og.html with the site's own scene code, captured with headless Chrome, and cropped to
# exactly 1200x630 with ImageMagick (Chrome's --screenshot leaves padding at the bottom), the landing's
# method. Run after node scripts/build.mjs. Requires Chrome and ImageMagick.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
source "$ROOT/scripts/lib/headless.sh"
find_chrome
find_magick
OUT="${OG_OUT:-$ROOT/_site/og}"
mkdir -p "$OUT"
RAW="$(mktemp).png"
serve_repo "$ROOT"
trap 'kill "$SERVER_PID" 2>/dev/null || true; rm -f "$RAW"' EXIT

card() {
  local query="$1" out="$2" label="$3" url title
  url="http://127.0.0.1:$PORT/scripts/render-og.html?$query"
  title="$(dump "$url" | title_of || true)"
  if [ "$title" != "ok" ]; then echo "error: $label did not render: ${title:-no title}" >&2; exit 1; fi
  chrome --window-size=1200,670 --virtual-time-budget=8000 --screenshot="$RAW" "$url" >/dev/null
  "${MAGICK[@]}" "$RAW" -crop 1200x630+0+0 +repage -define png:exclude-chunks=date,time "$out"
  echo "  → $out"
}

echo "rendering link cards…"
card "card=site" "$OUT/site.png" "the podcast card"
for n in $(node -e 'for (const e of require(process.argv[1])) console.log(e.number)' "$ROOT/episodes/episodes.json"); do
  card "card=ep&n=$n" "$OUT/ep-$n.png" "episode $n's card"
done
echo "done."
