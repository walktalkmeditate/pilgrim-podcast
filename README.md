# Pilgrim on the Path

Real voices from the path. Each episode is one walk, recorded by a pilgrim and narrated by a voice guide.

**[podcast.pilgrimapp.org](https://podcast.pilgrimapp.org)**

The site is the Night Road: an ink-wash night scene under tonight's real moon, then every episode as a station on a brush-stroke path, newest first. Listening opens the Listening Room, where the walk itself is the player: the walk date's sky, a two-voice read-along synced to the words, a seal that breathes with the voice, the whisper's gift at the end and a way to keep walking to the next walk. It is drawn with plain HTML, CSS and JavaScript, with no framework and no npm dependencies. Episodes come from `episodes/episodes.json` and their transcripts from `episodes/transcripts/`, both written by the publishing pipeline; `episodes/voices.json` holds the lines that drift across the hero.

- Tests: `node --test`
- Build: `node scripts/build.mjs` writes the whole site into `_site/` (pages, sitemap, `llms.txt`)
- Preview: `node scripts/build.mjs && python3 -m http.server 8000 -d _site`, then open http://localhost:8000/ (build again after each change)
- Link cards: `bash scripts/build-og.sh` renders `_site/og/` after a build (needs Chrome and ImageMagick)
- Icons: `bash scripts/build-icons.sh` re-renders `assets/icons/`, only needed when the hanko changes
- Real-time checks: `node scripts/probe.mjs URL PROBE.js [width] [height] [--theme=] [--date=] [--reduced-motion] [--scheme=] [--block=] [--episodes=] [--init=] [--tabs=] [--settle=] [--shot=] [--problems]` runs `PROBE.js` (an async function body) in the page and prints its result
- Listening Room checks: with the preview running, `node scripts/check-room.mjs` runs the room's browser checks in `scripts/room-checks/` (a few minutes; pass a name filter as the second argument to run fewer)

Every push to `main` runs `.github/workflows/pages.yml`: the tests, the build and the link cards, then GitHub Pages publishes `_site/`. A failed run leaves the previous site live.

Design: `docs/superpowers/specs/2026-12-16-night-road-redesign-design.md`.

Part of [Pilgrim](https://pilgrimapp.org) — mindful walking.
