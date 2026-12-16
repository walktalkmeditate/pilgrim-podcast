# The Night Road (Phase 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the journey page with the Night Road home page: a living ink-wash night hero over a brush-stroke road of episode stations, newest first, in day, night and star themes.

**Architecture:** Plain browser scripts under one `window.Pilgrim` namespace, no bundler and no npm dependencies. Pure logic lives in small modules that also export through `module.exports` (the landing site's pattern), so `node --test` exercises the same code the browser runs. HTML strings come from pure builders, which are tested in Node; DOM, canvas and animation code is verified in headless Chrome. The Listening Room is phase 2: in this phase every "listen" control dispatches a `pilgrim:listen` event that phase 2 subscribes to.

**Tech Stack:** HTML, CSS, ES5-style JavaScript (browser globals plus CommonJS exports), Node 20+ built-in test runner, headless Google Chrome for screenshots, `python3 -m http.server` for local preview.

**Spec:** `docs/superpowers/specs/2026-12-16-night-road-redesign-design.md`. Visual reference: `docs/superpowers/specs/2026-12-16-night-road-redesign/night-road.html` (the "mockup" below). Several steps port mockup functions verbatim: open the mockup, find the named `function`, and copy it whole.

## Global Constraints

- No npm dependencies, no bundler, no framework. Browser files are classic scripts; pure modules end with `if (typeof module !== 'undefined' && module.exports) module.exports = api; else (root.Pilgrim = root.Pilgrim || {}).<name> = api;`.
- Tests: `node --test` from the repo root (Node 20+; the dev machine has Node 26). Test files sit next to their sources as `js/<name>.test.js` and use `require('node:test')` and `require('node:assert/strict')`.
- Theme cookie contract: `theme=light|dark|star`, `Path=/; Max-Age=31536000; SameSite=Lax`, plus `Domain=.pilgrimapp.org` on pilgrimapp.org hosts and `Secure` on https; localStorage `theme` fallback; legacy `pilgrim-theme` migrated on first read; no saved theme means follow `prefers-color-scheme`.
- localStorage keys kept exactly: `whisper-received-N`, `visited-ep-N`, `returned-ep-N`, `scroll-sound`. New keys: `resume-ep-N` (seconds), `seen-newest` (episode number).
- Analytics event names and properties kept exactly; this phase fires `whisper_played` `{number, title, category}`, `share_copied` `{number, title}`, `seal_click` `{number, title, guide}`.
- Anchors: each station's id is `ep-N-<slug>`; `#ep-N` and `#ep-N-<slug>` both scroll to it. Slug = lowercase, runs of non-alphanumerics become `-`, leading and trailing dashes trimmed.
- Palettes (spec table): day `#F3F1EB` paper / `#2C241E` ink / vermilion `#B5442E`; night `#12161D` / `#EEE9DF` / `#C24E36`; star `#0A0A12` / `#E6E1F2` / `#C24E36`, `--mtn-k` 1 / .6 / .3. Breeze's guide color `#1B3A4B` becomes `#7FA6BA` on night and star.
- Hours: dawn 5–7, day 8–16, dusk 17–19, night 20–4. Seasons: Mar–May spring, Jun–Aug summer, Sep–Nov autumn, Dec–Feb winter.
- Transcripts and voices never name people: speakers are Pilgrim A and Pilgrim B.
- Copy uses American English. Code comments explain why, never what.
- Reduced motion (`prefers-reduced-motion: reduce`): no arrival, parallax, particles, birds, voices, meteors, breathing or walker easing; the scene is drawn once.
- Phase 1 and phase 2 share one branch and ship together. Do not deploy this phase alone (the site has no player until phase 2).

## Review Focus

1. **Episodes missing optional fields** (`whisper`, `walkPage`, `walkPageExpires`, `summary`, `location`, `recordingCount`): the station still renders and just leaves the matching piece out. Pinned in Task 9.
2. **Text with HTML-special characters** in titles, summaries, locations and reflections (`&`, `<`, quotes): rendered as text, never as markup. Pinned in Tasks 7 and 9.
3. **Storage that throws** (Safari private mode, blocked cookies): theme, resume, flags and scroll sound degrade silently and never break rendering. Pinned in Task 5; theme and scroll sound go through the same guarded access and are checked by hand in Task 21.
4. **A future breeze-guided episode on night or star**: its seal, meta text and sky star use `#7FA6BA`, not the near-invisible `#1B3A4B`, and re-color when the theme changes. Pinned in Tasks 7 and 9; the re-color on theme change is in Tasks 12 and 16.
5. **Odd hashes**: `#ep-5`, `#ep-5-discernment-is-key`, `#ep-99` (no such episode), `#ep-` and `#listen-5` must not throw, and the arrival is skipped for any `#ep-…` or `#listen-…` hash. Pinned in Tasks 4 and 14.

## File Map

| File | Responsibility |
|---|---|
| `js/astro.js` | dates, moon phase, seasons, hours, meteor showers |
| `js/captions.js` | words for numbers, gaps, runtimes, dates, places, guide names, the cumulative line |
| `js/weather.js` | weather kind, display label, adjective, walk season |
| `js/slug.js` | slugs, anchors, share links, hash parsing |
| `js/resume.js` | safe localStorage: resume times, flags, seen-newest |
| `js/theme.js` | theme cookie and storage, apply, cycle, theme-color |
| `js/glyph.js` | the outlined 聴 path (Noto Serif JP Bold, OFL) |
| `js/ink.js` | SVG string builders: ridges, brush ribbons, moon, hanko, pilgrim, particles, filters, whisper glyphs, guide colors, HTML escaping |
| `js/sky.js` | canvas helpers: stars, season particles, meteors, birds, ink rings, streaks, the page starfield |
| `js/loop.js` | one shared requestAnimationFrame loop that sleeps when nothing needs frames |
| `js/road.js` | station, gap, next-walk and road-end HTML; road mount, brush road line, station actions |
| `js/scroll-sound.js` | the opt-in scroll sound (ported from `main.js`) |
| `js/hero.js` | hero copy, scene, life, sky of walks, voices, listen button, arrival, trail walker |
| `js/site.js` | bootstrap: filters, theme toggle, data loading, error state, `Pilgrim.track`, `Pilgrim.listen`, anchors, layout |
| `js/seal.js` | modified: Node export and an optional color override |
| `episodes/voices.json` | curated lines for voices on the wind |
| `css/tokens.css` | palettes, base elements, grain, theme toggle |
| `css/scene.css` | hanko, ridges, mist, particles, pilgrim, lantern |
| `css/home.css` | hero, hero life, arrival, road, stations, footer, sound pill, responsive |
| `index.html` | rewritten shell |
| `scripts/shoot.sh`, `scripts/frame.html` | headless screenshots at desktop and phone widths |
| removed | `js/main.js`, `js/universe.js`, `js/moon.js`, `css/styles.css` |

## Working Notes

- Preview: `python3 -m http.server 8000` from the repo root, then open `http://localhost:8000/`.
- Headless Chrome cannot make a window narrower than about 500 px and throttles animation under `--virtual-time-budget`. `scripts/shoot.sh` (Task 9) handles phone widths through an iframe page. Motion is checked by calling the module's own tick functions from the DevTools console or a probe, not by trusting a single still.
- A task's "Verify in the browser" step is required. Read the screenshot before marking the step done.

---

### Task 1: Dates, moon, seasons, hours and showers (`astro.js`)

**Files:**
- Create: `js/astro.js`
- Test: `js/astro.test.js`

**Interfaces:**
- Consumes: nothing.
- Produces: `Pilgrim.astro` with `SHOWERS`, `parseDate(iso) → Date` (local noon), `isoDay(date) → 'YYYY-MM-DD'`, `moonPhase(date) → number in [0,1)`, `phaseName(phase) → string` (lowercase, e.g. `'waning gibbous'`), `seasonOf(isoOrDate) → 'spring'|'summer'|'autumn'|'winter'`, `hourOf(date) → 'dawn'|'day'|'dusk'|'night'`, `activeShower(date) → {name, from, to} | null`.

- [ ] **Step 1: Write the failing test**

```js
// js/astro.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const astro = require('./astro.js');

test('moonPhase names the moon on known walk dates', () => {
  const name = iso => astro.phaseName(astro.moonPhase(astro.parseDate(iso)));
  assert.equal(name('2026-11-28'), 'waning gibbous');
  assert.equal(name('2026-12-16'), 'first quarter');
  assert.equal(name('2026-09-12'), 'new moon');
});

test('moonPhase stays within [0, 1)', () => {
  for (let d = 0; d < 90; d++) {
    const p = astro.moonPhase(new Date(2026, 0, 1 + d, 12));
    assert.ok(p >= 0 && p < 1, `phase ${p} on day ${d}`);
  }
});

test('seasonOf follows meteorological seasons for strings and dates', () => {
  assert.equal(astro.seasonOf('2026-02-28'), 'winter');
  assert.equal(astro.seasonOf('2026-03-01'), 'spring');
  assert.equal(astro.seasonOf('2026-05-31'), 'spring');
  assert.equal(astro.seasonOf('2026-06-01'), 'summer');
  assert.equal(astro.seasonOf('2026-08-31'), 'summer');
  assert.equal(astro.seasonOf('2026-09-01'), 'autumn');
  assert.equal(astro.seasonOf('2026-11-30'), 'autumn');
  assert.equal(astro.seasonOf('2026-12-01'), 'winter');
  assert.equal(astro.seasonOf(new Date(2026, 6, 4, 9)), 'summer');
});

test('hourOf buckets the hour into dawn, day, dusk and night', () => {
  const at = h => astro.hourOf(new Date(2026, 11, 16, h, 30));
  assert.equal(at(0), 'night');
  assert.equal(at(4), 'night');
  assert.equal(at(5), 'dawn');
  assert.equal(at(7), 'dawn');
  assert.equal(at(8), 'day');
  assert.equal(at(16), 'day');
  assert.equal(at(17), 'dusk');
  assert.equal(at(19), 'dusk');
  assert.equal(at(20), 'night');
});

test('activeShower finds showers, wraps the new year and prefers the first listed', () => {
  assert.equal(astro.activeShower(new Date(2026, 11, 16)).name, 'Geminids');
  assert.equal(astro.activeShower(new Date(2026, 11, 18)).name, 'Geminids');
  assert.equal(astro.activeShower(new Date(2026, 11, 28)).name, 'Quadrantids');
  assert.equal(astro.activeShower(new Date(2027, 0, 5)).name, 'Quadrantids');
  assert.equal(astro.activeShower(new Date(2026, 3, 20)).name, 'Lyrids');
  assert.equal(astro.activeShower(new Date(2027, 2, 1)), null);
});

test('isoDay formats the local calendar day', () => {
  assert.equal(astro.isoDay(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test js/astro.test.js`
Expected: FAIL with `Cannot find module './astro.js'`.

- [ ] **Step 3: Write the implementation**

```js
// js/astro.js
(function (root) {
  'use strict';

  var SYNODIC_DAYS = 29.530588853;
  var KNOWN_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
  var SHOWERS = [
    { name: 'Quadrantids', from: 1228, to: 112 },
    { name: 'Lyrids', from: 414, to: 430 },
    { name: 'Eta Aquariids', from: 419, to: 528 },
    { name: 'Perseids', from: 717, to: 824 },
    { name: 'Orionids', from: 1002, to: 1107 },
    { name: 'Leonids', from: 1106, to: 1130 },
    { name: 'Geminids', from: 1204, to: 1220 },
    { name: 'Ursids', from: 1217, to: 1226 }
  ];

  function parseDate(iso) {
    var p = iso.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2], 12);
  }
  function toDate(value) { return typeof value === 'string' ? parseDate(value) : value; }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function isoDay(date) { return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate()); }

  function moonPhase(date) {
    var days = (date.getTime() - KNOWN_NEW_MOON) / 864e5;
    return (((days % SYNODIC_DAYS) + SYNODIC_DAYS) % SYNODIC_DAYS) / SYNODIC_DAYS;
  }
  function phaseName(p) {
    return p < .0625 ? 'new moon' : p < .1875 ? 'waxing crescent' : p < .3125 ? 'first quarter' : p < .4375 ? 'waxing gibbous'
      : p < .5625 ? 'full moon' : p < .6875 ? 'waning gibbous' : p < .8125 ? 'last quarter' : p < .9375 ? 'waning crescent' : 'new moon';
  }
  function seasonOf(value) {
    var m = toDate(value).getMonth();
    return m >= 2 && m <= 4 ? 'spring' : m >= 5 && m <= 7 ? 'summer' : m >= 8 && m <= 10 ? 'autumn' : 'winter';
  }
  function hourOf(date) {
    var h = date.getHours();
    return h >= 5 && h < 8 ? 'dawn' : h >= 8 && h < 17 ? 'day' : h >= 17 && h < 20 ? 'dusk' : 'night';
  }
  function activeShower(date) {
    var md = (date.getMonth() + 1) * 100 + date.getDate();
    for (var i = 0; i < SHOWERS.length; i++) {
      var s = SHOWERS[i];
      var inside = s.from <= s.to ? md >= s.from && md <= s.to : md >= s.from || md <= s.to;
      if (inside) return s;
    }
    return null;
  }

  var api = { SHOWERS: SHOWERS, parseDate: parseDate, isoDay: isoDay, moonPhase: moonPhase, phaseName: phaseName, seasonOf: seasonOf, hourOf: hourOf, activeShower: activeShower };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else (root.Pilgrim = root.Pilgrim || {}).astro = api;
})(this);
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `node --test js/astro.test.js`
Expected: PASS, 6 tests.

- [ ] **Step 5: Commit**

```bash
git add js/astro.js js/astro.test.js
git commit -m "feat(night-road): astro module for moon, seasons, hours and showers"
```

---

### Task 2: Words for time, dates and places (`captions.js`)

**Files:**
- Create: `js/captions.js`
- Test: `js/captions.test.js`

**Interfaces:**
- Consumes: `Pilgrim.astro.parseDate`, `Pilgrim.astro.seasonOf`.
- Produces: `Pilgrim.captions` with `numberWord(n)`, `capitalize(s)`, `gapCaption(newerIso, olderIso) → string` (lowercase first letter), `walksSoFar(count)`, `clock(seconds) → '22:46' | '1:28:16'`, `runtime(seconds) → '52 min' | '1 hr 28 min' | '1 hr'`, `talkedFor(seconds)`, `shortDate(iso)`, `longDate(iso)`, `monthDay(iso)`, `weekday(iso)`, `placeLabel(location)`, `cityOf(location)`, `guideName(id)`, `cumulativeLine(episodes)`.

- [ ] **Step 1: Write the failing test**

```js
// js/captions.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const c = require('./captions.js');

test('gapCaption names the time between walks in words', () => {
  assert.equal(c.gapCaption('2026-03-30', '2026-03-30'), 'the same day');
  assert.equal(c.gapCaption('2026-03-31', '2026-03-30'), 'a day passed');
  assert.equal(c.gapCaption('2026-04-14', '2026-04-11'), 'three days passed');
  assert.equal(c.gapCaption('2026-04-26', '2026-04-17'), 'a week passed');
  assert.equal(c.gapCaption('2026-06-24', '2026-06-04'), 'two weeks passed');
  assert.equal(c.gapCaption('2026-07-19', '2026-06-04'), 'a month passed');
  assert.equal(c.gapCaption('2026-11-28', '2026-09-19'), 'two months passed');
  assert.equal(c.gapCaption('2027-12-20', '2026-12-01'), 'a year passed');
  assert.equal(c.gapCaption('2028-12-10', '2026-12-01'), 'two years passed');
});

test('gapCaption adds the season that arrived', () => {
  assert.equal(c.gapCaption('2026-09-12', '2026-08-15'), 'four weeks passed, and autumn arrived');
  assert.equal(c.gapCaption('2026-11-28', '2026-09-12'), 'two months passed');
});

test('numbers stay words up to twenty, then digits', () => {
  assert.equal(c.numberWord(14), 'fourteen');
  assert.equal(c.numberWord(20), 'twenty');
  assert.equal(c.numberWord(25), '25');
  assert.equal(c.walksSoFar(14), 'Fourteen walks so far');
  assert.equal(c.walksSoFar(1), 'One walk so far');
  assert.equal(c.walksSoFar(25), '25 walks so far');
});

test('clock, runtime and talkedFor format durations', () => {
  assert.equal(c.clock(59), '0:59');
  assert.equal(c.clock(1366.7), '22:46');
  assert.equal(c.clock(5296), '1:28:16');
  assert.equal(c.runtime(3120), '52 min');
  assert.equal(c.runtime(5296), '1 hr 28 min');
  assert.equal(c.runtime(3600), '1 hr');
  assert.equal(c.talkedFor(56590), '15 hours and 43 minutes');
  assert.equal(c.talkedFor(3600), '1 hour');
  assert.equal(c.talkedFor(3660), '1 hour and 1 minute');
  assert.equal(c.talkedFor(120), '2 minutes');
});

test('dates read in American English', () => {
  assert.equal(c.shortDate('2026-11-28'), 'Nov 28, 2026');
  assert.equal(c.longDate('2026-11-28'), 'November 28, 2026');
  assert.equal(c.monthDay('2026-11-28'), 'Nov 28');
  assert.equal(c.weekday('2026-11-28'), 'Saturday');
});

test('placeLabel drops a segment the previous one already says; cityOf picks the city', () => {
  assert.equal(c.placeLabel('Northwest Austin, Austin, Texas'), 'Northwest Austin, Texas');
  assert.equal(c.placeLabel('Downtown, Austin, Texas'), 'Downtown, Austin, Texas');
  assert.equal(c.placeLabel('Austin, Texas'), 'Austin, Texas');
  assert.equal(c.cityOf('Northwest Austin, Austin, Texas'), 'Austin');
  assert.equal(c.cityOf('Downtown Austin, Texas'), 'Downtown Austin');
  assert.equal(c.cityOf('Austin'), 'Austin');
  assert.equal(c.cityOf(''), '');
});

test('guideName capitalizes guide ids', () => {
  assert.equal(c.guideName('drift'), 'Drift');
  assert.equal(c.guideName('breeze'), 'Breeze');
});

test('cumulativeLine totals kilometers and talk time', () => {
  const line = c.cumulativeLine([{ distance_km: 4.2, duration: 3600 }, { distance_km: 1.8, duration: 1800 }, { duration: 60 }]);
  assert.equal(line, 'Together, pilgrims have walked 6.0 km and talked for 1 hour and 31 minutes');
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test js/captions.test.js`
Expected: FAIL with `Cannot find module './captions.js'`.

- [ ] **Step 3: Write the implementation**

```js
// js/captions.js
(function (root) {
  'use strict';
  var astro = typeof module !== 'undefined' && module.exports ? require('./astro.js') : root.Pilgrim.astro;

  var NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
    'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];

  function numberWord(n) { return n >= 0 && n < NUMBER_WORDS.length ? NUMBER_WORDS[n] : String(n); }
  function capitalize(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function daysBetween(newerIso, olderIso) { return Math.round((astro.parseDate(newerIso) - astro.parseDate(olderIso)) / 864e5); }

  function elapsed(days) {
    if (days <= 0) return 'the same day';
    if (days === 1) return 'a day passed';
    if (days < 7) return numberWord(days) + ' days passed';
    if (days < 14) return 'a week passed';
    if (days < 30) return numberWord(Math.floor(days / 7)) + ' weeks passed';
    if (days < 60) return 'a month passed';
    if (days < 365) return numberWord(Math.floor(days / 30)) + ' months passed';
    if (days < 730) return 'a year passed';
    return numberWord(Math.floor(days / 365)) + ' years passed';
  }
  function gapCaption(newerIso, olderIso) {
    var text = elapsed(daysBetween(newerIso, olderIso));
    var before = astro.seasonOf(olderIso), after = astro.seasonOf(newerIso);
    return before !== after ? text + ', and ' + after + ' arrived' : text;
  }
  function walksSoFar(count) { return count === 1 ? 'One walk so far' : capitalize(numberWord(count)) + ' walks so far'; }

  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function clock(seconds) {
    var s = Math.max(0, Math.floor(seconds)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return h > 0 ? h + ':' + pad2(m) + ':' + pad2(sec) : m + ':' + pad2(sec);
  }
  function runtime(seconds) {
    var mins = Math.round(seconds / 60), h = Math.floor(mins / 60), m = mins % 60;
    if (!h) return m + ' min';
    return m ? h + ' hr ' + m + ' min' : h + ' hr';
  }
  function plural(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }
  function talkedFor(seconds) {
    var mins = Math.round(seconds / 60), h = Math.floor(mins / 60), m = mins % 60, parts = [];
    if (h) parts.push(plural(h, 'hour'));
    if (m || !h) parts.push(plural(m, 'minute'));
    return parts.join(' and ');
  }

  function formatDate(iso, options) { return astro.parseDate(iso).toLocaleDateString('en-US', options); }
  function shortDate(iso) { return formatDate(iso, { month: 'short', day: 'numeric', year: 'numeric' }); }
  function longDate(iso) { return formatDate(iso, { month: 'long', day: 'numeric', year: 'numeric' }); }
  function monthDay(iso) { return formatDate(iso, { month: 'short', day: 'numeric' }); }
  function weekday(iso) { return formatDate(iso, { weekday: 'long' }); }

  function segments(location) { return String(location || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean); }
  function placeLabel(location) {
    var segs = segments(location);
    return segs.filter(function (s, i) { return i === 0 || segs[i - 1].indexOf(s) < 0; }).join(', ');
  }
  function cityOf(location) {
    var segs = segments(location);
    return segs.length > 1 ? segs[segs.length - 2] : segs[0] || '';
  }
  function guideName(id) { return capitalize(String(id || '')); }

  function cumulativeLine(episodes) {
    var km = 0, talk = 0;
    episodes.forEach(function (ep) { km += ep.distance_km || 0; talk += ep.duration || 0; });
    return 'Together, pilgrims have walked ' + km.toFixed(1) + ' km and talked for ' + talkedFor(talk);
  }

  var api = { numberWord: numberWord, capitalize: capitalize, gapCaption: gapCaption, walksSoFar: walksSoFar, clock: clock, runtime: runtime, talkedFor: talkedFor,
    shortDate: shortDate, longDate: longDate, monthDay: monthDay, weekday: weekday, placeLabel: placeLabel, cityOf: cityOf, guideName: guideName, cumulativeLine: cumulativeLine };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else (root.Pilgrim = root.Pilgrim || {}).captions = api;
})(this);
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `node --test js/captions.test.js`
Expected: PASS, 8 tests.

- [ ] **Step 5: Commit**

```bash
git add js/captions.js js/captions.test.js
git commit -m "feat(night-road): captions module for gaps, durations, dates and places"
```

---

### Task 3: Weather kinds and walk seasons (`weather.js`)

**Files:**
- Create: `js/weather.js`
- Test: `js/weather.test.js`

**Interfaces:**
- Consumes: `Pilgrim.astro.seasonOf`.
- Produces: `Pilgrim.weather` with `weatherKind(text) → 'clear'|'partly'|'overcast'|'wind'|'rain'|'snow'`, `weatherLabel(text)` (splits camelCase words), `weatherAdjective(kind)`, `walkSeason(ep)` (snow weather counts as winter).

- [ ] **Step 1: Write the failing test**

```js
// js/weather.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const w = require('./weather.js');

test('weatherKind maps every weather string the episodes use', () => {
  assert.equal(w.weatherKind('clear, 72°F'), 'clear');
  assert.equal(w.weatherKind('partlyCloudy, 92°F'), 'partly');
  assert.equal(w.weatherKind('overcast, 77°F'), 'overcast');
  assert.equal(w.weatherKind('wind, 24°C'), 'wind');
});

test('weatherKind maps future weather words', () => {
  assert.equal(w.weatherKind('light rain, 60°F'), 'rain');
  assert.equal(w.weatherKind('drizzle'), 'rain');
  assert.equal(w.weatherKind('thunderstorm'), 'rain');
  assert.equal(w.weatherKind('snow, 28°F'), 'snow');
  assert.equal(w.weatherKind('sleet'), 'snow');
  assert.equal(w.weatherKind('fog'), 'overcast');
  assert.equal(w.weatherKind('mostlyCloudy, 70°F'), 'overcast');
  assert.equal(w.weatherKind(''), 'clear');
  assert.equal(w.weatherKind(undefined), 'clear');
});

test('weatherLabel splits camelCase and keeps units', () => {
  assert.equal(w.weatherLabel('partlyCloudy, 92°F'), 'partly cloudy, 92°F');
  assert.equal(w.weatherLabel('clear, 72°F'), 'clear, 72°F');
});

test('weatherAdjective reads naturally after "a"', () => {
  assert.equal(w.weatherAdjective('clear'), 'clear');
  assert.equal(w.weatherAdjective('partly'), 'partly cloudy');
  assert.equal(w.weatherAdjective('overcast'), 'gray');
  assert.equal(w.weatherAdjective('wind'), 'windy');
  assert.equal(w.weatherAdjective('rain'), 'rainy');
  assert.equal(w.weatherAdjective('snow'), 'snowy');
});

test('walkSeason uses the date, and snow always means winter', () => {
  assert.equal(w.walkSeason({ date: '2026-04-01', weather: 'clear, 70°F' }), 'spring');
  assert.equal(w.walkSeason({ date: '2026-04-01', weather: 'snow, 30°F' }), 'winter');
  assert.equal(w.walkSeason({ date: '2026-11-28' }), 'autumn');
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test js/weather.test.js`
Expected: FAIL with `Cannot find module './weather.js'`.

- [ ] **Step 3: Write the implementation**

```js
// js/weather.js
(function (root) {
  'use strict';
  var astro = typeof module !== 'undefined' && module.exports ? require('./astro.js') : root.Pilgrim.astro;

  var ADJECTIVES = { clear: 'clear', partly: 'partly cloudy', overcast: 'gray', wind: 'windy', rain: 'rainy', snow: 'snowy' };

  function weatherKind(text) {
    var l = String(text || '').toLowerCase();
    if (/rain|drizzle|storm|thunder|shower/.test(l)) return 'rain';
    if (/snow|sleet/.test(l)) return 'snow';
    if (/partly/.test(l)) return 'partly';
    if (/overcast|cloud|fog|mist/.test(l)) return 'overcast';
    if (/wind/.test(l)) return 'wind';
    return 'clear';
  }
  function weatherLabel(text) {
    return String(text || '').replace(/\b([a-z]+)([A-Z][a-z]+)\b/g, function (m, a, b) { return a + ' ' + b.toLowerCase(); });
  }
  function weatherAdjective(kind) { return ADJECTIVES[kind] || 'clear'; }
  function walkSeason(ep) { return weatherKind(ep.weather) === 'snow' ? 'winter' : astro.seasonOf(ep.date); }

  var api = { weatherKind: weatherKind, weatherLabel: weatherLabel, weatherAdjective: weatherAdjective, walkSeason: walkSeason };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else (root.Pilgrim = root.Pilgrim || {}).weather = api;
})(this);
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `node --test js/weather.test.js`
Expected: PASS, 5 tests.

- [ ] **Step 5: Commit**

```bash
git add js/weather.js js/weather.test.js
git commit -m "feat(night-road): weather module for kinds, labels and walk seasons"
```

---

### Task 4: Slugs, anchors and hashes (`slug.js`)

**Files:**
- Create: `js/slug.js`
- Test: `js/slug.test.js`

**Interfaces:**
- Consumes: nothing.
- Produces: `Pilgrim.slug` with `slugify(s)`, `episodeAnchor(ep) → 'ep-14-warmth-of-analog'`, `shareLink(ep) → 'https://p.plgr.im/#ep-14-warmth-of-analog'`, `parseEpisodeHash(hash) → number | null`.

- [ ] **Step 1: Write the failing test**

```js
// js/slug.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const slug = require('./slug.js');
const episodes = require('../episodes/episodes.json');

const legacySlugify = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

test('slugify matches the journey page for every published title', () => {
  for (const ep of episodes) assert.equal(slug.slugify(ep.title), legacySlugify(ep.title), ep.title);
  assert.equal(slug.slugify('Warmth Of Analog'), 'warmth-of-analog');
  assert.equal(slug.slugify("  Don't Stop!  "), 'don-t-stop');
});

test('anchors and share links use the slug', () => {
  const ep = { number: 14, title: 'Warmth Of Analog' };
  assert.equal(slug.episodeAnchor(ep), 'ep-14-warmth-of-analog');
  assert.equal(slug.shareLink(ep), 'https://p.plgr.im/#ep-14-warmth-of-analog');
});

test('parseEpisodeHash accepts both anchor forms and rejects everything else', () => {
  assert.equal(slug.parseEpisodeHash('#ep-5'), 5);
  assert.equal(slug.parseEpisodeHash('#ep-5-discernment-is-key'), 5);
  assert.equal(slug.parseEpisodeHash('#ep-99'), 99);
  assert.equal(slug.parseEpisodeHash('#ep-'), null);
  assert.equal(slug.parseEpisodeHash('#ep-12abc'), null);
  assert.equal(slug.parseEpisodeHash('#listen-5'), null);
  assert.equal(slug.parseEpisodeHash(''), null);
  assert.equal(slug.parseEpisodeHash(undefined), null);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test js/slug.test.js`
Expected: FAIL with `Cannot find module './slug.js'`.

- [ ] **Step 3: Write the implementation**

```js
// js/slug.js
(function (root) {
  'use strict';

  function slugify(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }
  function episodeAnchor(ep) { return 'ep-' + ep.number + '-' + slugify(ep.title); }
  function shareLink(ep) { return 'https://p.plgr.im/#' + episodeAnchor(ep); }
  function parseEpisodeHash(hash) {
    var m = String(hash || '').match(/^#ep-(\d+)(?:-|$)/);
    return m ? parseInt(m[1], 10) : null;
  }

  var api = { slugify: slugify, episodeAnchor: episodeAnchor, shareLink: shareLink, parseEpisodeHash: parseEpisodeHash };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else (root.Pilgrim = root.Pilgrim || {}).slug = api;
})(this);
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `node --test js/slug.test.js`
Expected: PASS, 3 tests.

- [ ] **Step 5: Commit**

```bash
git add js/slug.js js/slug.test.js
git commit -m "feat(night-road): slug module for anchors, share links and hashes"
```

---

### Task 5: Safe storage for resume times and flags (`resume.js`)

**Files:**
- Create: `js/resume.js`
- Test: `js/resume.test.js`

**Interfaces:**
- Consumes: nothing.
- Produces: `Pilgrim.resume` with `read(key, storage?)`, `write(key, value, storage?)`, `remove(key, storage?)`, `readResume(n, storage?) → seconds | null`, `saveResume(n, seconds, storage?)`, `clearResume(n, storage?)`, `hasFlag(key, storage?) → boolean`, `setFlag(key, storage?)`, `readSeenNewest(storage?) → number | null`, `saveSeenNewest(n, storage?)`. The optional `storage` argument exists for tests; browsers use `localStorage`. Nothing here ever throws.

- [ ] **Step 1: Write the failing test**

```js
// js/resume.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const r = require('./resume.js');

function memoryStorage() {
  const m = new Map();
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), map: m };
}
const throwing = {
  getItem() { throw new Error('denied'); },
  setItem() { throw new Error('denied'); },
  removeItem() { throw new Error('denied'); }
};

test('resume times round-trip as whole seconds and clear', () => {
  const s = memoryStorage();
  r.saveResume(12, 1366.7, s);
  assert.equal(s.map.get('resume-ep-12'), '1366');
  assert.equal(r.readResume(12, s), 1366);
  r.clearResume(12, s);
  assert.equal(r.readResume(12, s), null);
});

test('readResume ignores missing, zero and garbage values', () => {
  const s = memoryStorage();
  assert.equal(r.readResume(3, s), null);
  s.setItem('resume-ep-3', '0');
  assert.equal(r.readResume(3, s), null);
  s.setItem('resume-ep-3', 'abc');
  assert.equal(r.readResume(3, s), null);
});

test('flags store "1" under the journey page keys', () => {
  const s = memoryStorage();
  assert.equal(r.hasFlag('visited-ep-3', s), false);
  r.setFlag('visited-ep-3', s);
  assert.equal(s.map.get('visited-ep-3'), '1');
  assert.equal(r.hasFlag('visited-ep-3', s), true);
});

test('seen-newest round-trips', () => {
  const s = memoryStorage();
  assert.equal(r.readSeenNewest(s), null);
  r.saveSeenNewest(14, s);
  assert.equal(r.readSeenNewest(s), 14);
});

test('storage that throws degrades to nothing saved', () => {
  assert.doesNotThrow(() => r.saveResume(1, 100, throwing));
  assert.doesNotThrow(() => r.setFlag('visited-ep-1', throwing));
  assert.doesNotThrow(() => r.clearResume(1, throwing));
  assert.equal(r.readResume(1, throwing), null);
  assert.equal(r.hasFlag('visited-ep-1', throwing), false);
  assert.equal(r.readSeenNewest(throwing), null);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test js/resume.test.js`
Expected: FAIL with `Cannot find module './resume.js'`.

- [ ] **Step 3: Write the implementation**

```js
// js/resume.js
(function (root) {
  'use strict';

  function storageOf(storage) {
    if (storage) return storage;
    try { return root.localStorage || null; } catch (e) { return null; }
  }
  function read(key, storage) {
    try { var s = storageOf(storage); return s ? s.getItem(key) : null; } catch (e) { return null; }
  }
  function write(key, value, storage) {
    try { var s = storageOf(storage); if (s) s.setItem(key, String(value)); } catch (e) {}
  }
  function remove(key, storage) {
    try { var s = storageOf(storage); if (s) s.removeItem(key); } catch (e) {}
  }

  function readResume(n, storage) {
    var v = parseFloat(read('resume-ep-' + n, storage));
    return isFinite(v) && v > 0 ? v : null;
  }
  function saveResume(n, seconds, storage) { write('resume-ep-' + n, Math.floor(seconds), storage); }
  function clearResume(n, storage) { remove('resume-ep-' + n, storage); }
  function hasFlag(key, storage) { return read(key, storage) === '1'; }
  function setFlag(key, storage) { write(key, '1', storage); }
  function readSeenNewest(storage) {
    var v = parseInt(read('seen-newest', storage), 10);
    return isFinite(v) ? v : null;
  }
  function saveSeenNewest(n, storage) { write('seen-newest', n, storage); }

  var api = { read: read, write: write, remove: remove, readResume: readResume, saveResume: saveResume, clearResume: clearResume,
    hasFlag: hasFlag, setFlag: setFlag, readSeenNewest: readSeenNewest, saveSeenNewest: saveSeenNewest };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else (root.Pilgrim = root.Pilgrim || {}).resume = api;
})(this);
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `node --test js/resume.test.js`
Expected: PASS, 5 tests.

- [ ] **Step 5: Commit**

```bash
git add js/resume.js js/resume.test.js
git commit -m "feat(night-road): safe storage for resume times and flags"
```

---

### Task 6: Themes and palettes (`theme.js`, `css/tokens.css`)

**Files:**
- Create: `js/theme.js`, `css/tokens.css`
- Test: `js/theme.test.js`

**Interfaces:**
- Consumes: nothing (loads in `<head>` before everything else).
- Produces: `Pilgrim.theme` with `THEMES`, `THEME_COLORS`, `nextTheme(t)`, `toggleLabel(t)`, `themeFromCookie(cookie)`, `themeCookie(theme, hostname, protocol)`, `resolveInitialTheme(saved, prefersDark)`, `isDark(t?)` (true for night and star), and in the browser `current()`, `apply(theme)`, `cycle()`, `init()`. `apply` sets `<html data-theme>`, updates `<meta name="theme-color">`, saves the theme and dispatches `pilgrim:theme` on `document` with `detail.theme`. Loading the script in a browser runs `init()` immediately.

- [ ] **Step 1: Write the failing test**

```js
// js/theme.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const t = require('./theme.js');

test('the toggle cycles day, night, star', () => {
  assert.equal(t.nextTheme('light'), 'dark');
  assert.equal(t.nextTheme('dark'), 'star');
  assert.equal(t.nextTheme('star'), 'light');
  assert.equal(t.nextTheme(undefined), 'dark');
  assert.equal(t.toggleLabel('light'), 'Switch to night');
  assert.equal(t.toggleLabel('dark'), 'Switch to star');
  assert.equal(t.toggleLabel('star'), 'Switch to day');
});

test('themeFromCookie reads only the shared theme cookie', () => {
  assert.equal(t.themeFromCookie('a=1; theme=star; b=2'), 'star');
  assert.equal(t.themeFromCookie('theme=dark'), 'dark');
  assert.equal(t.themeFromCookie('theme=blue'), null);
  assert.equal(t.themeFromCookie('xtheme=dark'), null);
  assert.equal(t.themeFromCookie(''), null);
});

test('themeCookie scopes to .pilgrimapp.org and secures https', () => {
  assert.equal(t.themeCookie('dark', 'podcast.pilgrimapp.org', 'https:'), 'theme=dark; Path=/; Max-Age=31536000; SameSite=Lax; Domain=.pilgrimapp.org; Secure');
  assert.equal(t.themeCookie('light', 'pilgrimapp.org', 'https:'), 'theme=light; Path=/; Max-Age=31536000; SameSite=Lax; Domain=.pilgrimapp.org; Secure');
  assert.equal(t.themeCookie('dark', 'localhost', 'http:'), 'theme=dark; Path=/; Max-Age=31536000; SameSite=Lax');
  assert.equal(t.themeCookie('dark', 'evilpilgrimapp.org', 'https:'), 'theme=dark; Path=/; Max-Age=31536000; SameSite=Lax; Secure');
});

test('resolveInitialTheme prefers the saved theme, then the system', () => {
  assert.equal(t.resolveInitialTheme('star', false), 'star');
  assert.equal(t.resolveInitialTheme(null, true), 'dark');
  assert.equal(t.resolveInitialTheme(null, false), 'light');
  assert.equal(t.resolveInitialTheme('bogus', false), 'light');
});

test('theme colors and darkness', () => {
  assert.deepEqual(t.THEME_COLORS, { light: '#F3F1EB', dark: '#12161D', star: '#0A0A12' });
  assert.equal(t.isDark('light'), false);
  assert.equal(t.isDark('dark'), true);
  assert.equal(t.isDark('star'), true);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test js/theme.test.js`
Expected: FAIL with `Cannot find module './theme.js'`.

- [ ] **Step 3: Write the implementation**

```js
// js/theme.js
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;

  var THEMES = ['light', 'dark', 'star'];
  var THEME_COLORS = { light: '#F3F1EB', dark: '#12161D', star: '#0A0A12' };
  var NAMES = { light: 'day', dark: 'night', star: 'star' };
  var currentTheme = null;

  function isTheme(value) { return THEMES.indexOf(value) >= 0; }
  function nextTheme(theme) { return theme === 'dark' ? 'star' : theme === 'star' ? 'light' : 'dark'; }
  function toggleLabel(theme) { return 'Switch to ' + NAMES[nextTheme(theme)]; }
  function themeFromCookie(cookie) {
    var m = String(cookie || '').match(/(?:^|;\s*)theme=(light|dark|star)\b/);
    return m ? m[1] : null;
  }
  function themeCookie(theme, hostname, protocol) {
    var attrs = 'theme=' + theme + '; Path=/; Max-Age=31536000; SameSite=Lax';
    if (/(^|\.)pilgrimapp\.org$/.test(hostname)) attrs += '; Domain=.pilgrimapp.org';
    if (protocol === 'https:') attrs += '; Secure';
    return attrs;
  }
  function resolveInitialTheme(saved, prefersDark) { return isTheme(saved) ? saved : prefersDark ? 'dark' : 'light'; }
  function current() { return currentTheme || 'light'; }
  function isDark(theme) { return (theme || current()) !== 'light'; }

  // Cookie first so the choice follows the visitor between the landing and
  // the podcast; localStorage covers localhost, where the cookie domain is rejected.
  function readSavedTheme() {
    var fromCookie = themeFromCookie(root.document.cookie);
    if (fromCookie) return fromCookie;
    try {
      var legacy = root.localStorage.getItem('pilgrim-theme');
      if (isTheme(legacy)) {
        root.localStorage.setItem('theme', legacy);
        root.localStorage.removeItem('pilgrim-theme');
        return legacy;
      }
      var stored = root.localStorage.getItem('theme');
      if (isTheme(stored)) return stored;
    } catch (e) {}
    return null;
  }
  function writeSavedTheme(theme) {
    try {
      if (root.localStorage.getItem('theme') !== theme) root.localStorage.setItem('theme', theme);
    } catch (e) {}
    try { root.document.cookie = themeCookie(theme, root.location.hostname, root.location.protocol); } catch (e) {}
  }

  function apply(theme) {
    if (!isTheme(theme)) theme = 'light';
    currentTheme = theme;
    var doc = root.document;
    doc.documentElement.setAttribute('data-theme', theme);
    var meta = doc.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', THEME_COLORS[theme]);
    writeSavedTheme(theme);
    doc.dispatchEvent(new root.CustomEvent('pilgrim:theme', { detail: { theme: theme } }));
  }
  function cycle() { apply(nextTheme(current())); }
  function init() {
    var prefersDark = !!(root.matchMedia && root.matchMedia('(prefers-color-scheme: dark)').matches);
    apply(resolveInitialTheme(readSavedTheme(), prefersDark));
  }

  var api = { THEMES: THEMES, THEME_COLORS: THEME_COLORS, nextTheme: nextTheme, toggleLabel: toggleLabel, themeFromCookie: themeFromCookie,
    themeCookie: themeCookie, resolveInitialTheme: resolveInitialTheme, isDark: isDark, current: current, apply: apply, cycle: cycle, init: init };
  if (isNode) module.exports = api;
  else {
    (root.Pilgrim = root.Pilgrim || {}).theme = api;
    init();
  }
})(this);
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `node --test js/theme.test.js`
Expected: PASS, 5 tests.

- [ ] **Step 5: Write `css/tokens.css`**

```css
/* css/tokens.css */
:root {
  --serif: 'Cormorant Garamond', 'Iowan Old Style', Georgia, serif;
  --ui: 'Lato', 'Helvetica Neue', sans-serif;
  --cjk: 'Hiragino Mincho ProN', 'Yu Mincho', 'Noto Serif CJK JP', serif;
  --paper: #F3F1EB; --paper-rgb: 243, 241, 235;
  --ink: #2C241E; --ink-rgb: 44, 36, 30;
  --mtn-rgb: 44, 36, 30; --mtn-k: 1;
  --stone: #6E5A3E; --pencil: #4F463C; --fog: #B8AFA2;
  --vermilion: #B5442E; --seal-cut: #F7EEE4;
  --lantern-rgb: 222, 146, 58;
  --snow-rgb: 130, 142, 162; --petal-rgb: 214, 140, 160; --firefly-rgb: 196, 160, 80;
  --moon-lit: #FFFCF4; --moon-shade: rgba(44, 36, 30, 0.10);
  --voice-a: #A86B1F; --voice-b: #2F6390; --voice-solo: #8A5A2B;
  --grain-opacity: 0.32;
  --whisper-presence: #1C3A4A; --whisper-lightness: #C2A68C; --whisper-wonder: #A8B7BF; --whisper-gratitude: #C7A14F;
  --whisper-compassion: #A8D8D0; --whisper-courage: #C7B788; --whisper-stillness: #B8956A; --whisper-play: #EB8252;
  color-scheme: light;
}
[data-theme="dark"], [data-theme="star"] {
  --paper: #12161D; --paper-rgb: 18, 22, 29;
  --ink: #EEE9DF; --ink-rgb: 238, 233, 223;
  --mtn-rgb: 206, 214, 226; --mtn-k: 0.6;
  --stone: #B8976E; --pencil: #ABA597; --fog: #6B6E77;
  --vermilion: #C24E36; --seal-cut: #F6E7DA;
  --lantern-rgb: 244, 172, 86;
  --snow-rgb: 246, 246, 252; --petal-rgb: 232, 176, 188; --firefly-rgb: 214, 236, 120;
  --moon-lit: #FBF3DF; --moon-shade: rgba(238, 233, 223, 0.08);
  --voice-a: #E2A65A; --voice-b: #8DB6E4;
  --grain-opacity: 0.2;
  --whisper-presence: #5A8AA0; --whisper-lightness: #C2A68C; --whisper-wonder: #B8C8D0; --whisper-gratitude: #E0B860;
  --whisper-compassion: #A8D8D0; --whisper-courage: #D4C898; --whisper-stillness: #C8A47A; --whisper-play: #FF9968;
  color-scheme: dark;
}
[data-theme="star"] {
  --paper: #0A0A12; --paper-rgb: 10, 10, 18;
  --ink: #E6E1F2; --ink-rgb: 230, 225, 242;
  --mtn-k: 0.3;
  --moon-shade: rgba(230, 225, 242, 0.08);
  --grain-opacity: 0.16;
}

* { box-sizing: border-box; }
html { background: var(--paper); scroll-behavior: smooth; }
body { margin: 0; background: var(--paper); color: var(--ink); font-family: var(--serif); font-size: 19px; line-height: 1.5; -webkit-font-smoothing: antialiased; overflow-x: hidden; transition: background-color .6s ease, color .6s ease; }
button { font: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; }
a { color: inherit; }
:focus-visible { outline: 2px solid var(--vermilion); outline-offset: 3px; }

#sky { position: fixed; inset: 0; width: 100%; height: 100%; z-index: 0; pointer-events: none; transition: opacity .8s; }
[data-theme="light"] #sky { opacity: 0; }
.grain { position: fixed; inset: -50%; z-index: 80; pointer-events: none; opacity: var(--grain-opacity); mix-blend-mode: overlay; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='260' height='260'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .5 0 0 0 0 .48 0 0 0 0 .45 0 0 0 -1.6 1'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.45'/%3E%3C/svg%3E"); }

.theme-toggle { position: fixed; top: 16px; right: 16px; z-index: 60; width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; color: rgba(var(--ink-rgb), .72); transition: color .3s, background-color .3s; }
.theme-toggle:hover { color: var(--ink); background: rgba(var(--ink-rgb), .06); }
.theme-toggle svg { width: 20px; height: 20px; display: block; }

@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
}
```

- [ ] **Step 6: Commit**

```bash
git add js/theme.js js/theme.test.js css/tokens.css
git commit -m "feat(night-road): day, night and star themes with the shared cookie"
```

---

### Task 7: The ink: glyph, SVG builders and seal color (`glyph.js`, `ink.js`, `seal.js`, `css/scene.css`)

**Files:**
- Create: `js/glyph.js`, `js/ink.js`, `css/scene.css`
- Modify: `js/seal.js` (two lines)
- Test: `js/ink.test.js`

**Interfaces:**
- Consumes: `PilgrimSeal.guideColor`.
- Produces:
  - `Pilgrim.glyph` with `TING` (path data in a 100×100 box) and `tingPath(x, y, size) → '<path class="glyph" …/>'`.
  - `Pilgrim.ink` with `clamp`, `smoothstep`, `seeded(text) → () => number`, `escapeHtml(text)`, `guideColor(guide, theme)`, `WHISPER_GLYPHS`, `whisperCategory(url) → category | null`, `ridgePoints(width, baseY, amp, seedText, bumps, roughness, lift) → [{x,y}]`, `pathFrom(points)`, `rangeSvg(id, width, height, points, opts)`, `HERO_LAYERS`, `rangesHtml(seed, width, height, layers) → {html, ridges: {id: points}}`, `catmull(points, segments)`, `ribbon(points, widthAt)`, `pressure(seed) → (u) => number`, `moonPath(phase, cx, cy, r)`, `moonSvg(id, phase)` (inner markup for a `viewBox="0 0 120 120"` svg), `moonGlyphSvg(phase)`, `smoothClosed(points)`, `hankoSvg(seed)`, `pilgrimSvg()`, `particlesHtml(season, seed)`, `filtersSvg()`.
  - `PilgrimSeal.generate(ep, size, colorOverride?)`; `require('./seal.js').PilgrimSeal` works in Node.

- [ ] **Step 1: Write the failing test**

```js
// js/ink.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const ink = require('./ink.js');
const glyph = require('./glyph.js');
const Seal = require('./seal.js').PilgrimSeal;

test('seeded is deterministic per seed', () => {
  const a = ink.seeded('hero'), b = ink.seeded('hero'), c = ink.seeded('road');
  const first = [a(), a(), a()];
  assert.deepEqual([b(), b(), b()], first);
  assert.notDeepEqual([c(), c(), c()], first);
  first.forEach(v => assert.ok(v >= 0 && v < 1));
});

test('ridgePoints spans past both edges and repeats for the same seed', () => {
  const pts = ink.ridgePoints(800, 300, 120, 'hero-far', 3, .66, .75);
  assert.equal(pts.length, 129);
  assert.equal(pts[0].x, -40);
  assert.equal(pts[128].x, 840);
  assert.deepEqual(ink.ridgePoints(800, 300, 120, 'hero-far', 3, .66, .75), pts);
});

test('rangesHtml paints one range per hero layer with depth and mist', () => {
  const { html, ridges } = ink.rangesHtml('hero', 1200, 580, ink.HERO_LAYERS);
  assert.deepEqual(Object.keys(ridges), ['far', 'mid', 'near']);
  assert.equal((html.match(/class="range"/g) || []).length, 3);
  assert.ok(html.includes('data-depth="0.12"'));
  assert.ok(html.includes('data-depth="0.55"'));
  assert.equal((html.match(/class="mist-band"/g) || []).length, 2);
});

test('the hanko draws the outlined 聴, never font text', () => {
  const svg = ink.hankoSvg('hero');
  assert.ok(svg.includes(glyph.TING.slice(0, 40)));
  assert.ok(!svg.includes('<text'));
  assert.equal(svg, ink.hankoSvg('hero'));
});

test('moonPath starts at the top of the disc', () => {
  assert.ok(ink.moonPath(0.5, 60, 60, 21).startsWith('M60 39'));
  assert.ok(ink.moonPath(0.2, 60, 60, 21).startsWith('M60 39'));
});

test('particlesHtml scatters each season\'s own particles', () => {
  const count = (season, cls) => (ink.particlesHtml(season, 'p1').match(new RegExp('class="' + cls + '"', 'g')) || []).length;
  assert.equal(count('spring', 'petal'), 11);
  assert.equal(count('summer', 'firefly'), 12);
  assert.equal(count('autumn', 'leaf'), 9);
  assert.equal(count('winter', 'flake'), 18);
});

test('guideColor lifts breeze on night and star only', () => {
  assert.equal(ink.guideColor('breeze', 'dark'), '#7FA6BA');
  assert.equal(ink.guideColor('breeze', 'star'), '#7FA6BA');
  assert.equal(ink.guideColor('breeze', 'light'), '#1B3A4B');
  assert.equal(ink.guideColor('drift', 'dark'), '#C2A68C');
});

test('the seal accepts a color override', () => {
  const ep = { number: 99, title: 'Test Walk', date: '2026-12-01', guide: 'breeze', weather: 'clear', duration: 1800, recordingCount: 1 };
  const svg = Seal.generate(ep, 120, '#7FA6BA');
  assert.ok(svg.includes('#7FA6BA'));
  assert.ok(!svg.includes('#1B3A4B'));
});

test('whisperCategory reads known categories only', () => {
  assert.equal(ink.whisperCategory('https://cdn.pilgrimapp.org/audio/whisper/whisper-play-4.aac'), 'play');
  assert.equal(ink.whisperCategory('https://cdn.pilgrimapp.org/audio/whisper/whisper-presence-6.aac'), 'presence');
  assert.equal(ink.whisperCategory('https://cdn.pilgrimapp.org/audio/whisper/whisper-joy-1.aac'), null);
  assert.equal(ink.whisperCategory(undefined), null);
});

test('escapeHtml neutralizes markup', () => {
  assert.equal(ink.escapeHtml('<b>"Tom & Jerry\'s"</b>'), '&lt;b&gt;&quot;Tom &amp; Jerry&#39;s&quot;&lt;/b&gt;');
  assert.equal(ink.escapeHtml(undefined), '');
});

test('filtersSvg defines every filter the scene uses', () => {
  const svg = ink.filtersSvg();
  ['rough', 'brush-edge', 'soft-1', 'soft-2', 'wash-blur', 'sealtex'].forEach(id => assert.ok(svg.includes('id="' + id + '"'), id));
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test js/ink.test.js`
Expected: FAIL with `Cannot find module './ink.js'`.

- [ ] **Step 3: Make `seal.js` loadable in Node and accept a color override**

In `js/seal.js`, change the first line of `generate`'s color lookup and the closing line:

```js
// before
  function generate(ep, size) {
    size = size || 120;
    var cx = size / 2;
    var cy = size / 2;
    var outerR = size * 0.44;
    var color = GUIDE_COLORS[ep.guide] || '#B8AFA2';
// after
  function generate(ep, size, colorOverride) {
    size = size || 120;
    var cx = size / 2;
    var cy = size / 2;
    var outerR = size * 0.44;
    var color = colorOverride || GUIDE_COLORS[ep.guide] || '#B8AFA2';
```

```js
// before
})(window);
// after
})(typeof window !== 'undefined' ? window : module.exports);
```

- [ ] **Step 4: Write `js/glyph.js`**

The path is 聴 from Noto Serif JP Bold (SIL Open Font License), outlined once and normalized to a 100×100 box, so the seal never depends on a CJK font being installed.

```js
// js/glyph.js
(function (root) {
  'use strict';

  var TING = 'M39.2 14.9H82.7L88.8 7.1Q88.8 7.1 90.7 8.6Q92.6 10.1 95.2 12.2Q97.8 14.3 99.8 16.2Q99.5 17.9 96.9 17.9H40ZM47.7 51.3H88.8V54.2H47.7ZM62 1.4 77.3 2.6Q77.2 3.7 76.4 4.4Q75.7 5.2 73.6 5.5V29.4H62ZM42 28.1V23.7L53 28.1H83.8L88.7 22.6L98.3 29.8Q97.8 30.5 97 31Q96.1 31.4 94.5 31.8V55.9Q94.5 56.3 92.1 57.3Q89.8 58.2 86 58.2H84.2V31H51.8V57.5Q51.8 58 49.7 59Q47.6 60 43.7 60H42ZM57 28.3H65.1V52.8H57ZM70.4 28.3H78.6V52.8H70.4ZM53.9 63.5 67.2 64.7Q67 66.8 64.2 67.3V85.6Q64.2 86.4 64.6 86.8Q65 87.2 66.6 87.2H72.1Q73.6 87.2 74.9 87.2Q76.3 87.2 76.9 87Q78.2 87 78.9 86.1Q79.5 85.2 80.5 82.7Q81.4 80.2 82.4 77H83.6L83.9 86.3Q85.9 87.3 86.5 88.2Q87.2 89.1 87.2 90.6Q87.2 92.7 85.7 94.1Q84.2 95.5 80.7 96.2Q77.1 97 71 97H63.6Q59.5 97 57.4 96.2Q55.3 95.4 54.6 93.5Q53.9 91.5 53.9 88.2ZM46.4 65.2H48Q50.7 73.3 50 79.1Q49.3 85 46.8 87.8Q45.7 89.1 43.7 89.6Q41.8 90 40.1 89.3Q38.4 88.7 37.4 86.9Q36.3 84.6 37.2 82.4Q38.1 80.3 40.3 78.9Q41.7 77.6 43.2 75.4Q44.6 73.3 45.6 70.5Q46.5 67.8 46.4 65.2ZM60.6 56.3Q67.2 56.8 71.1 58.6Q74.9 60.3 76.7 62.5Q78.5 64.8 78.5 67Q78.6 69.2 77.3 70.7Q76.1 72.3 74 72.6Q71.9 72.8 69.4 71.3Q68.8 68.8 67.3 66.1Q65.7 63.5 63.7 61.1Q61.7 58.7 59.7 57.2ZM82.7 63.6Q89.5 66.4 93.3 69.7Q97.2 73 98.7 76.4Q100.2 79.7 100 82.6Q99.7 85.4 98.2 87.1Q96.7 88.8 94.4 88.9Q92.2 88.9 89.8 86.7Q89.7 82.9 88.5 78.8Q87.3 74.8 85.4 71Q83.6 67.2 81.5 64.2ZM0.7 8.8H30.3L36.3 1.1Q36.3 1.1 38.2 2.7Q40.1 4.2 42.7 6.2Q45.4 8.2 47.3 10Q46.9 11.7 44.5 11.7H1.6ZM7.1 9H17.6V75.2Q17.6 75.3 15.3 75.8Q13.1 76.2 9 76.2H7.1ZM13 29.4H31.9V32.4H13ZM13 50.1H31.9V53H13ZM0 74.5Q2.8 74.2 7.9 73.5Q13 72.7 19.4 71.6Q25.9 70.5 32.6 69.4L32.8 70.5Q28.6 73.1 22.2 77.1Q15.8 81.1 6.8 86Q6 88.3 3.8 88.7ZM26.2 9H36.9V95.7Q36.9 96.2 34.5 97.6Q32.2 98.9 28.1 98.9H26.2Z';

  function tingPath(x, y, size) {
    return '<path class="glyph" d="' + TING + '" transform="translate(' + x + ' ' + y + ') scale(' + (size / 100) + ')"/>';
  }

  var api = { TING: TING, tingPath: tingPath };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else (root.Pilgrim = root.Pilgrim || {}).glyph = api;
})(this);
```

- [ ] **Step 5: Write `js/ink.js`**

Functions marked "verbatim" are copied whole from the mockup's `<script>`, unchanged.

```js
// js/ink.js
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var glyph = isNode ? require('./glyph.js') : root.Pilgrim.glyph;
  var Seal = isNode ? require('./seal.js').PilgrimSeal : root.PilgrimSeal;

  var NIGHT_GUIDE_COLORS = { breeze: '#7FA6BA' };
  var WHISPER_GLYPHS = {
    presence: '<circle cx="16" cy="16" r="3" fill="currentColor"/><circle cx="16" cy="16" r="9" fill="none" stroke="currentColor" stroke-width="1.5"/>',
    lightness: '<circle cx="9" cy="22" r="1.8" fill="currentColor"/><circle cx="16" cy="16" r="1.5" fill="currentColor"/><circle cx="22" cy="9" r="1.2" fill="currentColor"/>',
    wonder: '<line x1="16" y1="6" x2="16" y2="26" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><line x1="6" y1="16" x2="26" y2="16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><line x1="9" y1="9" x2="23" y2="23" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><line x1="9" y1="23" x2="23" y2="9" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>',
    gratitude: '<path d="M16 25 C9 19 6 14 9 11 C12 8 15 11 16 13 C17 11 20 8 23 11 C26 14 23 19 16 25 Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>',
    compassion: '<circle cx="12" cy="16" r="6" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="20" cy="16" r="6" fill="none" stroke="currentColor" stroke-width="1.5"/>',
    courage: '<path d="M16 6 C19 11 22 14 22 19 C22 22.5 19.3 25 16 25 C12.7 25 10 22.5 10 19 C10 14 13 11 16 6 Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
    stillness: '<circle cx="16" cy="16" r="3.5" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="16" cy="16" r="7" fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.55"/><circle cx="16" cy="16" r="10.5" fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.28"/>',
    play: '<path d="M7 18 Q11 8 15 14 T22 14 Q25 13 25 11" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>'
  };
  var FILTERS = [
    '<filter id="rough" x="-10%" y="-60%" width="120%" height="220%"><feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="4" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="2.4" xChannelSelector="R" yChannelSelector="G"/></filter>',
    '<filter id="brush-edge" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.42" numOctaves="2" seed="21" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="1.6" xChannelSelector="R" yChannelSelector="G"/></filter>',
    '<filter id="soft-1" x="-10%" y="-60%" width="120%" height="220%"><feGaussianBlur stdDeviation="2.6"/></filter>',
    '<filter id="soft-2" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation="0.9"/></filter>',
    '<filter id="wash-blur" x="-5%" y="-200%" width="110%" height="500%"><feGaussianBlur stdDeviation="9"/></filter>',
    '<filter id="sealtex" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="3" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -5 0 0 0 4.1" result="speck"/><feComposite in="SourceGraphic" in2="speck" operator="in" result="sp"/><feTurbulence type="fractalNoise" baseFrequency="0.07" numOctaves="2" seed="11" result="w"/><feDisplacementMap in="sp" in2="w" scale="1.2" xChannelSelector="R" yChannelSelector="G"/></filter>'
  ];
  var HERO_LAYERS = [
    { id: 'far', base: .5, amp: .5, ampWide: 40, bumps: 3, lift: .75, alpha: .16, blur: 'soft-1', wash: 30, edge: .3, edgeW: 1, folds: 1, foldGap: .08, lamp: .8, depth: .12, mist: .56, mistDur: 74 },
    { id: 'mid', base: .68, amp: .36, ampWide: 20, bumps: 4, lift: .6, alpha: .26, blur: 'soft-2', wash: 24, edge: .55, edgeW: 1.2, folds: 2, foldGap: .07, depth: .3, mist: .76, mistDur: 52 },
    { id: 'near', base: .86, amp: .22, bumps: 5, lift: .4, alpha: .4, wash: 20, edge: .8, edgeW: 1.5, folds: 1, foldGap: .06, trees: 26, depth: .55 }
  ];

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function smoothstep(t) { return t * t * (3 - 2 * t); }
  // seeded: verbatim from the mockup.
  function escapeHtml(text) {
    return String(text == null ? '' : text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function guideColor(guide, theme) {
    return theme !== 'light' && NIGHT_GUIDE_COLORS[guide] ? NIGHT_GUIDE_COLORS[guide] : Seal.guideColor(guide);
  }
  function whisperCategory(url) {
    var m = String(url || '').match(/whisper-([a-z]+)-\d+\.[a-z0-9]+$/i), cat = m ? m[1].toLowerCase() : null;
    return cat && WHISPER_GLYPHS[cat] ? cat : null;
  }

  // ridgePoints, pathFrom, rangeSvg: verbatim from the mockup.

  function rangesHtml(seed, width, height, layers) {
    var wide = width > 760, html = '', ridges = {};
    layers.forEach(function (L) {
      var o = { base: height * L.base, amp: height * L.amp + (wide ? L.ampWide || 0 : 0), bumps: wide ? L.bumps : Math.max(2, L.bumps - 2), lift: wide ? L.lift : 0,
        alpha: L.alpha, blur: L.blur, wash: L.wash, edge: L.edge, edgeW: L.edgeW, folds: L.folds, foldGap: height * L.foldGap,
        trees: wide ? L.trees : Math.round((L.trees || 0) / 2.5), lamp: L.lamp };
      var pts = ridgePoints(width, o.base, o.amp, seed + '-' + L.id, o.bumps, .66, o.lift);
      ridges[L.id] = pts;
      html += '<div class="range" data-depth="' + (L.depth || 0) + '">' + rangeSvg(seed + '-' + L.id, width, height, pts, o) +
        (L.mist ? '<div class="mist-band" style="top:' + (L.mist * 100) + '%;--dur:' + (L.mistDur || 60) + 's"></div>' : '') + '</div>';
    });
    return { html: html, ridges: ridges };
  }

  // catmull, ribbon, pressure, moonPath, smoothClosed, pilgrimSvg, particlesHtml: verbatim from the mockup.

  function moonSvg(id, phase) {
    return '<defs><radialGradient id="halo-' + id + '"><stop offset="0.18" style="stop-color:var(--moon-lit);stop-opacity:.7"/><stop offset="0.45" style="stop-color:var(--moon-lit);stop-opacity:.18"/><stop offset="1" style="stop-color:var(--moon-lit);stop-opacity:0"/></radialGradient></defs>' +
      '<circle cx="60" cy="60" r="60" fill="url(#halo-' + id + ')"/><circle cx="60" cy="60" r="21" style="fill:var(--moon-shade)"/><path d="' + moonPath(phase, 60, 60, 21) + '" style="fill:var(--moon-lit)"/><circle cx="60" cy="60" r="21" fill="none" style="stroke:rgba(var(--ink-rgb),.14)" stroke-width=".6"/>';
  }
  function moonGlyphSvg(phase) {
    return '<svg class="moon-glyph" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7.4" style="fill:rgba(var(--ink-rgb),.12)"/><path d="' + moonPath(phase, 9, 9, 7.4) + '" style="fill:var(--ink)"/><circle cx="9" cy="9" r="7.4" fill="none" style="stroke:rgba(var(--ink-rgb),.4)" stroke-width=".6"/></svg>';
  }
  function hankoSvg(seed) {
    var r = seeded(seed), inset = 2.2;
    var c = [{ x: inset + r() * .8, y: inset + r() * .8 }, { x: 40 - inset - r() * .8, y: inset + r() * .8 }, { x: 40 - inset - r() * .8, y: 40 - inset - r() * .8 }, { x: inset + r() * .8, y: 40 - inset - r() * .8 }];
    var pts = [];
    for (var s = 0; s < 4; s++) {
      var a = c[s], b = c[(s + 1) % 4];
      for (var i = 0; i < 9; i++) { var t = i / 9, w = (r() - .5) * .9; pts.push({ x: a.x + (b.x - a.x) * t - ((b.y - a.y) / 36) * w, y: a.y + (b.y - a.y) * t + ((b.x - a.x) / 36) * w }); }
    }
    pts.push(pts[0]);
    return '<svg viewBox="0 0 40 40" aria-hidden="true"><g filter="url(#sealtex)"><path class="body" d="' + smoothClosed(pts) + '"/>' +
      '<rect class="frame" x="5.4" y="5.4" width="29.2" height="29.2" rx="1.6" stroke-dasharray="' + (26 + r() * 30).toFixed(1) + ' 1.6 ' + (40 + r() * 20).toFixed(1) + ' 1.4"/>' +
      glyph.tingPath(10, 10, 20) + '</g></svg>';
  }
  function filtersSvg() {
    return '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>' + FILTERS.join('') + '</defs></svg>';
  }

  var api = { clamp: clamp, smoothstep: smoothstep, seeded: seeded, escapeHtml: escapeHtml, guideColor: guideColor, WHISPER_GLYPHS: WHISPER_GLYPHS,
    whisperCategory: whisperCategory, ridgePoints: ridgePoints, pathFrom: pathFrom, rangeSvg: rangeSvg, HERO_LAYERS: HERO_LAYERS, rangesHtml: rangesHtml,
    catmull: catmull, ribbon: ribbon, pressure: pressure, moonPath: moonPath, moonSvg: moonSvg, moonGlyphSvg: moonGlyphSvg, smoothClosed: smoothClosed,
    hankoSvg: hankoSvg, pilgrimSvg: pilgrimSvg, particlesHtml: particlesHtml, filtersSvg: filtersSvg };
  if (isNode) module.exports = api;
  else (root.Pilgrim = root.Pilgrim || {}).ink = api;
})(this);
```

Replace each "verbatim" comment with the mockup function of that name: `seeded`; `ridgePoints`, `pathFrom`, `rangeSvg`; `catmull`, `ribbon`, `pressure`, `moonPath`, `smoothClosed`, `pilgrimSvg`, `particlesHtml`. Delete the comment lines afterward.

- [ ] **Step 6: Run the test to verify it passes**

Run: `node --test js/ink.test.js`
Expected: PASS, 11 tests. Also run `node --test` to confirm the earlier suites still pass.

- [ ] **Step 7: Write `css/scene.css`**

```css
/* css/scene.css */
.hanko { position: relative; display: inline-block; width: 46px; height: 46px; flex: none; }
.hanko svg { width: 100%; height: 100%; display: block; }
.hanko .body { fill: var(--vermilion); }
.hanko .frame { fill: none; stroke: var(--seal-cut); stroke-width: 1.1; opacity: .8; }
.hanko .glyph { fill: var(--seal-cut); }

.range { position: absolute; inset: 0; will-change: transform; }
.range svg { position: absolute; left: 0; top: 0; overflow: visible; }
.mist-band { position: absolute; left: -25%; width: 150%; height: 120px; margin-top: -60px; pointer-events: none; filter: blur(4px); animation: mist-drift var(--dur) ease-in-out infinite alternate;
  background: radial-gradient(ellipse 22% 50% at 20% 50%, rgba(var(--mtn-rgb), calc(.14 * var(--mtn-k))), rgba(var(--mtn-rgb), 0)), radial-gradient(ellipse 26% 42% at 55% 55%, rgba(var(--mtn-rgb), calc(.12 * var(--mtn-k))), rgba(var(--mtn-rgb), 0)), radial-gradient(ellipse 20% 46% at 86% 45%, rgba(var(--mtn-rgb), calc(.13 * var(--mtn-k))), rgba(var(--mtn-rgb), 0)); }
@keyframes mist-drift { from { transform: translateX(-6%); } to { transform: translateX(6%); } }

.moon-cap { font-family: var(--ui); font-size: 11px; letter-spacing: .1em; color: rgba(var(--ink-rgb), .45); text-transform: lowercase; white-space: nowrap; }
.moon-glyph { width: 17px; height: 17px; flex: none; }

.particles { position: absolute; inset: -20px -40px; overflow: hidden; pointer-events: none; z-index: 1; }
.leaf { position: absolute; top: -20px; width: 9px; height: 5px; border-radius: 9px 0; background: var(--c); opacity: 0; animation: fall var(--d) linear var(--delay) infinite; }
.petal { position: absolute; top: -20px; width: 8px; height: 5px; border-radius: 60% 40% 60% 0; background: rgba(var(--petal-rgb), .9); opacity: 0; animation: fall var(--d) linear var(--delay) infinite; }
@keyframes fall { 0% { opacity: 0; transform: translate(0, 0) rotate(0); } 10% { opacity: .55; } 50% { transform: translate(calc(var(--sway) * 1px), 220px) rotate(200deg); } 90% { opacity: .45; } 100% { opacity: 0; transform: translate(calc(var(--sway) * -0.4px), 460px) rotate(420deg); } }
.flake { position: absolute; top: -20px; width: var(--s); height: var(--s); border-radius: 50%; background: radial-gradient(circle, rgba(var(--snow-rgb), .95), rgba(var(--snow-rgb), 0) 70%); opacity: 0; animation: snowfall var(--d) linear var(--delay) infinite; }
@keyframes snowfall { 0% { opacity: 0; transform: translate(0, 0); } 12% { opacity: .85; } 50% { transform: translate(calc(var(--sway) * .5px), 230px); } 88% { opacity: .6; } 100% { opacity: 0; transform: translate(calc(var(--sway) * -.3px), 460px); } }
.firefly { position: absolute; width: 3px; height: 3px; border-radius: 50%; background: rgb(var(--firefly-rgb)); box-shadow: 0 0 9px 2px rgba(var(--firefly-rgb), .6); opacity: 0; animation: firefly var(--d) ease-in-out var(--delay) infinite; }
@keyframes firefly { 0% { opacity: 0; transform: translate(0, 0); } 18% { opacity: .9; } 30% { opacity: .08; } 50% { opacity: .85; transform: translate(calc(var(--sway) * 1px), -60px); } 64% { opacity: .05; } 80% { opacity: .75; } 100% { opacity: 0; transform: translate(calc(var(--sway) * -.6px), -110px); } }

.lantern-glow { position: absolute; width: 130px; height: 130px; border-radius: 50%; pointer-events: none; transform: translate(-50%, -50%); background: radial-gradient(circle, rgba(var(--lantern-rgb), .5) 0%, rgba(var(--lantern-rgb), .2) 26%, rgba(var(--lantern-rgb), .05) 52%, transparent 70%); }
@keyframes breath { 0%, 100% { opacity: .85; transform: translate(-50%, -50%) scale(1); } 50% { opacity: .5; transform: translate(-50%, -50%) scale(.9); } }
@keyframes bob { from { transform: translateY(0); } to { transform: translateY(-1.6px); } }
@keyframes staff { 0%, 100% { transform: rotate(-5deg); } 50% { transform: rotate(6deg); } }
.walking .p-all { animation: bob .62s ease-in-out infinite alternate; }
.walking .p-staff { animation: staff 1.24s ease-in-out infinite; transform-origin: 13px 38px; }

@media (prefers-reduced-motion: reduce) {
  .particles { display: none; }
  .mist-band, .lantern-glow, .walking .p-all, .walking .p-staff { animation: none !important; }
}
```

- [ ] **Step 8: Commit**

```bash
git add js/glyph.js js/ink.js js/ink.test.js js/seal.js css/scene.css
git commit -m "feat(night-road): ink module with ridges, moon, outlined hanko and particles"
```

---

### Task 8: Canvas helpers and the shared frame loop (`sky.js`, `loop.js`)

**Files:**
- Create: `js/sky.js`, `js/loop.js`
- Test: `js/sky.test.js`

**Interfaces:**
- Consumes: `Pilgrim.ink.seeded`.
- Produces:
  - `Pilgrim.sky` with `SEASON_COUNT`, `cssVar(name)`, `sizeCanvas(canvas)` (caps DPR at 2), `makeStars(n, seed, yMax)`, `drawStars(ctx, stars, w, h, time, alpha, dy)`, `seasonParticles(season, w, h, rand, scale)`, `drawSeasonParticles(ctx, list, season, time, dt, wind, w, h, dark)`, `spawnMeteor(W, H, rand?)`, `drawMeteors(ctx, meteors, dt, inkRgb, dark) → alive`, `spawnFlock(season, W, H, rand?)`, `drawFlocks(ctx, flocks, dt, time, w, inkRgb, dark) → alive`, `drawRings(ctx, rings, dt, inkRgb) → alive`.
  - `Pilgrim.loop` (browser only) with `add(task)`, where `task(dt, time) → true` keeps frames coming, and `wake(seconds)`. Scrolling wakes the loop for 1.5 s, resizing and returning to the tab for 0.5 s; otherwise it sleeps.

- [ ] **Step 1: Write the failing test**

```js
// js/sky.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const sky = require('./sky.js');
const ink = require('./ink.js');

function fakeContext() {
  const calls = [];
  return new Proxy({ calls }, {
    get(target, key) {
      if (key in target) return target[key];
      return (...args) => { calls.push(key); return { addColorStop() {} }; };
    },
    set(target, key, value) { target[key] = value; return true; }
  });
}

test('seasonParticles uses each season\'s count and keeps fireflies low', () => {
  assert.equal(sky.seasonParticles('winter', 1000, 600, ink.seeded('a'), 1).length, 70);
  assert.equal(sky.seasonParticles('spring', 1000, 600, ink.seeded('a'), 1).length, 34);
  assert.equal(sky.seasonParticles('autumn', 1000, 600, ink.seeded('a'), 1).length, 26);
  assert.equal(sky.seasonParticles('winter', 1000, 600, ink.seeded('a'), .5).length, 35);
  const flies = sky.seasonParticles('summer', 1000, 600, ink.seeded('a'), 1);
  assert.equal(flies.length, 30);
  flies.forEach(p => assert.ok(p.y >= 600 * .45 && p.y <= 600 * .98));
});

test('flocks are geese in autumn and winter, swallows otherwise', () => {
  const geese = sky.spawnFlock('winter', 1200, 700, ink.seeded('f'));
  assert.equal(geese.birds.length, 7);
  assert.equal(Math.abs(geese.vx), 46);
  const swallows = sky.spawnFlock('summer', 1200, 700, ink.seeded('f'));
  assert.equal(swallows.birds.length, 5);
  assert.equal(Math.abs(swallows.vx), 92);
});

test('makeStars is deterministic and normalized', () => {
  const stars = sky.makeStars(50, 'sky', .6);
  assert.deepEqual(sky.makeStars(50, 'sky', .6), stars);
  stars.forEach(s => { assert.ok(s.x >= 0 && s.x < 1); assert.ok(s.y >= 0 && s.y < .6); });
});

test('rings and meteors expire after their lifetimes', () => {
  const ctx = fakeContext();
  assert.equal(sky.drawRings(ctx, [{ x: 0, y: 0, t: 1.95 }], .1, '0,0,0').length, 0);
  assert.equal(sky.drawRings(ctx, [{ x: 0, y: 0, t: 0 }], .1, '0,0,0').length, 1);
  const meteor = sky.spawnMeteor(1000, 600, ink.seeded('m'));
  assert.equal(sky.drawMeteors(ctx, [meteor], 2, '0,0,0', true).length, 0);
  assert.equal(sky.drawMeteors(ctx, [sky.spawnMeteor(1000, 600, ink.seeded('m'))], .1, '0,0,0', true).length, 1);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test js/sky.test.js`
Expected: FAIL with `Cannot find module './sky.js'`.

- [ ] **Step 3: Write `js/sky.js`**

`drawStars` and `drawSeasonParticles` are verbatim from the mockup. The other drawing functions are the mockup's `drawHeroBack` and `drawHeroFront` split into one function per effect.

```js
// js/sky.js
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var ink = isNode ? require('./ink.js') : root.Pilgrim.ink;

  var SEASON_COUNT = { winter: 70, spring: 34, summer: 30, autumn: 26 };

  function cssVar(name) { return root.getComputedStyle(root.document.documentElement).getPropertyValue(name).trim(); }
  function sizeCanvas(c) {
    var dpr = Math.min(2, root.devicePixelRatio || 1);
    c.width = c.clientWidth * dpr; c.height = c.clientHeight * dpr;
    c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function makeStars(n, seed, yMax) {
    var r = ink.seeded(seed), s = [];
    for (var i = 0; i < n; i++) s.push({ x: r(), y: r() * yMax, r: .4 + r() * r() * 1.6, ph: r() * 6.3, per: 2.5 + r() * 4, warm: r() < .12 });
    return s;
  }
  // drawStars: verbatim from the mockup.

  function seasonParticles(season, w, h, rand, scale) {
    var out = [], n = Math.round(SEASON_COUNT[season] * (scale == null ? 1 : scale));
    for (var i = 0; i < n; i++) out.push({ x: rand() * w, y: season === 'summer' ? h * (.45 + .53 * rand()) : rand() * h, v: .4 + rand() * .6, s: .6 + rand() * rand() * 2.2, ph: rand() * 6.3, rot: rand() * 6, vr: (rand() - .5) * 2, hue: rand(), vx: 0, vy: 0 });
    return out;
  }
  // drawSeasonParticles: verbatim from the mockup.

  function spawnMeteor(W, H, rand) {
    rand = rand || Math.random;
    return { x: W * (.35 + rand() * .6), y: H * (.02 + rand() * .18), vx: -(240 + rand() * 160), vy: 130 + rand() * 90, t: 0, dur: .95 };
  }
  function drawMeteors(ctx, meteors, dt, inkRgb, dark) {
    var alive = meteors.filter(function (m) { m.t += dt; return m.t < m.dur; });
    ctx.lineCap = 'round';
    alive.forEach(function (m) {
      var k = m.t / m.dur, e = 1 - Math.pow(1 - k, 2), hx = m.x + m.vx * e, hy = m.y + m.vy * e, len = 150 * (k < .2 ? k / .2 : 1 - (k - .2) * .6);
      var ang = Math.atan2(m.vy, m.vx), tx = hx - Math.cos(ang) * len, ty = hy - Math.sin(ang) * len, a = k < .8 ? 1 : (1 - k) / .2;
      var g = ctx.createLinearGradient(tx, ty, hx, hy);
      g.addColorStop(0, dark ? 'rgba(240,236,255,0)' : 'rgba(' + inkRgb + ',0)');
      g.addColorStop(1, dark ? 'rgba(240,236,255,' + (.9 * a).toFixed(3) + ')' : 'rgba(' + inkRgb + ',' + (.5 * a).toFixed(3) + ')');
      ctx.strokeStyle = g; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
    });
    return alive;
  }
  function spawnFlock(season, W, H, rand) {
    rand = rand || Math.random;
    var dir = rand() < .5 ? 1 : -1, birds = [], cold = season === 'autumn' || season === 'winter', i;
    if (cold) {
      birds.push({ dx: 0, dy: 0, s: 6, rate: 5, ph: 0 });
      for (i = 1; i <= 3; i++) {
        birds.push({ dx: -i * 19, dy: -i * 10, s: 5.6, rate: 5, ph: i * .9 });
        birds.push({ dx: -i * 19, dy: i * 10, s: 5.6, rate: 5, ph: i * .7 + .4 });
      }
    } else {
      for (i = 0; i < 5; i++) birds.push({ dx: -rand() * 70, dy: (rand() - .5) * 40, s: season === 'summer' ? 3.6 : 4.4, rate: season === 'summer' ? 11 : 8.5, ph: rand() * 6 });
    }
    var speed = cold ? 46 : 92;
    return { x: dir > 0 ? -90 : W + 90, y: H * (.28 + rand() * .14), vx: dir * speed, dir: dir, birds: birds };
  }
  function drawFlocks(ctx, flocks, dt, time, w, inkRgb, dark) {
    var alive = flocks.filter(function (f) { f.x += f.vx * dt; return f.x > -320 && f.x < w + 320; });
    ctx.strokeStyle = 'rgba(' + inkRgb + ',' + (dark ? .55 : .62) + ')'; ctx.lineWidth = 1.25; ctx.lineCap = 'round';
    alive.forEach(function (f) {
      f.birds.forEach(function (b) {
        var x = f.x + b.dx * f.dir, y = f.y + b.dy + Math.sin(time * .8 + b.ph) * 3, s = b.s, wy = -s * (.35 + .45 * Math.sin(time * b.rate + b.ph));
        ctx.beginPath(); ctx.moveTo(x - s, y + wy); ctx.quadraticCurveTo(x - s * .45, y - s * .12, x, y); ctx.quadraticCurveTo(x + s * .45, y - s * .12, x + s, y + wy); ctx.stroke();
      });
    });
    return alive;
  }
  function drawRings(ctx, rings, dt, inkRgb) {
    var alive = rings.filter(function (g) { g.t += dt; return g.t < 2; });
    alive.forEach(function (g) {
      var k = g.t / 2, e = 1 - Math.pow(1 - k, 3);
      ctx.strokeStyle = 'rgba(' + inkRgb + ',' + (.5 * (1 - k)).toFixed(3) + ')'; ctx.lineWidth = 1.8 * (1 - k) + .3;
      ctx.beginPath(); ctx.arc(g.x, g.y, 6 + e * 120, 0, 6.283); ctx.stroke();
      if (k < .5) {
        var blot = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, 26);
        blot.addColorStop(0, 'rgba(' + inkRgb + ',' + (.35 * (1 - k * 2)).toFixed(3) + ')'); blot.addColorStop(1, 'rgba(' + inkRgb + ',0)');
        ctx.fillStyle = blot; ctx.beginPath(); ctx.arc(g.x, g.y, 26, 0, 6.283); ctx.fill();
      }
    });
    return alive;
  }

  var api = { SEASON_COUNT: SEASON_COUNT, cssVar: cssVar, sizeCanvas: sizeCanvas, makeStars: makeStars, drawStars: drawStars, seasonParticles: seasonParticles,
    drawSeasonParticles: drawSeasonParticles, spawnMeteor: spawnMeteor, drawMeteors: drawMeteors, spawnFlock: spawnFlock, drawFlocks: drawFlocks, drawRings: drawRings };
  if (isNode) module.exports = api;
  else (root.Pilgrim = root.Pilgrim || {}).sky = api;
})(this);
```

Replace the two "verbatim" comments with the mockup's `drawStars` and `drawSeasonParticles`.

- [ ] **Step 4: Run the test to verify it passes**

Run: `node --test js/sky.test.js`
Expected: PASS, 4 tests.

- [ ] **Step 5: Write `js/loop.js`**

```js
// js/loop.js
(function (root) {
  'use strict';
  var tasks = [], rafId = 0, last = 0, awakeUntil = 0;

  function frame(tm) {
    rafId = 0;
    var time = tm / 1000, dt = last ? Math.min(.05, time - last) : 1 / 60, more = false;
    last = time;
    for (var i = 0; i < tasks.length; i++) if (tasks[i](dt, time)) more = true;
    if (more || tm < awakeUntil) rafId = root.requestAnimationFrame(frame);
    else last = 0;
  }
  function start() { if (!rafId) rafId = root.requestAnimationFrame(frame); }
  function add(task) { tasks.push(task); start(); }
  function wake(seconds) { awakeUntil = Math.max(awakeUntil, root.performance.now() + seconds * 1000); start(); }

  root.addEventListener('scroll', function () { wake(1.5); }, { passive: true });
  root.addEventListener('resize', function () { wake(.5); });
  root.document.addEventListener('visibilitychange', function () { if (!root.document.hidden) wake(.5); });

  (root.Pilgrim = root.Pilgrim || {}).loop = { add: add, wake: wake };
})(this);
```

- [ ] **Step 6: Commit**

```bash
git add js/sky.js js/sky.test.js js/loop.js
git commit -m "feat(night-road): canvas helpers and a frame loop that sleeps"
```

---

### Task 9: Road HTML builders (`road.js`, pure part)

**Files:**
- Create: `js/road.js`
- Test: `js/road.test.js`

**Interfaces:**
- Consumes: `astro`, `captions`, `weather`, `slug`, `ink`, `PilgrimSeal.generate(ep, size, color)`.
- Produces: `Pilgrim.road` with `SEASON_KANJI`, `APP_STORE_URL`, `isWalkExpired(ep, now)`, `metaLine(ep, theme)`, `seasonMarks(episodesNewestFirst) → [season|null]`, `stationHtml(ep, ctx)`, `frontierHtml(nextNumber, season)`, `gapHtml(newer, older)`, `reflectionsOf(episodes)`, `roadEndHtml(episodes, reflectionIndex)`, `roadHtml(episodesNewestFirst, contextFor(ep) → ctx, visitorSeason, reflectionIndex)`.
- The station context `ctx` is `{ theme, now: Date, visited, returnedSeen, whisperReceived, resumeAt: seconds|null, newest, seasonMark: season|null }`. Markup hooks used by later tasks: `.station[data-episode][data-guide]`, `.station-seal[data-seal]` (a button), `[data-listen]` (+ optional `data-at`), `[data-whisper]`, `[data-copy]`, `[data-returned]`, `.koan-cycle`, `.station.frontier[data-frontier]`.

- [ ] **Step 1: Write the failing test**

```js
// js/road.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const road = require('./road.js');
const episodes = require('../episodes/episodes.json');

const base = { theme: 'dark', now: new Date(2026, 11, 16), visited: false, returnedSeen: false, whisperReceived: false, resumeAt: null, newest: false, seasonMark: null };
const ep14 = episodes.find(e => e.number === 14);
const bare = { number: 20, title: 'Bare Walk', date: '2027-01-10', guide: 'stone', duration: 1800 };
const newestFirst = episodes.slice().sort((a, b) => b.number - a.number);

test('a station carries its anchor, seal, moon, meta and actions', () => {
  const html = road.stationHtml(ep14, { ...base, newest: true });
  [
    'id="ep-14-warmth-of-analog"', 'data-episode="14"', 'class="seal-svg"', 'class="moon-glyph"', 'Nov 28, 2026 · waning gibbous',
    '<span class="badge">newest</span>', '52 min', '3 recordings', 'Northwest Austin, Texas', 'clear, 72°F', 'data-listen="14"',
    'data-whisper="14"', 'a whisper of play', 'the walk ↗', 'data-copy="14"', '<h3 class="st-title">Warmth Of Analog</h3>'
  ].forEach(part => assert.ok(html.includes(part), part));
});

test('a station leaves out what an episode does not have', () => {
  const html = road.stationHtml(bare, base);
  assert.ok(html.includes('30 min'));
  ['data-whisper', 'the walk', 'st-summary', 'recording', 'badge', 'class="waiting"', 'season-mark'].forEach(part => assert.ok(!html.includes(part), part));
});

test('text is escaped everywhere it is printed', () => {
  const odd = { ...bare, title: 'Rock & <Roll>', summary: 'He said "hi" & left', location: 'A <b>place</b>, Texas' };
  const html = road.stationHtml(odd, base);
  assert.ok(html.includes('Rock &amp; &lt;Roll&gt;'));
  assert.ok(html.includes('He said &quot;hi&quot; &amp; left'));
  assert.ok(html.includes('A &lt;b&gt;place&lt;/b&gt;, Texas'));
  assert.ok(!html.includes('<Roll>'));
  assert.ok(!html.includes('<b>place'));
});

test('an expired walk page swaps once for the returned line', () => {
  const expired = { ...ep14, walkPageExpires: '2026-12-01' };
  const first = road.stationHtml(expired, base);
  assert.ok(first.includes('data-returned="14"'));
  assert.ok(first.includes('the walk ↗'));
  assert.ok(first.includes('This walk has returned to the trail.'));
  const seen = road.stationHtml(expired, { ...base, returnedSeen: true });
  assert.ok(seen.includes('This walk has returned to the trail.'));
  assert.ok(!seen.includes('the walk ↗'));
  assert.ok(!seen.includes('data-returned'));
});

test('a resume time shows the waiting pilgrim and a continue button', () => {
  const html = road.stationHtml(ep14, { ...base, resumeAt: 1366.4 });
  assert.ok(html.includes('class="waiting"'));
  assert.ok(html.includes('You stopped at 22:46.'));
  assert.ok(html.includes('data-listen="14" data-at="1366"'));
});

test('breeze is lifted on night and star, in the seal and the meta line', () => {
  const breeze = { ...bare, guide: 'breeze' };
  const dark = road.stationHtml(breeze, base);
  assert.ok(dark.includes('#7FA6BA'));
  assert.ok(!dark.includes('#1B3A4B'));
  assert.ok(road.stationHtml(breeze, { ...base, theme: 'light' }).includes('#1B3A4B'));
});

test('season marks fall on the first station of each run of a season', () => {
  const marks = road.seasonMarks([
    { date: '2026-11-28' }, { date: '2026-09-12' }, { date: '2026-08-15' }, { date: '2026-07-19' }, { date: '2026-04-01', weather: 'snow' }
  ]);
  assert.deepEqual(marks, ['autumn', null, 'summer', null, 'winter']);
});

test('gaps read the time between walks', () => {
  assert.equal(road.gapHtml({ date: '2026-09-12' }, { date: '2026-08-15' }), '<div class="gap"><p>Four weeks passed, and autumn arrived</p></div>');
});

test('the road opens with the next walk and ends where the path began', () => {
  const html = road.roadHtml(newestFirst, () => ({ ...base }), 'winter', 0);
  const top = newestFirst[0];
  assert.ok(html.includes('data-frontier="' + (top.number + 1) + '"'));
  assert.ok(html.indexOf('data-frontier="') < html.indexOf('data-episode="' + top.number + '"'));
  assert.equal((html.match(/<section class="station" id=/g) || []).length, newestFirst.length);
  assert.equal((html.match(/class="gap"/g) || []).length, newestFirst.length - 1);
  assert.equal((html.match(/class="badge"/g) || []).length, 1);
  assert.ok(html.includes('Where the path began: <em>Just Begin Walking</em>, Austin, March 30, 2026.'));
  assert.ok(html.includes('Together, pilgrims have walked'));
});

test('the road end offers another reflection when there is more than one', () => {
  const html = road.roadEndHtml(newestFirst, 1);
  const reflections = road.reflectionsOf(newestFirst);
  assert.ok(html.includes('class="koan-text"'));
  assert.equal(html.includes('koan-cycle'), reflections.length > 1);
});

test('no episodes means no road', () => {
  assert.equal(road.roadHtml([], () => ({ ...base }), 'winter', 0), '');
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test js/road.test.js`
Expected: FAIL with `Cannot find module './road.js'`.

- [ ] **Step 3: Write the implementation**

```js
// js/road.js
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var P = isNode ? null : root.Pilgrim;
  var astro = isNode ? require('./astro.js') : P.astro;
  var captions = isNode ? require('./captions.js') : P.captions;
  var weather = isNode ? require('./weather.js') : P.weather;
  var slug = isNode ? require('./slug.js') : P.slug;
  var ink = isNode ? require('./ink.js') : P.ink;
  var Seal = isNode ? require('./seal.js').PilgrimSeal : root.PilgrimSeal;
  var esc = ink.escapeHtml;

  var SEASON_KANJI = { spring: '春', summer: '夏', autumn: '秋', winter: '冬' };
  var APP_STORE_URL = 'https://apps.apple.com/app/pilgrim-mindful-walking/id6760921056';
  var PLAY_ICON = '<svg viewBox="0 0 10 12" aria-hidden="true"><path d="M0 0L10 6L0 12Z"/></svg>';
  var DOT = '<span class="dot">·</span>';

  function isWalkExpired(ep, now) {
    return !!(ep.walkPage && ep.walkPageExpires && new Date(ep.walkPageExpires + 'T00:00:00') < now);
  }
  function metaLine(ep, theme) {
    var parts = [captions.runtime(ep.duration)];
    if (ep.recordingCount) parts.push(ep.recordingCount + (ep.recordingCount === 1 ? ' recording' : ' recordings'));
    parts.push('<span class="guide" style="color:' + ink.guideColor(ep.guide, theme) + '">' + esc(captions.guideName(ep.guide)) + '</span>');
    if (ep.location) parts.push(esc(captions.placeLabel(ep.location)));
    if (ep.weather) parts.push(esc(weather.weatherLabel(ep.weather)));
    return parts.join(DOT);
  }
  function seasonMarks(episodes) {
    var previous = null;
    return episodes.map(function (ep) {
      var season = weather.walkSeason(ep), mark = season !== previous ? season : null;
      previous = season;
      return mark;
    });
  }

  function walkLinkHtml(ep, ctx) {
    if (!ep.walkPage) return '';
    var link = '<a class="act-link walk-link" href="' + esc(ep.walkPage) + '" target="_blank" rel="noopener">the walk ↗</a>';
    var returned = '<span class="walk-returned">This walk has returned to the trail.</span>';
    if (!isWalkExpired(ep, ctx.now)) return link;
    return ctx.returnedSeen ? returned : '<span class="walk-returned-swap" data-returned="' + ep.number + '">' + link + returned + '</span>';
  }
  function whisperHtml(ep, ctx) {
    var cat = ink.whisperCategory(ep.whisper);
    if (!cat) return '';
    return '<button type="button" class="act whisper-btn whisper-' + cat + (ctx.whisperReceived ? ' received' : '') + '" data-whisper="' + ep.number + '" aria-label="Play a whisper of ' + cat + ' from the guest">' +
      '<span class="whisper-icon"><svg viewBox="0 0 32 32" aria-hidden="true">' + ink.WHISPER_GLYPHS[cat] + '</svg></span>a whisper of ' + cat + '</button>';
  }
  function resumeHtml(ep, resumeAt) {
    if (!resumeAt) return '';
    var at = captions.clock(resumeAt);
    return '<p class="resume">You stopped at ' + at + '. The pilgrim is waiting there. <button type="button" data-listen="' + ep.number + '" data-at="' + Math.floor(resumeAt) + '">continue from ' + at + '</button></p>';
  }

  function stationHtml(ep, ctx) {
    var phase = astro.moonPhase(astro.parseDate(ep.date));
    return '<section class="station' + (ctx.visited ? ' visited' : '') + '" id="' + slug.episodeAnchor(ep) + '" data-episode="' + ep.number + '" data-guide="' + esc(ep.guide) + '">' +
      (ctx.seasonMark ? '<span class="season-mark" aria-hidden="true">' + SEASON_KANJI[ctx.seasonMark] + '</span>' : '') +
      ink.particlesHtml(weather.walkSeason(ep), 'p' + ep.number) +
      '<button type="button" class="station-seal" data-seal="' + ep.number + '" aria-label="Listen to episode ' + ep.number + ', ' + esc(ep.title) + '">' + Seal.generate(ep, 136, ink.guideColor(ep.guide, ctx.theme)) + '</button>' +
      (ctx.resumeAt ? '<div class="waiting" aria-hidden="true"><div class="lantern-glow"></div>' + ink.pilgrimSvg() + '</div>' : '') +
      '<div class="station-body">' +
      '<div class="st-head">' + ink.moonGlyphSvg(phase) + '<span class="st-ep">Episode ' + ep.number + '</span><span class="st-phase">' + captions.shortDate(ep.date) + ' · ' + astro.phaseName(phase) + '</span>' + (ctx.newest ? '<span class="badge">newest</span>' : '') + '</div>' +
      '<h3 class="st-title">' + esc(ep.title) + '</h3>' +
      (ep.summary ? '<p class="st-summary">' + esc(ep.summary) + '</p>' : '') +
      '<p class="st-meta">' + metaLine(ep, ctx.theme) + '</p>' +
      '<div class="st-actions"><button type="button" class="act listen-act" data-listen="' + ep.number + '"><span class="mini-ring">' + PLAY_ICON + '</span>listen</button>' +
      whisperHtml(ep, ctx) + walkLinkHtml(ep, ctx) + '<button type="button" class="act-link copy-link" data-copy="' + ep.number + '">copy link</button></div>' +
      resumeHtml(ep, ctx.resumeAt) + '</div></section>';
  }

  function frontierSealSvg(number) {
    return '<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" fill="none" style="stroke:rgba(var(--ink-rgb),.35)" stroke-width="1" stroke-dasharray="2 5" filter="url(#rough)"/>' +
      '<circle cx="60" cy="60" r="42" fill="none" style="stroke:rgba(var(--ink-rgb),.18)" stroke-width=".8" stroke-dasharray="1 7"/>' +
      '<text x="60" y="64" text-anchor="middle" font-family="Lato" font-weight="300" font-size="24" style="fill:rgba(var(--ink-rgb),.35)">' + number + '</text></svg>';
  }
  function frontierHtml(nextNumber, season) {
    return '<section class="station frontier" data-frontier="' + nextNumber + '"><div class="mist" aria-hidden="true"></div>' + ink.particlesHtml(season, 'pfrontier') +
      '<div class="station-seal" aria-hidden="true">' + frontierSealSvg(nextNumber) + '</div>' +
      '<div class="station-body"><p class="kicker">The next walk</p><h3 class="st-title">Not yet walked</h3>' +
      '<p class="st-summary">The path keeps going. Walk with Pilgrim, share the walk, and the next voice on it could be yours.</p>' +
      '<div class="st-actions"><a class="act-link" href="' + APP_STORE_URL + '" target="_blank" rel="noopener">Pilgrim on the App Store ↗</a></div></div></section>';
  }
  function gapHtml(newer, older) { return '<div class="gap"><p>' + captions.capitalize(captions.gapCaption(newer.date, older.date)) + '</p></div>'; }
  function reflectionsOf(episodes) {
    return episodes.slice().sort(function (a, b) { return a.number - b.number; }).map(function (e) { return e.reflection; }).filter(Boolean);
  }
  function roadEndHtml(episodes, reflectionIndex) {
    if (!episodes.length) return '';
    var first = episodes.reduce(function (a, b) { return a.number < b.number ? a : b; });
    var reflections = reflectionsOf(episodes), city = captions.cityOf(first.location);
    var html = '<div class="road-end"><div class="road-end-body">' +
      '<p class="began">Where the path began: <em>' + esc(first.title) + '</em>' + (city ? ', ' + esc(city) : '') + ', ' + captions.longDate(first.date) + '.</p>' +
      '<p class="cumulative">' + esc(captions.cumulativeLine(episodes)) + '</p>';
    if (reflections.length) {
      html += '<div class="koan"><p class="koan-text">' + esc(reflections[reflectionIndex % reflections.length]) + '</p>' +
        (reflections.length > 1 ? '<button type="button" class="koan-cycle" aria-label="Show another reflection">❦</button>' : '') + '</div>';
    }
    return html + '</div></div>';
  }
  function roadHtml(episodes, contextFor, visitorSeason, reflectionIndex) {
    if (!episodes.length) return '';
    var marks = seasonMarks(episodes), html = frontierHtml(episodes[0].number + 1, visitorSeason);
    episodes.forEach(function (ep, i) {
      if (i > 0) html += gapHtml(episodes[i - 1], ep);
      var ctx = contextFor(ep);
      ctx.newest = i === 0;
      ctx.seasonMark = marks[i];
      html += stationHtml(ep, ctx);
    });
    return html + roadEndHtml(episodes, reflectionIndex);
  }

  var api = { SEASON_KANJI: SEASON_KANJI, APP_STORE_URL: APP_STORE_URL, isWalkExpired: isWalkExpired, metaLine: metaLine, seasonMarks: seasonMarks, stationHtml: stationHtml,
    frontierHtml: frontierHtml, gapHtml: gapHtml, reflectionsOf: reflectionsOf, roadEndHtml: roadEndHtml, roadHtml: roadHtml };
  if (isNode) module.exports = api;
  else (root.Pilgrim = root.Pilgrim || {}).road = api;
})(this);
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `node --test js/road.test.js`
Expected: PASS, 11 tests.

- [ ] **Step 5: Commit**

```bash
git add js/road.js js/road.test.js
git commit -m "feat(night-road): road HTML builders for stations, gaps, next walk and road end"
```

---

### Task 10: The page shell and the rendered road (`index.html`, `site.js`, `css/home.css`)

**Files:**
- Modify: `index.html` (rewrite), `js/road.js` (add `mount`), `.gitignore`
- Create: `js/site.js`, `css/home.css`, `scripts/shoot.sh`, `scripts/frame.html`
- Delete: `js/main.js`, `js/universe.js`, `js/moon.js`, `css/styles.css`

**Interfaces:**
- Consumes: everything from Tasks 1–9.
- Produces:
  - `Pilgrim.track(event, props)` (umami wrapper) and `Pilgrim.listen(number, at)`, which sets `visited-ep-N` and dispatches `pilgrim:listen` with `detail: { number, at }`.
  - `Pilgrim.road.mount({ root, episodes, onListen, track }) → { layout(), newestSeal() }`. In this task `layout()` returns `null`; Task 11 makes it return `{ pts, top }`.
  - Page ids used later: `#hero`, `#hero-glow`, `#hero-back`, `#walk-sky`, `#hero-hanko`, `#newest-title`, `#newest-meta`, `#statement-rest`, `#listen-cta`, `#listen-sub`, `#cta-corona`, `#hero-moon-svg`, `#hero-moon-cap`, `#hero-ridges`, `#hero-line`, `#hero-voices`, `#hero-front`, `#trail-walker`, `#road`, `#road-line`, `#road-inner`, `#theme-toggle`, `#scroll-sound-invite`, `#sky`.
  - `scripts/shoot.sh NAME [PAGE] [WIDTH] [HEIGHT] [THEME]` writes `.shots/NAME.png`.

- [ ] **Step 1: Remove the journey page's scripts and styles**

```bash
git rm js/main.js js/universe.js js/moon.js css/styles.css
```

- [ ] **Step 2: Rewrite `index.html`**

Keep the existing `<head>` metadata (description, Open Graph, Twitter, canonical, icons, JSON-LD, analytics); phase 3 replaces it.

```html
<!DOCTYPE html>
<html lang="en" data-theme="light">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Pilgrim on the Path</title>
  <meta name="description" content="Real voices from the path. Each episode is one walk, recorded by a pilgrim and narrated by a voice guide.">
  <meta property="og:title" content="Pilgrim on the Path">
  <meta property="og:description" content="Real voices from the path. Each episode is one walk, recorded by a pilgrim and narrated by a voice guide.">
  <meta property="og:type" content="website">
  <meta property="og:url" content="https://podcast.pilgrimapp.org">
  <meta property="og:image" content="https://podcast.pilgrimapp.org/assets/og-image.png">
  <link rel="canonical" href="https://podcast.pilgrimapp.org">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="Pilgrim on the Path">
  <meta name="twitter:description" content="Real voices from the path. Each episode is one walk, recorded by a pilgrim and narrated by a voice guide.">
  <meta name="twitter:image" content="https://podcast.pilgrimapp.org/assets/og-image.png">
  <meta name="theme-color" content="#F3F1EB">
  <link rel="icon" href="assets/pilgrim-logo.png" type="image/png">
  <link rel="apple-touch-icon" href="assets/pilgrim-logo.png">
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "PodcastSeries",
    "name": "Pilgrim on the Path",
    "description": "Real voices from the path. Each episode is one walk, recorded by a pilgrim and narrated by a voice guide.",
    "url": "https://podcast.pilgrimapp.org",
    "webFeed": "https://podcast.pilgrimapp.org/feed.xml"
  }
  </script>
  <script defer src="https://analytics.walktalkmeditate.org/script.js" data-website-id="46fe819f-c491-4ef9-b020-cbe4d9cd0c32"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;1,300;1,400&family=Lato:wght@300;400;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="css/tokens.css">
  <link rel="stylesheet" href="css/scene.css">
  <link rel="stylesheet" href="css/home.css">
  <link rel="alternate" type="application/rss+xml" title="Pilgrim on the Path" href="feed.xml">
  <script src="js/theme.js"></script>
</head>
<body class="pre-arrival">
  <canvas id="sky" aria-hidden="true"></canvas>
  <div class="grain" aria-hidden="true"></div>
  <button class="theme-toggle" id="theme-toggle" type="button" aria-label="Change theme"></button>
  <button class="scroll-sound-invite hidden" id="scroll-sound-invite" type="button">scroll with sound</button>

  <header class="hero pre" id="hero">
    <div class="hero-glow" id="hero-glow"></div>
    <canvas class="hero-back" id="hero-back" aria-hidden="true"></canvas>
    <div class="walk-sky" id="walk-sky"></div>
    <div class="hero-title">
      <span class="hanko" id="hero-hanko" aria-hidden="true"></span>
      <h1 class="vertical">Pilgrim on the Path</h1>
    </div>
    <div class="hero-copy">
      <p class="kicker">Newest on the path</p>
      <p class="newest-title" id="newest-title"></p>
      <p class="newest-meta" id="newest-meta"></p>
      <div class="hairline"></div>
      <p class="statement"><strong>Real voices from the path.</strong> <span class="rest" id="statement-rest"></span></p>
      <button class="listen-cta" id="listen-cta" type="button" hidden>
        <span class="play-ring"><canvas class="cta-corona" id="cta-corona" aria-hidden="true"></canvas><svg viewBox="0 0 10 12" aria-hidden="true"><path d="M0 0L10 6L0 12Z"/></svg></span>
        <span class="lbl">Listen to the newest walk<span class="sub" id="listen-sub"></span></span>
      </button>
    </div>
    <div class="hero-moon"><svg id="hero-moon-svg" viewBox="0 0 120 120" aria-hidden="true"></svg><span class="moon-cap" id="hero-moon-cap"></span></div>
    <div class="hero-ridges" id="hero-ridges" aria-hidden="true"></div>
    <svg class="hero-line" id="hero-line" aria-hidden="true"></svg>
    <div class="hero-voices" id="hero-voices" aria-hidden="true"></div>
    <canvas class="hero-front" id="hero-front" aria-hidden="true"></canvas>
    <div class="hero-cue" aria-hidden="true">walk the path ↓</div>
  </header>
  <div class="trail-walker" id="trail-walker" aria-hidden="true"></div>

  <main class="road" id="road">
    <svg class="road-line" id="road-line" aria-hidden="true"></svg>
    <div class="road-inner" id="road-inner"></div>
  </main>

  <footer class="footer">
    <nav class="footer-links">
      <a href="https://pilgrimapp.org">Pilgrim</a>
      <a href="https://apps.apple.com/app/pilgrim-mindful-walking/id6760921056">App Store</a>
      <a href="https://github.com/walktalkmeditate" target="_blank" rel="noopener">GitHub</a>
      <a href="feed.xml">RSS</a>
    </nav>
    <p class="footer-craft">crafted with intention</p>
  </footer>

  <script src="js/seal.js"></script>
  <script src="js/astro.js"></script>
  <script src="js/captions.js"></script>
  <script src="js/weather.js"></script>
  <script src="js/slug.js"></script>
  <script src="js/resume.js"></script>
  <script src="js/glyph.js"></script>
  <script src="js/ink.js"></script>
  <script src="js/sky.js"></script>
  <script src="js/loop.js"></script>
  <script src="js/road.js"></script>
  <script src="js/site.js"></script>
</body>
</html>
```

- [ ] **Step 3: Add `mount` to `js/road.js`**

Insert above `var api = {` and add `mount: mount` to the `api` object:

```js
  function contextFor(theme, now) {
    var store = P.resume;
    return function (ep) {
      return {
        theme: theme, now: now,
        visited: store.hasFlag('visited-ep-' + ep.number),
        returnedSeen: store.hasFlag('returned-ep-' + ep.number),
        whisperReceived: store.hasFlag('whisper-received-' + ep.number),
        resumeAt: store.readResume(ep.number)
      };
    };
  }
  function revealSeals(inner) {
    inner.querySelectorAll('.station').forEach(function (station) {
      var svg = station.querySelector('.station-seal svg.seal-svg');
      if (!svg || station.classList.contains('visited')) return;
      var reveal = Seal.animate(svg);
      new root.IntersectionObserver(function (entries, observer) {
        entries.forEach(function (e) { if (e.isIntersecting) { reveal(); observer.disconnect(); } });
      }, { threshold: .4 }).observe(svg);
    });
  }
  function mount(opts) {
    var rootEl = opts.root, inner = rootEl.querySelector('#road-inner'), episodes = opts.episodes;
    var reflectionIndex = Math.floor(Math.random() * Math.max(1, reflectionsOf(episodes).length));
    inner.innerHTML = roadHtml(episodes, contextFor(P.theme.current(), new Date()), astro.seasonOf(new Date()), reflectionIndex);
    revealSeals(inner);
    return {
      layout: function () { return null; },
      newestSeal: function () { return rootEl.querySelector('.station[data-episode] .station-seal'); }
    };
  }
```

- [ ] **Step 4: Write `js/site.js`**

```js
// js/site.js
(function (root) {
  'use strict';
  var P = root.Pilgrim, doc = root.document;
  var state = { episodes: [], road: null };
  var STAR_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 L13.6 10.4 L21 12 L13.6 13.6 L12 21 L10.4 13.6 L3 12 L10.4 10.4 Z" fill="currentColor"/></svg>';

  function track(event, props) {
    if (root.umami && typeof root.umami.track === 'function') {
      try { root.umami.track(event, props || {}); } catch (e) {}
    }
  }
  function listen(number, at) {
    P.resume.setFlag('visited-ep-' + number);
    doc.dispatchEvent(new root.CustomEvent('pilgrim:listen', { detail: { number: number, at: at == null ? null : at } }));
  }
  function renderToggle() {
    var btn = doc.getElementById('theme-toggle'), theme = P.theme.current(), label = P.theme.toggleLabel(theme);
    btn.innerHTML = theme === 'star' ? STAR_ICON : P.ink.moonGlyphSvg(P.astro.moonPhase(new Date()));
    btn.setAttribute('aria-label', label);
    btn.title = label;
  }
  function scrollToHash(behavior) {
    var n = P.slug.parseEpisodeHash(root.location.hash);
    if (n == null) return;
    var target = doc.querySelector('.station[data-episode="' + n + '"]');
    if (target) target.scrollIntoView({ behavior: behavior, block: 'start' });
  }
  function showResting() {
    doc.getElementById('road-inner').innerHTML = '<p class="resting">The path is resting. Try again in a moment.</p>';
  }
  function layout() {
    if (state.road) state.road.layout();
  }
  function loadJson(url) {
    return root.fetch(url).then(function (res) {
      if (!res.ok) throw new Error(url + ' returned ' + res.status);
      return res.json();
    });
  }
  function start(episodes) {
    state.episodes = episodes.slice().sort(function (a, b) { return b.number - a.number; });
    if (state.episodes.length) state.road = P.road.mount({ root: doc.getElementById('road'), episodes: state.episodes, onListen: listen, track: track });
    else showResting();
    layout();
    scrollToHash('auto');
  }
  function init() {
    doc.body.insertAdjacentHTML('afterbegin', P.ink.filtersSvg());
    doc.getElementById('theme-toggle').addEventListener('click', function () { P.theme.cycle(); });
    doc.addEventListener('pilgrim:theme', renderToggle);
    renderToggle();
    root.addEventListener('hashchange', function () { scrollToHash('smooth'); });
    var resizeTimer = 0;
    root.addEventListener('resize', function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(layout, 150); });
    var episodesLoaded = loadJson('episodes/episodes.json').catch(function (err) {
      if (root.console) root.console.error('Night Road could not load episodes/episodes.json', err);
      return [];
    });
    Promise.all([episodesLoaded, doc.fonts ? doc.fonts.ready : null]).then(function (loaded) { start(loaded[0]); });
  }

  P.track = track;
  P.listen = listen;
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
})(this);
```

- [ ] **Step 5: Write `css/home.css`**

```css
/* css/home.css */
.hero { position: relative; height: min(100svh, 1000px); min-height: 640px; overflow: hidden; z-index: 1; }
.hero.pre > *, body.pre-arrival .trail-walker { opacity: 0; }
.kicker { font-family: var(--ui); font-size: 12px; letter-spacing: .14em; text-transform: uppercase; color: var(--stone); margin: 0; }
.badge { font-family: var(--ui); font-size: 10.5px; letter-spacing: .14em; text-transform: uppercase; color: var(--vermilion); border: 1px solid rgba(194, 78, 54, .55); border-radius: 2px; padding: 1px 6px 0; }

.road { position: relative; z-index: 1; padding: 40px 0 120px; }
.road-line { position: absolute; left: 0; top: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; }
.road-inner { position: relative; max-width: 980px; margin: 0 auto; padding: 0 24px; }
.resting { margin: 0; padding: 80px 24px; text-align: center; font-style: italic; font-size: 21px; color: rgba(var(--ink-rgb), .55); }

.station { position: relative; display: grid; grid-template-columns: 190px minmax(0, 1fr); column-gap: 28px; padding: 46px 0; }
.station-seal { position: relative; display: block; justify-self: center; width: 136px; height: 136px; border-radius: 50%; cursor: pointer; z-index: 2; }
.station-seal::before { content: ""; position: absolute; inset: -10px; border-radius: 50%; background: radial-gradient(circle, var(--paper) 80%, rgba(var(--paper-rgb), 0) 88%); }
.station-seal svg { position: relative; width: 136px; height: 136px; display: block; animation: spin 60s linear infinite; animation-play-state: paused; }
.station-seal:hover svg { animation-play-state: running; }
@keyframes spin { to { transform: rotate(360deg); } }
.station-body { padding-top: 14px; max-width: 590px; position: relative; z-index: 2; }
.st-head { display: flex; align-items: center; gap: 10px; }
.st-ep { font-size: 21px; }
.st-phase { font-family: var(--ui); font-size: 12px; color: var(--stone); }
.st-title { font-style: italic; font-weight: 400; font-size: 34px; line-height: 1.15; margin: 6px 0 10px; }
.st-summary { margin: 0; color: rgba(var(--ink-rgb), .78); font-size: 19.5px; }
.st-meta { font-family: var(--ui); font-size: 12.5px; letter-spacing: .03em; color: rgba(var(--ink-rgb), .55); margin: 12px 0 0; }
.st-meta .dot { margin: 0 7px; opacity: .6; }
.st-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 22px 26px; margin-top: 20px; }
.act { display: inline-flex; align-items: center; gap: 9px; font-family: var(--ui); font-size: 13px; letter-spacing: .04em; color: rgba(var(--ink-rgb), .82); }
.act:hover { color: var(--ink); }
.act .mini-ring { width: 30px; height: 30px; border-radius: 50%; border: 1px solid var(--vermilion); display: grid; place-items: center; }
.act .mini-ring svg { width: 10px; height: 10px; fill: var(--vermilion); margin-left: 2px; }
.act-link { font-family: var(--ui); font-size: 13px; color: rgba(var(--ink-rgb), .55); text-decoration: none; border-bottom: 1px solid rgba(var(--ink-rgb), .25); }
.act-link:hover { color: var(--ink); }
.copy-link.copied { color: var(--vermilion); border-color: currentColor; }

.whisper-btn { color: var(--whisper-color, var(--stone)); }
.whisper-btn:hover { color: var(--whisper-color, var(--stone)); opacity: .8; }
.whisper-btn .whisper-icon { width: 24px; height: 24px; border-radius: 50%; display: inline-grid; place-items: center; }
.whisper-btn .whisper-icon svg { width: 22px; height: 22px; }
.whisper-btn.playing .whisper-icon { animation: whisper-pulse 1.6s ease-in-out infinite; }
.whisper-btn.received .whisper-icon { box-shadow: 0 0 0 1px currentColor inset; }
@keyframes whisper-pulse { 0%, 100% { box-shadow: 0 0 0 0 currentColor; } 50% { box-shadow: 0 0 0 6px rgba(0, 0, 0, 0); } }
.whisper-presence { --whisper-color: var(--whisper-presence); } .whisper-lightness { --whisper-color: var(--whisper-lightness); }
.whisper-wonder { --whisper-color: var(--whisper-wonder); } .whisper-gratitude { --whisper-color: var(--whisper-gratitude); }
.whisper-compassion { --whisper-color: var(--whisper-compassion); } .whisper-courage { --whisper-color: var(--whisper-courage); }
.whisper-stillness { --whisper-color: var(--whisper-stillness); } .whisper-play { --whisper-color: var(--whisper-play); }

.walk-returned { font-family: var(--ui); font-size: 13px; font-style: italic; color: rgba(var(--ink-rgb), .5); }
.walk-returned-swap { display: inline-grid; }
.walk-returned-swap > * { grid-area: 1 / 1; transition: opacity 1.6s ease; }
.walk-returned-swap .walk-returned { opacity: 0; }
.walk-returned-swap.returned .walk-link { opacity: 0; pointer-events: none; }
.walk-returned-swap.returned .walk-returned { opacity: 1; }
.walk-returned-swap.instant > * { transition: none; }

.season-mark { position: absolute; right: -10px; top: 30px; font-family: var(--cjk); font-size: 150px; line-height: 1; writing-mode: vertical-rl; color: rgba(var(--ink-rgb), .055); pointer-events: none; z-index: 0; user-select: none; }
.gap { display: grid; grid-template-columns: 190px minmax(0, 1fr); column-gap: 28px; padding: 6px 0; }
.gap p { grid-column: 2; margin: 0; font-style: italic; font-size: 18px; color: rgba(var(--ink-rgb), .45); }

.frontier { opacity: .9; }
.frontier .station-seal { cursor: default; }
.frontier .station-seal svg { animation: none; }
.frontier .mist { position: absolute; left: -10%; right: -10%; top: -30px; height: 240px; pointer-events: none; filter: blur(8px); animation: mist 14s ease-in-out infinite alternate; background: radial-gradient(ellipse 34% 42% at 26% 50%, rgba(var(--ink-rgb), .08), rgba(var(--ink-rgb), 0)); }
@keyframes mist { to { transform: translateX(40px); } }

.waiting { position: absolute; left: calc(95px - 28px - 26px); top: 205px; width: 44px; height: 70px; z-index: 3; }
.waiting svg { width: 100%; height: 100%; overflow: visible; }
.waiting .lantern-glow { left: 33px; top: 52px; animation: breath 4.5s ease-in-out infinite; }
.resume { margin-top: 18px; padding: 14px 18px; border-left: 2px solid rgba(var(--lantern-rgb), .7); background: linear-gradient(90deg, rgba(var(--lantern-rgb), .08), transparent); font-style: italic; font-size: 18px; color: rgba(var(--ink-rgb), .85); }
.resume button { font-family: var(--ui); font-style: normal; font-size: 12.5px; letter-spacing: .06em; color: rgb(var(--lantern-rgb)); margin-left: 6px; border-bottom: 1px solid rgba(var(--lantern-rgb), .5); }

.road-end { display: grid; grid-template-columns: 190px minmax(0, 1fr); column-gap: 28px; padding: 50px 0 0; }
.road-end-body { grid-column: 2; }
.road-end p { margin: 0 0 6px; font-style: italic; color: rgba(var(--ink-rgb), .5); font-size: 18px; }
.road-end .cumulative { font-family: var(--ui); font-style: normal; font-size: 13px; letter-spacing: .03em; margin-top: 14px; }
.koan { display: flex; align-items: baseline; gap: 12px; margin-top: 34px; }
.koan-text { font-size: 22px !important; color: rgba(var(--ink-rgb), .7) !important; transition: opacity .4s ease; }
.koan-text.fading { opacity: 0; }
.koan-cycle { font-size: 18px; color: var(--vermilion); opacity: .7; }
.koan-cycle:hover { opacity: 1; }

.footer { position: relative; z-index: 1; text-align: center; padding: 40px 0 70px; font-family: var(--ui); font-size: 12.5px; letter-spacing: .08em; }
.footer-links a { margin: 0 12px; color: rgba(var(--ink-rgb), .55); text-decoration: none; }
.footer-links a:hover { color: var(--ink); }
.footer-craft { margin: 18px 0 0; font-family: var(--serif); font-style: italic; font-size: 15px; letter-spacing: 0; color: rgba(var(--ink-rgb), .4); }

@media (max-width: 760px) {
  .station, .gap, .road-end { grid-template-columns: 92px minmax(0, 1fr); column-gap: 14px; }
  .station-seal, .station-seal svg { width: 84px; height: 84px; }
  .st-title { font-size: 27px; }
  .st-head { flex-wrap: wrap; row-gap: 2px; }
  .st-ep { white-space: nowrap; }
  .season-mark { font-size: 96px; }
  .waiting { left: 12px; top: 150px; }
}
@media (prefers-reduced-motion: reduce) {
  .frontier .mist, .station-seal svg, .whisper-btn.playing .whisper-icon, .waiting .lantern-glow { animation: none !important; }
}
```

- [ ] **Step 6: Write the screenshot helpers**

```html
<!-- scripts/frame.html -->
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>frame</title>
<style>html, body { margin: 0; background: #777; } iframe { border: 0; display: block; }</style>
</head>
<body>
<script>
  var q = new URLSearchParams(location.search);
  try { localStorage.setItem('theme', q.get('theme') || 'dark'); } catch (e) {}
  var frame = document.createElement('iframe');
  frame.width = q.get('w') || 1280;
  frame.height = q.get('h') || 900;
  frame.src = q.get('src') || '/';
  document.body.appendChild(frame);
</script>
</body>
</html>
```

```bash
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
```

Then:

```bash
chmod +x scripts/shoot.sh
printf '.shots/\n' >> .gitignore
```

- [ ] **Step 7: Verify in the browser**

Run `node --test` (all suites pass), then start `python3 -m http.server 8000` in the background and run:

```bash
scripts/shoot.sh road-night / 1280 2600 dark
scripts/shoot.sh road-day / 1280 2600 light
scripts/shoot.sh road-phone / 390 1800 dark
```

Expected in each: the hero area is blank (it fills in from Task 14), then the next-walk station with a dotted seal numbered 15, then Episode 14 with its drift-colored seal, moon glyph, "Nov 28, 2026 · waning gibbous", a *newest* badge, the summary, meta line and actions, followed by the gap captions and every older episode down to the road end ("Where the path began…", the cumulative line, a reflection). The phone shot uses the 92 px seal column. Fix anything that does not match before committing.

- [ ] **Step 8: Commit**

```bash
git add index.html js/site.js js/road.js css/home.css scripts/shoot.sh scripts/frame.html .gitignore
git commit -m "feat(night-road): page shell renders the road of stations, newest first"
```

---

### Task 11: The brush-stroke road line

**Files:**
- Modify: `js/road.js` (add `paintRoadLine`; `mount().layout` returns `{ pts, top }`)

**Interfaces:**
- Consumes: `ink.catmull`, `ink.ribbon`, `ink.pressure`, `ink.pathFrom`, `ink.seeded`.
- Produces: `mount().layout() → { pts: [{x,y}] in road coordinates, top: number (road's offsetTop) }`, or `null` when there are no stations.

- [ ] **Step 1: Add `paintRoadLine` to `js/road.js`**

This is the mockup's `paintRoadLine` taking its element as an argument. Insert it above `function mount`:

```js
  function paintRoadLine(rootEl) {
    var svg = rootEl.querySelector('#road-line'), box = rootEl.getBoundingClientRect(), W = rootEl.clientWidth, H = rootEl.clientHeight;
    var seals = Array.prototype.map.call(rootEl.querySelectorAll('.station-seal'), function (s) {
      var b = s.getBoundingClientRect();
      return { x: b.left - box.left + b.width / 2, y: b.top - box.top + b.height / 2 };
    });
    if (!seals.length) { svg.innerHTML = ''; return null; }
    var r = ink.seeded('road'), ctrl = [{ x: W / 2, y: -2 }, { x: (W / 2 + seals[0].x) / 2 + 30, y: seals[0].y * .45 }];
    seals.forEach(function (s, i) {
      ctrl.push(s);
      var next = seals[i + 1];
      if (next) ctrl.push({ x: s.x + (r() - .5) * 46 + (i % 2 ? 18 : -18), y: (s.y + next.y) / 2 });
    });
    var last = seals[seals.length - 1];
    ctrl.push({ x: last.x + 14, y: last.y + 260 }, { x: last.x - 6, y: H - 40 });
    var pts = ink.catmull(ctrl, 22), pr = ink.pressure('road-line');
    var d = ink.ribbon(pts, function (u) { return 3.6 * pr(u * 6); });
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.innerHTML = '<defs><linearGradient id="rl-fade" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="' + H + '"><stop offset="0" stop-color="#fff"/><stop offset="' + ((last.y + 120) / H).toFixed(3) + '" stop-color="#fff"/><stop offset="' + ((H - 40) / H).toFixed(3) + '" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="rl-mask"><rect width="' + W + '" height="' + H + '" fill="url(#rl-fade)"/></mask></defs>' +
      '<g mask="url(#rl-mask)"><path d="' + ink.pathFrom(pts) + '" fill="none" style="stroke:rgba(var(--ink-rgb),.07)" stroke-width="22" filter="url(#wash-blur)"/><path d="' + d + '" style="fill:rgba(var(--ink-rgb),.8)" filter="url(#brush-edge)"/></g>';
    return pts;
  }
```

- [ ] **Step 2: Return the line from `layout`**

In `mount`, replace `layout: function () { return null; },` with:

```js
      layout: function () {
        var pts = paintRoadLine(rootEl);
        return pts ? { pts: pts, top: rootEl.offsetTop } : null;
      },
```

- [ ] **Step 3: Verify in the browser**

Run `node --test`, then `scripts/shoot.sh road-line / 1280 2600 dark` and `scripts/shoot.sh road-line-phone / 390 1800 dark`.
Expected: a tapering ink brush line starts at the top center of the road, curves through the center of every seal (the next-walk seal first), wanders gently between them, and fades out below the last station. Seals sit on paper discs, so the line never shows through them.

- [ ] **Step 4: Commit**

```bash
git add js/road.js
git commit -m "feat(night-road): brush-stroke line threads the stations"
```

---

### Task 12: Station actions (`road.js`)

**Files:**
- Modify: `js/road.js` (add action wiring, called from `mount`)

**Interfaces:**
- Consumes: `opts.onListen(number, at)`, `opts.track(event, props)`, `Pilgrim.resume`, `Pilgrim.slug.shareLink`, `PilgrimSeal.animate`, `PilgrimSeal.generate`.
- Produces: in-page behavior plus one event for phase 2: `pilgrim:whisper` on `document` (`detail: { number }`) when a whisper starts, so the Listening Room can pause.

Behavior to implement, ported from the journey page:
- `[data-listen]` calls `onListen(n, at)`. A station seal tracks `seal_click` and calls `onListen(n, null)`.
- A whisper button plays the whisper. Clicking it again while playing pauses it. Starting a whisper stops any other whisper. When it ends, the button gets `received` and `whisper-received-N` is set. `whisper_played` is tracked once `play()` resolves.
- Copy link copies `slug.shareLink(ep)` (Clipboard API, with a hidden-textarea fallback), tracks `share_copied`, and shows "link copied" for 1.4 s.
- Hover preview: on hover-capable devices, after a first pointer or key gesture anywhere, hovering a seal for 2 s plays that episode from a third of its duration at volume 0.15 for 5 s, then fades out by 0.02 every 100 ms. Leaving or clicking the seal stops it.
- Returned ceremony: each `[data-returned]` swap runs 900 ms after it is 80% visible (or immediately under reduced motion, with the `instant` class), adds `returned`, and sets `returned-ep-N`.
- Theme change: breeze stations regenerate their seal and meta color for the new theme.
- Koan: the cycle button fades the reflection out, swaps it for a different random one, and fades it back in over 400 ms.

- [ ] **Step 1: Add the action functions to `js/road.js`**

Insert above `function mount`:

```js
  function byNumber(episodes) {
    var map = {};
    episodes.forEach(function (e) { map[e.number] = e; });
    return map;
  }
  function prefersReducedMotion() { return root.matchMedia('(prefers-reduced-motion: reduce)').matches; }

  var whisperPlayer = (function () {
    var audio = null, button = null;
    function stop() {
      if (audio) audio.pause();
      if (button) button.classList.remove('playing');
      audio = null; button = null;
    }
    function toggle(btn, ep, track) {
      if (button === btn && audio && !audio.paused) { stop(); return; }
      stop();
      var category = ink.whisperCategory(ep.whisper), a = new root.Audio(ep.whisper);
      function release() { if (audio === a) { audio = null; button = null; } }
      audio = a; button = btn;
      btn.classList.add('playing');
      root.document.dispatchEvent(new root.CustomEvent('pilgrim:whisper', { detail: { number: ep.number } }));
      a.addEventListener('ended', function () {
        btn.classList.remove('playing');
        btn.classList.add('received');
        P.resume.setFlag('whisper-received-' + ep.number);
        release();
      });
      a.addEventListener('error', function () { btn.classList.remove('playing'); release(); });
      a.play().then(function () {
        track('whisper_played', { number: ep.number, title: ep.title, category: category });
      }).catch(function () { btn.classList.remove('playing'); release(); });
    }
    return { toggle: toggle };
  })();

  function copyText(text) {
    if (root.navigator.clipboard && root.isSecureContext) {
      return root.navigator.clipboard.writeText(text).then(function () { return true; }, function () { return false; });
    }
    return new Promise(function (resolve) {
      var doc = root.document, ta = doc.createElement('textarea'), ok = false;
      ta.value = text;
      ta.style.position = 'fixed'; ta.style.top = '-9999px'; ta.style.opacity = '0';
      doc.body.appendChild(ta);
      ta.select();
      try { ok = doc.execCommand('copy'); } catch (e) { ok = false; }
      doc.body.removeChild(ta);
      resolve(ok);
    });
  }
  function copyLink(btn, ep, track) {
    if (btn.classList.contains('copied')) return;
    copyText(slug.shareLink(ep)).then(function (ok) {
      if (!ok) return;
      track('share_copied', { number: ep.number, title: ep.title });
      btn.classList.add('copied');
      btn.textContent = 'link copied';
      setTimeout(function () { btn.classList.remove('copied'); btn.textContent = 'copy link'; }, 1400);
    });
  }

  function hoverPreview(rootEl, eps) {
    if (!root.matchMedia('(hover: hover)').matches) return;
    var interacted = false, audio = null, startTimer = 0, fadeTimer = 0, fadeInterval = 0;
    function noteGesture() { interacted = true; }
    root.addEventListener('pointerdown', noteGesture, { once: true });
    root.addEventListener('keydown', noteGesture, { once: true });
    function stop() {
      clearTimeout(startTimer); clearTimeout(fadeTimer); clearInterval(fadeInterval);
      if (audio) { audio.pause(); audio = null; }
    }
    rootEl.querySelectorAll('.station-seal[data-seal]').forEach(function (seal) {
      var ep = eps[seal.dataset.seal];
      seal.addEventListener('mouseenter', function () {
        if (!interacted) return;
        stop();
        startTimer = setTimeout(function () {
          var a = new root.Audio(ep.audioUrl);
          audio = a;
          a.volume = .15;
          a.addEventListener('loadedmetadata', function () { if (audio === a) a.currentTime = Math.floor(ep.duration / 3); });
          a.play().catch(function () {});
          fadeTimer = setTimeout(function () {
            fadeInterval = setInterval(function () {
              if (audio === a && a.volume > .02) a.volume = Math.max(0, a.volume - .02);
              else stop();
            }, 100);
          }, 5000);
        }, 2000);
      });
      seal.addEventListener('mouseleave', stop);
      seal.addEventListener('click', stop);
    });
  }

  function returnedCeremony(rootEl) {
    rootEl.querySelectorAll('[data-returned]').forEach(function (swap) {
      function done() {
        swap.classList.add('returned');
        P.resume.setFlag('returned-ep-' + swap.dataset.returned);
      }
      if (prefersReducedMotion()) { swap.classList.add('instant'); done(); return; }
      new root.IntersectionObserver(function (entries, observer) {
        entries.forEach(function (e) { if (e.isIntersecting) { setTimeout(done, 900); observer.disconnect(); } });
      }, { threshold: .8 }).observe(swap);
    });
  }

  function recolorOnTheme(rootEl, eps) {
    root.document.addEventListener('pilgrim:theme', function (e) {
      rootEl.querySelectorAll('.station[data-guide="breeze"]').forEach(function (station) {
        var ep = eps[station.dataset.episode], color = ink.guideColor(ep.guide, e.detail.theme), guide = station.querySelector('.st-meta .guide');
        station.querySelector('.station-seal').innerHTML = Seal.generate(ep, 136, color);
        if (guide) guide.style.color = color;
      });
    });
  }

  var koanBusy = false;
  function cycleKoan(rootEl, episodes) {
    var reflections = reflectionsOf(episodes), text = rootEl.querySelector('.koan-text');
    if (koanBusy || !text || reflections.length < 2) return;
    var current = reflections.indexOf(text.textContent), next;
    do { next = Math.floor(Math.random() * reflections.length); } while (next === current);
    koanBusy = true;
    text.classList.add('fading');
    setTimeout(function () { text.textContent = reflections[next]; text.classList.remove('fading'); koanBusy = false; }, 400);
  }

  function wireActions(rootEl, episodes, opts) {
    var eps = byNumber(episodes);
    rootEl.addEventListener('click', function (e) {
      var t = e.target.closest('[data-listen]');
      if (t) { opts.onListen(+t.dataset.listen, t.dataset.at ? +t.dataset.at : null); return; }
      t = e.target.closest('.station-seal[data-seal]');
      if (t) {
        var ep = eps[t.dataset.seal];
        opts.track('seal_click', { number: ep.number, title: ep.title, guide: ep.guide });
        opts.onListen(ep.number, null);
        return;
      }
      t = e.target.closest('[data-whisper]');
      if (t) { whisperPlayer.toggle(t, eps[t.dataset.whisper], opts.track); return; }
      t = e.target.closest('[data-copy]');
      if (t) { copyLink(t, eps[t.dataset.copy], opts.track); return; }
      if (e.target.closest('.koan-cycle')) cycleKoan(rootEl, episodes);
    });
    hoverPreview(rootEl, eps);
    returnedCeremony(rootEl);
    recolorOnTheme(rootEl, eps);
  }
```

- [ ] **Step 2: Call it from `mount`**

In `mount`, after `revealSeals(inner);` add:

```js
    wireActions(rootEl, episodes, opts);
```

- [ ] **Step 3: Verify in the browser**

Run `node --test`. Open `http://localhost:8000/` in a real browser with DevTools open and check each behavior:

1. In the console, run `document.addEventListener('pilgrim:listen', e => console.log('listen', e.detail))`. Click *listen*, a seal and a *continue from* button (create one first with `localStorage.setItem('resume-ep-12', '1366')` and reload). Each logs the right number and `at`, and `localStorage['visited-ep-N']` becomes `'1'`.
2. Click a whisper button: the whisper plays and pulses; clicking again pauses; letting it finish leaves the received ring and sets `whisper-received-N`.
3. Click *copy link*: the label reads "link copied", then returns; the clipboard holds `https://p.plgr.im/#ep-N-<slug>`.
4. Click anywhere, then hover a seal for 2 s: a quiet preview plays and fades after 5 s.
5. Run `localStorage.removeItem('returned-ep-14')`, set ep 14's expiry in the past from the console by editing `episodes.json` locally (revert afterward), reload and scroll to it: "the walk ↗" fades into "This walk has returned to the trail." once; after a reload it shows the line directly.
6. Click ❦ at the road's end: the reflection changes.

- [ ] **Step 4: Commit**

```bash
git add js/road.js
git commit -m "feat(night-road): station actions for listen, whispers, links, previews and the koan"
```

---

### Task 13: Opt-in scroll sound (`scroll-sound.js`)

**Files:**
- Create: `js/scroll-sound.js`
- Modify: `index.html` (script tag before `js/site.js`), `js/site.js` (call `init`), `css/home.css` (append)

**Interfaces:**
- Consumes: `Pilgrim.astro.seasonOf`, `Pilgrim.resume.read/write`.
- Produces: `Pilgrim.scrollSound.init()`. Keeps the `scroll-sound` key (`'on'`/`'off'`) and the CDN loops `https://cdn.pilgrimapp.org/audio/scroll/<season>.aac`, played for the visitor's season.

- [ ] **Step 1: Write `js/scroll-sound.js`**

Ported from the journey page's `initScrollSound`, `enableScrollSound`, `loadScrollAudio` and `handleScrollSound`. The mute control reads "sound on" or "sound off" instead of an emoji.

```js
// js/scroll-sound.js
(function (root) {
  'use strict';
  var P = root.Pilgrim, doc = root.document;
  var SOUNDS = {
    spring: 'https://cdn.pilgrimapp.org/audio/scroll/spring.aac',
    summer: 'https://cdn.pilgrimapp.org/audio/scroll/summer.aac',
    autumn: 'https://cdn.pilgrimapp.org/audio/scroll/autumn.aac',
    winter: 'https://cdn.pilgrimapp.org/audio/scroll/winter.aac'
  };
  var MAX_VOLUME = .08;
  var ctx = null, gain = null, source = null, enabled = false, velocity = 0, lastY = 0;

  function play(buffer) {
    if (source) { try { source.stop(); } catch (e) {} source.disconnect(); }
    source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(gain);
    source.start();
  }
  function load(season) {
    root.fetch(SOUNDS[season]).then(function (res) {
      if (!res.ok) throw new Error('scroll sound ' + season + ' returned ' + res.status);
      return res.arrayBuffer();
    }).then(function (data) {
      return new Promise(function (resolve, reject) { ctx.decodeAudioData(data, resolve, reject); });
    }).then(play).catch(function (err) {
      if (root.console) root.console.warn('Scroll sound unavailable', err);
    });
  }
  function onScroll() {
    var y = root.scrollY;
    velocity = Math.min(velocity + Math.abs(y - lastY) * 0.0008, MAX_VOLUME);
    lastY = y;
  }
  function addMute() {
    var mute = doc.createElement('button');
    mute.type = 'button';
    mute.className = 'scroll-sound-mute';
    function render() {
      mute.textContent = enabled ? 'sound on' : 'sound off';
      mute.setAttribute('aria-label', enabled ? 'Mute scroll sound' : 'Unmute scroll sound');
    }
    mute.addEventListener('click', function () {
      enabled = !enabled;
      if (!enabled) gain.gain.value = 0;
      P.resume.write('scroll-sound', enabled ? 'on' : 'off');
      render();
    });
    render();
    doc.body.appendChild(mute);
  }
  function enable(season) {
    if (ctx) return;
    ctx = new (root.AudioContext || root.webkitAudioContext)();
    gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(ctx.destination);
    enabled = true;
    Promise.resolve(ctx.resume()).then(function () { load(season); });
    addMute();
    lastY = root.scrollY;
    root.addEventListener('scroll', onScroll, { passive: true });
    setInterval(function () {
      velocity *= 0.75;
      if (enabled) gain.gain.value = Math.min(velocity, MAX_VOLUME);
    }, 50);
  }
  function init() {
    var invite = doc.getElementById('scroll-sound-invite');
    if (!invite || root.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var season = P.astro.seasonOf(new Date());
    if (P.resume.read('scroll-sound') === 'on') {
      var startOnGesture = function () {
        doc.removeEventListener('click', startOnGesture);
        doc.removeEventListener('touchstart', startOnGesture);
        enable(season);
      };
      doc.addEventListener('click', startOnGesture);
      doc.addEventListener('touchstart', startOnGesture);
      return;
    }
    invite.classList.remove('hidden');
    invite.addEventListener('click', function () {
      enable(season);
      invite.classList.add('hidden');
      P.resume.write('scroll-sound', 'on');
    });
  }

  P.scrollSound = { init: init };
})(this);
```

- [ ] **Step 2: Load and start it**

In `index.html` add `<script src="js/scroll-sound.js"></script>` directly before `<script src="js/site.js"></script>`. In `js/site.js` `init()`, after `renderToggle();`, add `P.scrollSound.init();`.

- [ ] **Step 3: Append the pills to `css/home.css`**

```css
.scroll-sound-invite, .scroll-sound-mute { position: fixed; left: 18px; bottom: 18px; z-index: 60; padding: 7px 14px; border-radius: 999px; border: 1px solid rgba(var(--ink-rgb), .22); background: rgba(var(--paper-rgb), .72); backdrop-filter: blur(6px); font-family: var(--ui); font-size: 12px; letter-spacing: .08em; color: rgba(var(--ink-rgb), .75); transition: opacity .4s, color .3s; }
.scroll-sound-invite:hover, .scroll-sound-mute:hover { color: var(--ink); }
.scroll-sound-invite.hidden { opacity: 0; pointer-events: none; }
```

- [ ] **Step 4: Verify in the browser**

Open `http://localhost:8000/` in a real browser. The "scroll with sound" pill shows at bottom left. Click it: the pill swaps to "sound on". The CDN only sends CORS headers to `https://podcast.pilgrimapp.org`, so on localhost the loop cannot load and the console shows "Scroll sound unavailable" with the failed request; that is expected here, and the journey page behaved the same way locally. Click "sound on": it reads "sound off". Reload: the invite pill stays hidden and the mute pill appears after your first click. With reduced motion emulated in DevTools (Rendering panel), neither pill appears. Hearing the loop swell and fade with scrolling is checked on the deployed preview before release.

- [ ] **Step 5: Commit**

```bash
git add js/scroll-sound.js js/site.js index.html css/home.css
git commit -m "feat(night-road): opt-in scroll sound for the visitor's season"
```

---

### Task 14: The hero scene (`hero.js`)

**Files:**
- Create: `js/hero.js`
- Modify: `index.html` (script tag), `js/site.js` (mount the hero, run the loop), `css/home.css` (append)
- Test: `js/hero.test.js`

**Interfaces:**
- Consumes: `astro`, `captions`, `weather`, `ink`, `Pilgrim.theme.isDark`, `Pilgrim.loop`.
- Produces: `Pilgrim.hero` with:
  - `heroCopy(episodesNewestFirst) → { number, title, meta, rest, sub } | null`
  - `moonCaption(date) → { phase, shower }`
  - `shouldPlayArrival(hash, reduce) → boolean`
  - `register(feature)`, where a feature is an object with any of these hooks, each called with the shared `ctx` first: `layout(ctx)`, `tick(ctx, dt, time) → boolean` (true keeps frames coming), `theme(ctx)`, `road(ctx, info)`, `arrival(ctx)` (one feature takes over the arrival), `arrived(ctx)`.
  - `mount({ episodes, voices, onListen, track }) → { layout(), tick(dt, time), road(info), begin() }`.
  - The shared `ctx` has `el`, `line`, `moon`, `episodes`, `voices`, `onListen`, `track`, `season`, `hour`, `shower`, `reduce`, `arrived`, `mx`, `smx`, `gust`, `nearShift`, `skyOffset {x, y}`, `heroPts`, `ridges`, `layers`, `dark()`, `visible()`, `finishArrival()`.

- [ ] **Step 1: Write the failing test**

```js
// js/hero.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const hero = require('./hero.js');

const fixture = [
  { number: 14, title: 'Warmth Of Analog', date: '2026-11-28', location: 'Northwest Austin, Austin, Texas', weather: 'clear, 72°F', duration: 3120, guide: 'drift' },
  { number: 13, title: 'The Final Exam', date: '2026-09-12', location: 'Downtown, Austin, Texas', weather: 'clear, 80°F', duration: 2449, guide: 'drift' }
];

test('heroCopy introduces the newest walk', () => {
  assert.deepEqual(hero.heroCopy(fixture), {
    number: 14,
    title: 'Warmth Of Analog',
    meta: '52 min · Drift · Northwest Austin, Texas · Nov 28',
    rest: 'Two walks so far, each one recorded by the pilgrim who walked it and carried home by a voice guide.',
    sub: 'a clear Saturday in Austin'
  });
});

test('heroCopy copes with a missing place and with no episodes', () => {
  const noPlace = [{ ...fixture[0], location: undefined, weather: 'overcast, 70°F' }];
  assert.equal(hero.heroCopy(noPlace).sub, 'a gray Saturday');
  assert.equal(hero.heroCopy(noPlace).meta, '52 min · Drift · Nov 28');
  assert.equal(hero.heroCopy([]), null);
});

test('moonCaption names tonight\'s moon and any meteor shower', () => {
  assert.deepEqual(hero.moonCaption(new Date(2026, 11, 16, 21)), { phase: 'tonight · first quarter', shower: 'the Geminids are falling' });
  assert.equal(hero.moonCaption(new Date(2027, 2, 1, 21)).shower, null);
});

test('the arrival plays only on a plain visit', () => {
  assert.equal(hero.shouldPlayArrival('', false), true);
  assert.equal(hero.shouldPlayArrival('#about', false), true);
  assert.equal(hero.shouldPlayArrival('#ep-5', false), false);
  assert.equal(hero.shouldPlayArrival('#ep-5-discernment-is-key', false), false);
  assert.equal(hero.shouldPlayArrival('#listen-14@1328', false), false);
  assert.equal(hero.shouldPlayArrival('', true), false);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test js/hero.test.js`
Expected: FAIL with `Cannot find module './hero.js'`.

- [ ] **Step 3: Write `js/hero.js`**

`paintScene` is the mockup's `paintHero` without `placeListeners` (H10 is out of scope), and `parallax` is the first half of the mockup's `heroTick`.

```js
// js/hero.js
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var P = isNode ? null : root.Pilgrim;
  var astro = isNode ? require('./astro.js') : P.astro;
  var captions = isNode ? require('./captions.js') : P.captions;
  var weather = isNode ? require('./weather.js') : P.weather;
  var ink = isNode ? require('./ink.js') : P.ink;

  var HOUR_GLOW = {
    dawn: 'radial-gradient(ellipse 60% 38% at 74% 64%, rgba(238,172,150,.30), rgba(238,172,150,0) 70%), linear-gradient(180deg, rgba(130,150,200,.10), rgba(130,150,200,0) 55%)',
    dusk: 'radial-gradient(ellipse 66% 40% at 28% 66%, rgba(232,142,74,.32), rgba(232,142,74,0) 70%), linear-gradient(180deg, rgba(90,60,110,.10), rgba(90,60,110,0) 60%)',
    day: 'none',
    night: 'none'
  };
  var features = [];

  function heroCopy(episodes) {
    if (!episodes.length) return null;
    var e = episodes[0], city = captions.cityOf(e.location);
    return {
      number: e.number,
      title: e.title,
      meta: [captions.runtime(e.duration), captions.guideName(e.guide), captions.placeLabel(e.location), captions.monthDay(e.date)].filter(Boolean).join(' · '),
      rest: captions.walksSoFar(episodes.length) + ', each one recorded by the pilgrim who walked it and carried home by a voice guide.',
      sub: 'a ' + weather.weatherAdjective(weather.weatherKind(e.weather)) + ' ' + captions.weekday(e.date) + (city ? ' in ' + city : '')
    };
  }
  function moonCaption(date) {
    var shower = astro.activeShower(date);
    return { phase: 'tonight · ' + astro.phaseName(astro.moonPhase(date)), shower: shower ? 'the ' + shower.name + ' are falling' : null };
  }
  function shouldPlayArrival(hash, reduce) { return !reduce && !/^#(ep|listen)-/.test(hash || ''); }
  function register(feature) { features.push(feature); }

  function fillCopy(ctx) {
    var doc = root.document, copy = heroCopy(ctx.episodes);
    if (!copy) { ctx.el.querySelector('.hero-copy').classList.add('no-newest'); return; }
    doc.getElementById('newest-title').textContent = copy.title;
    doc.getElementById('newest-meta').textContent = copy.meta;
    doc.getElementById('statement-rest').textContent = copy.rest;
    doc.getElementById('listen-sub').textContent = copy.sub;
    var cta = doc.getElementById('listen-cta');
    cta.hidden = false;
    cta.addEventListener('click', function () { ctx.onListen(copy.number, null); });
  }
  function paintMoon(now) {
    var doc = root.document, caption = moonCaption(now), capEl = doc.getElementById('hero-moon-cap');
    doc.getElementById('hero-moon-svg').innerHTML = ink.moonSvg('hero-moon', astro.moonPhase(now));
    capEl.textContent = caption.phase;
    if (caption.shower) { capEl.appendChild(doc.createElement('br')); capEl.appendChild(doc.createTextNode(caption.shower)); }
  }
  function paintScene(ctx) {
    var box = root.document.getElementById('hero-ridges'), W = ctx.el.clientWidth, H = ctx.el.clientHeight, top = H - box.clientHeight;
    var painted = ink.rangesHtml('hero', box.clientWidth, box.clientHeight, ink.HERO_LAYERS);
    box.innerHTML = painted.html;
    var saddle = painted.ridges.near.reduce(function (best, p) { return Math.abs(p.x - W * .6) < Math.abs(best.x - W * .6) ? p : best; });
    var pts = ink.catmull([
      { x: saddle.x, y: top + saddle.y + 4 },
      { x: W * .63, y: top + saddle.y + (H - top - saddle.y) * .35 },
      { x: W * .53, y: top + saddle.y + (H - top - saddle.y) * .7 },
      { x: W / 2, y: H + 2 }
    ], 24);
    var pr = ink.pressure('hero-line');
    ctx.line.innerHTML = '<defs><linearGradient id="hl-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".35" stop-color="#fff" stop-opacity="1"/></linearGradient>' +
      '<mask id="hl-mask"><rect x="0" y="' + (top + saddle.y - 4) + '" width="' + W + '" height="' + (H - top - saddle.y + 10) + '" fill="url(#hl-fade)"/></mask>' +
      '<mask id="hl-draw"><path id="hl-draw-path" d="' + ink.pathFrom(pts) + '" fill="none" stroke="#fff" stroke-width="24" stroke-linecap="round" pathLength="1" stroke-dasharray="1 1"/></mask></defs>' +
      '<g mask="url(#hl-mask)"><path d="' + ink.ribbon(pts, function (u) { return (.6 + 3.8 * u * u) * pr(u); }) + '" style="fill:rgba(var(--ink-rgb),.82)" filter="url(#brush-edge)" mask="url(#hl-draw)"/></g>';
    ctx.heroPts = pts;
    ctx.ridges = painted.ridges;
    ctx.layers = Array.prototype.map.call(box.querySelectorAll('.range'), function (wrap) { return { el: wrap, depth: +wrap.dataset.depth }; });
  }
  function parallax(ctx, y) {
    ctx.layers.forEach(function (L) {
      L.el.style.transform = 'translate3d(' + (ctx.smx * L.depth * 22).toFixed(2) + 'px,' + (y * (.55 - L.depth) * .35).toFixed(2) + 'px,0)';
    });
    ctx.nearShift = ctx.smx * .55 * 22;
    ctx.skyOffset = { x: ctx.smx * 5, y: y * .3 };
    ctx.line.style.transform = 'translate3d(' + ctx.nearShift.toFixed(2) + 'px,0,0)';
    ctx.moon.style.transform = 'translate3d(' + (ctx.smx * 3).toFixed(2) + 'px,' + (y * .35).toFixed(1) + 'px,0)';
  }

  function mount(opts) {
    var doc = root.document, el = doc.getElementById('hero'), now = new Date();
    var ctx = {
      el: el, line: doc.getElementById('hero-line'), moon: el.querySelector('.hero-moon'),
      episodes: opts.episodes, voices: opts.voices || [], onListen: opts.onListen, track: opts.track,
      season: astro.seasonOf(now), hour: astro.hourOf(now), shower: astro.activeShower(now),
      reduce: root.matchMedia('(prefers-reduced-motion: reduce)').matches, arrived: false,
      mx: 0, smx: 0, gust: 0, lastMouseX: null, nearShift: 0, skyOffset: { x: 0, y: 0 }, heroPts: null, ridges: null, layers: [],
      dark: function () { return P.theme.isDark(); },
      visible: function () { return root.scrollY < el.clientHeight + 200; }
    };
    function each(hook) {
      var args = [ctx].concat(Array.prototype.slice.call(arguments, 1)), more = false;
      features.forEach(function (f) { if (f[hook] && f[hook].apply(null, args)) more = true; });
      return more;
    }
    ctx.finishArrival = function () { ctx.arrived = true; each('arrived'); };

    fillCopy(ctx);
    paintMoon(now);
    doc.getElementById('hero-glow').style.background = HOUR_GLOW[ctx.hour];
    doc.getElementById('hero-hanko').innerHTML = ink.hankoSvg('hero');
    root.addEventListener('mousemove', function (e) {
      ctx.mx = (e.clientX / root.innerWidth - .5) * 2;
      if (ctx.lastMouseX != null) ctx.gust = Math.min(1.4, ctx.gust + Math.abs(e.clientX - ctx.lastMouseX) / root.innerWidth * 2.5);
      ctx.lastMouseX = e.clientX;
    });
    doc.addEventListener('pilgrim:theme', function () { each('theme'); });

    return {
      layout: function () { paintScene(ctx); each('layout'); },
      tick: function (dt, time) {
        ctx.smx += (ctx.mx - ctx.smx) * Math.min(1, dt * 3);
        ctx.gust *= Math.pow(.2, dt);
        if (!ctx.reduce) parallax(ctx, root.scrollY);
        var more = each('tick', dt, time);
        return (!ctx.reduce && ctx.visible()) || more;
      },
      road: function (info) { each('road', info); },
      begin: function () {
        var arrival = features.filter(function (f) { return f.arrival; })[0];
        if (arrival) { arrival.arrival(ctx); return; }
        el.classList.remove('pre');
        doc.body.classList.remove('pre-arrival');
        ctx.finishArrival();
      }
    };
  }

  var api = { heroCopy: heroCopy, moonCaption: moonCaption, shouldPlayArrival: shouldPlayArrival, register: register, mount: mount };
  if (isNode) module.exports = api;
  else (root.Pilgrim = root.Pilgrim || {}).hero = api;
})(this);
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `node --test js/hero.test.js`
Expected: PASS, 4 tests.

- [ ] **Step 5: Mount the hero from `js/site.js`**

Add `<script src="js/hero.js"></script>` to `index.html` directly before `js/scroll-sound.js`. In `js/site.js`, change `var state = { episodes: [], road: null };` to `var state = { episodes: [], road: null, hero: null };` and replace `layout` and `start` with:

```js
  function layout() {
    var roadInfo = state.road ? state.road.layout() : null;
    if (!state.hero) return;
    state.hero.layout();
    state.hero.road(roadInfo ? { pts: roadInfo.pts, top: roadInfo.top, seal: state.road.newestSeal() } : null);
  }
  function start(episodes, voices) {
    state.episodes = episodes.slice().sort(function (a, b) { return b.number - a.number; });
    if (state.episodes.length) state.road = P.road.mount({ root: doc.getElementById('road'), episodes: state.episodes, onListen: listen, track: track });
    else showResting();
    state.hero = P.hero.mount({ episodes: state.episodes, voices: voices || [], onListen: listen, track: track });
    layout();
    state.hero.begin();
    P.loop.add(state.hero.tick);
    scrollToHash('auto');
  }
```

- [ ] **Step 6: Append the hero styles to `css/home.css`**

```css
.hero-glow { position: absolute; inset: 0; z-index: 0; pointer-events: none; transition: background 2s ease; }
.hero-back, .hero-front { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.hero-back { z-index: 0; }
.hero-front { z-index: 2; }
.walk-sky { position: absolute; inset: 0; z-index: 1; pointer-events: none; will-change: transform; }
.hero-voices { position: absolute; inset: 0; z-index: 2; pointer-events: none; overflow: hidden; }
.hero-title { position: absolute; left: clamp(20px, 4vw, 64px); top: 56px; display: flex; flex-direction: column; align-items: center; gap: 22px; z-index: 3; }
.hero-title .vertical { margin: 0; writing-mode: vertical-rl; font-size: 23px; letter-spacing: .3em; font-weight: 400; color: var(--ink); }
.hero-copy { position: absolute; left: calc(clamp(20px, 4vw, 64px) + 96px); top: 58px; right: clamp(20px, 6vw, 96px); max-width: 820px; z-index: 3; }
.hero-copy.no-newest .kicker, .hero-copy.no-newest .newest-title, .hero-copy.no-newest .newest-meta, .hero-copy.no-newest .hairline { display: none; }
.newest-title { font-style: italic; font-size: 24px; margin: 4px 0 0; }
.newest-meta { font-family: var(--ui); font-size: 12.5px; color: rgba(var(--ink-rgb), .62); margin: 2px 0 0; }
.hairline { width: 128px; height: 1px; background: rgba(var(--ink-rgb), .35); margin: 16px 0 34px; }
.statement { font-weight: 300; font-size: clamp(30px, 3.4vw, 50px); line-height: 1.2; margin: 0; color: rgba(var(--ink-rgb), .3); max-width: 19em; }
.statement strong { font-weight: 400; color: var(--ink); }
.listen-cta { display: inline-flex; align-items: center; gap: 16px; margin-top: 40px; text-align: left; }
.listen-cta[hidden] { display: none; }
.play-ring { position: relative; width: 54px; height: 54px; border-radius: 50%; border: 1.3px solid var(--vermilion); display: grid; place-items: center; transition: transform .5s ease, background-color .5s; }
.play-ring svg { position: relative; width: 16px; height: 16px; margin-left: 3px; fill: var(--vermilion); }
.listen-cta:hover .play-ring { transform: scale(1.06); background: rgba(194, 78, 54, .1); }
.listen-cta .lbl { font-style: italic; font-size: 22px; }
.listen-cta .sub { display: block; font-family: var(--ui); font-style: normal; font-size: 12px; letter-spacing: .06em; color: var(--stone); }
.cta-corona { position: absolute; left: 50%; top: 50%; width: 150px; height: 150px; margin: -75px 0 0 -75px; pointer-events: none; }
.hero-moon { position: absolute; right: clamp(8px, 6vw, 110px); top: 7vh; width: 210px; display: flex; flex-direction: column; align-items: center; text-align: center; z-index: 2; }
.hero-moon svg { width: 132px; height: 132px; display: block; }
.hero-moon .moon-cap { white-space: normal; line-height: 1.7; }
.hero-ridges { position: absolute; left: 0; right: 0; bottom: 0; height: 58%; z-index: 1; pointer-events: none; }
.hero-line { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 2; pointer-events: none; }
.hero-cue { position: absolute; left: calc(50% - 34px); bottom: 30px; transform: translateX(-100%); font-family: var(--ui); font-size: 11px; letter-spacing: .18em; text-transform: uppercase; color: rgba(var(--ink-rgb), .5); z-index: 3; text-align: right; }
@media (max-width: 760px) {
  .hero-copy { left: 84px; top: 50px; right: 18px; }
  .hero-title .vertical { font-size: 19px; }
  .hero-copy .statement { font-size: 27px; }
  .hero-moon { display: none; }
}
```

- [ ] **Step 7: Verify in the browser**

Run `node --test`, then:

```bash
scripts/shoot.sh hero-night / 1280 900 dark
scripts/shoot.sh hero-day / 1280 900 light
scripts/shoot.sh hero-star / 1280 900 star
scripts/shoot.sh hero-phone / 390 844 dark
```

Expected: the vermilion 聴 hanko over the vertical *Pilgrim on the Path*; the kicker, newest title and meta; **Real voices from the path.** followed by the quieter count sentence; the listen button with "a clear Saturday in Austin"; tonight's moon with its caption (and the shower line while one is active); three ink ridge layers with mist; and the brush path descending from the saddle to the bottom center. Day is ink on paper. Star has fainter ridges than night. On the phone the moon is hidden and the copy sits beside the hanko. In a real browser, moving the mouse shifts the ridge layers at different depths.

- [ ] **Step 8: Commit**

```bash
git add js/hero.js js/hero.test.js js/site.js index.html css/home.css
git commit -m "feat(night-road): hero scene with tonight's moon, ink ridges and the brush path"
```

---

### Task 15: Hero life: seasons, meteors, birds and the ink ring (`hero-life.js`)

**Files:**
- Create: `js/hero-life.js`
- Modify: `index.html` (script tag after `js/hero.js`)

**Interfaces:**
- Consumes: `Pilgrim.hero.register`, `Pilgrim.sky.*`, `Pilgrim.ink.seeded`, `ctx.season`, `ctx.hour`, `ctx.shower`, `ctx.gust`, `ctx.arrived`, `ctx.reduce`, `ctx.visible()`, `ctx.dark()`.
- Produces: a hero feature named `life` (H3 particles and meteors, H4 birds, H8 the ink ring). No public API.

Rules: particles follow the visitor's season (half as many under 760 px wide). A meteor crosses every 20–40 s only while a shower is active and the hour is dusk or night (the first one about 6 s after the arrival). A flock crosses every 25–60 s (the first about 10 s after the arrival). A click or tap on the hero, away from buttons and links, leaves an ink ring and pushes nearby particles away. None of this runs under reduced motion.

- [ ] **Step 1: Write `js/hero-life.js`**

```js
// js/hero-life.js
(function (root) {
  'use strict';
  var P = root.Pilgrim, sky = P.sky;
  var life = { flakes: [], meteors: [], flocks: [], rings: [], nextMeteor: 6, nextFlock: 10, back: null, front: null, wired: false };

  function seed(ctx) {
    life.flakes = sky.seasonParticles(ctx.season, life.front.clientWidth, life.front.clientHeight, P.ink.seeded('season-' + ctx.season), root.innerWidth < 760 ? .5 : 1);
  }
  function spawn(ctx, dt, w, h) {
    life.nextMeteor -= dt;
    life.nextFlock -= dt;
    if (life.nextMeteor <= 0) {
      if (ctx.shower && (ctx.hour === 'dusk' || ctx.hour === 'night')) life.meteors.push(sky.spawnMeteor(w, h));
      life.nextMeteor = 20 + Math.random() * 20;
    }
    if (life.nextFlock <= 0) {
      life.flocks.push(sky.spawnFlock(ctx.season, w, h));
      life.nextFlock = 25 + Math.random() * 35;
    }
  }
  function wireTap(ctx) {
    ctx.el.addEventListener('click', function (e) {
      if (ctx.reduce || e.target.closest('button, a')) return;
      var b = ctx.el.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
      life.rings.push({ x: x, y: y, t: 0 });
      life.flakes.forEach(function (p) {
        var dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy);
        if (d < 160) { var f = (1 - d / 160) * 160; p.vx += dx / (d || 1) * f; p.vy += dy / (d || 1) * f; }
      });
    });
  }

  P.hero.register({
    name: 'life',
    layout: function (ctx) {
      life.back = root.document.getElementById('hero-back');
      life.front = root.document.getElementById('hero-front');
      sky.sizeCanvas(life.back);
      sky.sizeCanvas(life.front);
      seed(ctx);
      if (!life.wired) { wireTap(ctx); life.wired = true; }
    },
    tick: function (ctx, dt, time) {
      if (ctx.reduce || !life.back || !ctx.visible()) return false;
      var w = life.back.clientWidth, h = life.back.clientHeight, inkRgb = sky.cssVar('--ink-rgb'), dark = ctx.dark();
      var bctx = life.back.getContext('2d'), fctx = life.front.getContext('2d');
      bctx.clearRect(0, 0, w, h);
      life.meteors = sky.drawMeteors(bctx, life.meteors, dt, inkRgb, dark);
      life.flocks = sky.drawFlocks(bctx, life.flocks, dt, time, w, inkRgb, dark);
      fctx.clearRect(0, 0, w, h);
      sky.drawSeasonParticles(fctx, life.flakes, ctx.season, time, dt, .25 + ctx.gust, w, h, dark);
      life.rings = sky.drawRings(fctx, life.rings, dt, inkRgb);
      if (ctx.arrived) spawn(ctx, dt, w, h);
      return true;
    }
  });
})(this);
```

- [ ] **Step 2: Load it**

In `index.html`, add `<script src="js/hero-life.js"></script>` directly after `<script src="js/hero.js"></script>`.

- [ ] **Step 3: Verify in the browser**

Run `scripts/shoot.sh life-night / 1280 900 dark` and `scripts/shoot.sh life-day / 1280 900 light`. In December you should see soft snowflakes over the hero (pale on night, gray-blue on day). Then open the page in a real browser and check in the DevTools console that every season draws: run each line below and watch for a few seconds.

```js
// Each line reloads the page with the season under test.
// Temporarily edit js/hero.js mount() to read `season: new URLSearchParams(location.search).get('season') || astro.seasonOf(now)` for this check, and revert it afterward.
location.search = '?season=spring'   // cherry petals drift
location.search = '?season=summer'   // fireflies blink low (pollen motes on day)
location.search = '?season=autumn'   // leaves tumble
location.search = '?season=winter'   // snow falls
```

Also check: a V of geese (or a scatter of swallows) crosses within about a minute; clicking the sky leaves an ink ring that pushes the particles aside; with reduced motion emulated in DevTools, the hero has no particles, birds or rings. Revert the temporary edit before committing.

- [ ] **Step 4: Commit**

```bash
git add js/hero-life.js index.html
git commit -m "feat(night-road): seasonal particles, meteors, birds and the ink ring in the hero"
```

---

### Task 16: The sky of walks (`hero-sky.js`)

**Files:**
- Create: `js/hero-sky.js`
- Modify: `index.html` (script tag after `js/hero-life.js`), `css/home.css` (append)
- Test: `js/hero-sky.test.js`

**Interfaces:**
- Consumes: `Pilgrim.hero.register`, `astro`, `captions`, `ink`, `Pilgrim.resume.readSeenNewest/saveSeenNewest`, `Pilgrim.theme.current`, `ctx.onListen`, `ctx.skyOffset`.
- Produces: `Pilgrim.heroSky` with `skyStarLayout(episodesOldestFirst, anchors) → [{ ep, x, y, size }]` and `isFresh(newest, now, seenNewest) → boolean`; a hero feature named `sky`. Star buttons carry `data-listen="N"`.

- [ ] **Step 1: Write the failing test**

```js
// js/hero-sky.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const heroSky = require('./hero-sky.js');

const walks = [
  { number: 1, title: 'One', date: '2026-03-30', duration: 2981, guide: 'drift' },
  { number: 2, title: 'Two', date: '2026-03-31', duration: 2474, guide: 'sage' },
  { number: 3, title: 'Three', date: '2026-07-19', duration: 5296, guide: 'sage' },
  { number: 4, title: 'Four', date: '2026-11-28', duration: 3120, guide: 'drift' }
];
const anchors = [{ x: 100, y: 500 }, { x: 300, y: 400 }, { x: 500, y: 200 }, { x: 600, y: 100 }];

test('one star per walk, climbing from the first anchor to the last', () => {
  const stars = heroSky.skyStarLayout(walks, anchors);
  assert.equal(stars.length, 4);
  assert.ok(Math.hypot(stars[0].x - 100, stars[0].y - 500) < 20);
  assert.ok(Math.hypot(stars[3].x - 600, stars[3].y - 100) < 20);
  assert.ok(stars[3].size > stars[1].size);
  assert.deepEqual(heroSky.skyStarLayout(walks, anchors), stars);
});

test('a single walk still gets a star', () => {
  const stars = heroSky.skyStarLayout([walks[0]], anchors);
  assert.equal(stars.length, 1);
  assert.ok(Number.isFinite(stars[0].x) && Number.isFinite(stars[0].y));
});

test('isFresh holds for a week and only until the visitor has seen it', () => {
  const newest = { number: 15, date: '2026-12-12' };
  assert.equal(heroSky.isFresh(newest, new Date(2026, 11, 16), null), true);
  assert.equal(heroSky.isFresh(newest, new Date(2026, 11, 16), 15), false);
  assert.equal(heroSky.isFresh(newest, new Date(2026, 11, 20), null), false);
  assert.equal(heroSky.isFresh(null, new Date(2026, 11, 16), null), false);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test js/hero-sky.test.js`
Expected: FAIL with `Cannot find module './hero-sky.js'`.

- [ ] **Step 3: Write `js/hero-sky.js`**

`skyStarLayout` is the placement math from the mockup's `buildSky`, made pure.

```js
// js/hero-sky.js
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var P = isNode ? null : root.Pilgrim;
  var astro = isNode ? require('./astro.js') : P.astro;
  var captions = isNode ? require('./captions.js') : P.captions;
  var ink = isNode ? require('./ink.js') : P.ink;

  var DESKTOP_ANCHORS = [[.585, .6], [.70, .53], [.765, .43], [.735, .32], [.775, .21], [.755, .1]];
  var PHONE_ANCHORS = [[.08, 40], [.3, 10], [.52, 46], [.74, 8], [.93, 30]];
  var box = null, wired = false;

  function skyStarLayout(walks, anchors) {
    var curve = ink.catmull(anchors, 40), L = [0];
    for (var i = 1; i < curve.length; i++) L.push(L[i - 1] + Math.hypot(curve[i].x - curve[i - 1].x, curve[i].y - curve[i - 1].y));
    var count = walks.length, total = L[L.length - 1], r = ink.seeded('walk-sky');
    var t0 = astro.parseDate(walks[0].date), t1 = astro.parseDate(walks[count - 1].date);
    return walks.map(function (e, n) {
      var byIndex = count > 1 ? n / (count - 1) : 0, byDate = t1 > t0 ? (astro.parseDate(e.date) - t0) / (t1 - t0) : byIndex;
      var at = (.5 * byIndex + .5 * byDate) * total, k = 0;
      while (k < L.length - 2 && L[k + 1] < at) k++;
      return { ep: e, x: curve[k].x + (r() - .5) * 18, y: curve[k].y + (r() - .5) * 14, size: 2.4 + ink.clamp((e.duration - 2000) / 3700, 0, 1) * 3 + (n === count - 1 ? 1.6 : 0) };
    });
  }
  function isFresh(newest, now, seenNewest) {
    return !!newest && (now - astro.parseDate(newest.date)) / 864e5 < 7 && seenNewest !== newest.number;
  }

  function oldestFirst(episodes) { return episodes.slice().sort(function (a, b) { return a.number - b.number; }); }
  function anchorsFor(ctx) {
    var W = ctx.el.clientWidth, H = ctx.el.clientHeight;
    if (W < 760) {
      var cta = root.document.getElementById('listen-cta').getBoundingClientRect(), hb = ctx.el.getBoundingClientRect(), y0 = cta.bottom - hb.top + 30;
      return PHONE_ANCHORS.map(function (a) { return { x: a[0] * W, y: y0 + a[1] }; });
    }
    return DESKTOP_ANCHORS.map(function (a) { return { x: a[0] * W, y: a[1] * H }; });
  }
  function build(ctx) {
    var walks = oldestFirst(ctx.episodes);
    if (!walks.length) { box.innerHTML = ''; return; }
    var theme = P.theme.current(), grow = theme === 'star' ? 1.4 : 1, stars = skyStarLayout(walks, anchorsFor(ctx)), newest = walks[walks.length - 1];
    var html = '<svg aria-hidden="true"><path class="walk-line" d="' + ink.pathFrom(stars) + '"/></svg>';
    stars.forEach(function (st, i) {
      var e = st.ep, rs = ink.seeded('star-' + e.number);
      html += '<button type="button" class="walk-star' + (e === newest ? ' newest' : '') + '" data-listen="' + e.number + '" aria-label="Listen to episode ' + e.number + ', ' + ink.escapeHtml(e.title) + '"' +
        ' style="left:' + st.x.toFixed(1) + 'px;top:' + st.y.toFixed(1) + 'px;--c:' + ink.guideColor(e.guide, theme) + ';--s:' + (st.size * grow).toFixed(1) + 'px;--i:' + i + ';--per:' + (3 + rs() * 3).toFixed(1) + 's;--ph:' + (-rs() * 5).toFixed(1) + 's">' +
        '<span class="dot"></span><span class="tip"><b>' + e.number + '</b>' + ink.escapeHtml(e.title) + '<em>' + ink.escapeHtml(captions.guideName(e.guide)) + ' · ' + captions.shortDate(e.date) + '</em></span></button>';
    });
    box.innerHTML = html;
  }
  function flare(star) {
    star.classList.remove('flare');
    void star.offsetWidth;
    star.classList.add('flare');
  }
  function wire(ctx) {
    box.addEventListener('click', function (e) {
      var star = e.target.closest('[data-listen]');
      if (star) ctx.onListen(+star.dataset.listen, null);
    });
    ctx.el.addEventListener('click', function (e) {
      if (ctx.reduce || e.target.closest('button, a')) return;
      box.querySelectorAll('.walk-star').forEach(function (s) {
        var b = s.getBoundingClientRect();
        if (Math.hypot(b.left + 12 - e.clientX, b.top + 12 - e.clientY) < 90) flare(s);
      });
    });
  }
  function shootingStar(ctx, star) {
    var streak = root.document.createElement('span');
    streak.className = 'streak';
    streak.style.left = star.style.left;
    streak.style.top = star.style.top;
    streak.addEventListener('animationend', function () {
      streak.remove();
      flare(star);
      star.classList.add('fresh');
    });
    box.appendChild(streak);
  }

  var feature = {
    name: 'sky',
    layout: function (ctx) {
      box = root.document.getElementById('walk-sky');
      build(ctx);
      if (!wired) { wire(ctx); wired = true; }
    },
    theme: function (ctx) { if (box) build(ctx); },
    tick: function (ctx) {
      if (!ctx.reduce && box) box.style.transform = 'translate3d(' + ctx.skyOffset.x.toFixed(2) + 'px,' + ctx.skyOffset.y.toFixed(1) + 'px,0)';
      return false;
    },
    arrived: function (ctx) {
      var walks = oldestFirst(ctx.episodes), newest = walks[walks.length - 1];
      if (!isFresh(newest, new Date(), P.resume.readSeenNewest())) return;
      P.resume.saveSeenNewest(newest.number);
      var star = box.querySelector('.walk-star[data-listen="' + newest.number + '"]');
      if (!star) return;
      if (ctx.reduce) star.classList.add('fresh');
      else shootingStar(ctx, star);
    }
  };

  var api = { skyStarLayout: skyStarLayout, isFresh: isFresh };
  if (isNode) module.exports = api;
  else {
    P.heroSky = api;
    P.hero.register(feature);
  }
})(this);
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `node --test js/hero-sky.test.js`
Expected: PASS, 3 tests.

- [ ] **Step 5: Load it and append its styles**

In `index.html`, add `<script src="js/hero-sky.js"></script>` directly after `js/hero-life.js`. Append to `css/home.css`:

```css
.walk-sky svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.walk-line { fill: none; stroke: rgba(var(--ink-rgb), .17); stroke-width: 1; stroke-dasharray: 2 5; }
[data-theme="star"] .walk-line { stroke: rgba(var(--ink-rgb), .3); }
.walk-star { position: absolute; width: 24px; height: 24px; margin: -12px 0 0 -12px; pointer-events: auto; cursor: pointer; }
.walk-star .dot { position: absolute; left: 50%; top: 50%; width: var(--s); height: var(--s); margin: calc(var(--s) / -2) 0 0 calc(var(--s) / -2); border-radius: 50%; background: var(--c); box-shadow: 0 0 calc(var(--s) * 2.4) calc(var(--s) * .45) var(--c); animation: star-breath var(--per) ease-in-out var(--ph) infinite; }
[data-theme="light"] .walk-star .dot { box-shadow: 0 0 0 1px rgba(var(--ink-rgb), .35); }
[data-theme="star"] .walk-star .dot { box-shadow: 0 0 calc(var(--s) * 3.4) calc(var(--s) * .7) var(--c); }
.walk-star.newest .dot { box-shadow: 0 0 16px 4px var(--c), 0 0 0 7px rgba(var(--ink-rgb), .22); }
@keyframes star-breath { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: .62; transform: scale(.84); } }
.walk-star .tip { position: absolute; left: 50%; bottom: 22px; transform: translateX(-50%) translateY(4px); white-space: nowrap; font-family: var(--serif); font-style: italic; font-size: 17px; color: var(--ink); opacity: 0; transition: opacity .3s, transform .3s; pointer-events: none; text-shadow: 0 0 12px var(--paper), 0 0 4px var(--paper); }
.walk-star .tip b { font-family: var(--ui); font-style: normal; font-weight: 400; font-size: 11px; letter-spacing: .1em; color: var(--c); margin-right: 7px; }
.walk-star .tip em { display: block; font-family: var(--ui); font-style: normal; font-size: 11px; color: rgba(var(--ink-rgb), .55); text-align: center; }
.walk-star:hover .tip, .walk-star:focus-visible .tip { opacity: 1; transform: translateX(-50%) translateY(0); }
.walk-star.flare .dot { animation: star-flare 1.2s ease-out; }
@keyframes star-flare { 30% { transform: scale(2.8); opacity: 1; } }
.walk-star.fresh::after { content: ""; position: absolute; inset: -4px; border-radius: 50%; border: 1px solid var(--c); animation: fresh-ring 2.8s ease-out infinite; pointer-events: none; }
@keyframes fresh-ring { from { transform: scale(.4); opacity: .9; } to { transform: scale(2.6); opacity: 0; } }
.streak { position: absolute; width: 140px; height: 1.8px; margin-top: -1px; transform-origin: 0 50%; pointer-events: none; background: linear-gradient(90deg, rgba(var(--ink-rgb), .95), rgba(var(--ink-rgb), 0)); animation: streak-in 1.2s cubic-bezier(.2, .6, .3, 1) both; }
@keyframes streak-in { from { opacity: 0; transform: translate(360px, -240px) rotate(-33.7deg); } 15% { opacity: 1; } to { opacity: 1; transform: translate(0, 0) rotate(-33.7deg); } }
@media (prefers-reduced-motion: reduce) {
  .walk-star .dot, .walk-star.fresh::after, .streak { animation: none !important; }
}
```

- [ ] **Step 6: Verify in the browser**

Run `node --test`, then `scripts/shoot.sh sky-night / 1280 900 dark`, `scripts/shoot.sh sky-star / 1280 900 star` and `scripts/shoot.sh sky-phone / 390 844 dark`.
Expected: one star per episode in its guide's color, climbing along a faint dotted line from the ridges toward the moon (on the phone, a gentle row under the listen button); the newest star is largest with a ring; star theme stars are bigger and brighter. In a real browser: hovering a star shows its number, title, guide and date; clicking one logs a `pilgrim:listen` event (add the console listener from Task 12); clicking the sky near stars makes them flare. To see the new-episode arrival, run `localStorage.removeItem('seen-newest')` and temporarily change the newest episode's date in your local `episodes.json` to two days ago, then reload: a streak shoots in and the newest star flares and keeps a pulsing ring; a second reload does not repeat it. Revert `episodes.json`.

- [ ] **Step 7: Commit**

```bash
git add js/hero-sky.js js/hero-sky.test.js index.html css/home.css
git commit -m "feat(night-road): a sky of walks with a shooting star for each new episode"
```

---

### Task 17: Voices on the wind (`episodes/voices.json`, `hero-voices.js`)

**Files:**
- Create: `episodes/voices.json`, `js/voices.test.js`, `js/hero-voices.js`
- Modify: `index.html` (script tag after `js/hero-sky.js`), `js/site.js` (load voices), `css/home.css` (append)

**Interfaces:**
- Consumes: `Pilgrim.hero.register`, `ctx.voices`, `ctx.arrived`, `ctx.visible()`, `ctx.reduce`.
- Produces: `episodes/voices.json`, an array of `{ "ep": number, "text": string }`; a hero feature named `voices`.

- [ ] **Step 1: Write `episodes/voices.json`**

Every line is quoted word for word from its episode's transcript. The lines for eps 4 and 6–10 are new; the rest come from the mockup (ep 3's line is corrected to the transcript's exact words).

```json
[
  { "ep": 1, "text": "Hello world, that's what you say as a programmer" },
  { "ep": 2, "text": "the circle has been completed" },
  { "ep": 3, "text": "you forget that you're in a movie" },
  { "ep": 4, "text": "Those are two geese chilling in the sun just like us." },
  { "ep": 5, "text": "in the age of AI, discernment is key" },
  { "ep": 6, "text": "Like a reflection of the moon." },
  { "ep": 7, "text": "continuous improvement without regret" },
  { "ep": 8, "text": "It's still worth a walk." },
  { "ep": 9, "text": "We're inner pilgrims, you know, walking inside the astral body." },
  { "ep": 10, "text": "At least the meditation and walking works." },
  { "ep": 11, "text": "Where's the universe telling us?" },
  { "ep": 11, "text": "adding the opportunity for chance, for surprise" },
  { "ep": 12, "text": "some trees have longer lives than humans" },
  { "ep": 13, "text": "Hard rain. So it was good." },
  { "ep": 14, "text": "a beautiful Saturday with the sun in the sky" }
]
```

- [ ] **Step 2: Write the validation test**

```js
// js/voices.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const voices = require('../episodes/voices.json');
const episodes = require('../episodes/episodes.json');

function words(text) {
  return String(text).toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter(Boolean);
}
function transcriptOf(ep) {
  if (!ep.richTranscript) return ep.transcript || '';
  const file = path.join(__dirname, '..', 'episodes', 'transcripts', 'ep' + ep.number + '.json');
  const doc = JSON.parse(fs.readFileSync(file, 'utf8'));
  return doc.turns.map(t => t.words.map(w => w.w).join(' ')).join(' ');
}

test('every episode has at least one voice on the wind', () => {
  for (const ep of episodes) assert.ok(voices.some(v => v.ep === ep.number), 'no voice for episode ' + ep.number);
});

test('every voice is 4 to 12 words', () => {
  for (const v of voices) {
    const n = words(v.text).length;
    assert.ok(n >= 4 && n <= 12, '"' + v.text + '" has ' + n + ' words');
  }
});

test('every voice is quoted word for word from its own episode', () => {
  for (const v of voices) {
    const ep = episodes.find(e => e.number === v.ep);
    assert.ok(ep, 'voice for missing episode ' + v.ep);
    const haystack = ' ' + words(transcriptOf(ep)).join(' ') + ' ';
    assert.ok(haystack.includes(' ' + words(v.text).join(' ') + ' '), '"' + v.text + '" is not in episode ' + v.ep);
  }
});
```

- [ ] **Step 3: Run the test**

Run: `node --test js/voices.test.js`
Expected: PASS, 3 tests. If a line fails, fix the line in `voices.json` to the transcript's exact words, never the test.

- [ ] **Step 4: Write `js/hero-voices.js`**

```js
// js/hero-voices.js
(function (root) {
  'use strict';
  var P = root.Pilgrim, doc = root.document;
  var order = [], index = 0, nextIn = 2;

  function shuffled(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i];
      a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function spawn(ctx) {
    var v = order[index++ % order.length], W = ctx.el.clientWidth, H = ctx.el.clientHeight;
    var line = doc.createElement('p'), cite = doc.createElement('cite');
    line.className = 'voice';
    line.appendChild(doc.createTextNode(v.text));
    cite.textContent = 'Episode ' + v.ep;
    line.appendChild(cite);
    line.style.left = (W * (W < 760 ? .06 : .1 + Math.random() * .3)).toFixed(0) + 'px';
    line.style.top = (H * (.66 + Math.random() * .12)).toFixed(0) + 'px';
    doc.getElementById('hero-voices').appendChild(line);
    setTimeout(function () { line.remove(); }, 24500);
  }

  P.hero.register({
    name: 'voices',
    arrived: function (ctx) { order = shuffled(ctx.voices); index = 0; nextIn = 2; },
    tick: function (ctx, dt) {
      if (ctx.reduce || !ctx.arrived || !order.length || !ctx.visible()) return false;
      nextIn -= dt;
      if (nextIn <= 0) { spawn(ctx); nextIn = 15 + Math.random() * 10; }
      return false;
    }
  });
})(this);
```

- [ ] **Step 5: Load the voices and the feature**

In `index.html`, add `<script src="js/hero-voices.js"></script>` directly after `js/hero-sky.js`. In `js/site.js` `init()`, replace the `Promise.all(...)` line with:

```js
    var voicesLoaded = loadJson('episodes/voices.json').catch(function (err) {
      if (root.console) root.console.warn('Voices on the wind unavailable', err);
      return [];
    });
    Promise.all([episodesLoaded, voicesLoaded, doc.fonts ? doc.fonts.ready : null]).then(function (loaded) { start(loaded[0], loaded[1]); });
```

Append to `css/home.css`:

```css
.voice { position: absolute; margin: 0; white-space: nowrap; font-style: italic; font-size: clamp(17px, 1.5vw, 22px); color: var(--ink); opacity: 0; animation: voice 24s ease-in-out forwards; text-shadow: 0 0 14px var(--paper); }
.voice cite { display: block; font-family: var(--ui); font-style: normal; font-size: 10.5px; letter-spacing: .14em; text-transform: uppercase; color: rgba(var(--ink-rgb), .7); margin-top: 3px; }
@keyframes voice { 0% { opacity: 0; transform: translateX(0); filter: blur(4px); } 18% { opacity: .5; filter: blur(0); } 70% { opacity: .42; } 100% { opacity: 0; transform: translateX(9vw); filter: blur(3px); } }
```

- [ ] **Step 6: Verify in the browser**

Run `node --test`. In a real browser, wait at the top of the page: within a few seconds of the arrival a line in italics fades in low in the valley, drifts right and dissolves, with "EPISODE N" under it; another follows every 15–25 s in a shuffled order. The lines are not focusable (Tab skips them). With reduced motion emulated, none appear.

- [ ] **Step 7: Commit**

```bash
git add episodes/voices.json js/voices.test.js js/hero-voices.js js/site.js index.html css/home.css
git commit -m "feat(night-road): voices on the wind, quoted from each walk"
```

---

### Task 18: The breathing listen button and the arrival (`hero-arrival.js`)

**Files:**
- Create: `js/hero-arrival.js`
- Modify: `index.html` (script tag after `js/hero-voices.js`), `css/home.css` (append)

**Interfaces:**
- Consumes: `Pilgrim.hero.register`, `Pilgrim.hero.shouldPlayArrival`, `Pilgrim.sky.sizeCanvas/cssVar`, `ctx.finishArrival()`.
- Produces: a hero feature named `arrival` that owns the arrival (H1) and the listen button's corona (H9).

Timeline (from the mockup's arrival CSS): ridges rise far to near (0–2.5 s), mist and moon fade in, the hanko stamps at 1 s with a vermilion bloom, the brush path draws from 1.3 s, **Real voices from the path.** writes in from 1.6 s, the newest-walk lines and the stars fade in from 2.2 s, the listen button at 2.9 s, the cue at 3.4 s, the trail walker at 3.1 s; at 5.2 s the arrival ends and `finishArrival()` starts the voices, birds and meteors.

- [ ] **Step 1: Write `js/hero-arrival.js`**

```js
// js/hero-arrival.js
(function (root) {
  'use strict';
  var P = root.Pilgrim, doc = root.document, sky = P.sky;
  var corona = { hover: false, amp: 0, canvas: null, wired: false };

  function withAlpha(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a.toFixed(3) + ')';
  }
  function drawCorona(dt, time) {
    var c2d = corona.canvas.getContext('2d'), target = corona.hover ? .55 + .4 * Math.abs(Math.sin(time * 7.3) * Math.sin(time * 2.1)) : 0;
    corona.amp += (target - corona.amp) * Math.min(1, dt * 8);
    c2d.clearRect(0, 0, 150, 150);
    if (corona.amp < .01) return corona.hover;
    var color = sky.cssVar('--vermilion');
    c2d.lineCap = 'round';
    c2d.lineWidth = 1.3;
    for (var i = 0; i < 48; i++) {
      var a = i / 48 * 6.283 + time * .3, n = .5 + .5 * Math.sin(i * 1.9 + time * 4) * Math.cos(i * .7 - time * 1.7), len = 2 + corona.amp * 16 * (.3 + .7 * n);
      c2d.strokeStyle = withAlpha(color, .2 + .6 * corona.amp * n);
      c2d.beginPath();
      c2d.moveTo(75 + Math.cos(a) * 31, 75 + Math.sin(a) * 31);
      c2d.lineTo(75 + Math.cos(a) * (31 + len), 75 + Math.sin(a) * (31 + len));
      c2d.stroke();
    }
    return true;
  }

  P.hero.register({
    name: 'arrival',
    layout: function (ctx) {
      corona.canvas = doc.getElementById('cta-corona');
      sky.sizeCanvas(corona.canvas);
      if (corona.wired) return;
      corona.wired = true;
      var button = doc.getElementById('listen-cta');
      button.addEventListener('mouseenter', function () { corona.hover = !ctx.reduce; });
      button.addEventListener('mouseleave', function () { corona.hover = false; });
    },
    tick: function (ctx, dt, time) { return corona.canvas && ctx.visible() ? drawCorona(dt, time) : false; },
    arrival: function (ctx) {
      ctx.el.classList.remove('pre');
      doc.body.classList.remove('pre-arrival');
      if (!P.hero.shouldPlayArrival(root.location.hash, ctx.reduce)) { ctx.finishArrival(); return; }
      void ctx.el.offsetWidth;
      ctx.el.classList.add('arrive');
      doc.body.classList.add('arriving');
      setTimeout(function () {
        ctx.el.classList.remove('arrive');
        doc.body.classList.remove('arriving');
        ctx.finishArrival();
      }, 5200);
    }
  });
})(this);
```

- [ ] **Step 2: Load it and append the arrival styles**

In `index.html`, add `<script src="js/hero-arrival.js"></script>` directly after `js/hero-voices.js`. Append to `css/home.css`:

```css
.play-ring::after { content: ""; position: absolute; inset: -1px; border-radius: 50%; border: 1px solid var(--vermilion); animation: cta-breathe 4.8s ease-in-out infinite; pointer-events: none; }
@keyframes cta-breathe { 0% { transform: scale(1); opacity: .5; } 70%, 100% { transform: scale(1.7); opacity: 0; } }

.hero.arrive .range svg { animation: rise 1.9s cubic-bezier(.2, .7, .2, 1) both; }
.hero.arrive .range:nth-child(2) svg { animation-delay: .28s; }
.hero.arrive .range:nth-child(3) svg { animation-delay: .56s; }
.hero.arrive .mist-band { animation: mist-in 2.4s ease-out .8s both, mist-drift var(--dur) ease-in-out 3.2s infinite alternate; }
.hero.arrive .hero-moon { animation: moon-in 2.2s ease-out .5s both; }
.hero.arrive .hero-title .hanko { animation: stamp .75s cubic-bezier(.3, 1.5, .5, 1) 1s both; }
.hero.arrive .hero-title .hanko::after { content: ""; position: absolute; inset: -16px; border-radius: 40%; background: radial-gradient(circle, rgba(194, 78, 54, .5), rgba(194, 78, 54, 0) 66%); animation: ink-bloom 1.5s ease-out 1.28s both; pointer-events: none; }
.hero.arrive .hero-title .vertical { animation: fade 1.6s ease-out 1.4s both; }
.hero.arrive #hl-draw-path { animation: draw 2s ease-in-out 1.3s both; }
.hero.arrive .statement strong { display: inline-block; -webkit-mask-image: linear-gradient(90deg, #000 40%, transparent 60%); mask-image: linear-gradient(90deg, #000 40%, transparent 60%); -webkit-mask-size: 260% 100%; mask-size: 260% 100%; -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat; animation: ink-write 1.7s ease-out 1.6s both; }
.hero.arrive .statement .rest { animation: fade 1.8s ease-out 2.6s both; }
.hero.arrive .hero-copy .kicker, .hero.arrive .newest-title, .hero.arrive .newest-meta, .hero.arrive .hairline { animation: fade-up 1.2s ease-out 2.3s both; }
.hero.arrive .listen-cta { animation: fade-up 1.2s ease-out 2.9s both; }
.hero.arrive .hero-cue { animation: fade 1.5s ease-out 3.4s both; }
.hero.arrive .walk-star { animation: star-in .9s ease-out calc(2.2s + var(--i) * 75ms) both; }
.hero.arrive .walk-line { animation: fade 2.4s ease-out 3s both; }
body.arriving .trail-walker { animation: fade 1.6s ease-out 3.1s both; }
@keyframes rise { from { opacity: 0; transform: translateY(46px); } }
@keyframes mist-in { from { opacity: 0; transform: translateX(-6%); } to { transform: translateX(-6%); } }
@keyframes moon-in { from { opacity: 0; transform: translateY(14px) scale(.92); } }
@keyframes stamp { 0% { opacity: 0; transform: scale(1.7) rotate(-8deg); } 55% { opacity: 1; transform: scale(.93) rotate(1deg); } 100% { transform: scale(1) rotate(0); } }
@keyframes ink-bloom { 0% { opacity: 0; transform: scale(.4); } 25% { opacity: 1; } 100% { opacity: 0; transform: scale(1.9); } }
@keyframes draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
@keyframes ink-write { from { -webkit-mask-position: 100% 0; mask-position: 100% 0; filter: blur(2px); } to { -webkit-mask-position: 0 0; mask-position: 0 0; filter: blur(0); } }
@keyframes fade-up { from { opacity: 0; transform: translateY(10px); } }
@keyframes fade { from { opacity: 0; } }
@keyframes star-in { from { opacity: 0; transform: scale(.2); } }
@media (prefers-reduced-motion: reduce) {
  .hero.arrive *, .hero.arrive *::after, body.arriving .trail-walker, .play-ring::after, .voice { animation: none !important; }
}
```

- [ ] **Step 3: Verify in the browser**

Capture the arrival at four moments with the virtual-time budget:

```bash
BUDGET=1200 scripts/shoot.sh arrival-1 / 1280 900 dark
BUDGET=2200 scripts/shoot.sh arrival-2 / 1280 900 dark
BUDGET=3200 scripts/shoot.sh arrival-3 / 1280 900 dark
BUDGET=7000 scripts/shoot.sh arrival-4 / 1280 900 dark
scripts/shoot.sh arrival-skip /#ep-12 1280 900 dark
```

Expected: at about 1.2 s the ridges are rising and the moon is fading in; around 2.2 s the hanko has stamped and the brush path is drawing; around 3.2 s the statement is written and the stars are appearing; at 7 s everything is settled. The `#ep-12` shot shows the page scrolled to Episode 12 with no arrival. (Headless virtual time does not advance CSS animations reliably; if the stills look frozen, confirm the sequence in a real browser instead.) In a real browser, hovering the listen button grows a small vermilion corona around the ring, which also breathes slowly on its own; clicking it logs `pilgrim:listen` for the newest episode.

- [ ] **Step 4: Commit**

```bash
git add js/hero-arrival.js index.html css/home.css
git commit -m "feat(night-road): the arrival and the breathing listen button"
```

---

### Task 19: The pilgrim walks down the path (`hero-walker.js`)

**Files:**
- Create: `js/hero-walker.js`
- Modify: `index.html` (script tag after `js/hero-arrival.js`), `css/home.css` (append)
- Test: `js/hero-walker.test.js`

**Interfaces:**
- Consumes: `Pilgrim.hero.register`, `ctx.heroPts`, `ctx.nearShift`, `ctx.reduce`, the hero's `road(info)` hook with `info = { pts, top, seal }` (from `site.js`, Task 14), `ink.pilgrimSvg`, `ink.clamp`, `ink.smoothstep`.
- Produces: `Pilgrim.heroWalker` with `buildTrail(heroPts, roadPts, roadTop, sealPageY, viewportHeight) → { pts, L, end, heroCount, endScroll }` and `pointAlong(trail, distance) → { x, y, lo, hi }`; a hero feature named `walker`.

Rules: the walker follows the hero's brush path, then the road line, and stops 92 px above the newest station's seal center. It reaches that point when the page has scrolled to `max(240, sealPageY − 0.6 × viewport height)`. In the hero it scales from 30% to full size and shifts with the near ridge; it faces the way it walks. It eases toward the scroll position (instant under reduced motion).

- [ ] **Step 1: Write the failing test**

```js
// js/hero-walker.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const walker = require('./hero-walker.js');

const heroPts = Array.from({ length: 11 }, (_, i) => ({ x: 0, y: i * 10 }));
const roadPts = Array.from({ length: 51 }, (_, i) => ({ x: 0, y: i * 10 }));

test('the trail joins the hero path to the road and stops above the newest seal', () => {
  const trail = walker.buildTrail(heroPts, roadPts, 100, 400, 1000);
  assert.equal(trail.heroCount, 11);
  assert.equal(trail.pts.length, 62);
  assert.ok(trail.pts[trail.end].y >= 400 - 92);
  assert.ok(trail.pts[trail.end - 1].y < 400 - 92);
  assert.equal(trail.endScroll, 240);
  assert.equal(walker.buildTrail(heroPts, roadPts, 100, 2000, 1000).endScroll, 1400);
});

test('pointAlong walks the trail by distance', () => {
  const trail = walker.buildTrail(heroPts, roadPts, 100, 400, 1000);
  assert.deepEqual(walker.pointAlong(trail, 0), { x: 0, y: 0, lo: 0, hi: 1 });
  const mid = walker.pointAlong(trail, 55);
  assert.equal(mid.y, 55);
  const end = walker.pointAlong(trail, trail.L[trail.end]);
  assert.equal(end.y, trail.pts[trail.end].y);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test js/hero-walker.test.js`
Expected: FAIL with `Cannot find module './hero-walker.js'`.

- [ ] **Step 3: Write `js/hero-walker.js`**

`buildTrail` and `update` are the mockup's `buildTrail` and `updateTrailWalker`, with the measuring split from the math.

```js
// js/hero-walker.js
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var P = isNode ? null : root.Pilgrim;
  var ink = isNode ? require('./ink.js') : P.ink;
  var walker = { el: null, trail: null, p: 0, flip: 1 };

  function buildTrail(heroPts, roadPts, roadTop, sealPageY, viewportHeight) {
    var pts = heroPts.concat(roadPts.map(function (p) { return { x: p.x, y: p.y + roadTop }; })), heroCount = heroPts.length, end = pts.length - 1;
    for (var i = heroCount; i < pts.length; i++) if (pts[i].y >= sealPageY - 92) { end = i; break; }
    var L = [0];
    for (var j = 1; j <= end; j++) L.push(L[j - 1] + Math.hypot(pts[j].x - pts[j - 1].x, pts[j].y - pts[j - 1].y));
    return { pts: pts, L: L, end: end, heroCount: heroCount, endScroll: Math.max(240, sealPageY - viewportHeight * .6) };
  }
  function pointAlong(trail, distance) {
    var lo = 0, hi = trail.end;
    while (lo < hi - 1) {
      var mid = (lo + hi) >> 1;
      if (trail.L[mid] <= distance) lo = mid; else hi = mid;
    }
    var a = trail.pts[lo], b = trail.pts[hi], k = trail.L[hi] > trail.L[lo] ? (distance - trail.L[lo]) / (trail.L[hi] - trail.L[lo]) : 0;
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, lo: lo, hi: hi };
  }

  function update(ctx, dt) {
    var tr = walker.trail;
    if (!tr) return false;
    var target = ink.clamp(root.scrollY / tr.endScroll, 0, 1), prev = walker.p;
    walker.p += (target - walker.p) * Math.min(1, dt * (ctx.reduce ? 60 : 4));
    var at = pointAlong(tr, walker.p * tr.L[tr.end]), a = tr.pts[at.lo], b = tr.pts[at.hi];
    var inHero = at.lo < tr.heroCount, scale = inHero ? .3 + .7 * ink.smoothstep(at.lo / tr.heroCount) : 1, x = at.x + (inHero ? ctx.nearShift : 0);
    var moving = Math.abs(walker.p - prev) > .00004;
    if (moving && Math.abs(b.x - a.x) > .3) walker.flip = (b.x - a.x) * (walker.p - prev) < 0 ? -1 : 1;
    walker.el.style.transform = 'translate3d(' + (x - 22).toFixed(1) + 'px,' + (at.y - 67).toFixed(1) + 'px,0) scale(' + (walker.flip * scale).toFixed(3) + ',' + scale.toFixed(3) + ')';
    walker.el.classList.toggle('walking', moving && !ctx.reduce);
    return moving;
  }

  var feature = {
    name: 'walker',
    layout: function () {
      walker.el = root.document.getElementById('trail-walker');
      if (!walker.el.firstChild) walker.el.innerHTML = '<div class="lantern-glow"></div>' + ink.pilgrimSvg();
    },
    road: function (ctx, info) {
      if (!ctx.heroPts || !info || !info.pts || !info.seal) { walker.trail = null; return; }
      var b = info.seal.getBoundingClientRect();
      walker.trail = buildTrail(ctx.heroPts, info.pts, info.top, b.top + root.scrollY + b.height / 2, root.innerHeight);
    },
    tick: function (ctx, dt) { return walker.el ? update(ctx, dt) : false; }
  };

  var api = { buildTrail: buildTrail, pointAlong: pointAlong };
  if (isNode) module.exports = api;
  else {
    P.heroWalker = api;
    P.hero.register(feature);
  }
})(this);
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `node --test js/hero-walker.test.js`
Expected: PASS, 2 tests.

- [ ] **Step 5: Load it and append its styles**

In `index.html`, add `<script src="js/hero-walker.js"></script>` directly after `js/hero-arrival.js`. Append to `css/home.css`:

```css
.trail-walker { position: absolute; left: 0; top: 0; width: 44px; height: 70px; z-index: 4; pointer-events: none; transform-origin: 22px 67px; will-change: transform; }
.trail-walker svg { width: 100%; height: 100%; overflow: visible; }
.trail-walker .lantern-glow { left: 33px; top: 52px; animation: breath 4.5s ease-in-out infinite; }
```

- [ ] **Step 6: Verify in the browser**

Run `node --test`. Scrolled headless screenshots come out blank, so check positions in a real browser's console instead:

```js
const w = document.getElementById('trail-walker');
const seal = document.querySelector('.station[data-episode] .station-seal').getBoundingClientRect();
console.log('at top', w.getBoundingClientRect());
scrollTo(0, 400); await new Promise(r => setTimeout(r, 1500)); console.log('400', w.getBoundingClientRect());
scrollTo(0, 3000); await new Promise(r => setTimeout(r, 1500)); console.log('3000', w.getBoundingClientRect(), 'seal', document.querySelector('.station[data-episode] .station-seal').getBoundingClientRect());
```

Expected: at the top the small pilgrim (about 13 px wide) stands at the saddle of the near ridge with a lit lantern; at 400 it has walked down the brush path, larger; at 3000 it stands on the road line about 92 px above the newest seal's center and no longer moves. While scrolling it bobs, swings its staff and turns to face its direction. Scroll back up and it walks back.

- [ ] **Step 7: Commit**

```bash
git add js/hero-walker.js js/hero-walker.test.js index.html css/home.css
git commit -m "feat(night-road): the pilgrim walks down from the ridge to the newest walk"
```

---

### Task 20: The page starfield, star theme and reduced motion (`sky.js`, `site.js`)

**Files:**
- Modify: `js/sky.js` (add `pageSky`), `js/site.js` (draw it), `css/home.css` (append)

**Interfaces:**
- Consumes: `Pilgrim.theme.current`, `Pilgrim.loop`.
- Produces: `Pilgrim.sky.pageSky(canvas) → { resize(), draw(time) }`: 170 twinkling stars on night, 340 on star, none on day, drifting at 8% of the scroll speed.

- [ ] **Step 1: Add `pageSky` to `js/sky.js`**

Insert above `var api = {` and add `pageSky: pageSky` to `api`:

```js
  function pageSky(canvas) {
    var c2d = canvas.getContext('2d'), stars = [], theme = null;
    return {
      resize: function () { sizeCanvas(canvas); },
      draw: function (time) {
        var t = root.Pilgrim.theme.current(), w = canvas.clientWidth, h = canvas.clientHeight;
        if (t !== theme) { theme = t; stars = makeStars(t === 'star' ? 340 : 170, 'sky', 1); }
        c2d.clearRect(0, 0, w, h);
        if (t !== 'light') drawStars(c2d, stars, w, h, time, t === 'star' ? .9 : .75, root.scrollY * .08);
      }
    };
  }
```

- [ ] **Step 2: Draw it from `js/site.js`**

In `init()`, after `renderToggle();`, add:

```js
    var reduce = root.matchMedia('(prefers-reduced-motion: reduce)').matches, page = P.sky.pageSky(doc.getElementById('sky'));
    state.pageSky = page;
    page.resize();
    P.loop.add(function (dt, time) { page.draw(reduce ? 0 : time); return false; });
    doc.addEventListener('pilgrim:theme', function () { P.loop.wake(.2); });
```

In `layout()`, add `if (state.pageSky) state.pageSky.resize();` as the first line.

- [ ] **Step 3: Append the star-theme touches to `css/home.css`**

```css
[data-theme="star"] .hero-glow { opacity: .5; }
```

- [ ] **Step 4: Audit reduced motion**

In a real browser with reduced motion emulated (DevTools → Rendering → "prefers-reduced-motion: reduce"), reload and confirm, in order: no arrival (the hero is simply there); no particles, birds, meteors, voices or ink rings; the ridges, sky and moon do not move with the mouse; stars do not breathe and the listen ring does not pulse; station particles are gone; the pilgrim jumps to its scroll position without bobbing; seals appear drawn, not drawing; the page starfield is still. Turn emulation off and confirm all of it comes back.

- [ ] **Step 5: Verify in the browser**

Run `node --test`, then `scripts/shoot.sh page-night / 1280 2600 dark` and `scripts/shoot.sh page-star / 1280 2600 star`.
Expected: on night, fine stars sit behind the whole road; on star, about twice as many, on near-black, with fainter ridges and bigger, brighter sky-of-walks stars; on day (`page-day`), no stars.

- [ ] **Step 6: Commit**

```bash
git add js/sky.js js/site.js css/home.css
git commit -m "feat(night-road): page starfield, star theme and a still scene for reduced motion"
```

---

### Task 21: Full verification and the README

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Run every test**

Run: `node --test`
Expected: all suites pass (astro, captions, weather, slug, resume, theme, ink, sky, road, hero, hero-sky, voices, hero-walker).

- [ ] **Step 2: Screenshot matrix**

```bash
for theme in light dark star; do
  scripts/shoot.sh "home-$theme" / 1280 2600 "$theme"
  scripts/shoot.sh "home-$theme-phone" / 390 2000 "$theme"
done
```

Read all six. Check against the mockup (`docs/superpowers/specs/2026-12-16-night-road-redesign/night-road.html`) for spacing, hierarchy and color: the hero composition, the road line through every seal, gap captions, season watermarks (秋 at Episode 13 or 14, 夏 at the first summer walk, 春 further down), station particles in each station's season, the road end. Text must be readable in every theme.

- [ ] **Step 3: Contracts checklist (real browser)**

1. `http://localhost:8000/#ep-5` and `#ep-5-discernment-is-key` both land on Episode 5; `#ep-99` stays at the top without errors; changing the hash scrolls smoothly.
2. Set `document.cookie = 'theme=star; Path=/'`, reload: star theme. Cycle the toggle: day, night, star, with the toggle's label naming the next theme and `<meta name="theme-color">` changing to `#F3F1EB`, `#12161D`, `#0A0A12`. `localStorage.theme` follows. With the cookie and storage cleared, emulate a dark system preference: night.
3. `localStorage` holds only the documented keys (`theme`, `visited-ep-N`, `whisper-received-N`, `returned-ep-N`, `scroll-sound`, `resume-ep-N`, `seen-newest`).
4. With umami's debug log (`localStorage.umami.debug = true` or the network panel), `seal_click`, `whisper_played` and `share_copied` fire with `number` and `title` (plus `guide` or `category`).
5. Block `episodes/episodes.json` in DevTools (Network → Block request URL) and reload: the hero still shows its scene and moon, and the road says "The path is resting. Try again in a moment."; the console names the file.
6. In Safari's private window (or with `localStorage` access blocked via DevTools), the page renders and the theme toggle still works for the session.
7. No console errors on load, while scrolling, or while cycling themes.

- [ ] **Step 4: Performance check**

In Chrome DevTools, record 10 s of the hero at rest and 10 s of scrolling down the road. No long task over 50 ms comes from the frame loop. With the page scrolled to the road and left still, the Performance panel shows no animation frames after about 1.5 s (the loop sleeps).

- [ ] **Step 5: Update `README.md`**

```markdown
# Pilgrim on the Path

Real voices from the path. Each episode is one walk, recorded by a pilgrim and narrated by a voice guide.

**[podcast.pilgrimapp.org](https://podcast.pilgrimapp.org)**

The site is the Night Road: an ink-wash night scene under tonight's real moon, then every episode as a station on a brush-stroke path, newest first. It is drawn with plain HTML, CSS and JavaScript, with no framework and no npm dependencies. Episodes come from `episodes/episodes.json`, which the publishing pipeline writes; `episodes/voices.json` holds the lines that drift across the hero.

- Tests: `node --test`
- Preview: `python3 -m http.server 8000`, then open http://localhost:8000/
- Screenshots: `scripts/shoot.sh NAME [PAGE] [WIDTH] [HEIGHT] [THEME]` writes `.shots/NAME.png`

Design: `docs/superpowers/specs/2026-12-16-night-road-redesign-design.md`.

Part of [Pilgrim](https://pilgrimapp.org) — mindful walking.
```

- [ ] **Step 6: Commit**

```bash
git add README.md
git commit -m "docs: describe the Night Road and how to test and preview it"
```

