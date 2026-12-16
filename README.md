# Pilgrim on the Path

Real voices from the path. Each episode is one walk, recorded by a pilgrim and narrated by a voice guide.

**[podcast.pilgrimapp.org](https://podcast.pilgrimapp.org)**

The site is the Night Road: an ink-wash night scene under tonight's real moon, then every episode as a station on a brush-stroke path, newest first. It is drawn with plain HTML, CSS and JavaScript, with no framework and no npm dependencies. Episodes come from `episodes/episodes.json`, which the publishing pipeline writes; `episodes/voices.json` holds the lines that drift across the hero.

- Tests: `node --test`
- Preview: `python3 -m http.server 8000`, then open http://localhost:8000/
- Screenshots: `scripts/shoot.sh NAME [PAGE] [WIDTH] [HEIGHT] [THEME]` writes `.shots/NAME.png`
- Real-time checks: `node scripts/probe.mjs URL PROBE.js [width] [height] [--theme=] [--date=] [--reduced-motion] [--scheme=] [--block=] [--episodes=] [--init=] [--tabs=] [--settle=] [--shot=] [--problems]` runs `PROBE.js` (an async function body) in the page and prints its result

Design: `docs/superpowers/specs/2026-12-16-night-road-redesign-design.md`.

Part of [Pilgrim](https://pilgrimapp.org) — mindful walking.
