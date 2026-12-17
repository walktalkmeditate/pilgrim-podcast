# Sourced by scripts/build-icons.sh and scripts/build-og.sh: find Chrome and ImageMagick, run Chrome
# headless, and serve a folder on a local port so render pages can load the site's own scripts and data.

find_chrome() {
  if [ -n "${CHROME:-}" ] && [ -x "$CHROME" ]; then return; fi
  for c in "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" google-chrome google-chrome-stable chromium chromium-browser; do
    if command -v "$c" >/dev/null 2>&1; then CHROME="$(command -v "$c")"; return; fi
  done
  echo "error: Chrome not found; set CHROME to its path" >&2
  exit 1
}

find_magick() {
  if command -v magick >/dev/null 2>&1; then MAGICK=(magick)
  elif command -v convert >/dev/null 2>&1; then MAGICK=(convert)
  else echo "error: ImageMagick not found (brew install imagemagick)" >&2; exit 1
  fi
}

SANDBOX=()
if [ "$(uname)" = "Linux" ]; then SANDBOX=(--no-sandbox); fi

chrome() {
  "$CHROME" ${SANDBOX[@]+"${SANDBOX[@]}"} --headless --disable-gpu --hide-scrollbars --force-device-scale-factor=1 "$@" 2>/dev/null
}

# Render pages set their title to "ok" once drawn, or to the error that stopped them.
dump() { chrome --virtual-time-budget=8000 --dump-dom "$1"; }
title_of() { grep -o '<title>[^<]*</title>' | head -1 | sed 's/<[^>]*>//g'; }

serve_repo() {
  PORT=$((8700 + RANDOM % 200))
  python3 -m http.server "$PORT" --bind 127.0.0.1 --directory "$1" >/dev/null 2>&1 &
  SERVER_PID=$!
  for _ in $(seq 1 50); do
    if curl -fs "http://127.0.0.1:$PORT/episodes/episodes.json" >/dev/null; then return; fi
    sleep 0.1
  done
  echo "error: the local server on port $PORT did not start" >&2
  exit 1
}
