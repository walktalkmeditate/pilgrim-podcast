# Episode Pages, Icons, Cards and SEO (Phase 3) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Release 2 gives every walk its own page at `/ep/N-<slug>/` with the full transcript. It also adds the 聴 icon set, link cards, head metadata, the sitemap and `llms.txt`, a 404 page, stations pre-rendered on the home page, and a GitHub Actions build that publishes all of it.

**Architecture:**
- **The build.** `scripts/build.mjs` (Node built-ins only) renders `templates/` into `_site/`. It reuses the browser modules through `createRequire`, so pages are built with the same code the browser runs.
- **Build-only logic.** Two modules hold the build's pure logic, both tested in Node: `scripts/lib/meta.mjs` (head metadata, JSON-LD, sitemap, `llms.txt`) and `scripts/lib/episode-page.mjs` (the episode page body).
- **In the browser.** A shared `js/page.js` takes the bootstrap both pages need: the theme toggle, the star sky, and the player, room, dock and lock screen. `site.js` keeps the home page and `episode.js` runs the episode page.
- **Cards.** Link cards render in CI with headless Chrome from `scripts/render-og.html`, then get cropped with ImageMagick.
- **Icons.** Icons render once from `scripts/render-icon.html` and are committed.

**Tech Stack:** HTML, CSS, ES5 browser scripts on `window.Pilgrim`, and Node 20+ built-ins (`node:test`, `fs`, `module.createRequire`). Images use headless Chrome and ImageMagick, and deployment uses GitHub Actions (`actions/checkout@v6`, `actions/setup-node@v4`, `actions/upload-pages-artifact@v4`, `actions/deploy-pages@v4`).

**Spec:** `docs/superpowers/specs/2026-12-16-night-road-redesign-design.md`. Phase 3 draws on these sections: "Episode pages", "Tab icon, link cards and SEO", "Architecture", "Build and deploy", "Error handling" and "Testing". Visual reference: `docs/superpowers/specs/2026-12-16-night-road-redesign/identity.html` covers the icons (part 一), the link cards (part 二) and the episode page (part 三). Patterns in use come from the phase 1 and 2 plans in `docs/superpowers/plans/`.

## Global Constraints

- **No dependencies.**
  - No npm dependencies, no bundler and no framework.
  - The build uses only Node built-ins and must run on Node 20 or later.
  - CI runs Node 22, like the landing, because Node 20 reached end of life in April 2026 (see the Task 9 ruling).
- **Root-absolute paths.** Episode pages live at `/ep/N-<slug>/`, so every page asset, script, fetch and link starts at the site root (`/css/…`, `/js/…`, `/episodes/…`, `/feed.xml`).
- **Addresses and contracts.**
  - The episode page path is `/ep/N-<slug>/`, using the current `slugify` (lowercase; runs of non-alphanumerics become `-`; leading and trailing dashes are trimmed).
  - The home page's `#ep-N` and `#ep-N-<slug>` anchors keep working.
  - `feed.xml`, the `theme` cookie, the localStorage keys and the analytics event names are unchanged.
- **Required fields.** The build fails, naming the episode and the field, when an episode is missing `number`, `title`, `date`, `guide`, `duration`, `summary` or `audioUrl`.
- **Static files.** The static files copied into `_site/` are `css/`, `js/` (without `*.test.js`), `assets/`, `episodes/`, `feed.xml`, `artwork.png`, `CNAME`, `robots.txt` and `manifest.webmanifest`. `_site/` is never committed.
- **Head metadata:**
  - **Home title:** `Pilgrim on the Path`. The home description is unchanged: "Real voices from the path. Each episode is one walk, recorded by a pilgrim and narrated by a voice guide."
  - **Episode title:** `Title · Episode N · Pilgrim on the Path`.
  - **Episode description:** the longest run of whole sentences from the summary that fits in 160 characters. If the first sentence alone is longer, it is cut at a word boundary and ends with "…".
  - **Podcast card alt:** "Pilgrim on the Path, under a vermilion 聴 seal: ink-wash ridges at night and *n* stars, one for each walk, climbing toward the moon."
  - **Episode card alt:** "Episode N of Pilgrim on the Path, *Title*: its seal drawn in *Guide*’s color over ink-wash ridges at night, under the *phase* of *long date*."
- **Cards.** Link cards are 1200×630 PNGs in the night palette, served at `/og/site.png` and `/og/ep-N.png` and regenerated on every deploy.
- **Icons.** There is one vermilion 聴 hanko, drawn from the outlined glyph in `js/glyph.js` with no font. The icons are generated once into `assets/icons/` and committed.
- **Speakers.** Speakers are only ever *Pilgrim A* and *Pilgrim B*, never names.
- **Writing.** Copy uses American English. Code comments explain why, never what. Never put the user's name or email in files or requests.
- **The release step.** Switching the repository's Pages source to GitHub Actions is a change to a shared setting, so it happens only with the user's go-ahead (Task 10).

## Review Focus

1. **A rich transcript that is missing or unreadable at build time:** the page still builds with the plain `transcript` text and a warning, and the deploy does not fail. Pinned in Task 5.
2. **Titles or summaries containing `&`, `<`, quotes or `</script>`:** they print as text in HTML, the JSON-LD still parses, and it cannot close its script tag. Pinned in Tasks 3 and 4.
3. **The two ends of the road:** the newest walk's page has no "walk after", the first walk's page has no "walk before", and the sitemap dates the home page with the newest walk's date. Pinned in Tasks 3 and 4.
4. **Listening from an episode page:** a time button opens the room at that moment. Closing returns focus to that button and stays on the page. A `#listen-N@t` link on an episode page opens paused. Pinned in Task 6.
5. **A walk link that expires after the page was built:** the page swaps it for "This walk has returned to the trail." when it is viewed. Pinned in Task 6.

## File Map

| File | Responsibility |
|---|---|
| `js/slug.js` | adds `SITE`, `episodePath`, `episodeUrl`; `shareLink` becomes the page URL |
| `js/page.js` | shared page bootstrap: `track`, `listen`, `loadJson`, `initChrome`, `mountListening` |
| `js/whisper.js` | the one station or page whisper player, moved out of `road.js` |
| `js/site.js` | the home page only (hero, road, anchors), now using `page.js` |
| `js/episode.js` | the episode page: scene, seals, actions, time buttons, the room |
| `js/paths.test.js` | guards root-absolute paths in scripts and templates |
| `scripts/lib/meta.mjs` | head tags, JSON-LD, card alt text, `sitemap.xml`, `llms.txt` |
| `scripts/lib/episode-page.mjs` | episode page body: scene, header, transcript, neighbors |
| `scripts/build.mjs` | validates data, copies static files, renders every page into `_site/` |
| `templates/index.html`, `templates/episode.html`, `templates/404.html`, `templates/partials/*.html` | page shells |
| `css/episode.css` | episode page and 404 page |
| `scripts/render-icon.html`, `scripts/build-icons.sh`, `assets/icons/*`, `manifest.webmanifest` | the icon set |
| `scripts/render-og.html`, `scripts/build-og.sh` | link cards |
| `scripts/lib/headless.sh` | shared Chrome, ImageMagick and local-server helpers for the two image scripts |
| `.github/workflows/pages.yml` | test, build, render cards, deploy |

## Working Notes

- **Tasks 1–4 preview** straight from the repository root, as phases 1 and 2 did: `python3 -m http.server 8000`.
- **From Task 5 on,** the home page lives in `templates/`, so the preview is the build:
  ```bash
  node scripts/build.mjs && python3 -m http.server 8000 -d _site
  ```
  - Stop the old server first.
  - Rebuild after every change to `css/`, `js/` or `templates/`, since `_site/` is a copy.
- **Real-time checks** use `node scripts/probe.mjs URL PROBE.js [width] [height] [flags]`. Probe files go in `.shots/`, which git ignores. The flags are listed in the README.
- **Room checks** use `node scripts/check-room.mjs [base] [filter]`. This phase adds three episode-page checks.
- **Chrome and ImageMagick** are needed only for the icon and card scripts (Tasks 7 and 8). On this Mac they are `/Applications/Google Chrome.app` and `magick`.

---

### Task 1: Shared page plumbing: page addresses, root paths, `page.js` and `whisper.js`

**Files:**
- Modify: `js/slug.js`, `js/slug.test.js`, `js/site.js`, `js/road.js`, `js/room.js`, `index.html`
- Create: `js/page.js`, `js/whisper.js`, `js/paths.test.js`

**Interfaces:**
- Produces:
  - **`Pilgrim.slug`:**
    - `SITE` = `'https://podcast.pilgrimapp.org'`.
    - `episodePath(ep)` → `'/ep/14-warmth-of-analog/'`.
    - `episodeUrl(ep)` → `SITE + episodePath(ep)`.
    - `shareLink(ep)` → `episodeUrl(ep)`.
  - **`Pilgrim.page`:**
    - `track(event, props)` and `listen(number, at)`, which dispatches `pilgrim:listen`.
    - `loadJson(url) → Promise`.
    - `initChrome() → { sky, reduce }`: the ink filters, the theme toggle and the page star sky.
    - `mountListening(episodes) → { player, room }`: one `<audio>` plus the room, the dock and the lock screen, then `room.sync()`.
  - **`Pilgrim.whisper`:** `toggle(button, ep, track)` and `stop()`. It stops itself on `pilgrim:room` open and on `pilgrim:playing`.
  - **Data fetches** use `/episodes/episodes.json`, `/episodes/voices.json` and `/episodes/transcripts/epN.json`.

- [ ] **Step 1: Write the failing tests**

In `js/slug.test.js`, replace the test `'anchors and share links use the slug'` with:

```js
test('anchors, page addresses and share links use the slug', () => {
  const ep = { number: 14, title: 'Warmth Of Analog' };
  assert.equal(slug.episodeAnchor(ep), 'ep-14-warmth-of-analog');
  assert.equal(slug.episodePath(ep), '/ep/14-warmth-of-analog/');
  assert.equal(slug.episodeUrl(ep), 'https://podcast.pilgrimapp.org/ep/14-warmth-of-analog/');
  assert.equal(slug.shareLink(ep), 'https://podcast.pilgrimapp.org/ep/14-warmth-of-analog/');
});

test('every page address carries the same slug as its station anchor', () => {
  for (const ep of episodes) assert.equal(slug.episodePath(ep), '/ep/' + slug.episodeAnchor(ep).replace(/^ep-/, '') + '/', ep.title);
});
```

Create `js/paths.test.js`:

```js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const scripts = fs.readdirSync(__dirname).filter(f => f.endsWith('.js') && !f.endsWith('.test.js'));
const pages = ['index.html'].map(f => [f, fs.readFileSync(path.join(root, f), 'utf8')]);

// Episode pages live at /ep/N-slug/, so anything relative to the page would resolve under that folder.
test('browser scripts fetch episode data from the site root', () => {
  for (const file of scripts) assert.ok(!/['"]episodes\//.test(fs.readFileSync(path.join(__dirname, file), 'utf8')), file);
});

test('pages load their styles, scripts, icons and feed from the site root', () => {
  for (const [file, html] of pages) {
    const relative = html.match(/(?:src|href)="(?!\/|https?:|#|\{\{)[^"]*"/);
    assert.equal(relative, null, file + ' has ' + (relative && relative[0]));
  }
});
```

- [ ] **Step 2: Run them to verify they fail**

Run: `node --test js/slug.test.js js/paths.test.js`
Expected: FAIL. `slug.episodePath is not a function`, `site.js` and `room.js` use relative `episodes/` paths, and `index.html has src="js/seal.js"`.

- [ ] **Step 3: Give each walk its address in `js/slug.js`**

Replace the file with:

```js
(function (root) {
  'use strict';
  var SITE = 'https://podcast.pilgrimapp.org';

  function slugify(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }
  function episodeAnchor(ep) { return 'ep-' + ep.number + '-' + slugify(ep.title); }
  function episodePath(ep) { return '/ep/' + ep.number + '-' + slugify(ep.title) + '/'; }
  function episodeUrl(ep) { return SITE + episodePath(ep); }
  function shareLink(ep) { return episodeUrl(ep); }
  function parseEpisodeHash(hash) {
    var m = String(hash || '').match(/^#ep-(\d+)(?:-|$)/);
    return m ? parseInt(m[1], 10) : null;
  }
  function parseListenHash(hash) {
    var m = String(hash || '').match(/^#listen-(\d+)(?:@(\d+(?:\.\d+)?))?$/);
    return m ? { number: parseInt(m[1], 10), at: m[2] != null ? parseFloat(m[2]) : null } : null;
  }

  var api = { SITE: SITE, slugify: slugify, episodeAnchor: episodeAnchor, episodePath: episodePath, episodeUrl: episodeUrl, shareLink: shareLink,
    parseEpisodeHash: parseEpisodeHash, parseListenHash: parseListenHash };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else (root.Pilgrim = root.Pilgrim || {}).slug = api;
})(this);
```

- [ ] **Step 4: Move the whisper player into `js/whisper.js`**

Episode pages play whispers too, so the player leaves `road.js`. Create `js/whisper.js`:

```js
(function (root) {
  'use strict';
  var P = root.Pilgrim, doc = root.document;
  var audio = null, button = null;

  function stop() {
    if (audio) audio.pause();
    if (button) button.classList.remove('playing');
    audio = null; button = null;
  }
  function toggle(btn, ep, track) {
    if (button === btn && audio && !audio.paused) { stop(); return; }
    stop();
    var category = P.ink.whisperCategory(ep.whisper), a = new root.Audio(ep.whisper);
    function release() { if (audio === a) { audio = null; button = null; } }
    audio = a; button = btn;
    btn.classList.add('playing');
    doc.dispatchEvent(new root.CustomEvent('pilgrim:whisper', { detail: { number: ep.number } }));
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

  // A whisper never talks over a walk: opening the room or starting a walk silences it.
  doc.addEventListener('pilgrim:room', function (e) { if (e.detail.open) stop(); });
  doc.addEventListener('pilgrim:playing', stop);

  (root.Pilgrim = root.Pilgrim || {}).whisper = { toggle: toggle, stop: stop };
})(this);
```

Then remove the old player from `js/road.js`:

```bash
python3 - <<'PY'
p = 'js/road.js'
s = open(p).read()
start = s.index('  var whisperPlayer = (function () {')
end = s.index('  })();\n', start) + len('  })();\n')
s = s[:start] + s[end:]
for old, new in [
    ("      if (t) { whisperPlayer.toggle(t, eps[t.dataset.whisper], opts.track); return; }", "      if (t) { P.whisper.toggle(t, eps[t.dataset.whisper], opts.track); return; }"),
    ("    root.document.addEventListener('pilgrim:room', function (e) { if (e.detail.open) whisperPlayer.stop(); });\n", ""),
    ("    root.document.addEventListener('pilgrim:playing', function () { whisperPlayer.stop(); });\n", ""),
]:
    assert s.count(old) == 1, old
    s = s.replace(old, new)
open(p, 'w').write(s)
PY
grep -n "whisperPlayer" js/road.js || echo "road.js no longer has its own whisper player"
```

Expected: `road.js no longer has its own whisper player`.

- [ ] **Step 5: Write `js/page.js`**

```js
(function (root) {
  'use strict';
  var P = root.Pilgrim, doc = root.document;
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
  function loadJson(url) {
    return root.fetch(url).then(function (res) {
      if (!res.ok) throw new Error(url + ' returned ' + res.status);
      return res.json();
    });
  }
  function renderToggle() {
    var btn = doc.getElementById('theme-toggle'), theme = P.theme.current(), label = P.theme.toggleLabel(theme);
    btn.innerHTML = theme === 'star' ? STAR_ICON : P.ink.moonGlyphSvg(P.astro.moonPhase(new Date()));
    btn.setAttribute('aria-label', label);
    btn.title = label;
  }
  // Every page shares the ink filters, the theme toggle and the star sky behind it.
  function initChrome() {
    doc.body.insertAdjacentHTML('afterbegin', P.ink.filtersSvg());
    doc.getElementById('theme-toggle').addEventListener('click', function () { P.theme.cycle(); });
    doc.addEventListener('pilgrim:theme', renderToggle);
    renderToggle();
    var reduce = root.matchMedia('(prefers-reduced-motion: reduce)').matches, sky = P.sky.pageSky(doc.getElementById('sky'));
    sky.resize();
    P.loop.add(function (dt, time) { sky.draw(reduce ? 0 : time); return false; });
    doc.addEventListener('pilgrim:theme', function () { P.loop.wake(.2); });
    return { sky: sky, reduce: reduce };
  }
  // One <audio> per page, shared by the room, the dock and the lock screen.
  function mountListening(episodes) {
    var audio = new root.Audio();
    audio.preload = 'metadata';
    var player = P.player.createPlayer(audio, { track: track });
    var room = P.room.mount({ episodes: episodes, player: player, track: track });
    P.dock.mount({ player: player, onOpen: function (n) { room.open(n, null, { paused: !player.playing() }); } });
    P.lockScreen.bind(player, {
      mediaSession: root.navigator.mediaSession, MediaMetadata: root.MediaMetadata,
      nextOf: room.newerOf, guideName: P.captions.guideName,
      open: function (n) { room.open(n); }
    });
    room.sync();
    return { player: player, room: room };
  }

  P.page = { track: track, listen: listen, loadJson: loadJson, initChrome: initChrome, mountListening: mountListening };
})(this);
```

- [ ] **Step 6: Slim `js/site.js` down to the home page**

Replace the file with:

```js
(function (root) {
  'use strict';
  var P = root.Pilgrim, doc = root.document, page = P.page;
  var state = { episodes: [], road: null, hero: null, pageSky: null };

  function scrollToHash(behavior) {
    var n = P.slug.parseEpisodeHash(root.location.hash);
    if (n == null) return;
    var target = doc.querySelector('.station[data-episode="' + n + '"]');
    if (target) target.scrollIntoView({ behavior: behavior, block: 'start' });
  }
  function showResting() {
    doc.getElementById('road-inner').innerHTML = '<p class="resting">The path is resting. Try again in a moment.</p>';
  }
  // A failure anywhere in start() must still leave a readable page, not the pre-arrival blank.
  function fail(err) {
    if (root.console) root.console.error('Night Road could not start', err);
    doc.getElementById('hero').classList.remove('pre');
    doc.body.classList.remove('pre-arrival');
    showResting();
  }
  function layout() {
    if (state.pageSky) state.pageSky.resize();
    var roadInfo = state.road ? state.road.layout() : null;
    if (!state.hero) return;
    state.hero.layout();
    state.hero.road(roadInfo ? { pts: roadInfo.pts, top: roadInfo.top, seal: state.road.newestSeal() } : null);
  }
  function start(episodes, voices) {
    var usable = P.road.usableEpisodes(episodes);
    usable.skipped.forEach(function (s) {
      if (root.console) root.console.error('Night Road skipped episode ' + s.number + ' in /episodes/episodes.json: missing or invalid ' + s.missing.join(', '));
    });
    state.episodes = usable.kept.sort(function (a, b) { return b.number - a.number; });
    if (state.episodes.length) state.road = P.road.mount({ root: doc.getElementById('road'), episodes: state.episodes, onListen: page.listen, track: page.track });
    else showResting();
    state.hero = P.hero.mount({ episodes: state.episodes, voices: voices || [], onListen: page.listen, track: page.track });
    layout();
    state.hero.begin();
    P.loop.add(state.hero.tick);
    watchRoad();
    page.mountListening(state.episodes);
    scrollToHash('auto');
  }
  function relayRoad() {
    var info = state.road.layout();
    if (state.hero) state.hero.road(info ? { pts: info.pts, top: info.top, seal: state.road.newestSeal() } : null);
  }
  // The road's height can change after layout (a longer reflection, a late font); its line and the walker's path must follow.
  function watchRoad() {
    if (!root.ResizeObserver || !state.road) return;
    var inner = doc.getElementById('road-inner'), lastHeight = inner.offsetHeight, timer = 0;
    new root.ResizeObserver(function () {
      if (inner.offsetHeight === lastHeight) return;
      lastHeight = inner.offsetHeight;
      clearTimeout(timer);
      timer = setTimeout(relayRoad, 120);
    }).observe(inner);
  }
  function init() {
    var chrome = page.initChrome();
    state.pageSky = chrome.sky;
    P.scrollSound.init();
    root.addEventListener('hashchange', function () { scrollToHash(chrome.reduce ? 'auto' : 'smooth'); });
    // Phones fire resize when the URL bar hides; the scene is sized by width (and svh), so only a width change relays it out.
    var resizeTimer = 0, laidOutWidth = root.innerWidth;
    root.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        if (root.innerWidth === laidOutWidth) return;
        laidOutWidth = root.innerWidth;
        layout();
      }, 150);
    });
    var episodesLoaded = page.loadJson('/episodes/episodes.json').catch(function (err) {
      if (root.console) root.console.error('Night Road could not load /episodes/episodes.json', err);
      return [];
    });
    var voicesLoaded = page.loadJson('/episodes/voices.json').catch(function (err) {
      if (root.console) root.console.warn('Voices on the wind unavailable', err);
      return [];
    });
    Promise.all([episodesLoaded, voicesLoaded, doc.fonts ? doc.fonts.ready : null]).then(function (loaded) { start(loaded[0], loaded[1]); }).catch(fail);
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
})(this);
```

- [ ] **Step 7: Root paths in `room.js` and `index.html`, and the two new scripts**

```bash
python3 - <<'PY'
def sub(path, old, new, count=1):
    s = open(path).read()
    assert s.count(old) == count, (path, old, s.count(old))
    open(path, 'w').write(s.replace(old, new))
sub('js/room.js', "var url = 'episodes/transcripts/ep' + ep.number + '.json';", "var url = '/episodes/transcripts/ep' + ep.number + '.json';")
s = open('index.html').read()
for old, new in [('src="js/', 'src="/js/'), ('href="css/', 'href="/css/'), ('href="assets/', 'href="/assets/'), ('href="feed.xml"', 'href="/feed.xml"')]:
    s = s.replace(old, new)
for old, new in [
    ('  <script src="/js/loop.js"></script>\n', '  <script src="/js/loop.js"></script>\n  <script src="/js/whisper.js"></script>\n'),
    ('  <script src="/js/lock-screen.js"></script>\n', '  <script src="/js/lock-screen.js"></script>\n  <script src="/js/page.js"></script>\n'),
]:
    assert s.count(old) == 1, old
    s = s.replace(old, new)
open('index.html', 'w').write(s)
PY
```

- [ ] **Step 8: Run the tests**

Run: `node --test`
Expected: PASS, whole suite (the slug and path tests included).

- [ ] **Step 9: Check that the home page still works**

With `python3 -m http.server 8000` running from the repository root:

```bash
node scripts/check-room.mjs
node scripts/probe.mjs http://localhost:8000/ .shots/probe-smoke.js 1280 900 --theme=star --problems
```

Expected:
- `44/44 room checks passed`. These include "a station whisper yields to the walk", which now runs through `whisper.js`.
- The smoke probe prints `{ "stations": 14, "theme": "star" }` (or the current episode count) and `PROBLEMS []`. If `.shots/probe-smoke.js` is gone, recreate it with `printf 'return { stations: document.querySelectorAll(".station[data-episode]").length, theme: document.documentElement.dataset.theme };\n' > .shots/probe-smoke.js`.

- [ ] **Step 10: Commit**

```bash
git add js/slug.js js/slug.test.js js/paths.test.js js/page.js js/whisper.js js/site.js js/road.js js/room.js index.html
git commit -m "refactor(episode-pages): page addresses, root paths and a shared page bootstrap

Episode pages will live at /ep/N-slug/, so every fetch and asset path
starts at the site root, and the bootstrap both pages need (theme toggle,
star sky, player, room, dock, lock screen) moves into page.js. The
whisper player leaves road.js so an episode page can use it too."
```

---

### Task 2: Station titles link to their walk's page

**Files:**
- Modify: `js/road.js` (`stationHtml`), `js/road.test.js`, `js/a11y.test.js`, `css/home.css`

**Interfaces:**
- Consumes: `slug.episodePath(ep)` from Task 1.
- Produces: each station's `h2.st-title` wraps the title in `<a href="/ep/N-slug/">`. Copy link already copies `slug.shareLink(ep)`, which Task 1 made the page URL.

- [ ] **Step 1: Write the failing tests**

In `js/road.test.js`, change the expected title in `'a station carries its anchor, seal, moon, meta and actions'` from `'<h2 class="st-title">Warmth Of Analog</h2>'` to `'<h2 class="st-title"><a href="/ep/14-warmth-of-analog/">Warmth Of Analog</a></h2>'`, and append:

```js
test('a station title links to its walk page, escaped', () => {
  const odd = { ...bare, title: 'Rock & <Roll>' };
  assert.ok(road.stationHtml(odd, base).includes('<h2 class="st-title"><a href="/ep/20-rock-roll/">Rock &amp; &lt;Roll&gt;</a></h2>'));
});
```

In `js/a11y.test.js`, change `assert.ok(html.includes('<h2 class="st-title">Warmth Of Analog</h2>'));` to `assert.ok(html.includes('<h2 class="st-title"><a href="/ep/14-warmth-of-analog/">Warmth Of Analog</a></h2>'));`.

- [ ] **Step 2: Run them to verify they fail**

Run: `node --test js/road.test.js js/a11y.test.js`
Expected: FAIL on the two station-title assertions.

- [ ] **Step 3: Link the title**

```bash
python3 - <<'PY'
p = 'js/road.js'
s = open(p).read()
old = "      '<h2 class=\"st-title\">' + esc(ep.title) + '</h2>' +"
assert s.count(old) == 1
s = s.replace(old, "      '<h2 class=\"st-title\"><a href=\"' + slug.episodePath(ep) + '\">' + esc(ep.title) + '</a></h2>' +")
open(p, 'w').write(s)
c = open('css/home.css').read()
old = ".st-title { font-style: italic; font-weight: 400; font-size: 34px; line-height: 1.15; margin: 6px 0 10px; }\n"
assert c.count(old) == 1
c = c.replace(old, old +
  ".st-title a { color: inherit; text-decoration: none; background: linear-gradient(currentColor, currentColor) 0 100% / 0 1px no-repeat; transition: background-size .4s ease; }\n"
  ".st-title a:hover, .st-title a:focus-visible { background-size: 100% 1px; }\n")
c = c.rstrip('\n') + "\n@media (prefers-reduced-motion: reduce) {\n  .st-title a { transition: none; }\n}\n"
open('css/home.css', 'w').write(c)
PY
```

- [ ] **Step 4: Run the tests**

Run: `node --test`
Expected: PASS.

- [ ] **Step 5: Look at it**

```bash
printf 'const a = document.querySelector("#ep-14-warmth-of-analog .st-title a"); a.focus(); return { href: a.getAttribute("href"), underline: getComputedStyle(a).backgroundSize };\n' > .shots/st-link.js
node scripts/probe.mjs http://localhost:8000/ .shots/st-link.js 1280 900 --theme=dark --problems
```

Expected:
- `href` is `/ep/14-warmth-of-analog/`.
- `underline` is `100% 1px`, because the focused title draws its underline.
- `PROBLEMS []`.
- The link 404s until Task 5 builds the pages; the two ship together.

- [ ] **Step 6: Commit**

```bash
git add js/road.js js/road.test.js js/a11y.test.js css/home.css
git commit -m "feat(episode-pages): station titles link to each walk's page"
```

---

### Task 3: Head metadata, structured data, the sitemap and `llms.txt` (`scripts/lib/meta.mjs`)

**Files:**
- Create: `scripts/lib/meta.mjs`
- Test: `scripts/lib/meta.test.mjs`

**Interfaces:**
- Consumes: `js/astro.js`, `js/captions.js`, `js/slug.js` (through `createRequire`).
- Produces:
  - **Constants:** `SITE`, `HOME` (`SITE + '/'`), `SERIES`, `DESCRIPTION`.
  - **Text and data helpers:**
    - `esc(text)`.
    - `jsonLd(data) → '<script type="application/ld+json">…</script>'`.
    - `sentences(text) → string[]`.
    - `metaDescription(summary, limit = 160) → string`.
    - `isoDuration(seconds) → 'PT52M'`.
  - **Card alt text:** `siteCardAlt(count)` and `episodeCardAlt(ep)`.
  - **Page heads:**
    - `homeHead(episodes)` and `episodeHead(ep)`: indented lines of `<title>`, meta description, canonical, Open Graph, Twitter and JSON-LD.
    - `episodeTitle(ep)`.
  - **Generated files:** `sitemapXml(episodes)` and `llmsTxt(episodes)`.

- [ ] **Step 1: Write the failing test**

Create `scripts/lib/meta.test.mjs`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { metaDescription, isoDuration, homeHead, episodeHead, sitemapXml, llmsTxt, siteCardAlt, episodeCardAlt } from './meta.mjs';

const require = createRequire(import.meta.url);
const episodes = require('../../episodes/episodes.json');
const ep14 = episodes.find(e => e.number === 14);
const jsonLdOf = html => JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);

test('the description is the longest run of whole sentences that fits in 160 characters', () => {
  assert.equal(metaDescription('One two three. Four five six. ' + 'x'.repeat(140) + '.'), 'One two three. Four five six.');
});

test('every published summary gives a description that fits', () => {
  for (const ep of episodes) assert.ok(metaDescription(ep.summary).length <= 160, 'episode ' + ep.number);
});

test('a first sentence longer than 160 characters is cut at a word and marked', () => {
  const d = metaDescription('word '.repeat(60).trim() + '.');
  assert.ok(d.length <= 160 && d.endsWith('word…'), d);
});

test('a short summary without a full stop is kept whole', () => {
  assert.equal(metaDescription('Just walking'), 'Just walking');
});

test('durations are ISO 8601', () => {
  assert.deepEqual([3120, 5296, 45, 3600].map(isoDuration), ['PT52M', 'PT1H28M16S', 'PT45S', 'PT1H']);
});

test('the podcast card alt counts the walks in words', () => {
  assert.equal(siteCardAlt(3), 'Pilgrim on the Path, under a vermilion 聴 seal: ink-wash ridges at night and three stars, one for each walk, climbing toward the moon.');
});

test('the home head points at the podcast card with its size and alt', () => {
  const head = homeHead(episodes);
  ['<title>Pilgrim on the Path</title>', '<link rel="canonical" href="https://podcast.pilgrimapp.org/">', 'property="og:image" content="https://podcast.pilgrimapp.org/og/site.png"',
    'property="og:image:width" content="1200"', 'property="og:image:height" content="630"', 'name="twitter:card" content="summary_large_image"',
    'property="og:image:alt" content="' + siteCardAlt(episodes.length) + '"'].forEach(part => assert.ok(head.includes(part), part));
});

test('the home JSON-LD describes the series, its feed and its publisher', () => {
  const data = jsonLdOf(homeHead(episodes));
  assert.deepEqual([data['@type'], data.webFeed, data.image, data.inLanguage, data.publisher.name, data.publisher.url],
    ['PodcastSeries', 'https://podcast.pilgrimapp.org/feed.xml', 'https://podcast.pilgrimapp.org/artwork.png', 'en', 'Pilgrim', 'https://pilgrimapp.org']);
});

test('an episode head has its title, canonical, audio and card', () => {
  const head = episodeHead(ep14);
  ['<title>Warmth Of Analog · Episode 14 · Pilgrim on the Path</title>', '<link rel="canonical" href="https://podcast.pilgrimapp.org/ep/14-warmth-of-analog/">',
    'property="og:audio" content="' + ep14.audioUrl + '"', 'property="og:audio:type" content="audio/mp4"',
    'property="og:image" content="https://podcast.pilgrimapp.org/og/ep-14.png"'].forEach(part => assert.ok(head.includes(part), part));
});

test('the episode card alt names the guide, the moon and the date', () => {
  assert.equal(episodeCardAlt(ep14), 'Episode 14 of Pilgrim on the Path, Warmth Of Analog: its seal drawn in Drift’s color over ink-wash ridges at night, under the waning gibbous of November 28, 2026.');
});

test('the episode JSON-LD links the audio and the series', () => {
  const data = jsonLdOf(episodeHead(ep14));
  assert.deepEqual([data['@type'], data.episodeNumber, data.datePublished, data.duration, data.associatedMedia.contentUrl, data.associatedMedia.encodingFormat, data.partOfSeries.url],
    ['PodcastEpisode', 14, '2026-11-28', 'PT52M', ep14.audioUrl, 'audio/mp4', 'https://podcast.pilgrimapp.org/']);
});

test('a title that looks like markup stays text, and JSON-LD cannot close its script', () => {
  const odd = { ...ep14, title: 'Rock & </script><b>Roll</b>', summary: 'A "quoted" walk. </script>' };
  const head = episodeHead(odd);
  assert.ok(head.includes('<title>Rock &amp; &lt;/script&gt;&lt;b&gt;Roll&lt;/b&gt; · Episode 14 · Pilgrim on the Path</title>'));
  assert.equal((head.match(/<\/script>/g) || []).length, 1);
  assert.equal(jsonLdOf(head).name, odd.title);
});

test('the sitemap dates the home page with the newest walk and lists every episode', () => {
  const xml = sitemapXml(episodes), newest = episodes.reduce((a, b) => (a.date > b.date ? a : b));
  assert.equal((xml.match(/<url>/g) || []).length, episodes.length + 1);
  assert.ok(xml.includes('<loc>https://podcast.pilgrimapp.org/</loc>\n    <lastmod>' + newest.date + '</lastmod>'));
  for (const ep of episodes) assert.ok(xml.includes('<loc>https://podcast.pilgrimapp.org/ep/' + ep.number + '-'), 'episode ' + ep.number);
});

test('llms.txt has a line per episode with its page and first sentence', () => {
  const text = llmsTxt(episodes);
  assert.ok(text.startsWith('# Pilgrim on the Path\n'));
  assert.ok(text.includes('- [Episode 14: Warmth Of Analog](https://podcast.pilgrimapp.org/ep/14-warmth-of-analog/): A pilgrim in northwest Austin, Texas.'));
  assert.equal(text.split('\n').filter(l => l.startsWith('- [Episode ')).length, episodes.length);
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `node --test scripts/lib/meta.test.mjs`
Expected: FAIL with `Cannot find module '…/scripts/lib/meta.mjs'`.

- [ ] **Step 3: Write `scripts/lib/meta.mjs`**

```js
// Head metadata, structured data, the sitemap and llms.txt for the built site (scripts/build.mjs).
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const astro = require('../../js/astro.js');
const captions = require('../../js/captions.js');
const slug = require('../../js/slug.js');

export const SITE = slug.SITE;
export const HOME = SITE + '/';
export const SERIES = 'Pilgrim on the Path';
export const DESCRIPTION = 'Real voices from the path. Each episode is one walk, recorded by a pilgrim and narrated by a voice guide.';
const CARD_WIDTH = 1200, CARD_HEIGHT = 630;

export function esc(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
// JSON inside a <script> must not be able to end the tag early.
export function jsonLd(data) {
  return '<script type="application/ld+json">' + JSON.stringify(data).replace(/</g, '\\u003c') + '</script>';
}
export function sentences(text) {
  return (String(text || '').match(/[^.!?]+[.!?]+["'”’)]*/g) || []).map(s => s.trim()).filter(Boolean);
}
export function metaDescription(summary, limit = 160) {
  let out = '';
  for (const sentence of sentences(summary)) {
    const next = out ? out + ' ' + sentence : sentence;
    if (next.length > limit) break;
    out = next;
  }
  if (out) return out;
  const text = String(summary || '').trim().replace(/\s+/g, ' ');
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit - 1);
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,;:]+$/, '') + '…';
}
export function isoDuration(seconds) {
  const s = Math.round(seconds), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return 'PT' + (h ? h + 'H' : '') + (m ? m + 'M' : '') + (sec || (!h && !m) ? sec + 'S' : '');
}
export function siteCardAlt(count) {
  return 'Pilgrim on the Path, under a vermilion 聴 seal: ink-wash ridges at night and ' + captions.numberWord(count) + ' stars, one for each walk, climbing toward the moon.';
}
export function episodeCardAlt(ep) {
  const phase = astro.phaseName(astro.moonPhase(astro.parseDate(ep.date)));
  return 'Episode ' + ep.number + ' of Pilgrim on the Path, ' + ep.title + ': its seal drawn in ' + captions.guideName(ep.guide) + '’s color over ink-wash ridges at night, under the ' + phase + ' of ' + captions.longDate(ep.date) + '.';
}
export function episodeTitle(ep) { return ep.title + ' · Episode ' + ep.number + ' · ' + SERIES; }

function meta(attr, key, value) { return '<meta ' + attr + '="' + key + '" content="' + esc(value) + '">'; }
function cardTags(image, alt) {
  return [meta('property', 'og:image', image), meta('property', 'og:image:width', CARD_WIDTH), meta('property', 'og:image:height', CARD_HEIGHT),
    meta('property', 'og:image:alt', alt), meta('name', 'twitter:card', 'summary_large_image'), meta('name', 'twitter:image', image), meta('name', 'twitter:image:alt', alt)];
}
function lines(list) { return list.map(line => '  ' + line).join('\n'); }

export function homeHead(episodes) {
  return lines([
    '<title>' + esc(SERIES) + '</title>',
    meta('name', 'description', DESCRIPTION),
    '<link rel="canonical" href="' + HOME + '">',
    meta('property', 'og:type', 'website'),
    meta('property', 'og:site_name', SERIES),
    meta('property', 'og:title', SERIES),
    meta('property', 'og:description', DESCRIPTION),
    meta('property', 'og:url', HOME),
    ...cardTags(SITE + '/og/site.png', siteCardAlt(episodes.length)),
    meta('name', 'twitter:title', SERIES),
    meta('name', 'twitter:description', DESCRIPTION),
    jsonLd({
      '@context': 'https://schema.org', '@type': 'PodcastSeries', name: SERIES, description: DESCRIPTION, url: HOME,
      webFeed: SITE + '/feed.xml', image: SITE + '/artwork.png', inLanguage: 'en',
      publisher: { '@type': 'Organization', name: 'Pilgrim', url: 'https://pilgrimapp.org' }
    })
  ]);
}

export function episodeHead(ep) {
  const url = slug.episodeUrl(ep), image = SITE + '/og/ep-' + ep.number + '.png', description = metaDescription(ep.summary), duration = isoDuration(ep.duration);
  const shortTitle = ep.title + ' · Episode ' + ep.number;
  return lines([
    '<title>' + esc(episodeTitle(ep)) + '</title>',
    meta('name', 'description', description),
    '<link rel="canonical" href="' + url + '">',
    meta('property', 'og:type', 'website'),
    meta('property', 'og:site_name', SERIES),
    meta('property', 'og:title', shortTitle),
    meta('property', 'og:description', description),
    meta('property', 'og:url', url),
    ...cardTags(image, episodeCardAlt(ep)),
    meta('property', 'og:audio', ep.audioUrl),
    meta('property', 'og:audio:type', 'audio/mp4'),
    meta('name', 'twitter:title', shortTitle),
    meta('name', 'twitter:description', description),
    jsonLd({
      '@context': 'https://schema.org', '@type': 'PodcastEpisode', url: url, name: ep.title, episodeNumber: ep.number, datePublished: ep.date,
      description: ep.summary, duration: duration, image: image,
      partOfSeries: { '@type': 'PodcastSeries', name: SERIES, url: HOME },
      associatedMedia: { '@type': 'AudioObject', contentUrl: ep.audioUrl, encodingFormat: 'audio/mp4', duration: duration }
    })
  ]);
}

export function sitemapXml(episodes) {
  const newest = episodes.reduce((a, b) => (a.date > b.date ? a : b));
  const urls = [{ loc: HOME, lastmod: newest.date }].concat(episodes.slice().sort((a, b) => a.number - b.number).map(ep => ({ loc: slug.episodeUrl(ep), lastmod: ep.date })));
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map(u => '  <url>\n    <loc>' + u.loc + '</loc>\n    <lastmod>' + u.lastmod + '</lastmod>\n  </url>\n').join('') + '</urlset>\n';
}

export function llmsTxt(episodes) {
  const list = episodes.slice().sort((a, b) => b.number - a.number);
  return [
    '# ' + SERIES, '',
    '> ' + DESCRIPTION, '',
    'A podcast from Pilgrim (https://pilgrimapp.org), the walking app. Every episode page prints the walk\'s full transcript. RSS: ' + SITE + '/feed.xml', '',
    '## Episodes', '',
    ...list.map(ep => '- [Episode ' + ep.number + ': ' + ep.title + '](' + slug.episodeUrl(ep) + '): ' + (sentences(ep.summary)[0] || ep.summary)),
    ''
  ].join('\n');
}
```

- [ ] **Step 4: Run the test**

Run: `node --test scripts/lib/meta.test.mjs`
Expected: PASS, 14 tests. Then `node --test` (whole suite).

- [ ] **Step 5: Commit**

```bash
git add scripts/lib/meta.mjs scripts/lib/meta.test.mjs
git commit -m "feat(episode-pages): head metadata, structured data, sitemap and llms.txt"
```

---
### Task 4: The episode page body (`scripts/lib/episode-page.mjs`)

**Files:**
- Create: `scripts/lib/episode-page.mjs`
- Modify: `js/speech.js` (export `speakerLetter`), `js/road.js` (export `whisperHtml`)
- Test: `scripts/lib/episode-page.test.mjs`

**Interfaces:**
- Consumes: `astro`, `captions`, `weather`, `slug`, `ink`, `road.whisperHtml`, `road.isWalkExpired`, `speech.speakerLetter`, and `PilgrimSeal.generate` (through `createRequire`).
- Produces:
  - `splitTranscript(text) → string[]`: the journey page's paragraphs of up to four sentences.
  - `transcriptTurns(doc) → [{ spk: 'A'|'B'|'', at: audioSeconds, text }]`.
  - `transcriptHtml(ep, doc|null)`:
    - **Turns:** each turn is a `.turn` with `<button class="t" data-listen="N" data-at="S">m:ss</button>`.
    - **Duets:** add a `.voices` legend, plus a `.who` label each time the speaker changes.
    - **No transcript doc:** the plain paragraphs, each as `<p class="plain">`.
  - `headerHtml(ep, { duet, now })`:
    - the seal (`data-seal`, `data-size`)
    - the kicker, the `h1` and the meta line
    - the actions: `.listen-cta.ep-listen` (`data-listen`), the whisper button, and the walk link (`data-expires`)
  - `sceneHtml(ep)`: `#ep-ridges` (painted in the browser), season particles, the moon and its caption.
  - `neighborsHtml(older|null, newer|null)`: `a.neighbor` cards. The newer one has the class `newer`.
  - `episodeBody(ep, { doc, older, newer, now })`: `<header class="ep-scene">…</header><main class="ep-body">…</main>`.

- [ ] **Step 1: Write the failing test**

Create `scripts/lib/episode-page.test.mjs`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { splitTranscript, transcriptTurns, transcriptHtml, headerHtml, neighborsHtml, episodeBody } from './episode-page.mjs';

const require = createRequire(import.meta.url);
const episodes = require('../../episodes/episodes.json');
const ep14 = episodes.find(e => e.number === 14), ep13 = episodes.find(e => e.number === 13);
const transcript = n => JSON.parse(readFileSync(new URL('../../episodes/transcripts/ep' + n + '.json', import.meta.url), 'utf8'));
const duet = {
  audioOffset: 10, diarized: true, speakers: ['Pilgrim A', 'Pilgrim B'],
  turns: [
    { speaker: 'Pilgrim A', start: 1.5, words: [{ w: 'Hello', s: 1.5, e: 1.8 }, { w: 'there.', s: 1.9, e: 2.2 }] },
    { speaker: 'Pilgrim A', start: 3, words: [{ w: 'Again.', s: 3, e: 3.4 }] },
    { speaker: 'Pilgrim B', start: 70.5, words: [{ w: 'Yes', s: 70.5, e: 70.8 }, { w: '<friend>', s: 70.9, e: 71.2 }] }
  ]
};
const solo = { audioOffset: 5, diarized: false, speakers: [], turns: [{ speaker: null, start: 0, words: [{ w: ' Hello', s: 0, e: .5 }, { w: ' world.', s: .6, e: 1 }] }] };
const labels = html => (html.match(/<span class="who">[^<]*<\/span>/g) || []).map(s => s.replace(/<[^>]*>/g, ''));

test('the plain transcript splits into paragraphs of up to four sentences, keeping blank lines', () => {
  assert.deepEqual(splitTranscript('One. Two. Three. Four. Five.\n\nSix?'), ['One. Two. Three. Four.', 'Five.', 'Six?']);
});

test('turns move into audio time and letter their speakers', () => {
  assert.deepEqual(transcriptTurns(duet)[2], { spk: 'B', at: 80.5, text: 'Yes <friend>' });
});

test('solo words lose their leading spaces and have no speaker', () => {
  assert.deepEqual(transcriptTurns(solo), [{ spk: '', at: 5, text: 'Hello world.' }]);
});

test('a duet transcript names Pilgrim A and B once per change of speaker', () => {
  assert.deepEqual(labels(transcriptHtml(ep14, duet)), ['Pilgrim A', 'Pilgrim B']);
});

test('each turn has a time button that opens the room at that moment', () => {
  assert.ok(transcriptHtml(ep14, duet).includes('<button type="button" class="t" data-listen="14" data-at="80" aria-label="Listen from 1:20">1:20</button>'));
});

test('transcript text is escaped', () => {
  assert.ok(transcriptHtml(ep14, duet).includes('Yes &lt;friend&gt;'));
});

test('a solo transcript has no legend and no speaker labels', () => {
  const html = transcriptHtml(ep14, solo);
  assert.ok(!html.includes('class="voices"') && labels(html).length === 0);
});

test('without a rich transcript the plain text prints in paragraphs', () => {
  assert.equal(transcriptHtml({ number: 1, transcript: 'One. Two & three.' }, null), '<p class="plain">One. Two &amp; three.</p>');
});

test('every published transcript labels its speakers only as Pilgrim A and B', () => {
  for (const ep of episodes.filter(e => e.richTranscript)) {
    for (const label of new Set(labels(transcriptHtml(ep, transcript(ep.number))))) assert.match(label, /^Pilgrim [AB]$/, 'episode ' + ep.number);
  }
});

test('the header says "two voices" only for a duet', () => {
  assert.ok(headerHtml(ep14, { duet: true }).includes('Episode 14 · Drift · two voices'));
  assert.ok(!headerHtml(ep14, { duet: false }).includes('two voices'));
});

test('the header carries the title, the meta line and the actions', () => {
  const html = headerHtml(ep14, { now: new Date(2026, 11, 16) });
  ['<h1>Warmth Of Analog</h1>', 'November 28, 2026', 'Northwest Austin, Texas', 'clear, 72°F', '2.7 km', 'class="listen-cta ep-listen" data-listen="14"',
    '52 min · opens the Listening Room', 'data-whisper="14"', 'data-expires="2027-11-28"', 'data-seal="14" data-size="170"'].forEach(part => assert.ok(html.includes(part), part));
});

test('a walk link already expired when the page is built prints its note instead', () => {
  const html = headerHtml(ep14, { now: new Date(2028, 0, 1) });
  assert.ok(html.includes('This walk has returned to the trail.') && !html.includes('walk-link'));
});

test('the newest walk links only to the walk before', () => {
  const html = neighborsHtml(ep13, null);
  assert.ok(html.includes('href="/ep/13-the-final-exam/"') && html.includes('← the walk before') && !html.includes('the walk after'));
});

test('the first walk links only to the walk after', () => {
  const html = neighborsHtml(null, ep14);
  assert.ok(html.includes('class="neighbor newer" href="/ep/14-warmth-of-analog/"') && !html.includes('the walk before'));
});

test('an episode body has one h1, the summary and the transcript under "In their words"', () => {
  const html = episodeBody(ep14, { doc: duet, older: ep13 });
  assert.equal((html.match(/<h1>/g) || []).length, 1);
  assert.ok(html.includes('<p class="ep-summary">A pilgrim in northwest Austin'));
  assert.ok(html.includes('<h2 id="in-their-words">In their words</h2>'));
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `node --test scripts/lib/episode-page.test.mjs`
Expected: FAIL with `Cannot find module '…/scripts/lib/episode-page.mjs'`.

- [ ] **Step 3: Export the two helpers the page shares with the browser**

```bash
python3 - <<'PY'
def sub(path, old, new):
    s = open(path).read()
    assert s.count(old) == 1, (path, old)
    open(path, 'w').write(s.replace(old, new))
sub('js/speech.js', 'buildLines: buildLines,', 'buildLines: buildLines, speakerLetter: speakerLetter,')
sub('js/road.js', 'stationHtml: stationHtml,', 'stationHtml: stationHtml, whisperHtml: whisperHtml,')
PY
```

- [ ] **Step 4: Write `scripts/lib/episode-page.mjs`**

```js
// The body of an episode page: the walk's scene, its header, the summary, the whole transcript and the
// neighboring walks. Built once per episode by scripts/build.mjs; js/episode.js brings it to life.
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const astro = require('../../js/astro.js');
const captions = require('../../js/captions.js');
const weather = require('../../js/weather.js');
const slug = require('../../js/slug.js');
const ink = require('../../js/ink.js');
const road = require('../../js/road.js');
const speech = require('../../js/speech.js');
const Seal = require('../../js/seal.js').PilgrimSeal;

const esc = ink.escapeHtml;
const PLAY_ICON = '<svg viewBox="0 0 10 12" aria-hidden="true"><path d="M0 0L10 6L0 12Z"/></svg>';
// Seals are drawn in the day palette here; the page redraws them in the visitor's theme.
const sealOf = (ep, size) => Seal.generate(ep, size, ink.guideColor(ep.guide, 'light'));

export function splitTranscript(text) {
  const result = [];
  String(text || '').split(/\n\n+/).forEach(section => {
    const trimmed = section.trim();
    if (!trimmed) return;
    let chunk = [];
    for (const sentence of trimmed.match(/[^.!?]*[.!?]+[\s]*/g) || [trimmed]) {
      chunk.push(sentence.trim());
      if (chunk.length >= 4) { result.push(chunk.join(' ')); chunk = []; }
    }
    if (chunk.length) result.push(chunk.join(' '));
  });
  return result;
}

export function transcriptTurns(doc) {
  const offset = typeof doc.audioOffset === 'number' ? doc.audioOffset : 0;
  const duet = !!(doc.diarized && doc.speakers && doc.speakers.length > 1);
  return (doc.turns || []).map(turn => {
    const words = turn.words || [];
    return {
      spk: duet ? speech.speakerLetter(turn.speaker) : '',
      at: (typeof turn.start === 'number' ? turn.start : words.length ? words[0].s : 0) + offset,
      text: words.map(w => String(w.w || '').trim()).filter(Boolean).join(' ')
    };
  }).filter(turn => turn.text);
}

export function transcriptHtml(ep, doc) {
  if (!doc) return splitTranscript(ep.transcript).map(p => '<p class="plain">' + esc(p) + '</p>').join('');
  const turns = transcriptTurns(doc), duet = turns.some(turn => turn.spk);
  let html = duet ? '<p class="voices"><span class="voice-a"><i></i>Pilgrim A</span><span class="voice-b"><i></i>Pilgrim B</span></p>' : '';
  let last = null;
  for (const turn of turns) {
    const clock = captions.clock(turn.at), who = turn.spk && turn.spk !== last ? '<span class="who">Pilgrim ' + turn.spk + '</span>' : '';
    html += '<div class="turn' + (turn.spk ? ' voice-' + turn.spk.toLowerCase() : '') + '">' +
      '<button type="button" class="t" data-listen="' + ep.number + '" data-at="' + Math.floor(turn.at) + '" aria-label="Listen from ' + clock + '">' + clock + '</button>' +
      '<p>' + who + esc(turn.text) + '</p></div>';
    last = turn.spk;
  }
  return html;
}

function walkHtml(ep, now) {
  if (!/^https?:\/\//i.test(ep.walkPage || '')) return '';
  if (road.isWalkExpired(ep, now)) return '<span class="walk-returned">This walk has returned to the trail.</span>';
  return '<a class="act-link walk-link" href="' + esc(ep.walkPage) + '" target="_blank" rel="noopener"' +
    (ep.walkPageExpires ? ' data-expires="' + esc(ep.walkPageExpires) + '"' : '') + '>the walk ↗</a>';
}

export function headerHtml(ep, { duet = false, now = new Date() } = {}) {
  const meta = [captions.longDate(ep.date), ep.location && esc(captions.placeLabel(ep.location)), ep.weather && esc(weather.weatherLabel(ep.weather)), ep.distance_km && ep.distance_km + ' km']
    .filter(Boolean).map(part => '<span class="seg">' + part + '</span>').join('<span class="dot">·</span>');
  return '<div class="ep-seal" data-seal="' + ep.number + '" data-size="170">' + sealOf(ep, 170) + '</div>' +
    '<div class="ep-head-text"><p class="kicker">Episode ' + ep.number + ' · ' + esc(captions.guideName(ep.guide)) + (duet ? ' · two voices' : '') + '</p>' +
    '<h1>' + esc(ep.title) + '</h1><p class="ep-meta">' + meta + '</p>' +
    '<div class="ep-actions"><button type="button" class="listen-cta ep-listen" data-listen="' + ep.number + '"><span class="play-ring">' + PLAY_ICON + '</span>' +
    '<span class="lbl">Listen to this walk<span class="sub">' + captions.runtime(ep.duration) + ' · opens the Listening Room</span></span></button>' +
    road.whisperHtml(ep, { whisperReceived: false }) + walkHtml(ep, now) + '</div></div>';
}

export function sceneHtml(ep) {
  const phase = astro.moonPhase(astro.parseDate(ep.date));
  return '<div class="ep-ridges" id="ep-ridges" aria-hidden="true"></div>' + ink.particlesHtml(weather.walkSeason(ep), 'ep' + ep.number) +
    '<div class="ep-moon" aria-hidden="true"><svg viewBox="0 0 120 120">' + ink.moonSvg('ep-moon', phase) + '</svg>' +
    '<span class="moon-cap">the moon that day · ' + astro.phaseName(phase) + '</span></div>';
}

function neighborHtml(ep, newer) {
  return '<a class="neighbor' + (newer ? ' newer' : '') + '" href="' + slug.episodePath(ep) + '">' +
    '<span class="s" data-seal="' + ep.number + '" data-size="62" aria-hidden="true">' + sealOf(ep, 62) + '</span>' +
    '<span class="n-text"><small>' + (newer ? 'the walk after →' : '← the walk before') + '</small><b>' + esc(ep.title) + '</b>' +
    '<span class="n-meta">Episode ' + ep.number + ' · ' + captions.shortDate(ep.date) + '</span></span></a>';
}
export function neighborsHtml(older, newer) {
  if (!older && !newer) return '';
  return '<nav class="neighbors" aria-label="The walks before and after">' + (older ? neighborHtml(older, false) : '') + (newer ? neighborHtml(newer, true) : '') + '</nav>';
}

export function episodeBody(ep, { doc = null, older = null, newer = null, now = new Date() } = {}) {
  const duet = !!(doc && doc.diarized && doc.speakers && doc.speakers.length > 1);
  return '<header class="ep-scene">' + sceneHtml(ep) + '<div class="ep-head">' + headerHtml(ep, { duet, now }) + '</div></header>\n' +
    '<main class="ep-body" id="main"><p class="ep-summary">' + esc(ep.summary) + '</p>' +
    '<section class="ep-words" aria-labelledby="in-their-words"><div class="ep-sub"><h2 id="in-their-words">In their words</h2>' +
    '<p>' + (doc ? 'tap a time to listen from there' : 'the walk, as it was said') + '</p></div>' + transcriptHtml(ep, doc) + '</section>' +
    neighborsHtml(older, newer) + '</main>';
}
```

- [ ] **Step 5: Run the tests**

Run: `node --test scripts/lib/episode-page.test.mjs`
Expected: PASS, 15 tests. Then `node --test` (whole suite).

- [ ] **Step 6: Commit**

```bash
git add scripts/lib/episode-page.mjs scripts/lib/episode-page.test.mjs js/speech.js js/road.js
git commit -m "feat(episode-pages): the episode page body, with the whole transcript in time"
```

---

### Task 5: The build and the page templates

**Files:**
- Move: `index.html` → `templates/index.html` (with `git mv`, then cut into partials)
- Create: `templates/episode.html`, `templates/404.html`, `templates/partials/head-assets.html`, `footer.html`, `room.html`, `scripts-base.html`, `scripts-room.html`, `scripts/build.mjs`
- Test: `scripts/build.test.mjs`
- Modify: `js/paths.test.js`, `js/a11y.test.js`, `.gitignore`, `README.md` (the preview line), `scripts/check-room.mjs` (its usage comment)
- Delete: `sitemap.xml` (now generated)

**Interfaces:**
- Consumes: `meta.homeHead/episodeHead/sitemapXml/llmsTxt` (Task 3), `episodeBody` (Task 4), `road.roadHtml`, `ink.hankoSvg/moonSvg/rangesHtml/filtersSvg`, `roomSky.ROOM_LAYERS`, `slug.episodePath/episodeAnchor`.
- Produces:
  - `build({ root, out, episodes, transcriptOf, now }) → { episodes }`, which writes the whole site into `out` (default `_site/`).
  - `validate(episodes)`, which throws `episodes/episodes.json: episode N is missing field`.
  - `readTranscript(root, ep, warn) → doc | null`.
  - `render(template, vars, partialsDir)`, which expands `{{> partial}}` and then fills `{{name}}` in one pass.
  - **Template variables:**
    - `index.html`: `head` and `road`.
    - `episode.html`: `head`, `number`, `back`, `hanko` and `body`.
    - `404.html`: `filters`, `hanko`, `moon` and `ridges`.

- [ ] **Step 1: Write the failing test**

Create `scripts/build.test.mjs`:

```js
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build, validate, readTranscript, render } from './build.mjs';

const fixture = [
  { number: 2, title: 'Second Walk', date: '2026-02-10', guide: 'sage', duration: 1800, summary: 'Two pilgrims by the lake. They talked about water.',
    audioUrl: 'https://cdn.example/ep2.m4a', richTranscript: true, location: 'Austin, Texas', weather: 'clear, 70°F', distance_km: 2.5 },
  { number: 1, title: 'First & Last', date: '2026-01-05', guide: 'drift', duration: 1200, summary: 'A pilgrim begins. The first walk.',
    audioUrl: 'https://cdn.example/ep1.m4a', transcript: 'One. Two. Three. Four. Five.' }
];
const duet = { audioOffset: 10, diarized: true, speakers: ['Pilgrim A', 'Pilgrim B'], turns: [
  { speaker: 'Pilgrim A', start: 0, words: [{ w: 'Hello.', s: 0, e: .5 }] },
  { speaker: 'Pilgrim B', start: 2, words: [{ w: 'Hi.', s: 2, e: 2.4 }] }
] };
let out;
const read = file => readFileSync(join(out, file), 'utf8');
const jsonLd = html => JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);

before(() => {
  out = mkdtempSync(join(tmpdir(), 'pilgrim-build-'));
  build({ out, episodes: fixture, transcriptOf: ep => (ep.number === 2 ? duet : null), now: new Date(2026, 2, 1) });
});

test('every page is written at its address', () => {
  for (const file of ['index.html', 'ep/2-second-walk/index.html', 'ep/1-first-last/index.html', '404.html', 'sitemap.xml', 'llms.txt']) {
    assert.ok(existsSync(join(out, file)), file);
  }
});

test('an episode page has its title, canonical and a description that fits', () => {
  const html = read('ep/1-first-last/index.html');
  assert.ok(html.includes('<title>First &amp; Last · Episode 1 · Pilgrim on the Path</title>'));
  assert.ok(html.includes('<link rel="canonical" href="https://podcast.pilgrimapp.org/ep/1-first-last/">'));
  assert.ok(html.includes('<meta name="description" content="A pilgrim begins. The first walk.">'));
});

test('neighbors link both ways, and each end has only one', () => {
  const first = read('ep/1-first-last/index.html'), second = read('ep/2-second-walk/index.html');
  assert.ok(first.includes('href="/ep/2-second-walk/"') && !first.includes('the walk before'));
  assert.ok(second.includes('href="/ep/1-first-last/"') && !second.includes('the walk after'));
});

test('the JSON-LD on every page parses', () => {
  assert.equal(jsonLd(read('index.html'))['@type'], 'PodcastSeries');
  assert.equal(jsonLd(read('ep/2-second-walk/index.html'))['@type'], 'PodcastEpisode');
});

test('a duet transcript is labeled Pilgrim A and B, and a plain one has no labels', () => {
  assert.ok(read('ep/2-second-walk/index.html').includes('<span class="who">Pilgrim B</span>'));
  const plain = read('ep/1-first-last/index.html');
  assert.ok(plain.includes('<p class="plain">One. Two. Three. Four.</p>') && !plain.includes('class="who"'));
});

test('the home page carries its stations before any script runs', () => {
  const home = read('index.html');
  assert.ok(home.includes('id="ep-2-second-walk"') && home.includes('<a href="/ep/1-first-last/">First &amp; Last</a>'));
});

test('the back link returns to the walk on the road', () => {
  assert.ok(read('ep/2-second-walk/index.html').includes('href="/#ep-2-second-walk"'));
});

test('an episode page has one h1 and labeled site navigation', () => {
  const html = read('ep/2-second-walk/index.html');
  assert.equal((html.match(/<h1[ >]/g) || []).length, 1);
  assert.ok(html.includes('<nav class="ep-nav" aria-label="Site">'));
});

test('static files are copied, without the tests', () => {
  assert.ok(existsSync(join(out, 'css', 'tokens.css')) && existsSync(join(out, 'CNAME')));
  assert.deepEqual(readdirSync(join(out, 'js')).filter(f => f.endsWith('.test.js')), []);
});

test('the sitemap lists every page', () => {
  assert.equal((read('sitemap.xml').match(/<url>/g) || []).length, 3);
});

test('no page is left with a placeholder', () => {
  for (const file of ['index.html', 'ep/2-second-walk/index.html', '404.html']) assert.ok(!read(file).includes('{{'), file);
});

test('a missing required field stops the build, naming the episode and the field', () => {
  assert.throws(() => validate([{ ...fixture[0], summary: '' }]), /episode 2 is missing summary/);
});

test('an episode listed twice stops the build', () => {
  assert.throws(() => validate([fixture[0], fixture[0]]), /episode 2 appears twice/);
});

test('an unreadable transcript falls back to the plain text, with a warning', () => {
  const warnings = [];
  assert.equal(readTranscript(process.cwd(), { number: 999, richTranscript: true }, w => warnings.push(w)), null);
  assert.equal(warnings.length, 1);
});

test('a value that looks like a placeholder is printed as it is', () => {
  assert.equal(render('<p>{{text}}</p>', { text: '{{head}}' }, '/nonexistent'), '<p>{{head}}</p>');
});

test('the published episodes build', () => {
  const real = mkdtempSync(join(tmpdir(), 'pilgrim-build-real-'));
  const result = build({ out: real });
  assert.equal(readdirSync(join(real, 'ep')).length, result.episodes);
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `node --test scripts/build.test.mjs`
Expected: FAIL with `Cannot find module '…/scripts/build.mjs'`.

- [ ] **Step 3: Move the home page into `templates/` and cut out the shared partials**

```bash
mkdir -p templates/partials
git mv index.html templates/index.html
python3 - <<'PY'
p = 'templates/index.html'
s = open(p).read()

def take(start, end):
    global s
    i = s.index(start)
    j = s.index(end, i) + len(end)
    piece = s[i:j]
    return i, j, piece

def put(name, text):
    open('templates/partials/' + name + '.html', 'w').write(text if text.endswith('\n') else text + '\n')

i, j, _ = take('  <title>', '  <script src="/js/theme.js"></script>\n')
s = s[:i] + '{{head}}\n{{> head-assets}}\n' + s[j:]

i, j, footer = take('  <footer class="footer">', '  </footer>\n')
put('footer', footer)
s = s[:i] + '{{> footer}}\n' + s[j:]

i = s.index('  <div class="room" id="room"')
j = s.index('\n\n  <script src="/js/seal.js"></script>', i) + 1
put('room', s[i:j])
s = s[:i] + '{{> room}}\n' + s[j:]

i, j, base = take('  <script src="/js/seal.js"></script>\n', '  <script src="/js/whisper.js"></script>\n')
put('scripts-base', base)
s = s[:i] + '{{> scripts-base}}\n' + s[j:]

i, j, room_scripts = take('  <script src="/js/speech.js"></script>\n', '  <script src="/js/page.js"></script>\n')
put('scripts-room', room_scripts)
s = s[:i] + '{{> scripts-room}}\n' + s[j:]

old = '<div class="road-inner" id="road-inner"></div>'
assert s.count(old) == 1
s = s.replace(old, '<div class="road-inner" id="road-inner">{{road}}</div>')
open(p, 'w').write(s)
PY
git rm -q sitemap.xml
```

Then write `templates/partials/head-assets.html`. This is the part of the old head that every page shares; the page metadata moved to `meta.mjs`:

```html
  <meta name="theme-color" content="#F3F1EB">
  <link rel="icon" href="/assets/pilgrim-logo.png" type="image/png">
  <link rel="apple-touch-icon" href="/assets/pilgrim-logo.png">
  <link rel="alternate" type="application/rss+xml" title="Pilgrim on the Path" href="/feed.xml">
  <script defer src="https://analytics.walktalkmeditate.org/script.js" data-website-id="46fe819f-c491-4ef9-b020-cbe4d9cd0c32" data-domains="podcast.pilgrimapp.org"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;1,300;1,400&family=Lato:wght@300;400;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/css/tokens.css">
  <link rel="stylesheet" href="/css/scene.css">
  <link rel="stylesheet" href="/css/home.css">
  <link rel="stylesheet" href="/css/room.css">
  <script src="/js/theme.js"></script>
```

Check the result:

```bash
grep -n "{{" templates/index.html
ls templates/partials
```

Expected:
- `templates/index.html` holds `{{head}}`, `{{> head-assets}}`, `{{road}}`, `{{> footer}}`, `{{> room}}`, `{{> scripts-base}}` and `{{> scripts-room}}`. Its hero markup and the home-only scripts (`road.js`, `hero*.js`, `scroll-sound.js`, `site.js`) stay as they were.
- `templates/partials/` lists `footer.html`, `head-assets.html`, `room.html`, `scripts-base.html` and `scripts-room.html`.

- [ ] **Step 4: Write `templates/episode.html`**

```html
<!DOCTYPE html>
<html lang="en" data-theme="light">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
{{head}}
{{> head-assets}}
  <link rel="stylesheet" href="/css/episode.css">
</head>
<body class="episode-page" data-episode="{{number}}">
  <canvas id="sky" aria-hidden="true"></canvas>
  <div class="grain" aria-hidden="true"></div>
  <button class="theme-toggle" id="theme-toggle" type="button" aria-label="Change theme"></button>
  <p class="visually-hidden" id="announcer" aria-live="polite"></p>
  <nav class="ep-nav" aria-label="Site">
    <a class="ep-home" href="/" aria-label="Pilgrim on the Path, every walk"><span class="hanko" aria-hidden="true">{{hanko}}</span><span class="lbl">Pilgrim on the Path</span></a>
    <a class="ep-back" href="{{back}}">← back to the path</a>
  </nav>
{{body}}
{{> footer}}
{{> room}}
{{> scripts-base}}
{{> scripts-room}}
  <script src="/js/episode.js"></script>
</body>
</html>
```

- [ ] **Step 5: Write `templates/404.html`**

The 404 page is always a night scene, so it skips `theme.js` and every script:

```html
<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>This part of the path hasn't been walked · Pilgrim on the Path</title>
  <meta name="robots" content="noindex">
  <meta name="theme-color" content="#12161D">
  <link rel="icon" href="/favicon.ico" sizes="any">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;1,300&family=Lato:wght@400&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/css/tokens.css">
  <link rel="stylesheet" href="/css/scene.css">
  <link rel="stylesheet" href="/css/episode.css">
</head>
<body class="lost-page">
{{filters}}
  <main class="lost">
    <svg class="lost-moon" viewBox="0 0 120 120" aria-hidden="true">{{moon}}</svg>
    <span class="hanko" aria-hidden="true">{{hanko}}</span>
    <h1>This part of the path hasn't been walked.</h1>
    <p><a href="/">Back to the path</a></p>
    <div class="lost-ridges" aria-hidden="true">{{ridges}}</div>
  </main>
</body>
</html>
```

- [ ] **Step 6: Write `scripts/build.mjs`**

```js
// Builds the site into _site/: the static files, the home page with its stations already written, a page for
// every episode, the 404 page, the sitemap and llms.txt. Node built-ins only.
// Usage: node scripts/build.mjs, then python3 -m http.server 8000 -d _site to preview.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { homeHead, episodeHead, sitemapXml, llmsTxt } from './lib/meta.mjs';
import { episodeBody } from './lib/episode-page.mjs';

const require = createRequire(import.meta.url);
const astro = require('../js/astro.js');
const ink = require('../js/ink.js');
const road = require('../js/road.js');
const slug = require('../js/slug.js');
const { ROOM_LAYERS } = require('../js/room-sky.js');

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const REQUIRED = ['number', 'title', 'date', 'guide', 'duration', 'summary', 'audioUrl'];
const STATIC = ['css', 'js', 'assets', 'episodes', 'feed.xml', 'artwork.png', 'CNAME', 'robots.txt', 'manifest.webmanifest'];

export function validate(episodes) {
  if (!Array.isArray(episodes) || !episodes.length) throw new Error('episodes/episodes.json has no episodes');
  const seen = new Set();
  episodes.forEach((ep, i) => {
    const name = ep && ep.number != null ? 'episode ' + ep.number : 'entry ' + (i + 1);
    const missing = REQUIRED.filter(field => !ep || ep[field] == null || ep[field] === '');
    if (missing.length) throw new Error('episodes/episodes.json: ' + name + ' is missing ' + missing.join(', '));
    if (seen.has(ep.number)) throw new Error('episodes/episodes.json: episode ' + ep.number + ' appears twice');
    seen.add(ep.number);
  });
}

// A transcript that can't be read leaves its page with the plain text instead of failing the deploy.
export function readTranscript(root, ep, warn = console.warn) {
  if (!ep.richTranscript) return null;
  const file = join(root, 'episodes', 'transcripts', 'ep' + ep.number + '.json');
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (err) {
    warn('episode ' + ep.number + ': ' + file + ' could not be read, so its page prints the plain transcript (' + err.message + ')');
    return null;
  }
}

function expand(template, dir) {
  return template.replace(/\{\{> ([a-z-]+)\}\}/g, (m, name) => expand(readFileSync(join(dir, name + '.html'), 'utf8').replace(/\n$/, ''), dir));
}
// Values go in with one pass, so text inside a value that looks like a placeholder is never expanded.
export function render(template, vars, partialsDir) {
  return expand(template, partialsDir).replace(/\{\{([a-zA-Z]+)\}\}/g, (m, key) => {
    if (!(key in vars)) throw new Error('template placeholder {{' + key + '}} has no value');
    return String(vars[key]);
  });
}

function write(file, text) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
}

export function build({ root = ROOT, out = join(ROOT, '_site'), episodes = null, transcriptOf = null, now = new Date() } = {}) {
  const data = episodes || JSON.parse(readFileSync(join(root, 'episodes', 'episodes.json'), 'utf8'));
  validate(data);
  const list = data.slice().sort((a, b) => b.number - a.number);
  const transcript = transcriptOf || (ep => readTranscript(root, ep));
  const templates = join(root, 'templates'), partials = join(templates, 'partials');
  const page = (name, vars) => render(readFileSync(join(templates, name), 'utf8'), vars, partials);

  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  for (const item of STATIC) {
    const from = join(root, item);
    if (existsSync(from)) cpSync(from, join(out, item), { recursive: true, filter: src => !src.endsWith('.test.js') });
  }
  const favicon = join(root, 'assets', 'icons', 'favicon.ico');
  if (existsSync(favicon)) cpSync(favicon, join(out, 'favicon.ico'));

  // Stations are written in the day palette; the road script redraws them for the visitor once it runs.
  const stationContext = () => ({ theme: 'light', now: now, visited: false, returnedSeen: true, whisperReceived: false, resumeAt: null });
  write(join(out, 'index.html'), page('index.html', { head: homeHead(list), road: road.roadHtml(list, stationContext, astro.seasonOf(now), 0) }));

  list.forEach((ep, i) => {
    write(join(out, slug.episodePath(ep), 'index.html'), page('episode.html', {
      head: episodeHead(ep), number: ep.number, back: '/#' + slug.episodeAnchor(ep), hanko: ink.hankoSvg('nav'),
      body: episodeBody(ep, { doc: transcript(ep), older: list[i + 1] || null, newer: list[i - 1] || null, now: now })
    }));
  });

  write(join(out, '404.html'), page('404.html', {
    filters: ink.filtersSvg(), hanko: ink.hankoSvg('lost'), moon: ink.moonSvg('lost', astro.moonPhase(now)),
    ridges: ink.rangesHtml('lost', 1600, 360, ROOM_LAYERS).html
  }));
  write(join(out, 'sitemap.xml'), sitemapXml(list));
  write(join(out, 'llms.txt'), llmsTxt(list));
  return { episodes: list.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const result = build();
    console.log('built _site/ with ' + result.episodes + ' episode pages');
  } catch (err) {
    console.error('build failed: ' + err.message);
    process.exit(1);
  }
}
```

- [ ] **Step 7: Point the page tests at `templates/`, and keep `_site/` out of git**

```bash
python3 - <<'PY'
def sub(path, old, new):
    s = open(path).read()
    assert s.count(old) == 1, (path, old)
    open(path, 'w').write(s.replace(old, new))
sub('js/paths.test.js', "const pages = ['index.html'].map(f => [f, fs.readFileSync(path.join(root, f), 'utf8')]);",
    "const htmlIn = dir => fs.readdirSync(dir).filter(f => f.endsWith('.html')).map(f => [path.relative(root, path.join(dir, f)), fs.readFileSync(path.join(dir, f), 'utf8')]);\n"
    "const pages = htmlIn(path.join(root, 'templates')).concat(htmlIn(path.join(root, 'templates', 'partials')), htmlIn(path.join(root, 'scripts')));")
sub('js/a11y.test.js', "const page = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');",
    "const page = fs.readFileSync(path.join(__dirname, '..', 'templates', 'index.html'), 'utf8');")
s = open('.gitignore').read()
open('.gitignore', 'w').write(s.rstrip('\n') + '\n_site/\n')
sub('README.md', "- Preview: `python3 -m http.server 8000`, then open http://localhost:8000/",
    "- Build: `node scripts/build.mjs` writes the whole site into `_site/` (pages, sitemap, `llms.txt`)\n"
    "- Preview: `node scripts/build.mjs && python3 -m http.server 8000 -d _site`, then open http://localhost:8000/ (build again after each change)")
sub('scripts/check-room.mjs', "// a local preview: `python3 -m http.server 8000`, then `node scripts/check-room.mjs [base-url] [name-filter]`.",
    "// a local preview: `node scripts/build.mjs && python3 -m http.server 8000 -d _site`, then `node scripts/check-room.mjs [base-url] [name-filter]`.")
PY
```

- [ ] **Step 8: Run the tests**

Run: `node --test`
Expected: PASS, whole suite. That includes `scripts/build.test.mjs` (16 tests) and the path test, which now scans the templates and partials.

- [ ] **Step 9: Build, preview and check**

Stop the server that serves the repository root, then:

```bash
node scripts/build.mjs
python3 -m http.server 8000 -d _site
```

In another shell:

```bash
node scripts/check-room.mjs
curl -s http://localhost:8000/ | grep -o 'class="station[ "]' | wc -l
curl -s http://localhost:8000/ep/11-stories-we-tell/ | grep -o 'class="turn' | wc -l
```

Expected:
- `built _site/ with 14 episode pages`.
- `44/44 room checks passed`.
- The home page arrives with 15 stations (14 walks and the "next walk") before any script runs.
- Episode 11's page has one `.turn` per spoken turn (425).
- Episode pages are still unstyled; Task 6 adds `episode.css` and `episode.js`.

- [ ] **Step 10: Commit**

```bash
git add templates scripts/build.mjs scripts/build.test.mjs js/paths.test.js js/a11y.test.js .gitignore README.md scripts/check-room.mjs
git commit -m "feat(episode-pages): build the site from templates into _site

The home page moves to templates/ and gets its stations written in, so
the road reads without JavaScript. Every episode gets a page, plus a 404
page, sitemap.xml and llms.txt. A transcript that can't be read falls
back to the plain text instead of failing the deploy."
```

---
### Task 6: The episode page in the browser (`css/episode.css`, `js/episode.js`)

**Files:**
- Create: `css/episode.css`, `js/episode.js`, `scripts/room-checks/episode-page.js`, `scripts/room-checks/episode-deep-link.js`, `scripts/room-checks/episode-expired-walk.js`
- Modify: `js/room.js` (focus return), `js/contrast.test.js`, `scripts/check-room.mjs` (three cases)

**Interfaces:**
- Consumes:
  - `Pilgrim.page` (Task 1), `Pilgrim.whisper` (Task 1) and `Pilgrim.roomSky.ROOM_LAYERS`.
  - `ink.rangesHtml`, `PilgrimSeal.generate` and `resume.hasFlag`.
  - The markup from Task 4: `#ep-ridges`, `[data-seal][data-size]`, `[data-listen][data-at]`, `[data-whisper]` and `a[data-expires]`.
- Produces:
  - **The episode page comes alive:**
    - ridges seeded `room-N` (the room's own)
    - seals redrawn in the visitor's theme
    - the whisper and listen actions
    - time buttons that open the room at their moment
    - expired walk links retired when the page is viewed
  - **Focus return:** when the room closes and its opener is gone, focus returns to the walk's station seal, or on an episode page to its `[data-listen]` button.

- [ ] **Step 1: Write the failing tests**

In `js/contrast.test.js`, read `episode.css` too, and add the episode page's small text:

```bash
python3 - <<'PY'
p = 'js/contrast.test.js'
s = open(p).read()
for old, new in [
    ("const page = ['scene.css', 'home.css', 'room.css'].flatMap(file => rules(read(file)));",
     "const page = ['scene.css', 'home.css', 'room.css', 'episode.css'].flatMap(file => rules(read(file)));"),
    ("'.w.past', '.dock-time'];", "'.w.past', '.dock-time',\n  '.ep-meta', '.ep-back', '.ep-sub p', '.turn .t', '.n-meta', '.neighbor small'];"),
]:
    assert s.count(old) == 1, old
    s = s.replace(old, new)
open(p, 'w').write(s)
PY
```

Write the three episode page checks:

```bash
cat > scripts/room-checks/episode-page.js <<'PROBE'
const wait = ms => new Promise(r => setTimeout(r, ms));
const secs = clock => clock.split(':').reduce((a, b) => a * 60 + Number(b), 0);
await wait(500);
const doc = await (await fetch('/episodes/transcripts/ep11.json')).json();
const spoken = doc.turns.filter(t => (t.words || []).some(w => String(w.w).trim())).length;
const turns = document.querySelectorAll('.turn').length;
const labels = [...new Set([...document.querySelectorAll('.turn .who')].map(e => e.textContent))];
const ridges = document.querySelectorAll('#ep-ridges svg').length;
const button = document.querySelectorAll('.turn .t')[5];
button.focus(); button.click();
await wait(1800);
const opened = { open: Pilgrim.room.current.isOpen(), at: secs(document.getElementById('t-now').textContent), asked: Number(button.dataset.at) };
document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
await wait(1000);
const after = { focusBack: document.activeElement === button, path: location.pathname, hash: location.hash };
return {
  ok: turns === spoken && labels.every(l => /^Pilgrim [AB]$/.test(l)) && ridges > 0 && opened.open && Math.abs(opened.at - opened.asked) <= 4 &&
    after.focusBack && after.path === '/ep/11-stories-we-tell/' && after.hash === '',
  turns, spoken, labels, ridges, opened, after
};
PROBE
cat > scripts/room-checks/episode-deep-link.js <<'PROBE'
const wait = ms => new Promise(r => setTimeout(r, ms));
await wait(500);
const before = { open: Pilgrim.room.current.isOpen(), now: document.getElementById('t-now').textContent, label: document.getElementById('room-state').getAttribute('aria-label') };
Pilgrim.room.current.close();
await wait(800);
return { ok: before.open && before.now === '10:00' && before.label === 'Play' && location.pathname === '/ep/12-honor-the-path/' && location.hash === '' && !Pilgrim.room.current.isOpen(),
  before, path: location.pathname, hash: location.hash };
PROBE
cat > scripts/room-checks/episode-expired-walk.js <<'PROBE'
await new Promise(r => setTimeout(r, 300));
const note = document.querySelector('.ep-actions .walk-returned'), link = document.querySelector('.ep-actions .walk-link');
return { ok: !!note && !link, note: note && note.textContent };
PROBE
python3 - <<'PY'
p = 'scripts/check-room.mjs'
s = open(p).read()
old = "  { name: 'the frame loop sleeps while the dock plays', page: '/', file: 'dock-lets-loop-sleep.js' },\n"
assert s.count(old) == 1
s = s.replace(old, old +
  "  { name: 'an episode page prints its transcript and listens from a time', page: '/ep/11-stories-we-tell/', file: 'episode-page.js' },\n"
  "  { name: 'a deep link on an episode page opens paused and closes in place', page: '/ep/12-honor-the-path/#listen-12@600', file: 'episode-deep-link.js' },\n"
  "  { name: 'an expired walk link turns into its note', page: '/ep/14-warmth-of-analog/', file: 'episode-expired-walk.js', flags: ['--date=2028-01-01T12:00:00'] },\n")
open(p, 'w').write(s)
PY
```

- [ ] **Step 2: Run them to verify they fail**

```bash
node --test js/contrast.test.js
node scripts/build.mjs && node scripts/check-room.mjs http://localhost:8000 episode
node scripts/check-room.mjs http://localhost:8000 'expired walk'
```

Expected:
- **Contrast test:** FAIL with `ENOENT … css/episode.css`.
- **The two "episode" checks:** FAIL, because no `episode.js` mounts the room or paints the ridges.
- **The expired-walk check:** FAIL, because the link is still there.

- [ ] **Step 3: Write `css/episode.css`**

```css
.ep-nav { position: relative; z-index: 4; display: flex; align-items: center; justify-content: space-between; gap: 18px; padding: 18px 76px 18px clamp(18px, 4vw, 40px); }
.ep-home { display: inline-flex; align-items: center; gap: 12px; font-size: 19px; color: var(--ink); text-decoration: none; }
.ep-home .hanko { width: 30px; height: 30px; }
.ep-back { font-family: var(--ui); font-size: 12.5px; letter-spacing: .05em; color: var(--ink-muted); text-decoration: none; }
.ep-home:hover, .ep-back:hover { color: var(--ink); }

.ep-scene { position: relative; z-index: 1; min-height: 520px; overflow: hidden; }
.ep-ridges { position: absolute; left: 0; right: 0; bottom: 0; height: 46%; z-index: 1; pointer-events: none; }
.ep-ridges .range { position: absolute; inset: 0; }
.ep-ridges svg { position: absolute; left: 0; top: 0; }
.ep-scene .particles { z-index: 2; }
.ep-moon { position: absolute; right: clamp(20px, 5vw, 64px); top: 24px; width: 190px; display: flex; flex-direction: column; align-items: center; z-index: 2; }
.ep-moon svg { width: 92px; height: 92px; }
.ep-head { position: relative; z-index: 3; display: grid; grid-template-columns: 170px minmax(0, 1fr); gap: 34px; align-items: center; max-width: 1080px; padding: 40px 240px 170px clamp(18px, 5vw, 56px); }
.ep-seal { position: relative; width: 170px; height: 170px; }
.ep-seal::before { content: ""; position: absolute; inset: -14px; border-radius: 50%; background: radial-gradient(circle, rgba(var(--paper-rgb), .96) 62%, rgba(var(--paper-rgb), 0) 72%); }
.ep-seal svg { position: relative; width: 100%; height: 100%; display: block; }
.ep-head h1 { font-weight: 300; font-style: italic; font-size: clamp(40px, 5vw, 60px); line-height: 1.04; margin: 8px 0 10px; }
.ep-meta { font-family: var(--ui); font-size: 13px; letter-spacing: .03em; color: var(--ink-muted); margin: 0; }
.ep-meta .dot { margin: 0 7px; }
.ep-meta .seg { white-space: nowrap; }
.ep-actions { display: flex; align-items: center; gap: 18px 26px; margin-top: 26px; flex-wrap: wrap; }
.ep-listen { margin-top: 0; }
.ep-listen .play-ring::after { content: ""; position: absolute; inset: -1px; border-radius: 50%; border: 1px solid var(--vermilion); animation: ep-breathe 4.8s ease-in-out infinite; }
@keyframes ep-breathe { 0%, 100% { transform: scale(1); opacity: .5; } 50% { transform: scale(1.22); opacity: 0; } }

.ep-body { position: relative; z-index: 3; max-width: 760px; margin: 0 auto; padding: 0 clamp(18px, 5vw, 40px) 60px; }
.ep-summary { font-size: 23px; line-height: 1.62; color: rgba(var(--ink-rgb), .86); margin: 0; }
.ep-sub { display: flex; align-items: baseline; justify-content: space-between; gap: 20px; margin: 64px 0 6px; border-bottom: 1px solid rgba(var(--ink-rgb), .14); padding-bottom: 10px; }
.ep-sub h2 { font-weight: 400; font-style: italic; font-size: 30px; margin: 0; }
.ep-sub p { font-family: var(--ui); font-size: 12px; letter-spacing: .04em; color: var(--ink-muted); margin: 0; text-align: right; }
.voices { display: flex; gap: 16px; font-family: var(--ui); font-size: 12px; letter-spacing: .06em; margin: 14px 0 18px; }
.voices span { display: inline-flex; align-items: center; gap: 7px; }
.voices i { width: 9px; height: 9px; border-radius: 50%; background: currentColor; }
.voices .voice-a { color: var(--voice-a); }
.voices .voice-b { color: var(--voice-b); }
.turn { --vc: rgba(var(--ink-rgb), .2); display: grid; grid-template-columns: 62px minmax(0, 1fr); gap: 16px; padding: 9px 0; }
.turn.voice-a { --vc: var(--voice-a); }
.turn.voice-b { --vc: var(--voice-b); }
.turn .t { align-self: start; font-family: var(--ui); font-size: 11.5px; letter-spacing: .04em; color: var(--ink-muted); padding-top: 6px; text-align: right; }
.turn .t:hover, .turn .t:focus-visible { color: var(--vermilion-text); }
.turn p { margin: 0; font-size: 19.5px; line-height: 1.6; color: rgba(var(--ink-rgb), .84); padding-left: 16px; border-left: 2px solid var(--vc); }
.turn .who { display: block; font-family: var(--ui); font-size: 10.5px; letter-spacing: .14em; text-transform: uppercase; color: var(--vc); margin-bottom: 2px; }
.plain { font-size: 19.5px; line-height: 1.6; color: rgba(var(--ink-rgb), .84); margin: 0 0 18px; }

.neighbors { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin-top: 56px; }
.neighbor { display: flex; align-items: center; gap: 14px; padding: 16px; border-radius: 12px; border: 1px solid rgba(var(--ink-rgb), .14); color: var(--ink); text-decoration: none; transition: border-color .3s; }
.neighbor:hover, .neighbor:focus-visible { border-color: rgba(var(--ink-rgb), .38); }
.neighbor.newer { grid-column: 2; flex-direction: row-reverse; text-align: right; }
.neighbor .s { width: 62px; height: 62px; flex: none; }
.neighbor .s svg { width: 100%; height: 100%; display: block; }
.neighbor small { display: block; font-family: var(--ui); font-size: 10.5px; letter-spacing: .14em; text-transform: uppercase; color: var(--stone); }
.neighbor b { display: block; font-weight: 400; font-style: italic; font-size: 21px; }
.n-meta { font-family: var(--ui); font-size: 12px; color: var(--ink-muted); }

.lost-page { margin: 0; }
.lost { position: relative; min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 0 24px 24vh; overflow: hidden; box-sizing: border-box; }
.lost .hanko { width: 54px; height: 54px; margin-bottom: 26px; z-index: 2; }
.lost h1 { position: relative; z-index: 2; font-weight: 300; font-style: italic; font-size: clamp(30px, 4.6vw, 52px); line-height: 1.15; margin: 0 0 18px; max-width: 16em; }
.lost p { position: relative; z-index: 2; margin: 0; }
.lost a { font-family: var(--ui); font-size: 13px; letter-spacing: .08em; color: var(--vermilion-text); }
.lost-moon { position: absolute; right: 12%; top: 12%; width: 96px; height: 96px; }
.lost-ridges { position: absolute; left: 0; right: 0; bottom: 0; height: 360px; pointer-events: none; }
.lost-ridges .range { position: absolute; inset: 0; }
.lost-ridges svg { position: absolute; left: 0; top: 0; }

@media (max-width: 760px) {
  .ep-nav { padding: 14px 64px 14px 16px; }
  .ep-home .lbl { display: none; }
  .ep-scene { min-height: 0; }
  .ep-ridges { height: 38%; }
  .ep-moon { display: none; }
  .ep-head { grid-template-columns: 1fr; justify-items: start; gap: 18px; padding: 16px 18px 150px; }
  .ep-seal { width: 120px; height: 120px; }
  .ep-summary { font-size: 20px; }
  .ep-sub { flex-direction: column; gap: 4px; }
  .ep-sub p { text-align: left; }
  .turn { grid-template-columns: 46px minmax(0, 1fr); gap: 10px; }
  .turn p, .plain { font-size: 18px; }
  .neighbors { grid-template-columns: 1fr; }
  .neighbor.newer { grid-column: auto; }
}
@media (prefers-reduced-motion: reduce) {
  .ep-listen .play-ring::after { animation: none; }
  .neighbor { transition: none; }
}
```

- [ ] **Step 4: Write `js/episode.js`**

```js
(function (root) {
  'use strict';
  var P = root.Pilgrim, doc = root.document, page = P.page;
  var number = +doc.body.dataset.episode, byNumber = {}, mounted = false, waiting = null;

  function paintRidges() {
    var box = doc.getElementById('ep-ridges');
    box.innerHTML = P.ink.rangesHtml('room-' + number, box.clientWidth, box.clientHeight, P.roomSky.ROOM_LAYERS).html;
  }
  function paintSeals() {
    var theme = P.theme.current();
    Array.prototype.forEach.call(doc.querySelectorAll('[data-seal]'), function (el) {
      var ep = byNumber[el.dataset.seal];
      if (ep) el.innerHTML = root.PilgrimSeal.generate(ep, +el.dataset.size, P.ink.guideColor(ep.guide, theme));
    });
  }
  // The page outlives the walk's map: once its link has expired, say so instead of linking to nothing.
  function retireExpiredWalk() {
    Array.prototype.forEach.call(doc.querySelectorAll('a[data-expires]'), function (link) {
      if (new Date(link.dataset.expires + 'T00:00:00') >= new Date()) return;
      var note = doc.createElement('span');
      note.className = 'walk-returned';
      note.textContent = 'This walk has returned to the trail.';
      link.replaceWith(note);
    });
  }
  // A tap that lands before the episodes have loaded is held until the room exists.
  function listen(n, at) {
    if (mounted) page.listen(n, at);
    else waiting = { n: n, at: at };
  }
  function wire() {
    var whisper = doc.querySelector('[data-whisper]');
    if (whisper && P.resume.hasFlag('whisper-received-' + number)) whisper.classList.add('received');
    doc.addEventListener('click', function (e) {
      var target = e.target.closest && e.target.closest('[data-listen], [data-whisper]');
      if (!target) return;
      if (target.dataset.listen) listen(+target.dataset.listen, target.dataset.at != null ? +target.dataset.at : null);
      else if (byNumber[number]) P.whisper.toggle(target, byNumber[number], page.track);
    });
  }
  function init() {
    var chrome = page.initChrome(), width = root.innerWidth, timer = 0;
    paintRidges();
    retireExpiredWalk();
    wire();
    root.addEventListener('resize', function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        if (root.innerWidth === width) return;
        width = root.innerWidth;
        chrome.sky.resize();
        paintRidges();
      }, 150);
    });
    page.loadJson('/episodes/episodes.json').then(function (episodes) {
      var list = episodes.slice().sort(function (a, b) { return b.number - a.number; });
      list.forEach(function (ep) { byNumber[ep.number] = ep; });
      paintSeals();
      doc.addEventListener('pilgrim:theme', paintSeals);
      page.mountListening(list);
      mounted = true;
      if (waiting) page.listen(waiting.n, waiting.at);
    }).catch(function (err) {
      if (root.console) root.console.error('This walk could not load /episodes/episodes.json, so it cannot play here', err);
    });
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
})(this);
```

- [ ] **Step 5: Return focus to the walk's own listen button on an episode page**

```bash
python3 - <<'PY'
p = 'js/room.js'
s = open(p).read()
old = """      var seal = ctx.ep && doc.querySelector('.station[data-episode="' + ctx.ep.number + '"] .station-seal');
      if (seal) { seal.scrollIntoView({ block: 'center' }); seal.focus({ preventScroll: true }); }"""
new = """      // Otherwise go back to where this walk lives on the page: its station on the road, or its own listen button.
      var n = ctx.ep && ctx.ep.number;
      var home = n && (doc.querySelector('.station[data-episode="' + n + '"] .station-seal') || doc.querySelector('[data-listen="' + n + '"]'));
      if (home) { home.scrollIntoView({ block: 'center' }); home.focus({ preventScroll: true }); }"""
assert s.count(old) == 1
open(p, 'w').write(s.replace(old, new))
PY
```

- [ ] **Step 6: Run the tests and the checks**

```bash
node --test
node scripts/build.mjs && node scripts/check-room.mjs
```

Expected:
- `node --test`: PASS. The contrast test now reads `episode.css`.
- Room checks: `47/47 room checks passed`, which includes the three episode page checks.

- [ ] **Step 7: Look at the pages**

```bash
cat > .shots/ep-shot.js <<'PROBE'
await new Promise(r => setTimeout(r, 1500));
if (location.search.includes('words')) document.querySelector('.ep-words').scrollIntoView();
await new Promise(r => setTimeout(r, 400));
return innerWidth;
PROBE
for t in light dark star; do
  node scripts/probe.mjs "http://localhost:8000/ep/11-stories-we-tell/" .shots/ep-shot.js 1280 900 --theme=$t --shot=.shots/ep11-$t.png
  node scripts/probe.mjs "http://localhost:8000/ep/11-stories-we-tell/" .shots/ep-shot.js 390 844 --theme=$t --shot=.shots/ep11-$t-phone.png
done
node scripts/probe.mjs "http://localhost:8000/ep/11-stories-we-tell/?words" .shots/ep-shot.js 1280 900 --theme=dark --shot=.shots/ep11-words.png
node scripts/probe.mjs "http://localhost:8000/ep/14-warmth-of-analog/" .shots/ep-shot.js 1280 900 --theme=dark --shot=.shots/ep14.png --problems
node scripts/probe.mjs "http://localhost:8000/404.html" .shots/ep-shot.js 1280 900 --shot=.shots/404.png --problems
```

Expected, checked against part 三 of the identity mockup:
- **Nav:** the hanko and *Pilgrim on the Path* on the left, *← back to the path* beside the theme toggle. On phones the nav shows the hanko alone.
- **The scene:** the walk's ridges (the same shapes as its Listening Room), season particles (summer fireflies for Episode 11, autumn leaves for 14), and the moon with "the moon that day · …". The moon is hidden on phones.
- **The header:** the seal on its paper disc, *Episode 11 · Sage · two voices*, the italic title, and the meta line with date, place, weather and distance. Below it, the breathing *Listen to this walk*, *a whisper of presence* and *the walk ↗*.
- **The body:** the summary in large type, then *In their words* with the Pilgrim A and B legend. Each turn has its time on the left, a border in its voice color, and a label on each speaker change.
- **The neighbors:** at the foot of Episode 11, *← the walk before* (10) and *the walk after →* (12).
- **The 404 page:** a still night scene with the hanko, "This part of the path hasn't been walked." and *Back to the path*.
- **Every theme:** text reads clearly in all three, and there is no horizontal scroll at 390 px.
- `PROBLEMS []` on the episode page and the 404 page.

- [ ] **Step 8: Check that the frame loop sleeps on an episode page**

```bash
cat > .shots/ep-idle.js <<'PROBE'
const wait = ms => new Promise(r => setTimeout(r, ms));
let frames = 0;
const raf = window.requestAnimationFrame.bind(window);
window.requestAnimationFrame = cb => raf(t => { frames++; cb(t); });
await wait(3000);
const f0 = frames;
await wait(2000);
return { idleFrames: frames - f0 };
PROBE
node scripts/probe.mjs http://localhost:8000/ep/14-warmth-of-analog/ .shots/ep-idle.js 1280 900 --theme=dark
```

Expected: `idleFrames` is 0. The page sky draws once per wake, and the particles and breathing ring are CSS.

- [ ] **Step 9: Commit**

```bash
git add css/episode.css js/episode.js js/room.js js/contrast.test.js scripts/check-room.mjs scripts/room-checks/episode-page.js scripts/room-checks/episode-deep-link.js scripts/room-checks/episode-expired-walk.js
git commit -m "feat(episode-pages): each walk's page, with its sky, its transcript and the room

A time button opens the Listening Room at that moment and closing it
returns to the button. A walk link that expires after the page was
built is retired when the page is viewed."
```

---

### Task 7: The 聴 icon set and the web app manifest

**Files:**
- Create:
  - `scripts/lib/headless.sh`, `scripts/render-icon.html`, `scripts/build-icons.sh`
  - `manifest.webmanifest`
  - `assets/icons/`: `favicon-16.png`, `favicon-32.png`, `favicon-48.png`, `favicon.ico`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`
- Modify: `templates/partials/head-assets.html`
- Test: `scripts/site-files.test.mjs`

**Interfaces:**
- Consumes: `ink.seeded`, `ink.smoothClosed`, `ink.ridgePoints`, `ink.pathFrom`, `ink.moonPath` and `glyph.tingPath(x, y, size)` (the outlined 聴, a 100-unit box).
- Produces:
  - **`scripts/lib/headless.sh`:** `find_chrome`, `find_magick`, `chrome …` (headless and sandboxed for Linux), `serve_repo DIR` (sets `PORT` and `SERVER_PID`), `dump URL` and `title_of`.
  - **Icons** are committed in `assets/icons/`. The build copies `favicon.ico` to the site root (Task 5 already does this when the file exists).
  - **`/manifest.webmanifest`** is copied by the build (it is in Task 5's static list).

- [ ] **Step 1: Write the failing test**

Create `scripts/site-files.test.mjs`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pngSize = file => {
  const b = readFileSync(join(root, file));
  assert.equal(b.toString('latin1', 1, 4), 'PNG', file + ' is not a PNG');
  return b.readUInt32BE(16) + 'x' + b.readUInt32BE(20);
};
const manifest = () => JSON.parse(readFileSync(join(root, 'manifest.webmanifest'), 'utf8'));

test('the manifest names the podcast and uses the night colors', () => {
  const m = manifest();
  assert.deepEqual([m.name, m.short_name, m.start_url, m.display, m.background_color, m.theme_color],
    ['Pilgrim on the Path', 'On the Path', '/', 'standalone', '#12161D', '#12161D']);
});

test('every manifest icon exists at the size it claims', () => {
  for (const icon of manifest().icons) assert.equal(pngSize(icon.src.slice(1)), icon.sizes, icon.src);
});

test('the manifest offers a maskable icon', () => {
  assert.ok(manifest().icons.some(icon => icon.purpose === 'maskable'));
});

test('the favicons are 16, 32 and 48 pixels and the apple touch icon is 180', () => {
  assert.deepEqual(['favicon-16.png', 'favicon-32.png', 'favicon-48.png', 'apple-touch-icon.png'].map(f => pngSize('assets/icons/' + f)), ['16x16', '32x32', '48x48', '180x180']);
});

test('favicon.ico holds the 16 and 32 pixel icons', () => {
  const b = readFileSync(join(root, 'assets/icons/favicon.ico'));
  assert.deepEqual([b.readUInt16LE(2), b.readUInt16LE(4), b[6], b[22]], [1, 2, 16, 32]);
});

test('every page head links the icons and the manifest', () => {
  const head = readFileSync(join(root, 'templates/partials/head-assets.html'), 'utf8');
  for (const href of ['/favicon.ico', '/assets/icons/favicon-32.png', '/assets/icons/favicon-16.png', '/assets/icons/favicon-48.png', '/assets/icons/apple-touch-icon.png', '/manifest.webmanifest']) {
    assert.ok(head.includes('href="' + href + '"'), href);
  }
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `node --test scripts/site-files.test.mjs`
Expected: FAIL with `ENOENT … manifest.webmanifest`.

- [ ] **Step 3: Write `scripts/lib/headless.sh`**

The icon and card scripts both need Chrome, ImageMagick and the repository served locally:

```bash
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
```

- [ ] **Step 4: Write `scripts/render-icon.html`**

The page draws one icon at its exact pixel size through a canvas and prints the PNG as a data URL. That keeps the transparent corners and the exact size, with no screenshot to crop.

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>rendering</title>
</head>
<body>
  <pre id="png"></pre>
  <script src="/js/seal.js"></script>
  <script src="/js/glyph.js"></script>
  <script src="/js/ink.js"></script>
  <script>
  // One icon for scripts/build-icons.sh: ?kind=favicon|scene|maskable&px=N.
  (function () {
    'use strict';
    var P = window.Pilgrim, ink = P.ink, glyph = P.glyph;
    var VERMILION = '#C24E36', SEAL_CUT = '#F6E7DA';
    var TEXTURE = '<filter id="tx" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="3" result="n"/>' +
      '<feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -5 0 0 0 4.1" result="speck"/><feComposite in="SourceGraphic" in2="speck" operator="in"/></filter>';

    function sealOutline(inset) {
      var r = ink.seeded('fav'), s = 40, pts = [];
      var c = [{ x: inset + r() * .8, y: inset + r() * .8 }, { x: s - inset - r() * .8, y: inset + r() * .8 }, { x: s - inset - r() * .8, y: s - inset - r() * .8 }, { x: inset + r() * .8, y: s - inset - r() * .8 }];
      for (var k = 0; k < 4; k++) {
        var a = c[k], b = c[(k + 1) % 4];
        for (var i = 0; i < 9; i++) {
          var t = i / 9, w = (r() - .5) * .9;
          pts.push({ x: a.x + (b.x - a.x) * t - ((b.y - a.y) / s) * w, y: a.y + (b.y - a.y) * t + ((b.x - a.x) / s) * w });
        }
      }
      pts.push(pts[0]);
      return ink.smoothClosed(pts);
    }
    function glyphPath(size) {
      var at = (40 - size) / 2;
      return glyph.tingPath(at, at, size).replace('class="glyph"', 'fill="' + SEAL_CUT + '"');
    }
    // At favicon sizes a frame and texture blur into noise, so the glyph grows to fill the seal instead.
    function faviconSvg(px) {
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="' + px + '" height="' + px + '">' +
        '<path d="' + sealOutline(px <= 16 ? .6 : 1.4) + '" fill="' + VERMILION + '"/>' + glyphPath(px <= 16 ? 30 : 26) + '</svg>';
    }
    function sceneSvg(px, maskable) {
      var far = ink.pathFrom(ink.ridgePoints(180, 128, 52, 'home-far', 3, .62, .7)), near = ink.pathFrom(ink.ridgePoints(180, 152, 30, 'home-near', 4, .64, .4));
      // A maskable icon is cropped to a circle; the hanko stays inside its safe zone (the middle 80%).
      var place = maskable ? 'translate(54 54) scale(1.8)' : 'translate(26 26) scale(1.55)';
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180" width="' + px + '" height="' + px + '"><defs>' +
        '<radialGradient id="sky" cx="75%" cy="25%" r="80%"><stop offset="0" stop-color="#202838"/><stop offset=".65" stop-color="#12161D"/></radialGradient>' +
        '<radialGradient id="halo"><stop offset=".2" stop-color="#FBF3DF" stop-opacity=".45"/><stop offset="1" stop-color="#FBF3DF" stop-opacity="0"/></radialGradient>' +
        '<linearGradient id="r1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CED6E2" stop-opacity=".16"/><stop offset="1" stop-color="#CED6E2" stop-opacity="0"/></linearGradient>' +
        '<linearGradient id="r2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CED6E2" stop-opacity=".26"/><stop offset="1" stop-color="#CED6E2" stop-opacity=".02"/></linearGradient>' + TEXTURE + '</defs>' +
        '<rect width="180" height="180" fill="url(#sky)"/><circle cx="136" cy="50" r="40" fill="url(#halo)"/><circle cx="136" cy="50" r="13" fill="#CED6E2" opacity=".08"/>' +
        '<path d="' + ink.moonPath(.17, 136, 50, 13) + '" fill="#FBF3DF"/>' +
        '<circle cx="40" cy="96" r=".9" fill="#fff" opacity=".6"/><circle cx="96" cy="28" r=".8" fill="#fff" opacity=".5"/><circle cx="160" cy="104" r=".7" fill="#fff" opacity=".5"/><circle cx="104" cy="82" r="1" fill="#fff" opacity=".4"/>' +
        '<path d="' + far + 'L220 180L-40 180Z" fill="url(#r1)"/><path d="' + far + '" fill="none" stroke="#CED6E2" stroke-opacity=".3" stroke-width="1"/>' +
        '<path d="' + near + 'L220 180L-40 180Z" fill="url(#r2)"/><path d="' + near + '" fill="none" stroke="#CED6E2" stroke-opacity=".45" stroke-width="1.2"/>' +
        '<g transform="' + place + '" filter="url(#tx)"><path d="' + sealOutline(1.4) + '" fill="' + VERMILION + '"/>' +
        '<rect x="5" y="5" width="30" height="30" rx="1.6" fill="none" stroke="' + SEAL_CUT + '" stroke-width="1" opacity=".75"/>' + glyphPath(22) + '</g></svg>';
    }

    var q = new URLSearchParams(location.search), kind = q.get('kind'), px = Number(q.get('px'));
    if (!(px > 0) || ['favicon', 'scene', 'maskable'].indexOf(kind) < 0) { document.title = 'error: unknown icon ' + kind + ' at ' + px + ' px'; return; }
    var img = new Image();
    img.onload = function () {
      var canvas = document.createElement('canvas');
      canvas.width = px; canvas.height = px;
      canvas.getContext('2d').drawImage(img, 0, 0, px, px);
      document.getElementById('png').textContent = canvas.toDataURL('image/png');
      document.title = 'ok';
    };
    img.onerror = function () { document.title = 'error: the icon drawing did not load'; };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(kind === 'favicon' ? faviconSvg(px) : sceneSvg(px, kind === 'maskable'));
  })();
  </script>
</body>
</html>
```

- [ ] **Step 5: Write `scripts/build-icons.sh` and render the set**

```bash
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
```

Run it:

```bash
chmod +x scripts/build-icons.sh
bash scripts/build-icons.sh
magick identify assets/icons/*.png assets/icons/favicon.ico | awk '{print $1, $3}'
```

Expected:
- Seven `→ assets/icons/…` lines and `done.`
- `identify` reports 16x16, 32x32, 48x48, 180x180, 192x192, 512x512 and 512x512, and an ICO with 16x16 and 32x32.

- [ ] **Step 6: Write `manifest.webmanifest` and link the icons from every page**

```json
{
  "name": "Pilgrim on the Path",
  "short_name": "On the Path",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#12161D",
  "theme_color": "#12161D",
  "icons": [
    { "src": "/assets/icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/assets/icons/icon-512.png", "sizes": "512x512", "type": "image/png" },
    { "src": "/assets/icons/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ]
}
```

```bash
python3 - <<'PY'
p = 'templates/partials/head-assets.html'
s = open(p).read()
old = '  <link rel="icon" href="/assets/pilgrim-logo.png" type="image/png">\n  <link rel="apple-touch-icon" href="/assets/pilgrim-logo.png">\n'
assert s.count(old) == 1
s = s.replace(old,
  '  <link rel="icon" href="/favicon.ico" sizes="any">\n'
  '  <link rel="icon" href="/assets/icons/favicon-32.png" type="image/png" sizes="32x32">\n'
  '  <link rel="icon" href="/assets/icons/favicon-16.png" type="image/png" sizes="16x16">\n'
  '  <link rel="icon" href="/assets/icons/favicon-48.png" type="image/png" sizes="48x48">\n'
  '  <link rel="apple-touch-icon" href="/assets/icons/apple-touch-icon.png">\n'
  '  <link rel="manifest" href="/manifest.webmanifest">\n')
open(p, 'w').write(s)
PY
```

- [ ] **Step 7: Run the tests**

Run: `node --test`
Expected: PASS, including `scripts/site-files.test.mjs` (6 tests).

- [ ] **Step 8: Look at the icons**

Read `assets/icons/favicon-32.png`, `assets/icons/apple-touch-icon.png` and `assets/icons/icon-maskable-512.png`. Compare them with option A in part 一 of the identity mockup:
- **The favicon** is a vermilion seal with the cream 聴 filling it, transparent around the seal's rough edge.
- **The touch icon** shows the framed, textured hanko at the top left over night ridges, under a crescent moon.
- **The maskable icon** has the hanko centered, well inside the middle 80%.

Then rebuild and check that the site serves them:

```bash
node scripts/build.mjs
curl -s -o /dev/null -w '%{http_code} %{content_type}\n' http://localhost:8000/favicon.ico
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:8000/manifest.webmanifest
```

Expected: `200 image/vnd.microsoft.icon` (or `image/x-icon`), then `200`.

- [ ] **Step 9: Commit**

```bash
git add scripts/lib/headless.sh scripts/render-icon.html scripts/build-icons.sh manifest.webmanifest assets/icons templates/partials/head-assets.html scripts/site-files.test.mjs
git commit -m "feat(episode-pages): the 聴 hanko icon set and the web app manifest"
```

---

### Task 8: Link cards (`scripts/render-og.html`, `scripts/build-og.sh`)

**Files:**
- Create: `scripts/render-og.html`, `scripts/build-og.sh`

**Interfaces:**
- Consumes: `scripts/lib/headless.sh` (Task 7), `ink.rangesHtml/moonSvg/hankoSvg/filtersSvg/seeded/guideColor/escapeHtml`, `PilgrimSeal.generate`, `astro`, `captions`, `weather` and `/episodes/episodes.json`.
- Produces: `bash scripts/build-og.sh` writes `_site/og/site.png` and `_site/og/ep-N.png` for every episode, each exactly 1200×630 (it sets `OG_OUT` to write elsewhere). The heads from Task 3 already point at these paths.

- [ ] **Step 1: The check that fails first**

```bash
bash scripts/build-og.sh
```

Expected: FAIL with `No such file or directory`.

- [ ] **Step 2: Write `scripts/render-og.html`**

This draws the mockup's two cards (part 二 of `identity.html`) with the site's own scene code:

```html
<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
  <meta charset="UTF-8">
  <title>rendering</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,300;1,400&family=Lato:wght@400&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/css/tokens.css">
  <link rel="stylesheet" href="/css/scene.css">
  <style>
    html, body { margin: 0; background: #12161D; }
    .og { position: relative; width: 1200px; height: 630px; overflow: hidden; color: var(--ink); font-family: var(--serif);
      background: radial-gradient(ellipse 80% 70% at 78% 18%, #1B2230, #12161D 60%); }
    .og > * { position: absolute; }
    .og .layer { inset: 0; }
    .og .layer svg, .og .range svg { position: absolute; left: 0; top: 0; }
    .og .range { position: absolute; inset: 0; }
    .og .ui { font-family: var(--ui); }
    .og .og-title { white-space: nowrap; }
  </style>
</head>
<body>
  <div class="og" id="og"></div>
  <script src="/js/seal.js"></script>
  <script src="/js/astro.js"></script>
  <script src="/js/captions.js"></script>
  <script src="/js/weather.js"></script>
  <script src="/js/glyph.js"></script>
  <script src="/js/ink.js"></script>
  <script>
  // One link card for scripts/build-og.sh: ?card=site, or ?card=ep&n=N, always in the night palette.
  (function () {
    'use strict';
    var P = window.Pilgrim, ink = P.ink, astro = P.astro, captions = P.captions, weather = P.weather, Seal = window.PilgrimSeal;
    var esc = ink.escapeHtml, W = 1200, H = 630;
    var SITE_RIDGES = [
      { id: 'far', base: .72, amp: .34, bumps: 3, lift: .55, alpha: .16, blur: 'soft-1', wash: 30, edge: .3, edgeW: 1.2, folds: 1, foldGap: .06 },
      { id: 'mid', base: .84, amp: .24, bumps: 4, lift: .5, alpha: .26, blur: 'soft-2', wash: 24, edge: .55, edgeW: 1.4, folds: 1, foldGap: .05 },
      { id: 'near', base: .96, amp: .15, bumps: 5, lift: .3, alpha: .4, wash: 20, edge: .8, edgeW: 1.6, foldGap: 0, trees: 22 }
    ];
    // Seeded room-N like the walk's Listening Room, so the card shows that walk's own ridges.
    var EP_RIDGES = [
      { id: 'far', base: .78, amp: .28, bumps: 3, lift: .5, alpha: .15, blur: 'soft-1', wash: 30, edge: .3, edgeW: 1.2, folds: 1, foldGap: .05 },
      { id: 'mid', base: .88, amp: .2, bumps: 4, lift: .4, alpha: .24, blur: 'soft-2', wash: 24, edge: .55, edgeW: 1.4, folds: 1, foldGap: .045 },
      { id: 'near', base: .98, amp: .12, bumps: 5, lift: .3, alpha: .38, wash: 20, edge: .8, edgeW: 1.6, foldGap: 0, trees: 20 }
    ];

    function stars(seed, n, yMax) {
      var r = ink.seeded(seed), out = '<svg width="' + W + '" height="' + H + '">';
      for (var i = 0; i < n; i++) {
        var rad = .5 + r() * r() * 1.8, x = r() * W, y = r() * H * yMax, warm = r() < .12, opacity = .25 + r() * .55;
        out += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + rad.toFixed(2) + '" fill="' + (warm ? '#FFE8DC' : '#E8EAF4') + '" opacity="' + opacity.toFixed(2) + '"/>';
      }
      return out + '</svg>';
    }
    function moon(id, phase, size) { return '<svg viewBox="0 0 120 120" width="' + size + '" height="' + size + '">' + ink.moonSvg(id, phase) + '</svg>'; }
    function sprinkle(season, seed, n) {
      var r = ink.seeded(seed), leaf = ['#B8653F', '#C98A3E', '#9E5A3A', '#D1A05A'], out = '<svg width="' + W + '" height="' + H + '">';
      for (var i = 0; i < n; i++) {
        var x = r() * W, y = H * (.08 + r() * .8), rot = (r() * 360).toFixed(0), at = x.toFixed(1) + ' ' + y.toFixed(1);
        if (season === 'autumn') out += '<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="5" ry="2.4" fill="' + leaf[i % 4] + '" opacity=".6" transform="rotate(' + rot + ' ' + at + ')"/>';
        else if (season === 'spring') out += '<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="4.2" ry="2.3" fill="#E8B0BC" opacity=".62" transform="rotate(' + rot + ' ' + at + ')"/>';
        else if (season === 'winter') out += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (1.4 + r() * 2.2).toFixed(1) + '" fill="#F6F6FC" opacity="' + (.35 + r() * .4).toFixed(2) + '"/>';
        else {
          var fy = (H * (.5 + r() * .45)).toFixed(1);
          out += '<circle cx="' + x.toFixed(1) + '" cy="' + fy + '" r="7" fill="#D6EC78" opacity=".14"/><circle cx="' + x.toFixed(1) + '" cy="' + fy + '" r="1.7" fill="#E4F4A0" opacity=".9"/>';
        }
      }
      return out + '</svg>';
    }
    function hanko(size, seed) { return '<span class="hanko" style="width:' + size + 'px;height:' + size + 'px">' + ink.hankoSvg(seed) + '</span>'; }

    function siteCard(episodes) {
      var list = episodes.slice().sort(function (a, b) { return a.number - b.number; }), newest = list[list.length - 1], r = ink.seeded('og-constellation');
      var pts = list.map(function (ep, i) {
        var u = list.length > 1 ? i / (list.length - 1) : 1;
        return { x: 735 + u * 225 + (r() - .5) * 30, y: 372 - Math.pow(u, 1.15) * 190 + (r() - .5) * 22, ep: ep };
      });
      var path = '<path d="M' + pts.map(function (p) { return p.x.toFixed(1) + ' ' + p.y.toFixed(1); }).join('L') + '" fill="none" stroke="#E8EAF4" stroke-opacity=".22" stroke-width="1" stroke-dasharray="2 6"/>';
      var dots = pts.map(function (p, i) {
        var color = ink.guideColor(p.ep.guide, 'dark'), last = i === pts.length - 1, rad = last ? 5 : 3.2, at = 'cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '"';
        return '<circle ' + at + ' r="' + rad * 4 + '" fill="' + color + '" opacity="' + (last ? .28 : .14) + '"/><circle ' + at + ' r="' + rad + '" fill="' + color + '"/>';
      }).join('');
      return '<div class="layer">' + stars('og-site', 170, .62) + '</div>' +
        '<div style="left:935px;top:75px">' + moon('og-site', astro.moonPhase(astro.parseDate(newest.date)), 150) + '</div>' +
        '<div class="layer"><svg width="' + W + '" height="' + H + '">' + path + dots + '</svg></div>' +
        '<div class="layer">' + ink.rangesHtml('og-site', W, H, SITE_RIDGES).html + '</div>' +
        '<div style="left:86px;top:84px">' + hanko(88, 'og-site') + '</div>' +
        '<div style="left:84px;top:212px;font-size:82px;font-weight:300;line-height:1">Pilgrim on the Path</div>' +
        '<div style="left:88px;top:314px;font-size:40px;font-style:italic;color:rgba(238,233,223,.74)">Real voices from the path.</div>' +
        '<div class="ui" style="left:90px;top:392px;font-size:17px;letter-spacing:.2em;text-transform:uppercase;color:#B8976E">A podcast of walks · ' + captions.numberWord(list.length) + ' so far</div>';
    }

    function epCard(ep) {
      var phase = astro.moonPhase(astro.parseDate(ep.date)), season = weather.walkSeason(ep), color = ink.guideColor(ep.guide, 'dark');
      return '<div class="layer">' + stars('og-ep-' + ep.number, 120, .55) + '</div>' +
        '<div class="ui" style="right:64px;top:56px;display:flex;flex-direction:column;align-items:center;gap:2px;font-size:15px;letter-spacing:.1em;color:rgba(238,233,223,.5)">' +
        moon('og-ep', phase, 128) + '<span>the moon that day · ' + astro.phaseName(phase) + '</span></div>' +
        '<div class="layer">' + ink.rangesHtml('room-' + ep.number, W, H, EP_RIDGES).html + '</div>' +
        '<div class="layer">' + sprinkle(season, 'og-season-' + ep.number, season === 'winter' ? 40 : 14) + '</div>' +
        '<div style="left:86px;top:64px;display:flex;align-items:center;gap:18px">' + hanko(44, 'og-brand') + '<span style="font-size:27px">Pilgrim on the Path</span></div>' +
        '<div style="left:70px;top:178px;width:300px;height:300px;border-radius:50%;background:radial-gradient(circle,rgba(18,22,29,.97) 60%,rgba(18,22,29,0) 71%)"></div>' +
        '<div style="left:84px;top:192px;width:272px;height:272px">' + Seal.generate(ep, 272, color) + '</div>' +
        '<div class="ui" style="left:420px;top:214px;font-size:19px;letter-spacing:.18em;text-transform:uppercase;color:#B8976E">Episode ' + ep.number + ' · <span style="color:' + color + '">' + esc(captions.guideName(ep.guide)) + '</span></div>' +
        '<div class="og-title" style="left:414px;top:252px;font-size:86px;font-style:italic;font-weight:300;line-height:1.02">' + esc(ep.title) + '</div>' +
        '<div class="ui" style="left:420px;top:372px;font-size:21px;letter-spacing:.03em;color:rgba(238,233,223,.7)">' + esc([captions.placeLabel(ep.location || ''), captions.longDate(ep.date)].filter(Boolean).join(' · ')) + '</div>' +
        '<div class="ui" style="left:420px;top:406px;font-size:21px;letter-spacing:.03em;color:rgba(238,233,223,.5)">' + esc([captions.runtime(ep.duration), weather.weatherLabel(ep.weather || '')].filter(Boolean).join(' · ')) + '</div>';
    }
    // A long title shrinks until it fits beside the seal, rather than wrapping into the lines under it.
    function fitTitle() {
      var title = document.querySelector('.og-title');
      for (var size = 86; title && size > 40 && title.scrollWidth > 720; size -= 2) title.style.fontSize = size + 'px';
    }

    var q = new URLSearchParams(location.search);
    document.body.insertAdjacentHTML('afterbegin', ink.filtersSvg());
    Promise.all([
      fetch('/episodes/episodes.json').then(function (res) { if (!res.ok) throw new Error('episodes.json returned ' + res.status); return res.json(); }),
      document.fonts.load('italic 300 80px "Cormorant Garamond"'), document.fonts.load('300 80px "Cormorant Garamond"'), document.fonts.load('17px "Lato"')
    ]).then(function (loaded) {
      if (!document.fonts.check('italic 300 80px "Cormorant Garamond"') || !document.fonts.check('17px "Lato"')) throw new Error('fonts did not load');
      var og = document.getElementById('og'), episodes = loaded[0];
      if (q.get('card') === 'site') og.innerHTML = siteCard(episodes);
      else {
        var ep = episodes.filter(function (e) { return e.number === Number(q.get('n')); })[0];
        if (!ep) throw new Error('no episode ' + q.get('n'));
        og.innerHTML = epCard(ep);
        fitTitle();
      }
      document.title = 'ok';
    }).catch(function (err) { document.title = 'error: ' + (err && err.message ? err.message : err); });
  })();
  </script>
</body>
</html>
```

- [ ] **Step 3: Write `scripts/build-og.sh`**

```bash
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
```

- [ ] **Step 4: Render and check the cards**

```bash
chmod +x scripts/build-og.sh
node scripts/build.mjs && bash scripts/build-og.sh
ls _site/og | wc -l
magick identify -format '%w×%h\n' _site/og/*.png | sort -u
```

Expected:
- One `→` line per card, then `done.`
- 15 files (the site card plus one per episode).
- Every card is `1200×630`.

- [ ] **Step 5: Look at the cards**

Read `_site/og/site.png`, `_site/og/ep-14.png` and `_site/og/ep-11.png`. Compare them with part 二 of the identity mockup:
- **The podcast card:**
  - the hanko, *Pilgrim on the Path* and *Real voices from the path.*
  - "A PODCAST OF WALKS · FOURTEEN SO FAR"
  - fourteen guide-colored stars climbing toward the newest walk's moon, over night ridges
- **The episode cards:**
  - the small hanko with *Pilgrim on the Path*
  - the seal on its dark disc, *EPISODE 14 · DRIFT*, and the title on one line
  - place and long date, then runtime and weather
  - the moon with its phase, the season's leaves or fireflies, and the walk's ridges

- [ ] **Step 6: Commit**

```bash
git add scripts/render-og.html scripts/build-og.sh
git commit -m "feat(episode-pages): link cards for the podcast and every walk"
```

---
### Task 9: The deploy workflow and the README

**Files:**
- Create: `.github/workflows/pages.yml`
- Modify: `scripts/tooling.test.js` (rewritten for the workflow), `README.md`
- Delete: `scripts/shoot.sh`. Its frame page needs a server rooted at the repository, but the preview now serves `_site/`. `scripts/probe.mjs --shot` covers every size, including phones.

**Interfaces:**
- Consumes: `node --test`, `node scripts/build.mjs` (Task 5) and `bash scripts/build-og.sh` (Task 8).
- Produces: a workflow named "Deploy the site":
  - **Pushes to `main` and manual runs** test, build, render the cards, upload `_site/` as the Pages artifact, and deploy it.
  - **Pull requests into `main`** run everything except the deploy, so a PR proves the Ubuntu runner can build and draw the cards.

**Ruling:** the spec says to set up Node 20. Node 20 reached end of life in April 2026, so the workflow uses Node 22, as the landing does. The code still uses only APIs available in Node 20, so Node 20 or later keeps working locally.

- [ ] **Step 1: Write the failing test**

Replace `scripts/tooling.test.js` with:

```js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const workflow = fs.readFileSync(path.join(root, '.github', 'workflows', 'pages.yml'), 'utf8');

test('the deploy tests, builds the site and its cards, then publishes _site, in that order', () => {
  const steps = ['node --test', 'node scripts/build.mjs', 'bash scripts/build-og.sh', 'actions/upload-pages-artifact@v4', 'actions/deploy-pages@v4'];
  const at = steps.map(step => workflow.indexOf(step));
  assert.ok(at.every(i => i >= 0), JSON.stringify(at));
  assert.deepEqual(at.slice().sort((a, b) => a - b), at);
});

test('the deploy runs on pushes to main and on demand, and pull requests only build', () => {
  assert.match(workflow, /push:\s*\n\s*branches: \[main\]/);
  assert.match(workflow, /workflow_dispatch:/);
  assert.match(workflow, /if: github\.event_name != 'pull_request'/);
});

test('the deploy may publish to Pages', () => {
  assert.match(workflow, /pages: write/);
  assert.match(workflow, /id-token: write/);
});

test('the runner is checked for Chrome and ImageMagick before the cards render', () => {
  assert.ok(workflow.indexOf('command -v google-chrome') > -1 && workflow.indexOf('command -v google-chrome') < workflow.indexOf('bash scripts/build-og.sh'));
  assert.ok(workflow.includes('command -v magick'));
});

test('the built site is never committed', () => {
  assert.match(fs.readFileSync(path.join(root, '.gitignore'), 'utf8'), /^_site\/$/m);
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `node --test scripts/tooling.test.js`
Expected: FAIL with `ENOENT … .github/workflows/pages.yml`.

- [ ] **Step 3: Write `.github/workflows/pages.yml`**

```yaml
name: Deploy the site

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages-${{ github.ref }}
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - name: Run the tests
        run: node --test
      - name: Check for Chrome and ImageMagick
        run: |
          command -v google-chrome || { echo "error: Chrome is not on the runner" >&2; exit 1; }
          command -v magick || command -v convert || { echo "error: ImageMagick is not on the runner" >&2; exit 1; }
      - name: Build the site
        run: node scripts/build.mjs
      - name: Render the link cards
        run: bash scripts/build-og.sh
      - uses: actions/upload-pages-artifact@v4
        with:
          path: _site

  deploy:
    if: github.event_name != 'pull_request'
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

- [ ] **Step 4: Retire `shoot.sh` and update the README**

```bash
git rm -q scripts/shoot.sh
python3 - <<'PY'
p = 'README.md'
s = open(p).read()
for old, new in [
    ("- Screenshots: `scripts/shoot.sh NAME [PAGE] [WIDTH] [HEIGHT] [THEME]` writes `.shots/NAME.png`\n", ""),
    ("- Preview: `node scripts/build.mjs && python3 -m http.server 8000 -d _site`, then open http://localhost:8000/ (build again after each change)\n",
     "- Preview: `node scripts/build.mjs && python3 -m http.server 8000 -d _site`, then open http://localhost:8000/ (build again after each change)\n"
     "- Link cards: `bash scripts/build-og.sh` renders `_site/og/` after a build (needs Chrome and ImageMagick)\n"
     "- Icons: `bash scripts/build-icons.sh` re-renders `assets/icons/`, only needed when the hanko changes\n"),
    ("Design: `docs/superpowers/specs/2026-12-16-night-road-redesign-design.md`.",
     "Every push to `main` runs `.github/workflows/pages.yml`: the tests, the build and the link cards, then GitHub Pages publishes `_site/`. A failed run leaves the previous site live.\n\n"
     "Design: `docs/superpowers/specs/2026-12-16-night-road-redesign-design.md`."),
]:
    assert s.count(old) == 1, old
    s = s.replace(old, new)
open(p, 'w').write(s)
PY
grep -rn "shoot.sh" --include=*.md --include=*.js --include=*.mjs --include=*.sh . | grep -v "^./docs/" || echo "nothing else refers to shoot.sh"
```

Expected: `nothing else refers to shoot.sh`. The phase 1 and 2 plans under `docs/` mention it as history.

- [ ] **Step 5: Run the tests**

Run: `node --test`
Expected: PASS, including the five workflow tests.

- [ ] **Step 6: Commit**

```bash
git add .github/workflows/pages.yml scripts/tooling.test.js README.md
git commit -m "build(episode-pages): deploy from GitHub Actions: test, build, cards, publish

Pull requests run everything but the deploy, so a PR proves the runner
can build the site and draw its cards. shoot.sh retires: the preview
now serves _site/, and probe.mjs --shot covers every size."
```

---

### Task 10: Full verification, and the release checklist

**Files:** none changed, unless a check finds something to fix.

- [ ] **Step 1: Run every test**

Run: `node --test`
Expected: all pass.

- [ ] **Step 2: Build the site and its cards from clean**

```bash
node scripts/build.mjs && bash scripts/build-og.sh
ls _site _site/og | head -40
```

Expected:
- `_site/` has `index.html`, `404.html`, `sitemap.xml`, `llms.txt`, `favicon.ico`, `manifest.webmanifest`, `CNAME`, `robots.txt`, `feed.xml`, `artwork.png`, and the `css/`, `js/`, `assets/`, `episodes/`, `ep/` and `og/` folders.
- `og/` holds `site.png` and `ep-1.png` through `ep-14.png`.

- [ ] **Step 3: Check every built page's head**

```bash
cat > .shots/check-heads.mjs <<'CHECK'
import { existsSync, readdirSync, readFileSync } from 'node:fs';
const pages = ['index.html', ...readdirSync('_site/ep').map(d => 'ep/' + d + '/index.html')];
const problems = [];
for (const page of pages) {
  const html = readFileSync('_site/' + page, 'utf8');
  try { JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]); } catch (err) { problems.push(page + ': JSON-LD ' + err.message); }
  const card = (html.match(/property="og:image" content="https:\/\/podcast\.pilgrimapp\.org(\/og\/[^"]+)"/) || [])[1];
  if (!card || !existsSync('_site' + card)) problems.push(page + ': its card ' + card + ' was not rendered');
  if (!/<link rel="canonical" href="https:\/\/podcast\.pilgrimapp\.org\//.test(html)) problems.push(page + ': no canonical');
  const description = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
  if (!description || description.length > 160) problems.push(page + ': description is ' + description.length + ' characters');
}
console.log(pages.length + ' pages:', problems.length ? problems : 'every head is complete');
CHECK
node .shots/check-heads.mjs
```

Expected: `15 pages: every head is complete`.

- [ ] **Step 4: The Listening Room and episode pages, end to end**

With `python3 -m http.server 8000 -d _site` running:

```bash
node scripts/check-room.mjs
```

Expected: `47/47 room checks passed`.

- [ ] **Step 5: Without JavaScript**

```bash
curl -s http://localhost:8000/ | grep -o 'class="station[ "]' | wc -l
curl -s http://localhost:8000/ | grep -o '<h2 class="st-title"><a href="/ep/[^"]*"' | wc -l
curl -s http://localhost:8000/ep/9-the-inner-compass/ | grep -o 'class="turn' | wc -l
```

Expected:
- 15 stations (14 walks plus the next walk).
- 14 titles linking to their pages.
- Episode 9's page prints every turn of its transcript, a count in the hundreds.

- [ ] **Step 6: Layout shift on the home page**

The road arrives pre-rendered and is then redrawn by the script, and that redraw must not move the page:

```bash
cat > .shots/cls.js <<'PROBE'
let shift = 0;
new PerformanceObserver(list => list.getEntries().forEach(e => { if (!e.hadRecentInput) shift += e.value; })).observe({ type: 'layout-shift', buffered: true });
await new Promise(r => setTimeout(r, 4000));
return { cls: +shift.toFixed(3) };
PROBE
node scripts/probe.mjs http://localhost:8000/ .shots/cls.js 390 844 --theme=dark --settle=500
node scripts/probe.mjs http://localhost:8000/ep/11-stories-we-tell/ .shots/cls.js 390 844 --theme=dark --settle=500
```

Expected: `cls` under 0.1 on both.

- [ ] **Step 7: Lighthouse**

If the Chrome DevTools MCP is available, run its `lighthouse_audit` in mobile mode on `http://localhost:8000/` and on `http://localhost:8000/ep/11-stories-we-tell/`, and record LCP, CLS and the longest task. Target: LCP under 2.5 s, CLS under 0.1, and no long task over 50 ms from the frame loop after load. If the MCP isn't available, add "Lighthouse on the deployed preview" to the hands-on list in the ledger.

- [ ] **Step 8: Hands-on list for the release**

These need a real device or the live site. Add them to the ledger:
- **Link cards:** each previews in a social-card validator (for example the opengraph.xyz or Bluesky preview).
- **Structured data:** Google's Rich Results Test accepts an episode page's `PodcastEpisode` data.
- **iPhone:** a home-screen install shows the 聴 icon, the browser tab shows the favicon, and an episode page plays from a time button with the lock screen controls.
- **The live 404:** a missing path on `podcast.pilgrimapp.org` shows the night 404 page.

- [ ] **Step 9: The release checklist (only with the user's go-ahead)**

The repository's Pages source is still "deploy from the `main` branch" (`build_type: legacy`). Once this branch merges, `main` has no root `index.html`, so a legacy build would publish a site with no home page. The order matters:

1. Push the branch and open the pull request. The workflow's pull-request run proves the Ubuntu runner can test, build and render every card.
2. With the user's go-ahead, switch the source to GitHub Actions and merge right after. The site stays as last deployed until the workflow publishes it:

   ```bash
   gh api -X PUT repos/walktalkmeditate/pilgrim-podcast/pages -f build_type=workflow
   gh pr merge <number> --merge
   ```

3. Watch the run (`gh run watch`). Then check the live site:
   - the home page, an episode page, `/og/site.png`, `/sitemap.xml`, `/llms.txt`, `/favicon.ico` and `/manifest.webmanifest`
   - a missing path, which should show the 404 page
4. **To roll back,** revert the merge commit and switch the source back to the branch (`gh api -X PUT …/pages -f build_type=legacy -f 'source[branch]=main' -f 'source[path]=/'`) together, never one without the other.
5. **Follow-ups for dhyama,** in its own repository:
   - purge the Cloudflare cache after the Pages deploy finishes, not right after the push
   - point `feed.xml` item links at the episode pages
   - write `recordingStarts`, which turns on the torii gates
