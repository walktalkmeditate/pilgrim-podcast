# The Listening Room (Phase 2) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the Listening Room: full-screen playback where the walk is the player, with a two-voice read-along, the walk date's sky, a gift at the end, keep walking, a dock and the lock screen. It plugs into every `pilgrim:listen` from phase 1.

**Architecture:** Same pattern as phase 1: plain browser scripts on `window.Pilgrim`, with pure modules that also export through `module.exports` for `node --test`.
- A `speech` module turns a transcript into a timeline and answers "who is speaking, what line, how loud".
- A `player` module wraps one `<audio>` element and owns analytics and resume. It is tested in Node against a fake audio element.
- The room is a core (`room.js`: open/close, history, focus, keyboard, transport) plus feature files that register hooks, mirroring the hero: sky, read-along, walk band, corona, ending.
- The dock and the lock screen are separate modules that listen to the player.

**Tech Stack:** HTML, CSS, ES5-style JavaScript (browser globals plus CommonJS exports), Node 20+ built-in test runner, headless Chrome driven over the DevTools protocol for real-time checks (`scripts/probe.mjs`, Task 1).

**Spec:** `docs/superpowers/specs/2026-12-16-night-road-redesign-design.md` (section "The Listening Room", plus "Contracts", "Error handling" and "Accessibility, motion and performance"). Visual reference: the room in `docs/superpowers/specs/2026-12-16-night-road-redesign/night-road.html` (the "mockup"). Phase 1 plan, for the patterns in use: `docs/superpowers/plans/2026-12-16-night-road-phase-1.md`.

## Global Constraints

- No npm dependencies, no bundler, no framework. Pure modules end with `if (typeof module !== 'undefined' && module.exports) module.exports = api; else (root.Pilgrim = root.Pilgrim || {}).<name> = api;`. Browser-only feature files register with `Pilgrim.room.register(feature)`.
- Tests: `node --test` from the repo root, files next to their sources as `js/<name>.test.js`. The whole suite stays green after every task.
- **Playback.** One `<audio>` element plays the CDN m4a directly (`ep.audioUrl`). It is never routed through Web Audio (lock-screen playback on iOS depends on that), and nothing on the page sets `crossOrigin`.
- **Times.**
  - Word audio time = transcript time + transcript `audioOffset`.
  - The highlight runs 0.25 s behind the word timestamps (`LAG = 0.25`).
  - The walk band is linear in time: `u = t / ep.duration`.
- **Voices.** Pilgrim A is `var(--voice-a)`, Pilgrim B is `var(--voice-b)`. A solo walk uses `var(--voice-solo)` on day and the episode's guide color on night and star (Breeze lifted to `#7FA6BA`). Speakers are never named.
- **History.** Opening pushes `#listen-N`, and Back closes the room. Loading `#listen-N` or `#listen-N@seconds` opens the room paused at that time. Closing never navigates away from the site.
- **Keyboard and focus.** Escape closes. Space toggles play (except when a button has focus, which handles Space itself). ← seeks back 15 s and → forward 30 s. While the room is open, everything else on the page is `inert`. On close, focus returns to the control that opened the room.
- **Transport.** −15, play/pause, +30, speed cycling 1× → 1.25× → 1.5× → 0.75× → 1×. The seal also toggles play.
- **Resume.** `resume-ep-N` (whole seconds) is saved every 5 s of playback and on pause, and cleared when the audio ends. Opening a walk without a start time resumes from the saved time unless it is within 5 s of the end.
- **Torii gates** come only from an optional `ep.recordingStarts` (audio seconds). None of today's episodes have it, so none are drawn. Gate positions are never estimated.
- **Ending.** On `ended`, the whisper glyph falls. Tapping it plays the whisper (`whisper_played`, `whisper-received-N`), then `https://cdn.pilgrimapp.org/audio/bell/echo-chime.aac` at volume 0.38, then the keep-walking card appears.
- **Keep walking** opens the next newer walk with its gap caption drifting across the sky. At the newest walk the card says the next one hasn't been walked yet and offers *back to the path*.
- **Media Session.**
  - Metadata: title; artist "Pilgrim on the Path"; album "Episode N · Guide"; artwork `ep.artworkUrl`.
  - Actions: play, pause, seekbackward 15, seekforward 30, seekto, and nexttrack when a newer walk exists.
- **Analytics.** These names and props stay exactly as the journey page had them:
  - `episode_play`, `episode_pause`, `episode_resume`, `episode_ended` and `episode_play_failed` send `{ number, title, guide }`.
  - `episode_progress` sends the same plus `percent` (25, 50 or 75, once each per load).
  - `transcript_open` sends `{ number, title }` the first time a transcript loads in a session.
  - `whisper_played` sends `{ number, title, category }`.
- **Errors.**
  - Audio that fails shows "This walk couldn't load." with a *Try again* button.
  - A transcript that fails still plays; the read-along shows the status line, and the band has no speech segments.
- **Reduced motion.** No corona motion, sky particles, grass sway, seal spin, walker bob, falling leaf or sky drift. The read-along still highlights words, without transitions.
- **Phones (≤ 760 px):** `--base: 150px`, the moon hidden, the close button shows only its arrow, and a 170 px seal.
- Copy uses American English; code comments explain why, never what. Never put the user's name or email in requests or files.

## Review Focus

1. **No transcript, or a transcript that fails to load:** the room still plays, the read-along shows the status line ("on the path"), and the walk band is one plain stroke. Pinned in Tasks 2 and 6.
2. **Audio that can't play** (blocked autoplay on a deep link, a network error, a missing `audioUrl`): the play button stays usable, "This walk couldn't load." appears for real failures, and a deep link opens paused rather than erroring. Pinned in Tasks 3 and 4.
3. **Switching walks mid-play** (another station's *listen*, *keep walking*, the lock screen's next track): a transcript that arrives late for the previous walk must never replace the current walk's read-along. Pinned in Task 4.
4. **Back button and deep links:** closing a room opened from a `#listen-N` link must not leave the site, and Back after opening closes the room instead of leaving. Pinned in Task 4.
5. **A saved resume time at or near the end** (a walk listened to almost entirely): opening it starts from the beginning, not two seconds before the end. Pinned in Task 3.

## File Map

| File | Responsibility |
|---|---|
| `scripts/probe.mjs` | real-time headless Chrome probe over the DevTools protocol (dev tool, Task 1) |
| `js/slug.js` | adds `parseListenHash` |
| `js/speech.js` | transcript timeline, line grouping, who-is-speaking, speech envelope, band segments, recordings, status line |
| `js/player.js` | the one `<audio>`: load/play/pause/seek/skip/speed/retry, analytics, resume saving |
| `js/room.js` | room core: open/close, header, history, focus, keyboard, transport, error, feature registry, per-frame state |
| `js/room-sky.js` | walk date's sky: tint, weather, moon caption, ridges, stars, clouds, mist, particles, rain, grass |
| `js/room-words.js` | the read-along |
| `js/room-walk.js` | the walk band: path, walked stroke, walkers, gates, scrubbing |
| `js/room-corona.js` | the seal's corona, speaker ripples, seal spin |
| `js/room-ending.js` | the gift, the chime, keep walking |
| `js/dock.js` | the mini-player shown when the room is closed during playback |
| `js/lock-screen.js` | Media Session metadata, actions and position |
| `css/room.css` | room, dock, walkers, gates, ending, phones, reduced motion |
| `index.html`, `js/site.js`, `js/road.js` | markup, mounting, coordination |

## Working Notes

- Preview: `python3 -m http.server 8000` from the repo root.
- Real-time checks run `node scripts/probe.mjs URL PROBE.js [width] [height] [flags]`. The probe file is the body of an async function that runs in the page; its return value prints as JSON. Keep probe files in `.shots/` (ignored by git). Flags:
  - `--theme=dark`
  - `--date=2026-11-30T21:00:00` (fakes the clock)
  - `--reduced-motion`
  - `--scheme=dark`
  - `--block=*pattern*`
  - `--episodes=file.json` (serves that file as `episodes/episodes.json`)
  - `--init=file.js` (runs before the page's scripts)
  - `--tabs=N` (presses Tab N times)
  - `--settle=ms` (default 2500)
  - `--shot=path.png`
  - `--problems` (prints console errors)
- The CDN audio plays on localhost because a plain `<audio>` needs no CORS. Probes pass `--autoplay-policy=no-user-gesture-required`, so `play()` works without a tap.
- Headless `--virtual-time-budget` screenshots (`scripts/shoot.sh`) freeze CSS transitions and requestAnimationFrame. Use `probe.mjs` for anything that moves.

---

### Task 1: The real-time probe, kept out of analytics (`scripts/probe.mjs`)

**Files:**
- Create: `scripts/probe.mjs`
- Modify: `README.md` (one line), `index.html` (the umami tag), `scripts/shoot.sh` (one flag)

**Interfaces:**
- Produces: the `node scripts/probe.mjs` command described in Working Notes. Later tasks' verification steps use it.
- Local runs never reach analytics. The umami tag only tracks `podcast.pilgrimapp.org` (`data-domains`, umami v2), and both test tools block the analytics host. Probes that check analytics events define a stub with `--init` (Task 13).

- [ ] **Step 1: Write `scripts/probe.mjs`**

```js
// Drives a real-time headless Chrome over the DevTools protocol, because headless
// --virtual-time-budget screenshots freeze requestAnimationFrame and CSS transitions.
// Usage: node scripts/probe.mjs URL PROBE_FILE [width] [height] [flags]; see the README.
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [url, probeFile, width = '1280', height = '900', ...flags] = process.argv.slice(2);
if (!url || !probeFile) {
  console.error('usage: node scripts/probe.mjs URL PROBE_FILE [width] [height] [--theme=] [--date=] [--reduced-motion] [--scheme=] [--block=] [--episodes=] [--init=] [--tabs=] [--settle=] [--shot=] [--problems]');
  process.exit(2);
}
const flag = name => (flags.find(f => f.startsWith('--' + name + '=')) || '').split('=').slice(1).join('=');
const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const port = 9300 + Math.floor(Math.random() * 500);
const profile = mkdtempSync(join(tmpdir(), 'probe-'));
const proc = spawn(chrome, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, `--window-size=${width},${height}`, '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function json(path) {
  for (let i = 0; i < 60; i++) {
    try { return await (await fetch(`http://127.0.0.1:${port}${path}`)).json(); } catch { await sleep(100); }
  }
  throw new Error('Chrome did not open its debugging port ' + port);
}

const page = (await json('/json/list')).find(t => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r, { once: true }));
let id = 0;
const pending = new Map(), problems = [];
const episodesBody = flag('episodes') ? Buffer.from(readFileSync(flag('episodes'))).toString('base64') : null;
ws.addEventListener('message', e => {
  const msg = JSON.parse(e.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  if (msg.method === 'Runtime.exceptionThrown') problems.push('exception: ' + JSON.stringify(msg.params.exceptionDetails).slice(0, 400));
  if (msg.method === 'Runtime.consoleAPICalled' && /error|warning/.test(msg.params.type)) problems.push(msg.params.type + ': ' + msg.params.args.map(a => a.value || a.description || '').join(' ').slice(0, 400));
  if (msg.method === 'Fetch.requestPaused' && episodesBody) {
    ws.send(JSON.stringify({ id: ++id, method: 'Fetch.fulfillRequest', params: { requestId: msg.params.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }], body: episodesBody } }));
  }
});
const send = (method, params = {}) => new Promise(resolve => { const n = ++id; pending.set(n, resolve); ws.send(JSON.stringify({ id: n, method, params })); });

try {
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: +width, height: +height, deviceScaleFactor: 1, mobile: false });
  const media = [];
  if (flags.includes('--reduced-motion')) media.push({ name: 'prefers-reduced-motion', value: 'reduce' });
  if (flag('scheme')) media.push({ name: 'prefers-color-scheme', value: flag('scheme') });
  if (media.length) await send('Emulation.setEmulatedMedia', { features: media });
  const setup = [];
  if (flag('theme')) setup.push(`localStorage.setItem('theme', ${JSON.stringify(flag('theme'))});`);
  if (flag('date')) setup.push(`(() => { const Real = Date, offset = new Real(${JSON.stringify(flag('date'))}).getTime() - Real.now();
    class FakeDate extends Real { constructor(...a) { super(...(a.length ? a : [Real.now() + offset])); } static now() { return Real.now() + offset; } }
    window.Date = FakeDate; })();`);
  if (flag('init')) setup.push(readFileSync(flag('init'), 'utf8'));
  if (setup.length) await send('Page.addScriptToEvaluateOnNewDocument', { source: setup.join('\n') });
  await send('Network.setBlockedURLs', { urls: ['*analytics.walktalkmeditate.org*'].concat(flag('block') ? [flag('block')] : []) });
  if (episodesBody) await send('Fetch.enable', { patterns: [{ urlPattern: '*episodes/episodes.json*' }] });
  await send('Page.navigate', { url });
  await sleep(Number(flag('settle') || 2500));
  for (let i = 0; i < Number(flag('tabs') || 0); i++) {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    await sleep(60);
  }
  const body = readFileSync(probeFile, 'utf8');
  const result = await send('Runtime.evaluate', { expression: `(async () => { ${body} })()`, awaitPromise: true, returnByValue: true });
  if (result.result.exceptionDetails) console.log('EXCEPTION', JSON.stringify(result.result.exceptionDetails).slice(0, 800));
  else console.log(JSON.stringify(result.result.result.value, null, 1));
  if (flags.includes('--problems')) console.log('PROBLEMS', JSON.stringify(problems, null, 1));
  if (flag('shot')) {
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(flag('shot'), Buffer.from(shot.result.data, 'base64'));
  }
} finally {
  ws.close();
  proc.kill();
  rmSync(profile, { recursive: true, force: true });
}
```

- [ ] **Step 2: Smoke-test it**

With the preview server running:

```bash
mkdir -p .shots && printf 'return { stations: document.querySelectorAll(".station[data-episode]").length, theme: document.documentElement.dataset.theme };\n' > .shots/probe-smoke.js
node scripts/probe.mjs http://localhost:8000/ .shots/probe-smoke.js 1280 900 --theme=star --problems
```

Expected: `{ "stations": 14, "theme": "star" }` (or the current episode count) and `PROBLEMS []`.

- [ ] **Step 3: Keep local runs out of analytics**

In `index.html`, add `data-domains="podcast.pilgrimapp.org"` to the umami script tag:

```html
  <script defer src="https://analytics.walktalkmeditate.org/script.js" data-website-id="46fe819f-c491-4ef9-b020-cbe4d9cd0c32" data-domains="podcast.pilgrimapp.org"></script>
```

In `scripts/shoot.sh`, add `--host-resolver-rules="MAP analytics.walktalkmeditate.org ~NOTFOUND"` to the Chrome command line, after `--hide-scrollbars`.

- [ ] **Step 4: Document it in `README.md`**

After the `- Screenshots:` line add:

```markdown
- Real-time checks: `node scripts/probe.mjs URL PROBE.js [width] [height] [--theme=] [--date=] [--reduced-motion] [--scheme=] [--block=] [--episodes=] [--init=] [--tabs=] [--settle=] [--shot=] [--problems]` runs `PROBE.js` (an async function body) in the page and prints its result
```

- [ ] **Step 5: Commit**

```bash
git add scripts/probe.mjs scripts/shoot.sh README.md index.html
git commit -m "chore(night-road): real-time probe, and keep local test runs out of analytics"
```

---

### Task 2: The speech timeline (`speech.js`)

**Files:**
- Create: `js/speech.js`
- Test: `js/speech.test.js`

**Interfaces:**
- Consumes: nothing.
- Produces: `Pilgrim.speech`:
  - `LAG` = 0.25.
  - `timeline(doc) → { offset, duet, words: [{ spk, w, s, e }], lines: [[wordIndex]], lineOf: [lineIndex per word], lastEnd }`. Times are audio seconds. `spk` is `'A'`, `'B'` or `''`.
  - `speechAt(words, t) → { idx, speaking, since, spk, beyond }`.
  - `segmentAt(tl, t) → 'guide-intro' | 'walk' | 'guide-outro' | 'unknown'`.
  - `speechTarget(sp, segment, time) → [0, 1]`.
  - `bandSegments(duration, tl) → { introU, outroU }`; `uAt(t, duration)`; `timeAtU(u, duration)`.
  - `recordingAt(t, starts) → 1-based index | null`.
  - `statusText(ep, tl, t) → string`.
  - `tl` may be `null` (no transcript).

- [ ] **Step 1: Write the failing test**

```js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const speech = require('./speech.js');

const load = n => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'episodes', 'transcripts', 'ep' + n + '.json'), 'utf8'));
const doc = {
  audioOffset: 10, diarized: true, speakers: ['Pilgrim A', 'Pilgrim B'],
  turns: [
    { speaker: 'Pilgrim A', words: [{ w: ' Hello', s: 0, e: 0.5 }, { w: 'there.', s: 0.6, e: 1 }, { w: 'We', s: 1.2, e: 1.4 }, { w: 'walk', s: 1.5, e: 1.8 }, { w: 'now', s: 1.9, e: 2.1 }, { w: 'together.', s: 2.2, e: 2.6 }, { w: 'Yes.', s: 2.7, e: 3 }] },
    { speaker: 'Pilgrim B', words: [{ w: 'Indeed', s: 3.2, e: 3.6 }, { w: 'friend', s: 3.7, e: 4 }, { w: '', s: 4.1, e: 4.1 }] },
    { speaker: 'Pilgrim A', words: [{ w: 'Later', s: 30, e: 30.4 }] }
  ]
};
const tl = speech.timeline(doc);

test('timeline moves words into audio time and letters the speakers', () => {
  assert.equal(tl.offset, 10);
  assert.equal(tl.duet, true);
  assert.deepEqual(tl.words[0], { spk: 'A', w: 'Hello', s: 10, e: 10.5 });
  assert.equal(tl.words.length, 10);
  assert.equal(tl.words[7].spk, 'B');
  assert.equal(tl.lastEnd, 40.4);
});

test('lines break at a speaker change, a long pause, or a sentence end after five words', () => {
  assert.deepEqual(tl.lines, [[0, 1, 2, 3, 4, 5], [6], [7, 8], [9]]);
  assert.equal(tl.lineOf[7], 2);
});

test('solo transcripts have no speaker letters', () => {
  const solo = speech.timeline({ audioOffset: 5, diarized: false, speakers: [], turns: [{ speaker: null, words: [{ w: ' Hi', s: 0, e: 1 }] }] });
  assert.equal(solo.duet, false);
  assert.equal(solo.words[0].spk, '');
});

test('real transcripts load: a duet and a solo walk', () => {
  const duet = speech.timeline(load(11)), solo = speech.timeline(load(14));
  assert.equal(duet.duet, true);
  assert.equal(solo.duet, false);
  assert.ok(solo.lastEnd > solo.offset && solo.lastEnd < 3120);
  assert.ok(duet.words.every(w => w.spk === 'A' || w.spk === 'B'));
});

test('speechAt finds the word and whether it is still being spoken', () => {
  assert.equal(speech.speechAt(tl.words, 10.2).idx, 0);
  assert.equal(speech.speechAt(tl.words, 10.2).speaking, true);
  assert.equal(speech.speechAt(tl.words, 10.55).speaking, true);
  assert.equal(speech.speechAt(tl.words, 13.15).speaking, false);
  assert.ok(Math.abs(speech.speechAt(tl.words, 13.15).since - 0.15) < 1e-9);
  assert.deepEqual(speech.speechAt(tl.words, 9.5), { idx: -1, beyond: false, speaking: false, spk: 'A' });
  assert.equal(speech.speechAt(tl.words, 5).beyond, true);
  assert.equal(speech.speechAt(tl.words, 20).beyond, true);
  assert.equal(speech.speechAt([], 20).beyond, true);
});

test('segmentAt splits the guide from the walk', () => {
  assert.equal(speech.segmentAt(tl, 5), 'guide-intro');
  assert.equal(speech.segmentAt(tl, 20), 'walk');
  assert.equal(speech.segmentAt(tl, 42), 'guide-outro');
  assert.equal(speech.segmentAt(null, 20), 'unknown');
});

test('the speech envelope stays within [0, 1]', () => {
  const states = [{ idx: 3, speaking: true }, { idx: 3, speaking: false, since: 0.1 }, { idx: 3, speaking: false, since: 2 }, { idx: -1, beyond: true }];
  for (let time = 0; time < 60; time += 0.37) {
    for (const segment of ['guide-intro', 'walk', 'guide-outro', 'unknown']) {
      for (const sp of states) {
        const v = speech.speechTarget(sp, segment, time);
        assert.ok(v >= 0 && v <= 1, `${segment} ${JSON.stringify(sp)} ${time} → ${v}`);
      }
    }
  }
});

test('band position and audio time convert both ways', () => {
  assert.equal(speech.uAt(780, 3120), 0.25);
  assert.equal(speech.timeAtU(0.25, 3120), 780);
  assert.equal(speech.uAt(-5, 3120), 0);
  assert.equal(speech.timeAtU(2, 3120), 3120);
  const seg = speech.bandSegments(100, tl);
  assert.ok(Math.abs(seg.introU - 0.1) < 1e-9 && Math.abs(seg.outroU - 0.404) < 1e-9, JSON.stringify(seg));
  assert.deepEqual(speech.bandSegments(100, null), { introU: 0, outroU: 1 });
});

test('recordingAt counts the recordings that have begun', () => {
  assert.equal(speech.recordingAt(100, [60, 1200, 2400]), 1);
  assert.equal(speech.recordingAt(1300, [60, 1200, 2400]), 2);
  assert.equal(speech.recordingAt(30, [60, 1200]), 1);
  assert.equal(speech.recordingAt(100, undefined), null);
});

test('statusText names the part of the walk', () => {
  const ep = { duration: 100 };
  assert.equal(speech.statusText(ep, tl, 5), "the guide's welcome");
  assert.equal(speech.statusText(ep, tl, 42), "the guide's farewell");
  assert.equal(speech.statusText(ep, tl, 20), 'on the path with two pilgrims');
  assert.equal(speech.statusText({ duration: 100, recordingStarts: [10, 25] }, tl, 26), 'on the path · recording 2 of 2');
  assert.equal(speech.statusText(ep, null, 20), 'on the path');
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test js/speech.test.js`
Expected: FAIL with `Cannot find module './speech.js'`.

- [ ] **Step 3: Write `js/speech.js`**

`buildLines` and `speechAt` are the mockup's functions moved from `[spk, w, s, e]` arrays to objects. The envelope is the mockup's `updateRoom` amplitude targets, except that a long silence is now quiet. In the mockup that case was filler for words it didn't carry.

```js
(function (root) {
  'use strict';
  var LAG = 0.25;

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function speakerLetter(label) {
    var m = /Pilgrim ([A-Z])/.exec(label || '');
    return m ? m[1] : '';
  }
  function buildLines(words) {
    var lines = [], cur = [];
    words.forEach(function (w, i) {
      var prev = words[i - 1];
      if (cur.length && (prev.spk !== w.spk || cur.length >= 11 || (/[.?!]$/.test(prev.w) && cur.length >= 5) || w.s - prev.e > 2.2)) { lines.push(cur); cur = []; }
      cur.push(i);
    });
    if (cur.length) lines.push(cur);
    return lines;
  }
  function timeline(doc) {
    var offset = doc && typeof doc.audioOffset === 'number' ? doc.audioOffset : 0;
    var duet = !!(doc && doc.diarized && doc.speakers && doc.speakers.length > 1), words = [];
    ((doc && doc.turns) || []).forEach(function (turn) {
      var spk = duet ? speakerLetter(turn.speaker) : '';
      (turn.words || []).forEach(function (w) {
        var text = String(w.w || '').trim();
        if (text) words.push({ spk: spk, w: text, s: w.s + offset, e: w.e + offset });
      });
    });
    var lines = buildLines(words), lineOf = [];
    lines.forEach(function (line, li) { line.forEach(function (k) { lineOf[k] = li; }); });
    return { offset: offset, duet: duet, words: words, lines: lines, lineOf: lineOf, lastEnd: words.length ? words[words.length - 1].e : offset };
  }
  function speechAt(words, t) {
    var lo = 0, hi = words.length - 1, idx = -1;
    if (!words.length || t < words[0].s - 1.5 || t > words[words.length - 1].e + 2.5) return { idx: -1, beyond: true };
    while (lo <= hi) { var mid = (lo + hi) >> 1; if (words[mid].s <= t) { idx = mid; lo = mid + 1; } else hi = mid - 1; }
    if (idx < 0) return { idx: -1, beyond: false, speaking: false, spk: words[0].spk };
    var w = words[idx], next = words[idx + 1];
    if (next && next.s - w.e > 12 && t > w.e + 2.5) return { idx: -1, beyond: true };
    return { idx: idx, speaking: t <= w.e + 0.12, since: t - w.e, spk: w.spk, beyond: false };
  }
  function segmentAt(tl, t) {
    if (!tl || !tl.words.length) return 'unknown';
    if (t < tl.offset) return 'guide-intro';
    if (t > tl.lastEnd + 1) return 'guide-outro';
    return 'walk';
  }
  function speechTarget(sp, segment, time) {
    if (segment === 'guide-intro' || segment === 'guide-outro') return .32 + .14 * Math.sin(time * 5.1) * Math.sin(time * 1.7);
    if (segment === 'unknown') return .2 + .08 * Math.sin(time * 1.3);
    if (sp.beyond || sp.idx < 0) return .03;
    if (sp.speaking) return .55 + .4 * Math.abs(Math.sin(time * 9.5 + sp.idx));
    return sp.since < .3 ? .3 * (1 - sp.since / .3) : .03;
  }
  function uAt(t, duration) { return duration > 0 ? clamp(t / duration, 0, 1) : 0; }
  function timeAtU(u, duration) { return clamp(u, 0, 1) * duration; }
  function bandSegments(duration, tl) {
    if (!tl || !tl.words.length) return { introU: 0, outroU: 1 };
    return { introU: uAt(tl.offset, duration), outroU: uAt(tl.lastEnd, duration) };
  }
  function recordingAt(t, starts) {
    if (!starts || !starts.length) return null;
    var k = 0;
    starts.forEach(function (s) { if (t >= s) k++; });
    return Math.max(1, k);
  }
  function statusText(ep, tl, t) {
    var segment = segmentAt(tl, t);
    if (segment === 'guide-intro') return "the guide's welcome";
    if (segment === 'guide-outro') return "the guide's farewell";
    var starts = ep.recordingStarts;
    if (starts && starts.length > 1) return 'on the path · recording ' + recordingAt(t, starts) + ' of ' + starts.length;
    return tl && tl.duet ? 'on the path with two pilgrims' : 'on the path';
  }

  var api = { LAG: LAG, timeline: timeline, buildLines: buildLines, speechAt: speechAt, segmentAt: segmentAt, speechTarget: speechTarget,
    uAt: uAt, timeAtU: timeAtU, bandSegments: bandSegments, recordingAt: recordingAt, statusText: statusText };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else (root.Pilgrim = root.Pilgrim || {}).speech = api;
})(this);
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `node --test js/speech.test.js`
Expected: PASS, 10 tests. Then `node --test` (whole suite green).

- [ ] **Step 5: Commit**

```bash
git add js/speech.js js/speech.test.js
git commit -m "feat(listening-room): speech timeline, read-along lines and the speech envelope"
```

---

### Task 3: The player (`player.js`)

**Files:**
- Create: `js/player.js`
- Test: `js/player.test.js`

**Interfaces:**
- Consumes: `Pilgrim.resume.readResume/saveResume/clearResume`.
- Produces: `Pilgrim.player.createPlayer(audio, { track, storage? }) → player`, where `audio` is an `HTMLAudioElement` (or a test fake with the same events). The player has:
  - `on(fn)`. `fn` gets `{ type }`, where type is one of `'load'`, `'play'`, `'pause'`, `'time'`, `'ended'` or `'error'`.
  - `episode()`.
  - `load(ep, at?)`. A no-op for the same episode when `at` is null; otherwise it starts at `at`, or the saved resume unless that is within 5 s of the end, or 0.
  - `play() → Promise<boolean>`, `pause()`, `toggle()`, `seek(t)` (clamped to `[0, duration − 0.5]`), `skip(delta)`.
  - `cycleRate() → rate`, `rate()`, `time()`, `duration()`, `playing()`, `retry()`.
  - `RATES` = `[1, 1.25, 1.5, 0.75]`.

- [ ] **Step 1: Write the failing test**

```js
const test = require('node:test');
const assert = require('node:assert/strict');
const { createPlayer, RATES } = require('./player.js');

class FakeAudio extends EventTarget {
  constructor() { super(); this.src = ''; this.currentTime = 0; this.paused = true; this.ended = false; this.playbackRate = 1; this.rejectPlay = false; }
  play() {
    if (this.rejectPlay) return Promise.reject(new Error('blocked'));
    this.paused = false; this.ended = false; this.dispatchEvent(new Event('play'));
    return Promise.resolve();
  }
  pause() { if (this.paused) return; this.paused = true; this.dispatchEvent(new Event('pause')); }
  tick(t) { this.currentTime = t; this.dispatchEvent(new Event('timeupdate')); }
  finish() { this.paused = true; this.ended = true; this.dispatchEvent(new Event('pause')); this.dispatchEvent(new Event('ended')); }
}
function memoryStorage() {
  const m = new Map();
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), map: m };
}
const ep = { number: 14, title: 'Warmth Of Analog', guide: 'drift', duration: 3120, audioUrl: 'https://cdn.example/ep14.m4a' };
function setup() {
  const audio = new FakeAudio(), storage = memoryStorage(), events = [], seen = [];
  const player = createPlayer(audio, { track: (name, props) => events.push([name, props]), storage });
  player.on(e => seen.push(e.type));
  return { audio, storage, events, seen, player };
}

test('load starts at the given time, else the saved resume, else zero', () => {
  const a = setup();
  a.player.load(ep, 90);
  assert.equal(a.audio.src, ep.audioUrl);
  assert.equal(a.audio.currentTime, 90);
  const b = setup();
  b.storage.setItem('resume-ep-14', '1366');
  b.player.load(ep);
  assert.equal(b.audio.currentTime, 1366);
  const c = setup();
  c.player.load(ep);
  assert.equal(c.audio.currentTime, 0);
});

test('a resume time near the end starts the walk over', () => {
  const s = setup();
  s.storage.setItem('resume-ep-14', '3117');
  s.player.load(ep);
  assert.equal(s.audio.currentTime, 0);
});

test('loading the same walk without a time keeps playing where it is', () => {
  const s = setup();
  s.player.load(ep, 100);
  s.audio.src = 'kept';
  s.player.load(ep);
  assert.equal(s.audio.src, 'kept');
});

test('play tracks the first start, then resumes', async () => {
  const s = setup();
  s.player.load(ep);
  await s.player.play();
  s.player.pause();
  await s.player.play();
  assert.deepEqual(s.events.map(e => e[0]), ['episode_play', 'episode_pause', 'episode_resume']);
  assert.deepEqual(s.events[0][1], { number: 14, title: 'Warmth Of Analog', guide: 'drift' });
});

test('a refused play is tracked as a failure and reported', async () => {
  const s = setup();
  s.player.load(ep);
  s.audio.rejectPlay = true;
  assert.equal(await s.player.play(), false);
  assert.equal(s.events[0][0], 'episode_play_failed');
  assert.ok(s.seen.includes('error'));
});

test('progress is tracked once at 25, 50 and 75 percent', async () => {
  const s = setup();
  s.player.load(ep);
  await s.player.play();
  [700, 780, 800, 1560, 1600, 2340, 3000].forEach(t => s.audio.tick(t));
  const progress = s.events.filter(e => e[0] === 'episode_progress').map(e => e[1].percent);
  assert.deepEqual(progress, [25, 50, 75]);
});

test('resume is saved every five seconds of playback and on pause', async () => {
  const s = setup();
  s.player.load(ep);
  await s.player.play();
  s.audio.tick(3);
  assert.equal(s.storage.map.get('resume-ep-14'), undefined);
  s.audio.tick(6.4);
  assert.equal(s.storage.map.get('resume-ep-14'), '6');
  s.audio.tick(8);
  s.player.pause();
  assert.equal(s.storage.map.get('resume-ep-14'), '8');
});

test('the end clears resume and is tracked without a pause', async () => {
  const s = setup();
  s.player.load(ep);
  await s.player.play();
  s.audio.tick(500);
  s.audio.finish();
  assert.equal(s.storage.map.get('resume-ep-14'), undefined);
  assert.deepEqual(s.events.map(e => e[0]).filter(n => n !== 'episode_play'), ['episode_ended']);
  assert.ok(s.seen.includes('ended'));
});

test('seek clamps inside the walk and speed cycles', () => {
  const s = setup();
  s.player.load(ep);
  s.player.seek(-20);
  assert.equal(s.audio.currentTime, 0);
  s.player.seek(99999);
  assert.equal(s.audio.currentTime, 3119.5);
  s.player.skip(-15);
  assert.equal(s.audio.currentTime, 3104.5);
  assert.deepEqual([s.player.cycleRate(), s.player.cycleRate(), s.player.cycleRate(), s.player.cycleRate()], [1.25, 1.5, 0.75, 1]);
  assert.deepEqual(RATES, [1, 1.25, 1.5, 0.75]);
});

test('an audio error is tracked and reported', () => {
  const s = setup();
  s.player.load(ep);
  s.audio.dispatchEvent(new Event('error'));
  assert.equal(s.events[0][0], 'episode_play_failed');
  assert.ok(s.seen.includes('error'));
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test js/player.test.js`
Expected: FAIL with `Cannot find module './player.js'`.

- [ ] **Step 3: Write `js/player.js`**

```js
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var resume = isNode ? require('./resume.js') : root.Pilgrim.resume;
  var RATES = [1, 1.25, 1.5, 0.75];
  var SAVE_EVERY = 5;
  var NEAR_END = 5;

  function createPlayer(audio, deps) {
    var track = deps.track, storage = deps.storage, listeners = [];
    var ep = null, started = false, marks = {}, lastSaved = 0, pendingSeek = null, rateIndex = 0;

    function props() { return { number: ep.number, title: ep.title, guide: ep.guide }; }
    function emit(type) { listeners.forEach(function (fn) { fn({ type: type }); }); }
    function time() { return audio.currentTime || 0; }
    function save() {
      if (!ep || time() < 1) return;
      resume.saveResume(ep.number, time(), storage);
      lastSaved = time();
    }

    audio.addEventListener('loadedmetadata', function () {
      if (pendingSeek == null) return;
      audio.currentTime = pendingSeek;
      pendingSeek = null;
    });
    audio.addEventListener('timeupdate', function () {
      if (!ep) return;
      var t = time(), pct = t / ep.duration * 100;
      [25, 50, 75].forEach(function (m) {
        if (marks[m] || pct < m) return;
        marks[m] = true;
        var p = props();
        p.percent = m;
        track('episode_progress', p);
      });
      if (!audio.paused && Math.abs(t - lastSaved) >= SAVE_EVERY) save();
      emit('time');
    });
    audio.addEventListener('pause', function () {
      if (!ep || audio.ended) return;
      track('episode_pause', props());
      save();
      emit('pause');
    });
    audio.addEventListener('ended', function () {
      if (!ep) return;
      track('episode_ended', props());
      resume.clearResume(ep.number, storage);
      emit('ended');
    });
    audio.addEventListener('error', function () {
      if (!ep) return;
      track('episode_play_failed', props());
      emit('error');
    });

    var api = {
      on: function (fn) { listeners.push(fn); },
      episode: function () { return ep; },
      load: function (episode, at) {
        if (ep && ep.number === episode.number && at == null) return;
        var saved = resume.readResume(episode.number, storage);
        var start = at != null ? at : saved && saved < episode.duration - NEAR_END ? saved : 0;
        ep = episode; started = false; marks = {}; lastSaved = start;
        audio.src = episode.audioUrl || '';
        audio.playbackRate = RATES[rateIndex];
        pendingSeek = start > 0 ? start : null;
        audio.currentTime = start;
        emit('load');
      },
      play: function () {
        if (!ep) return Promise.resolve(false);
        return Promise.resolve().then(function () { return audio.play(); }).then(function () {
          track(started ? 'episode_resume' : 'episode_play', props());
          started = true;
          emit('play');
          return true;
        }, function () {
          track('episode_play_failed', props());
          emit('error');
          return false;
        });
      },
      pause: function () { audio.pause(); },
      toggle: function () {
        if (audio.paused) return api.play();
        audio.pause();
        return Promise.resolve(false);
      },
      seek: function (t) {
        if (!ep) return;
        audio.currentTime = Math.max(0, Math.min(ep.duration - 0.5, t));
        emit('time');
      },
      skip: function (delta) { api.seek(time() + delta); },
      cycleRate: function () {
        rateIndex = (rateIndex + 1) % RATES.length;
        audio.playbackRate = RATES[rateIndex];
        return RATES[rateIndex];
      },
      rate: function () { return RATES[rateIndex]; },
      time: time,
      duration: function () { return ep ? ep.duration : 0; },
      playing: function () { return !!ep && !audio.paused; },
      retry: function () {
        if (!ep) return Promise.resolve(false);
        var t = time();
        audio.src = ep.audioUrl || '';
        pendingSeek = t > 0 ? t : null;
        return api.play();
      }
    };
    return api;
  }

  var api = { RATES: RATES, createPlayer: createPlayer };
  if (isNode) module.exports = api;
  else (root.Pilgrim = root.Pilgrim || {}).player = api;
})(this);
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `node --test js/player.test.js`
Expected: PASS, 10 tests. Then `node --test`.

- [ ] **Step 5: Commit**

```bash
git add js/player.js js/player.test.js
git commit -m "feat(listening-room): player with analytics, speed and resume"
```

---

### Task 4: The room shell (`room.js`, `css/room.css`, markup, history, focus, transport)

**Files:**
- Create: `js/room.js`, `css/room.css`
- Modify: `js/slug.js` (add `parseListenHash`), `js/slug.test.js`, `js/contrast.test.js`, `index.html`, `js/site.js`

**Interfaces:**
- Consumes: `Pilgrim.speech`, the player from Task 3, `astro`, `captions`, `weather`, `ink`, `theme`, `resume`, `loop`, `PilgrimSeal.generate(ep, size, color)`.
- Produces:
  - `Pilgrim.slug.parseListenHash(hash) → { number, at } | null`.
  - `Pilgrim.room.register(feature)`. A feature is an object with optional hooks, each called as `hook(ctx, …)`: `episode` (a new walk is set, or the same walk restarted), `show` (the room became visible, so sizes are real), `transcript` (its timeline arrived or failed), `layout` (resize while open), `tick(ctx, dt, time) → boolean`, `ended`, `close`, `theme`.
  - `Pilgrim.room.mount({ episodes, player, track }) → room`. The room has:
    - `open(number, at?, { fromHistory?, paused? })`, `close()`, `sync()` (match the room to the URL hash)
    - `isOpen()`, `isPlaying()`, `newerOf(ep) → ep | null`
    - `state() → { open, episode, transcriptEpisode }`, a read-only view for probes
    - `Pilgrim.room.current` holds the mounted room.
  - The shared `ctx`:
    - `el`, `player`, `episodes`, `track`, `ep`, `tl`
    - `open` (boolean), `ending`, `leaving` (a `performance.now()` stamp or null)
    - `t`, `playing`, `sp`, `segment`, `amp`, `ampSlow`, `speaker`, `reduce`
    - `dark()`, `newer()`, `openWalk(n)`, `closeRoom()`
  - The room dispatches `pilgrim:room` on `document` with `detail: { open }` whenever it opens or closes.

- [ ] **Step 1: Write the failing tests**

Append to `js/slug.test.js`:

```js
test('parseListenHash reads the room links', () => {
  assert.deepEqual(slug.parseListenHash('#listen-14'), { number: 14, at: null });
  assert.deepEqual(slug.parseListenHash('#listen-14@1328'), { number: 14, at: 1328 });
  assert.deepEqual(slug.parseListenHash('#listen-14@13.5'), { number: 14, at: 13.5 });
  assert.equal(slug.parseListenHash('#listen-'), null);
  assert.equal(slug.parseListenHash('#listen-14@'), null);
  assert.equal(slug.parseListenHash('#ep-14'), null);
  assert.equal(slug.parseListenHash(undefined), null);
});
```

In `js/contrast.test.js`, read `room.css` as well and check the room's small text. Replace the `page` line and extend `SMALL_TEXT`:

```js
const page = ['scene.css', 'home.css', 'room.css'].flatMap(file => rules(read(file)));
```

```js
const SMALL_TEXT = ['.moon-cap', '.resting', '.st-meta', '.st-summary', '.st-phase', '.act', '.act-link', '.walk-returned', '.gap p', '.road-end p', '.koan-text',
  '.footer-links a', '.footer-craft', '.kicker', '.badge', '.copy-link.copied', '.newest-meta', '.hero-cue', '.walk-star .tip em',
  '.room-meta', '.room-close', '.room-transport button', '.room-time', '.room-time .status', '.room-error', '.room-error button'];
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `node --test js/slug.test.js js/contrast.test.js`
Expected: FAIL. `parseListenHash` is not a function, and `ENOENT … css/room.css`.

- [ ] **Step 3: Add `parseListenHash` to `js/slug.js`**

Above `var api = {` add the function, and add `parseListenHash: parseListenHash` to `api`:

```js
  function parseListenHash(hash) {
    var m = String(hash || '').match(/^#listen-(\d+)(?:@(\d+(?:\.\d+)?))?$/);
    return m ? { number: parseInt(m[1], 10), at: m[2] != null ? parseFloat(m[2]) : null } : null;
  }
```

- [ ] **Step 4: Write `css/room.css`**

Ported from the mockup's room rules. Text that was faint ink now uses `var(--ink-muted)`, so it meets the contrast test. The seal is a button, and the error line is new.

```css
body.in-room { overflow: hidden; }
.room { --base: max(9vh, 96px); --land: calc(var(--base) + 292px); position: fixed; inset: 0; z-index: 50; background: var(--paper); opacity: 0; visibility: hidden; transition: opacity 1s ease, visibility 0s linear 1s; overflow: hidden; }
.room.open { opacity: 1; visibility: visible; transition: opacity 1s ease; }
#room-sky { position: absolute; inset: 0; width: 100%; height: 100%; }
.room-tint { position: absolute; inset: 0; pointer-events: none; background: linear-gradient(180deg, transparent 30%, var(--tint, transparent) 78%, transparent 100%); transition: background 1.5s; }
.room-ridges { position: absolute; left: 0; right: 0; bottom: 0; height: 46vh; pointer-events: none; }
.room-grass { position: absolute; left: 0; right: 0; bottom: 0; height: 30vh; width: 100%; pointer-events: none; }
.room-head { position: absolute; left: clamp(18px, 4vw, 56px); top: 36px; display: flex; gap: 18px; align-items: flex-start; z-index: 3; max-width: 46vw; }
.room-head .hanko { width: 38px; height: 38px; }
.room-title { font-style: italic; font-weight: 400; font-size: clamp(26px, 2.6vw, 36px); line-height: 1.1; margin: 2px 0 6px; }
.room-meta { font-family: var(--ui); font-size: 12.5px; color: var(--ink-muted); margin: 0; }
.room-moon { position: absolute; right: clamp(20px, 7vw, 120px); top: 120px; width: 200px; display: flex; flex-direction: column; align-items: center; z-index: 2; }
.room-moon svg { width: 96px; height: 96px; display: block; transition: opacity 1.2s ease, filter 1.2s ease; }
.room[data-weather="partly"] .room-moon svg { opacity: .7; }
.room[data-weather="overcast"] .room-moon svg, .room[data-weather="snow"] .room-moon svg { opacity: .32; filter: blur(1.6px); }
.room[data-weather="rain"] .room-moon svg { opacity: .22; filter: blur(2.2px); }
.room-close { position: absolute; right: clamp(18px, 4vw, 56px); top: 36px; z-index: 4; font-family: var(--ui); font-size: 11.5px; letter-spacing: .16em; text-transform: uppercase; color: var(--ink-muted); display: inline-flex; gap: 8px; align-items: center; }
.room-close:hover { color: var(--ink); }
.room-center { position: absolute; left: 50%; top: var(--base); width: 240px; height: 240px; transform: translateX(-50%); z-index: 3; transition: opacity 1.6s ease; }
.room.ending-on .room-center { opacity: .22; }
.room.ending-on .room-words, .room.ending-on .room-transport { opacity: 0; pointer-events: none; }
#corona { position: absolute; left: 50%; top: 50%; width: 520px; height: 520px; transform: translate(-50%, -50%); pointer-events: none; }
.room-seal { position: absolute; inset: 0; display: block; border-radius: 50%; cursor: pointer; }
.room-seal::before { content: ""; position: absolute; inset: 4px; border-radius: 50%; background: radial-gradient(circle, rgba(var(--paper-rgb), .92) 55%, rgba(var(--paper-rgb), 0) 71%); }
.room-seal svg { position: relative; width: 240px; height: 240px; display: block; }
.room-transport { position: absolute; left: 50%; bottom: -58px; transform: translateX(-50%); display: flex; align-items: center; gap: 14px; transition: opacity .8s; }
.room-transport button { font-family: var(--ui); font-size: 11.5px; letter-spacing: .06em; color: var(--ink-muted); min-width: 40px; height: 28px; border-radius: 14px; }
.room-transport button:hover { color: var(--ink); }
.room-transport .room-state { width: 38px; min-width: 38px; height: 38px; border-radius: 50%; border: 1px solid rgba(var(--ink-rgb), .35); display: grid; place-items: center; color: var(--ink); }
.room-state svg { width: 11px; height: 11px; fill: currentColor; }
.room-words { position: absolute; left: 50%; top: calc(var(--base) + 318px); transform: translateX(-50%); width: min(820px, 90vw); text-align: center; z-index: 4; min-height: 130px; transition: opacity .8s; }
.room-error { position: absolute; left: 50%; top: calc(var(--base) + 300px); transform: translateX(-50%); width: min(560px, 90vw); z-index: 6; margin: 0; text-align: center; font-style: italic; font-size: 20px; color: var(--ink); }
.room-error[hidden] { display: none; }
.room-error button { margin-left: 8px; font-family: var(--ui); font-style: normal; font-size: 12.5px; letter-spacing: .06em; color: var(--vermilion-text); border-bottom: 1px solid currentColor; }
.room-walk { position: absolute; left: 0; right: 0; bottom: calc(5vh + 30px); height: 160px; z-index: 5; cursor: grab; touch-action: none; }
.room-walk:active { cursor: grabbing; }
.room-time { position: absolute; left: 6vw; right: 6vw; bottom: 5vh; display: flex; justify-content: space-between; font-family: var(--ui); font-size: 12px; letter-spacing: .06em; color: var(--ink-muted); z-index: 5; }
.room-time .status { font-family: var(--serif); font-style: italic; font-size: 16px; letter-spacing: 0; color: var(--ink-muted); }

@media (max-width: 760px) {
  .room { --base: 150px; --land: calc(var(--base) + 236px); }
  .room-head { top: 18px; left: 16px; right: 60px; max-width: none; gap: 12px; }
  .room-head .hanko { width: 30px; height: 30px; }
  .room-title { font-size: 25px; }
  .room-meta { font-size: 11.5px; }
  .room-close { top: 22px; right: 16px; font-size: 18px; }
  .room-close .lbl { display: none; }
  .room-moon { display: none; }
  .room-center { width: 170px; height: 170px; }
  .room-seal svg { width: 170px; height: 170px; }
  .room-words { top: calc(var(--base) + 246px); }
}
@media (prefers-reduced-motion: reduce) {
  .room, .room.open, .room-center, .room-words, .room-transport { transition: none; }
}
```

- [ ] **Step 5: Write `js/room.js`**

```js
(function (root) {
  'use strict';
  var P = root.Pilgrim, doc = root.document;
  var PLAY_ICON = '<svg viewBox="0 0 10 12" aria-hidden="true"><path d="M0 0L10 6L0 12Z"/></svg>';
  var PAUSE_ICON = '<svg viewBox="0 0 10 12" aria-hidden="true"><path d="M0 0h3.4v12H0zM6.6 0H10v12H6.6z"/></svg>';
  var features = [], transcripts = {}, transcriptOpened = {};

  function $(id) { return doc.getElementById(id); }
  function register(feature) { features.push(feature); }
  function loadTranscript(ep) {
    if (!ep.richTranscript) return Promise.resolve(null);
    if (!transcripts[ep.number]) {
      var url = 'episodes/transcripts/ep' + ep.number + '.json';
      transcripts[ep.number] = root.fetch(url).then(function (res) {
        if (!res.ok) throw new Error(url + ' returned ' + res.status);
        return res.json();
      }).then(P.speech.timeline).catch(function (err) {
        delete transcripts[ep.number];
        if (root.console) root.console.warn('Read-along unavailable for episode ' + ep.number, err);
        return null;
      });
    }
    return transcripts[ep.number];
  }

  function mount(opts) {
    var el = $('room'), player = opts.player, byNumber = {}, madeInert = [], opener = null, pushed = false, lastPlaying = null;
    opts.episodes.forEach(function (e) { byNumber[e.number] = e; });
    var ctx = {
      el: el, player: player, episodes: opts.episodes, track: opts.track, ep: null, tl: null, tlEpisode: null,
      open: false, ending: false, leaving: null, t: 0, playing: false, sp: { idx: -1, beyond: true }, segment: 'unknown',
      amp: 0, ampSlow: 0, speaker: '', reduce: root.matchMedia('(prefers-reduced-motion: reduce)').matches,
      dark: function () { return P.theme.isDark(); },
      newer: function () { return newerOf(ctx.ep); }
    };
    function each(hook) {
      var args = [ctx].concat(Array.prototype.slice.call(arguments, 1)), more = false;
      features.forEach(function (f) { if (f[hook] && f[hook].apply(null, args)) more = true; });
      return more;
    }
    function newerOf(ep) {
      var i = ep ? opts.episodes.indexOf(ep) : -1;
      return i > 0 ? opts.episodes[i - 1] : null;
    }
    function sealHtml(ep) { return root.PilgrimSeal.generate(ep, 240, P.ink.guideColor(ep.guide, P.theme.current())); }
    function fillHeader(ep) {
      $('room-kicker').textContent = 'Episode ' + ep.number + ' · ' + P.captions.guideName(ep.guide);
      $('room-title').textContent = ep.title;
      $('room-meta').textContent = [P.captions.placeLabel(ep.location), P.captions.longDate(ep.date), P.weather.weatherLabel(ep.weather)].filter(Boolean).join(' · ');
      $('room-moon-svg').innerHTML = P.ink.moonSvg('room-moon', P.astro.moonPhase(P.astro.parseDate(ep.date)));
      $('room-seal').innerHTML = sealHtml(ep);
      $('t-total').textContent = P.captions.clock(ep.duration);
    }
    // Everything outside the dialog goes inert while it is open, which also traps Tab focus.
    function setInert(isOpen) {
      if (isOpen) {
        madeInert = Array.prototype.filter.call(doc.body.children, function (c) {
          return c !== el && c.id !== 'announcer' && c.tagName !== 'SCRIPT' && !c.hasAttribute('inert');
        });
        madeInert.forEach(function (c) { c.setAttribute('inert', ''); });
        el.removeAttribute('inert');
      } else {
        madeInert.forEach(function (c) { c.removeAttribute('inert'); });
        madeInert = [];
        el.setAttribute('inert', '');
      }
    }
    function announceRoom(isOpen) { doc.dispatchEvent(new root.CustomEvent('pilgrim:room', { detail: { open: isOpen } })); }
    function show() {
      if (ctx.open) return;
      opener = doc.activeElement && doc.activeElement !== doc.body ? doc.activeElement : null;
      ctx.open = true;
      setInert(true);
      el.classList.add('open');
      el.setAttribute('aria-hidden', 'false');
      doc.body.classList.add('in-room');
      each('show');
      announceRoom(true);
      $('room-state').focus({ preventScroll: true });
    }
    function hide() {
      if (!ctx.open) return;
      ctx.open = false;
      el.classList.remove('open');
      el.setAttribute('aria-hidden', 'true');
      doc.body.classList.remove('in-room');
      setInert(false);
      each('close');
      announceRoom(false);
      if (opener && doc.contains(opener)) { opener.focus({ preventScroll: true }); return; }
      var seal = ctx.ep && doc.querySelector('.station[data-episode="' + ctx.ep.number + '"] .station-seal');
      if (seal) { seal.scrollIntoView({ block: 'center' }); seal.focus({ preventScroll: true }); }
    }
    // One history entry per visit to the room: switching walks inside it replaces the entry,
    // so Back (or closing) always returns to the page rather than to an earlier walk.
    function remember(number, wasOpen) {
      var hash = '#listen-' + number;
      if (root.location.hash === hash) return;
      if (wasOpen) root.history.replaceState({ listen: number }, '', hash);
      else { root.history.pushState({ listen: number }, '', hash); pushed = true; }
    }
    function open(number, at, how) {
      var ep = byNumber[number];
      if (!ep) return;
      how = how || {};
      var wasOpen = ctx.open;
      P.resume.setFlag('visited-ep-' + number);
      var changed = !ctx.ep || ctx.ep.number !== number;
      if (changed || ctx.ending || at != null) {
        ctx.ending = false;
        ctx.leaving = null;
        if (changed) {
          ctx.ep = ep; ctx.tl = null; ctx.tlEpisode = null; ctx.speaker = '';
          fillHeader(ep);
          loadTranscript(ep).then(function (tl) {
            if (ctx.ep !== ep) return;
            ctx.tl = tl;
            ctx.tlEpisode = tl ? ep.number : null;
            if (tl && !transcriptOpened[ep.number]) {
              transcriptOpened[ep.number] = true;
              ctx.track('transcript_open', { number: ep.number, title: ep.title });
            }
            each('transcript');
          });
        }
        each('episode');
      }
      $('room-error').hidden = true;
      player.load(ep, at);
      show();
      if (!how.fromHistory) remember(number, wasOpen);
      if (!how.paused) player.play();
      P.loop.wake(1);
    }
    function close() {
      if (!ctx.open) return;
      hide();
      if (pushed) { pushed = false; root.history.back(); }
      else if (/^#listen-/.test(root.location.hash)) root.history.replaceState(null, '', root.location.pathname + root.location.search);
    }
    function sync() {
      var target = P.slug.parseListenHash(root.location.hash);
      if (target && (!ctx.open || !ctx.ep || ctx.ep.number !== target.number)) open(target.number, target.at, { fromHistory: true, paused: !ctx.open });
      else if (!target && ctx.open) { pushed = false; hide(); }
    }
    function renderPlayState() {
      if (ctx.playing === lastPlaying) return;
      lastPlaying = ctx.playing;
      var label = ctx.playing ? 'Pause' : 'Play';
      $('room-state').innerHTML = ctx.playing ? PAUSE_ICON : PLAY_ICON;
      $('room-state').setAttribute('aria-label', label);
      $('room-seal').setAttribute('aria-label', label);
    }
    function tick(dt, time) {
      if (!ctx.ep) return false;
      ctx.t = player.time();
      ctx.playing = player.playing();
      if (ctx.open) {
        ctx.sp = ctx.tl ? P.speech.speechAt(ctx.tl.words, ctx.t - P.speech.LAG) : { idx: -1, beyond: true };
        ctx.segment = P.speech.segmentAt(ctx.tl, ctx.t);
        var target = ctx.playing && !ctx.reduce ? P.speech.speechTarget(ctx.sp, ctx.segment, time) : 0;
        ctx.amp += (target - ctx.amp) * Math.min(1, dt * 14);
        ctx.ampSlow += (ctx.amp - ctx.ampSlow) * Math.min(1, dt * 1.6);
        if (!ctx.sp.beyond && ctx.sp.idx >= 0) ctx.speaker = ctx.sp.spk;
        $('t-now').textContent = P.captions.clock(ctx.t);
        $('t-status').textContent = P.speech.statusText(ctx.ep, ctx.tl, ctx.t);
        renderPlayState();
      }
      var more = each('tick', dt, time);
      return ctx.playing || (ctx.open && !ctx.reduce) || more;
    }

    ctx.openWalk = function (number) { open(number, null); };
    ctx.closeRoom = close;
    el.setAttribute('inert', '');
    $('room-hanko').innerHTML = P.ink.hankoSvg('room');
    $('room-close').addEventListener('click', close);
    $('room-seal').addEventListener('click', function () { player.toggle(); });
    $('room-state').addEventListener('click', function () { player.toggle(); });
    $('room-retry').addEventListener('click', function () { $('room-error').hidden = true; player.retry(); });
    $('room-speed').addEventListener('click', function () {
      var rate = player.cycleRate();
      this.textContent = rate + '×';
      this.setAttribute('aria-label', 'Playback speed, ' + rate + '×');
    });
    el.querySelectorAll('[data-skip]').forEach(function (b) {
      b.addEventListener('click', function () { player.skip(+b.dataset.skip); P.loop.wake(.5); });
    });
    doc.addEventListener('keydown', function (e) {
      if (!ctx.open) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key === ' ' && !(e.target.closest && e.target.closest('button'))) { e.preventDefault(); player.toggle(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); player.skip(-15); P.loop.wake(.5); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); player.skip(30); P.loop.wake(.5); }
    });
    doc.addEventListener('pilgrim:listen', function (e) { open(e.detail.number, e.detail.at); });
    doc.addEventListener('pilgrim:theme', function () {
      if (ctx.ep) $('room-seal').innerHTML = sealHtml(ctx.ep);
      each('theme');
    });
    root.addEventListener('popstate', sync);
    root.addEventListener('hashchange', sync);
    var resizeTimer = 0;
    root.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { if (ctx.open) each('layout'); }, 150);
    });
    player.on(function (e) {
      if (e.type === 'error') $('room-error').hidden = false;
      if (e.type === 'play') { $('room-error').hidden = true; P.loop.wake(1); }
      if (e.type === 'ended') { ctx.ending = true; each('ended'); P.loop.wake(1); }
    });
    P.loop.add(tick);

    var api = {
      open: open, close: close, sync: sync,
      isOpen: function () { return ctx.open; },
      isPlaying: function () { return player.playing(); },
      newerOf: newerOf,
      state: function () { return { open: ctx.open, episode: ctx.ep ? ctx.ep.number : null, transcriptEpisode: ctx.tlEpisode }; }
    };
    P.room.current = api;
    return api;
  }

  (root.Pilgrim = root.Pilgrim || {}).room = { register: register, mount: mount, current: null };
})(this);
```

- [ ] **Step 6: Add the room to `index.html`**

Add `<link rel="stylesheet" href="css/room.css">` after `css/home.css`. Insert this markup just before the first `<script src=`:

```html
  <div class="room" id="room" role="dialog" aria-modal="true" aria-labelledby="room-title" aria-hidden="true">
    <canvas id="room-sky" aria-hidden="true"></canvas>
    <div class="room-tint" id="room-tint" aria-hidden="true"></div>
    <div class="room-ridges" id="room-ridges" aria-hidden="true"></div>
    <canvas class="room-grass" id="room-grass" aria-hidden="true"></canvas>
    <div class="room-moon" aria-hidden="true"><svg id="room-moon-svg" viewBox="0 0 120 120"></svg><span class="moon-cap" id="room-moon-cap"></span></div>
    <header class="room-head">
      <span class="hanko" id="room-hanko" aria-hidden="true"></span>
      <div>
        <p class="kicker" id="room-kicker"></p>
        <h2 class="room-title" id="room-title"></h2>
        <p class="room-meta" id="room-meta"></p>
      </div>
    </header>
    <button class="room-close" id="room-close" type="button" aria-label="Back to the path"><span class="lbl">back to the path</span> <span aria-hidden="true">↓</span></button>
    <div class="sky-drift" id="sky-drift" aria-hidden="true"></div>
    <div class="room-center">
      <canvas id="corona" aria-hidden="true"></canvas>
      <button class="room-seal" id="room-seal" type="button" aria-label="Pause"></button>
      <div class="room-transport">
        <button type="button" data-skip="-15" aria-label="Back 15 seconds">−15</button>
        <button type="button" class="room-state" id="room-state" aria-label="Pause"></button>
        <button type="button" data-skip="30" aria-label="Forward 30 seconds">+30</button>
        <button type="button" id="room-speed" aria-label="Playback speed, 1×">1×</button>
      </div>
    </div>
    <div class="room-words" id="room-words"></div>
    <p class="room-error" id="room-error" hidden>This walk couldn't load. <button type="button" id="room-retry">Try again</button></p>
    <div class="room-walk" id="room-walk" role="slider" tabindex="0" aria-label="Where you are in the walk" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"></div>
    <div class="room-time"><span id="t-now">0:00</span><span class="status" id="t-status"></span><span id="t-total">0:00</span></div>
    <div class="ending" id="ending">
      <button class="whisper-leaf" id="whisper-leaf" type="button" aria-label="Receive the whisper"></button>
      <p class="whisper-line" id="whisper-line" aria-live="polite"></p>
      <div class="keep" id="keep"></div>
    </div>
  </div>
```

Add these script tags directly before `<script src="js/scroll-sound.js"></script>`:

```html
  <script src="js/speech.js"></script>
  <script src="js/player.js"></script>
  <script src="js/room.js"></script>
```

- [ ] **Step 7: Mount the player and the room in `js/site.js`**

Change `var state = { episodes: [], road: null, hero: null };` to `var state = { episodes: [], road: null, hero: null, player: null, room: null };`. In `start`, after `watchRoad();` add:

```js
    var audio = new root.Audio();
    audio.preload = 'metadata';
    state.player = P.player.createPlayer(audio, { track: track });
    state.room = P.room.mount({ episodes: state.episodes, player: state.player, track: track });
    state.room.sync();
```

(If `episodes` is empty the room mounts with nothing to open; `start`'s `catch` already covers failures.)

- [ ] **Step 8: Run the tests**

Run: `node --test`
Expected: PASS (whole suite, including the new slug and room contrast checks).

- [ ] **Step 9: Verify in a real-time browser**

```bash
cat > .shots/room-open.js <<'PROBE'
const wait = ms => new Promise(r => setTimeout(r, ms));
const room = document.getElementById('room');
document.querySelector('.listen-act[data-listen="14"]').click();
await wait(2500);
const opened = { cls: room.className, hash: location.hash, focused: document.activeElement.id, roadInert: document.getElementById('road').inert,
  title: document.getElementById('room-title').textContent, meta: document.getElementById('room-meta').textContent, now: document.getElementById('t-now').textContent,
  state: Pilgrim.room.current.state() };
document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
await wait(300);
const afterSkip = document.getElementById('t-now').textContent;
document.getElementById('room-speed').click();
const speed = document.getElementById('room-speed').textContent;
document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
await wait(1200);
return { opened, afterSkip, speed, closed: { cls: room.className, hash: location.hash, focused: document.activeElement.className, roadInert: document.getElementById('road').inert } };
PROBE
node scripts/probe.mjs http://localhost:8000/ .shots/room-open.js 1280 900 --theme=dark --settle=3000 --problems
```

Expected:
- **While open:**
  - `cls` contains `open`, `hash` is `#listen-14`, `focused` is `room-state`, `roadInert` is `true`.
  - The title reads "Warmth Of Analog"; meta reads "Northwest Austin, Texas · November 28, 2026 · clear, 72°F".
  - `now` is past `0:00`; `state.transcriptEpisode` is 14.
- `afterSkip` is about 30 s later; `speed` is `1.25×`.
- **After Escape:** the room is not `open`, `hash` is empty, focus is back on the `listen-act` button, and the road is no longer inert.
- `PROBLEMS []`.

Then, in turn:
- **Deep link opens paused and closes in place.** Probe `http://localhost:8000/#listen-12@600` with a body that returns `t-now`, the play state and `location.hash`, then calls `Pilgrim.room.current.close()` and returns `location.pathname + location.hash`. Expected: the room is open at about `10:00`, paused (the state button's label is "Play"), and after closing the page stays at `/` with no hash.
- **Back closes.** Open as above, call `history.back()`, wait 500 ms. Expected: the room is closed and you're still on the page.
- **Switching walks inside the room keeps one entry.** Open `#listen-13@600`, call `Pilgrim.room.current.open(14)`, then `Pilgrim.room.current.close()`, wait 800 ms. Expected: the room stays closed (it does not reopen 13), and `location.hash` is empty.
- **Blocked audio shows the error.** Use `--block=*ep14.m4a*` and click listen on 14. Expected: `#room-error` is visible with "Try again", and `PROBLEMS` includes nothing but the blocked request.
- **Stale transcript (Review Focus 3).** Write `.shots/slow-ep14.js`:

  ```js
  const realFetch = window.fetch;
  window.fetch = (u, o) => String(u).includes('ep14.json') ? new Promise(r => setTimeout(r, 2500)).then(() => realFetch(u, o)) : realFetch(u, o);
  ```

  Run with `--init=.shots/slow-ep14.js`. The probe clicks listen on 14, then on 13 after 300 ms, waits 4 s, and returns `Pilgrim.room.current.state()`. Expected: `{ open: true, episode: 13, transcriptEpisode: 13 }`.
- **Phone layout.** Use `--shot=.shots/room-phone.png` at `390 844` and look at the result: close arrow only, no moon, 170 px seal.

- [ ] **Step 10: Commit**

```bash
git add js/room.js css/room.css js/slug.js js/slug.test.js js/contrast.test.js index.html js/site.js
git commit -m "feat(listening-room): room shell with history, focus, keyboard and transport"
```

---

### Task 5: The walk date's sky (`room-sky.js`)

**Files:**
- Create: `js/room-sky.js`
- Modify: `index.html` (script tag after `js/room.js`)
- Test: `js/room-sky.test.js`

**Interfaces:**
- Consumes: `astro`, `weather`, `ink.rangesHtml`, `sky.*` (stars, season particles), `Pilgrim.room.register`, `ctx.ep`, `ctx.amp`, `ctx.ampSlow`, `ctx.reduce`, `ctx.dark()`.
- Produces: `Pilgrim.roomSky` with:
  - `SEASON_TINT` and `WEATHER_STARS`
  - `ROOM_LAYERS`
  - `walkSky(ep) → { season, weather, tint, starAlpha, hidden, caption }`
  - a room feature named `sky`. It sets `#room-tint --tint`, `room[data-weather]` and `#room-moon-cap`, paints `#room-ridges`, and draws `#room-sky` and `#room-grass`.

- [ ] **Step 1: Write the failing test**

```js
const test = require('node:test');
const assert = require('node:assert/strict');
const roomSky = require('./room-sky.js');
const episodes = require('../episodes/episodes.json');
const ep14 = episodes.find(e => e.number === 14);

test('a clear autumn walk has full stars and an unveiled moon', () => {
  const look = roomSky.walkSky(ep14);
  assert.equal(look.season, 'autumn');
  assert.equal(look.weather, 'clear');
  assert.equal(look.starAlpha, 0.85);
  assert.equal(look.hidden, false);
  assert.equal(look.tint, roomSky.SEASON_TINT.autumn);
  assert.equal(look.caption, 'the moon that day · waning gibbous');
});

test('snow makes any walk winter and veils the moon', () => {
  const look = roomSky.walkSky({ date: '2026-04-20', weather: 'snow, 30°F' });
  assert.equal(look.season, 'winter');
  assert.equal(look.hidden, true);
  assert.equal(look.starAlpha, 0.3);
  assert.ok(look.caption.endsWith(', behind cloud'));
});

test('partly cloudy dims the stars without veiling the moon', () => {
  const look = roomSky.walkSky({ date: '2026-06-30', weather: 'partlyCloudy, 92°F' });
  assert.equal(look.starAlpha, 0.55);
  assert.equal(look.hidden, false);
});

test('the room has two ridge layers', () => {
  assert.deepEqual(roomSky.ROOM_LAYERS.map(l => l.id), ['far', 'mid']);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test js/room-sky.test.js`
Expected: FAIL with `Cannot find module './room-sky.js'`.

- [ ] **Step 3: Write `js/room-sky.js`**

`seed` and `draw` are the mockup's `seedRoomSky` and `drawRoomSky`, reading the walk's look and the room's `ctx`.

```js
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var P = isNode ? null : root.Pilgrim;
  var astro = isNode ? require('./astro.js') : P.astro;
  var weather = isNode ? require('./weather.js') : P.weather;
  var ink = isNode ? require('./ink.js') : P.ink;
  var sky = isNode ? require('./sky.js') : P.sky;

  var SEASON_TINT = { summer: 'rgba(214,140,70,.10)', autumn: 'rgba(186,96,58,.11)', spring: 'rgba(220,170,190,.09)', winter: 'rgba(160,184,220,.09)' };
  var WEATHER_STARS = { clear: .85, wind: .85, partly: .55, overcast: .2, snow: .3, rain: .15 };
  var CLOUDS = { partly: 3, overcast: 6, rain: 7, snow: 5 };
  var ROOM_LAYERS = [
    { id: 'far', base: .46, amp: .44, ampWide: 30, bumps: 3, lift: .7, alpha: .13, blur: 'soft-1', wash: 30, edge: .3, edgeW: 1, folds: 1, foldGap: .08 },
    { id: 'mid', base: .66, amp: .32, bumps: 4, lift: .5, alpha: .2, blur: 'soft-2', wash: 24, edge: .5, edgeW: 1.2, folds: 1, foldGap: .07, trees: 18 }
  ];

  function walkSky(ep) {
    var kind = weather.weatherKind(ep.weather), season = kind === 'snow' ? 'winter' : weather.walkSeason(ep);
    var hidden = kind === 'overcast' || kind === 'rain' || kind === 'snow';
    return {
      season: season, weather: kind, tint: SEASON_TINT[season], starAlpha: WEATHER_STARS[kind], hidden: hidden,
      caption: 'the moon that day · ' + astro.phaseName(astro.moonPhase(astro.parseDate(ep.date))) + (hidden ? ', behind cloud' : '')
    };
  }

  var scene = { look: null, stars: [], particles: [], clouds: [], drops: [], blades: [], mists: [], drawnStill: false };

  function seed(ctx) {
    var canvas = root.document.getElementById('room-sky'), grass = root.document.getElementById('room-grass');
    var w = canvas.clientWidth, h = canvas.clientHeight, r = ink.seeded('room-sky-' + ctx.ep.number), look = scene.look, i;
    scene.stars = sky.makeStars(150, 'room-' + ctx.ep.number, .62);
    scene.particles = sky.seasonParticles(look.season, w, h, r, look.weather === 'rain' ? .4 : 1);
    scene.clouds = [];
    for (i = 0; i < (CLOUDS[look.weather] || 0); i++) scene.clouds.push({ x: r() * w, y: h * (.04 + r() * .38), rx: w * (.16 + r() * .22), ry: 24 + r() * 34, v: .3 + r() * .5 });
    scene.drops = [];
    if (look.weather === 'rain') for (i = 0; i < 110; i++) scene.drops.push({ x: r() * w, y: r() * h, len: 9 + r() * 15, v: .7 + r() * .6 });
    scene.blades = [];
    var gw = grass.clientWidth, gh = grass.clientHeight;
    for (i = 0; i < Math.round(gw / 5); i++) scene.blades.push({ x: r() * gw, base: gh - r() * gh * .4, h: 10 + r() * r() * 46, lean: (r() - .35) * .9, curl: .25 + r() * .5, ph: r() * 6, a: .1 + r() * .18, wdt: .7 + r() * .9 });
    scene.mists = [];
    for (i = 0; i < 4; i++) scene.mists.push({ x: r() * w, y: h * (.5 + r() * .25), rx: w * (.25 + r() * .2), ry: 30 + r() * 40, v: .4 + r() * .6 });
    scene.drawnStill = false;
  }
  function ellipse(c2d, x, y, rx, ry, inner, outer, mtn) {
    var g = c2d.createRadialGradient(x, y, 0, x, y, rx);
    g.addColorStop(0, 'rgba(' + mtn + ',' + inner + ')');
    if (outer != null) g.addColorStop(.6, 'rgba(' + mtn + ',' + outer + ')');
    g.addColorStop(1, 'rgba(' + mtn + ',0)');
    c2d.save(); c2d.scale(1, ry / rx); c2d.fillStyle = g; c2d.beginPath(); c2d.arc(x, y * rx / ry, rx, 0, 6.283); c2d.fill(); c2d.restore();
  }
  function draw(ctx, time, dt) {
    var canvas = root.document.getElementById('room-sky'), grass = root.document.getElementById('room-grass');
    var c2d = canvas.getContext('2d'), g2d = grass.getContext('2d'), w = canvas.clientWidth, h = canvas.clientHeight, dark = ctx.dark(), mtn = sky.cssVar('--mtn-rgb');
    var wind = .15 + ctx.ampSlow * 1.5 + ctx.amp * .4, look = scene.look;
    if (look.weather === 'wind') wind += .7 + .9 * Math.pow(Math.max(0, Math.sin(time * .45)), 4);
    c2d.clearRect(0, 0, w, h);
    if (dark) sky.drawStars(c2d, scene.stars, w, h, time, look.starAlpha, 0);
    scene.clouds.forEach(function (c) {
      c.x += (4 + wind * 16) * c.v * dt; if (c.x - c.rx > w) c.x = -c.rx;
      ellipse(c2d, c.x, c.y, c.rx, c.ry, dark ? .12 : .11, dark ? .055 : .05, mtn);
    });
    scene.mists.forEach(function (m) {
      m.x += (6 + wind * 34) * m.v * dt; if (m.x - m.rx > w) m.x = -m.rx;
      ellipse(c2d, m.x, m.y, m.rx, m.ry, ((dark ? .05 : .07) + ctx.ampSlow * .03).toFixed(3), null, mtn);
    });
    if (!ctx.reduce) sky.drawSeasonParticles(c2d, scene.particles, look.season, time, dt, wind, w, h, dark);
    if (scene.drops.length && !ctx.reduce) {
      c2d.strokeStyle = 'rgba(' + mtn + ',' + (dark ? .2 : .26) + ')'; c2d.lineWidth = .8; c2d.lineCap = 'round';
      c2d.beginPath();
      scene.drops.forEach(function (d) {
        var lean = .12 + wind * .22;
        d.y += 560 * d.v * dt; d.x += 560 * d.v * lean * dt;
        if (d.y > h) { d.y = -d.len; d.x = Math.random() * w * 1.2 - w * .2; }
        c2d.moveTo(d.x, d.y); c2d.lineTo(d.x - d.len * lean, d.y - d.len);
      });
      c2d.stroke();
    }
    var gw = grass.clientWidth, gh = grass.clientHeight;
    g2d.clearRect(0, 0, gw, gh);
    g2d.lineCap = 'round';
    scene.blades.forEach(function (b) {
      var sway = Math.sin(time * 1.3 + b.ph + b.x * .01) * .12 + b.lean + wind * .6, tipX = b.x + sway * b.h, tipY = b.base - b.h * (1 - Math.min(.6, Math.abs(sway) * .45));
      g2d.strokeStyle = 'rgba(' + mtn + ',' + (b.a * (dark ? 1 : 1.3)).toFixed(3) + ')';
      g2d.lineWidth = b.wdt;
      g2d.beginPath(); g2d.moveTo(b.x, b.base); g2d.quadraticCurveTo(b.x + sway * b.h * b.curl * .3, b.base - b.h * .7, tipX, tipY); g2d.stroke();
    });
  }
  function dress(ctx) {
    var doc = root.document;
    scene.look = walkSky(ctx.ep);
    doc.getElementById('room-tint').style.setProperty('--tint', scene.look.tint);
    ctx.el.dataset.weather = scene.look.weather;
    doc.getElementById('room-moon-cap').textContent = scene.look.caption;
  }
  function paint(ctx) {
    var doc = root.document, box = doc.getElementById('room-ridges');
    if (!scene.look) dress(ctx);
    box.innerHTML = ink.rangesHtml('room-' + ctx.ep.number, box.clientWidth, box.clientHeight, ROOM_LAYERS).html;
    sky.sizeCanvas(doc.getElementById('room-sky'));
    sky.sizeCanvas(doc.getElementById('room-grass'));
    seed(ctx);
  }

  var feature = {
    name: 'sky',
    episode: function (ctx) { dress(ctx); if (ctx.open) paint(ctx); },
    show: paint,
    layout: paint,
    tick: function (ctx, dt, time) {
      if (!ctx.open || !scene.look) return false;
      if (ctx.reduce) {
        if (!scene.drawnStill) { draw(ctx, 0, 0); scene.drawnStill = true; }
        return false;
      }
      draw(ctx, time, dt);
      return false;
    },
    theme: function (ctx) { scene.drawnStill = false; }
  };

  var api = { SEASON_TINT: SEASON_TINT, WEATHER_STARS: WEATHER_STARS, ROOM_LAYERS: ROOM_LAYERS, walkSky: walkSky };
  if (isNode) module.exports = api;
  else {
    P.roomSky = api;
    P.room.register(feature);
  }
})(this);
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `node --test js/room-sky.test.js`
Expected: PASS, 4 tests. Then `node --test`.

- [ ] **Step 5: Load it and verify**

Add `<script src="js/room-sky.js"></script>` directly after `js/room.js` in `index.html`. Then probe the room open on Episode 14 (night) with `--shot=.shots/room-sky-autumn.png --settle=3000`, after a probe body that clicks listen on 14 and waits 3 s. Expected:
- autumn leaves drift across a starry sky
- two ridge layers and grass along the bottom
- "the moon that day · waning gibbous" under the moon

Repeat with `--episodes=` pointing at a copy of `episodes.json` where ep 14's weather is `"rain, 60°F"`. Expected: fine ink rain streaks, a dim veiled moon, and the caption ending ", behind cloud".

- [ ] **Step 6: Commit**

```bash
git add js/room-sky.js js/room-sky.test.js index.html
git commit -m "feat(listening-room): the walk date's sky, season and weather"
```

---

### Task 6: The read-along (`room-words.js`)

**Files:**
- Create: `js/room-words.js`
- Modify: `index.html` (script tag after `js/room-sky.js`), `css/room.css` (append), `css/tokens.css` (day `--voice-a`), `js/contrast.test.js`

**Interfaces:**
- Consumes: `ctx.tl`, `ctx.sp`, `ctx.segment`, `ctx.t`, `ctx.ep`, `ctx.ending`, `ctx.open`, `Pilgrim.speech.statusText`, `ink.escapeHtml`, `ink.guideColor`, `captions.guideName`.
- Produces: a room feature named `words` that renders `#room-words`.
  - **The guide's welcome:** the guide's name and the episode summary, which the guide reads aloud.
  - **The walk:** the current line word by word. Words are `past`, `now` (in the speaker's voice color, lit 0.25 s behind) or still to come. The speaker label reads "Pilgrim A" or "Pilgrim B", or is blank for solo. The previous line shows above when it's the same speaker.
  - **Gaps, or no transcript:** the italic status line.
  - **The guide's farewell:** "The walk is complete."

- [ ] **Step 1: Write the failing test**

In `js/contrast.test.js`, append `'.words-prev', '.words-intro', '.words-status', '.w.past'` to `SMALL_TEXT`, and add:

```js
test('the voice colors read at 4.5:1 in every theme', () => {
  for (const theme of ['light', 'dark', 'star']) {
    const vars = tokensFor(theme), paper = hex(vars['--paper']);
    for (const token of ['--voice-a', '--voice-b'].concat(theme === 'light' ? ['--voice-solo'] : [])) {
      const r = ratio(hex(vars[token]), paper);
      assert.ok(r >= 4.5, `${token} is ${r.toFixed(2)}:1 on ${theme}`);
    }
  }
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `node --test js/contrast.test.js`
Expected: FAIL. There is no color rule yet for `.words-prev`, and `--voice-a is 3.88:1 on light`.

- [ ] **Step 3: Deepen day's Pilgrim A and add the read-along styles**

In `css/tokens.css`, change `--voice-a: #A86B1F;` to `--voice-a: #96601C;` (4.66:1 on day paper). Append to `css/room.css`:

```css
.words-prev { font-size: 19px; color: var(--ink-muted); margin: 0 0 6px; min-height: 1.5em; }
.speaker { font-family: var(--ui); font-size: 11px; letter-spacing: .18em; text-transform: uppercase; margin: 0 0 6px; min-height: 1.4em; transition: color .4s; }
.words-now { font-size: clamp(24px, 2.5vw, 33px); line-height: 1.35; margin: 0; text-shadow: 0 0 24px var(--paper), 0 0 6px var(--paper); }
.w { transition: color .25s ease, text-shadow .35s ease; color: rgba(var(--ink-rgb), .26); }
.w.past { color: rgba(var(--ink-rgb), .88); }
.w.now { color: var(--voice); text-shadow: 0 0 18px var(--voice), 0 0 2px var(--voice); }
.words-intro { font-style: italic; font-size: clamp(20px, 2vw, 25px); color: rgba(var(--ink-rgb), .78); margin: 0 auto; max-width: 36em; }
.words-status { font-style: italic; font-size: clamp(20px, 2vw, 24px); color: var(--ink-muted); margin: 18px 0 0; }
@media (max-width: 760px) {
  .words-now { font-size: 23px; }
  .words-prev { font-size: 16px; }
  .words-intro { font-size: 18px; }
}
@media (prefers-reduced-motion: reduce) {
  .w, .speaker { transition: none; }
}
```

Run `node --test js/contrast.test.js`. Expected: PASS.

- [ ] **Step 4: Write `js/room-words.js`**

`render` is the mockup's `renderWords` working from the timeline. It rebuilds the line's markup only when the line changes, and per frame it only flips word classes.

```js
(function (root) {
  'use strict';
  var P = root.Pilgrim, doc = root.document, ink = P.ink, esc = ink.escapeHtml;
  var key = null;

  function voice(ctx, spk) {
    if (spk === 'A') return 'var(--voice-a)';
    if (spk === 'B') return 'var(--voice-b)';
    var theme = P.theme.current();
    return theme === 'light' ? 'var(--voice-solo)' : ink.guideColor(ctx.ep.guide, theme);
  }
  function guideHtml(ctx, text) {
    return '<p class="speaker" style="color:' + voice(ctx, '') + '">' + esc(P.captions.guideName(ctx.ep.guide)) + ', your guide</p><p class="words-intro">' + esc(text) + '</p>';
  }
  function lineHtml(ctx, li) {
    var tl = ctx.tl, line = tl.lines[li], prev = tl.lines[li - 1], spk = tl.words[line[0]].spk;
    var prevText = prev && tl.words[prev[0]].spk === spk ? prev.map(function (k) { return esc(tl.words[k].w); }).join(' ') : '';
    return '<p class="words-prev">' + prevText + '</p>' +
      '<p class="speaker" style="color:' + voice(ctx, spk) + '">' + (spk ? 'Pilgrim ' + spk : '&nbsp;') + '</p>' +
      '<p class="words-now" style="--voice:' + voice(ctx, spk) + '">' +
      line.map(function (k) { return '<span class="w" data-k="' + k + '">' + esc(tl.words[k].w) + '</span>'; }).join(' ') + '</p>';
  }
  function render(ctx) {
    var box = doc.getElementById('room-words'), tl = ctx.tl, sp = ctx.sp, next;
    if (ctx.segment === 'guide-intro') next = 'intro';
    else if (ctx.segment === 'guide-outro') next = 'outro';
    else if (!tl || sp.beyond || sp.idx < 0) next = 'status:' + P.speech.statusText(ctx.ep, tl, ctx.t);
    else next = 'line:' + tl.lineOf[sp.idx];
    if (next !== key) {
      key = next;
      if (next === 'intro') box.innerHTML = guideHtml(ctx, ctx.ep.summary || '');
      else if (next === 'outro') box.innerHTML = guideHtml(ctx, 'The walk is complete.');
      else if (next.indexOf('status:') === 0) box.innerHTML = '<p class="words-status">' + esc(next.slice(7)) + '</p>';
      else box.innerHTML = lineHtml(ctx, tl.lineOf[sp.idx]);
    }
    if (next.indexOf('line:') !== 0) return;
    Array.prototype.forEach.call(box.querySelectorAll('.w'), function (span) {
      var k = +span.dataset.k, cls = 'w' + (k < sp.idx || (k === sp.idx && !sp.speaking) ? ' past' : k === sp.idx ? ' now' : '');
      if (span.className !== cls) span.className = cls;
    });
  }

  P.room.register({
    name: 'words',
    episode: function () { key = null; },
    transcript: function () { key = null; },
    theme: function () { key = null; },
    tick: function (ctx) {
      if (ctx.open && !ctx.ending) render(ctx);
      return false;
    }
  });
})(this);
```

- [ ] **Step 5: Load it and verify**

Add `<script src="js/room-words.js"></script>` after `js/room-sky.js`. Run `node --test`. The probe opens a walk from a deep link (paused), presses play and reads the read-along:

```bash
cat > .shots/room-words.js <<'PROBE'
const wait = ms => new Promise(r => setTimeout(r, ms));
const box = document.getElementById('room-words');
document.getElementById('room-state').click();
await wait(2500);
const speaker = box.querySelector('.speaker'), now = box.querySelector('.words-now');
return {
  speaker: speaker && speaker.textContent,
  now: box.querySelectorAll('.w.now').length,
  past: box.querySelectorAll('.w.past').length,
  voice: now && now.style.getPropertyValue('--voice'),
  status: document.getElementById('t-status').textContent
};
PROBE
node scripts/probe.mjs 'http://localhost:8000/#listen-11@10' .shots/room-words.js 1280 900 --theme=dark --settle=3000
node scripts/probe.mjs 'http://localhost:8000/#listen-11@95' .shots/room-words.js 1280 900 --theme=dark --settle=3000 --problems
```

Expected:
- At 0:12 (during the guide's welcome), `speaker` is "Sage, your guide" and the summary shows.
- At 1:37 the speaker is "Pilgrim A" or "Pilgrim B", with exactly one `.w.now` (or none in a breath between words) and some `.w.past`. The voice color is `var(--voice-a)` or `var(--voice-b)`.
- The status reads "on the path with two pilgrims".

Then block the transcript with `--block=*transcripts/ep14.json*`, open 14 and seek to 10:00. Expected: `#room-words` shows only the italic "on the path", and the room keeps playing (Review Focus 1).

- [ ] **Step 6: Commit**

```bash
git add js/room-words.js css/room.css css/tokens.css js/contrast.test.js index.html
git commit -m "feat(listening-room): word-synced read-along in the two pilgrims' voices"
```

---

### Task 7: The walk band (`room-walk.js`)

**Files:**
- Create: `js/room-walk.js`
- Modify: `index.html` (script tag after `js/room-words.js`), `css/room.css` (append)

**Interfaces:**
- Consumes: `speech.bandSegments/uAt/timeAtU`, `ink.seeded/pathFrom/ribbon/pressure/pilgrimSvg/clamp`, `captions.clock`, `ctx.player.seek`, `ctx.t`, `ctx.playing`, `ctx.speaker`, `ctx.sp`, `ctx.tl`, `ctx.reduce`, `ctx.ending`, `ctx.leaving`.
- Produces: a room feature named `walk`.
  - It draws `#room-walk`: a faint wash; the guide's dotted intro and outro; the walk as a brush ribbon; and the walked stroke as progress.
  - It places one walker, or two lanterns (amber A, blue B) for a duet, at the current time. A walker's lantern brightens while it speaks.
  - Torii gates come from `ep.recordingStarts`, with an ink ripple when crossed during playback.
  - Dragging or tapping the band seeks. The band's `aria-valuenow` and `aria-valuetext` follow the time.
  - While `ctx.leaving` is set, the walkers walk off to the right and fade over 2.6 s.

- [ ] **Step 1: Write `js/room-walk.js`**

`build` and `update` are the mockup's `buildWalk` and the walker part of `updateRoom`. The intro and outro bounds come from the timeline instead of a fixed 60 s closing, and gates come only from data.

```js
(function (root) {
  'use strict';
  var P = root.Pilgrim, doc = root.document, ink = P.ink, speech = P.speech;
  var GATE = '<svg viewBox="0 0 24 22" aria-hidden="true"><path d="M1 3.5 C 7 1.6, 17 1.6, 23 3.5" fill="none" style="stroke:var(--vermilion)" stroke-width="2.2" stroke-linecap="round"/><path d="M4 7.5 H20" style="stroke:var(--vermilion)" stroke-width="1.5"/><path d="M6.5 3 V21 M17.5 3 V21" style="stroke:var(--vermilion)" stroke-width="1.8" stroke-linecap="round"/></svg>';
  var LANTERNS = { A: '226,166,90', B: '141,182,228' };
  var walk = null, band = null, dragging = false, wired = false;

  function pointAt(u) {
    var f = ink.clamp(u, 0, 1) * (walk.N - 1), i = Math.floor(f), a = walk.pts[i], b = walk.pts[Math.min(walk.N - 1, i + 1)], k = f - i;
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
  }
  function build(ctx) {
    band = doc.getElementById('room-walk');
    var W = band.clientWidth, H = band.clientHeight, ep = ctx.ep;
    if (!W || !ep) return;
    var r = ink.seeded('walk-' + ep.number), ph1 = r() * 6, ph2 = r() * 6, N = 320, pts = [], x0 = W * .06, x1 = W * .94;
    for (var i = 0; i < N; i++) {
      var u = i / (N - 1);
      pts.push({ x: x0 + u * (x1 - x0), y: H * .62 + 16 * Math.sin(u * 6.283 * 1.15 + ph1) + 7 * Math.sin(u * 6.283 * 3.3 + ph2) });
    }
    var seg = speech.bandSegments(ep.duration, ctx.tl), pr = ink.pressure('walk-' + ep.number);
    function part(a, b) { return pts.slice(Math.floor(a * (N - 1)), Math.ceil(b * (N - 1)) + 1); }
    var dotted = function (a, b) { return '<path d="' + ink.pathFrom(part(a, b)) + '" fill="none" style="stroke:rgba(var(--ink-rgb),.4)" stroke-width="1.6" stroke-dasharray=".5 6" stroke-linecap="round"/>'; };
    var full = ink.pathFrom(pts);
    var html = '<svg class="walk-svg" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">' +
      '<path d="' + full + '" fill="none" style="stroke:rgba(var(--ink-rgb),.06)" stroke-width="18" filter="url(#wash-blur)"/>' +
      (seg.introU > 0 ? dotted(0, seg.introU) : '') +
      '<path d="' + ink.ribbon(part(seg.introU, seg.outroU), function (u) { return 3 * pr(u * 4); }) + '" style="fill:rgba(var(--ink-rgb),.22)" filter="url(#brush-edge)"/>' +
      (seg.outroU < 1 ? dotted(seg.outroU, 1) : '') +
      '<path class="walked" d="' + full + '" fill="none" style="stroke:rgba(var(--ink-rgb),.88)" stroke-width="2.6" stroke-linecap="round" pathLength="1000" stroke-dasharray="0 1000" filter="url(#brush-edge)"/></svg>';
    band.innerHTML = html;
    var gates = (ep.recordingStarts || []).slice(1).map(function (start, g) {
      var p = pts[Math.round(speech.uAt(start, ep.duration) * (N - 1))], gate = doc.createElement('div');
      gate.className = 'gate';
      gate.innerHTML = GATE;
      gate.style.left = p.x + 'px';
      gate.style.top = (p.y - 2) + 'px';
      gate.title = 'recording ' + (g + 2) + ' begins';
      band.appendChild(gate);
      return { t: start, x: p.x, y: p.y };
    });
    var walkers = (ctx.tl && ctx.tl.duet ? ['A', 'B'] : ['']).map(function (spk) {
      var w = doc.createElement('div');
      w.className = 'walker';
      w.innerHTML = '<div class="lantern-glow"></div>' + ink.pilgrimSvg();
      if (spk) w.style.setProperty('--lantern-rgb', LANTERNS[spk]);
      band.appendChild(w);
      return { el: w, spk: spk };
    });
    walk = { pts: pts, N: N, x0: x0, x1: x1, gates: gates, walkers: walkers, walked: band.querySelector('.walked'), lastT: null };
  }
  function ripple(x, y) {
    var rp = doc.createElement('div');
    rp.className = 'ink-ripple';
    rp.style.left = x + 'px';
    rp.style.top = y + 'px';
    band.appendChild(rp);
    setTimeout(function () { rp.remove(); }, 2300);
  }
  function update(ctx) {
    if (!walk) return;
    var ep = ctx.ep, t = ctx.t, u = speech.uAt(t, ep.duration), leave = 0;
    if (ctx.leaving != null) leave = Math.min(1, (root.performance.now() - ctx.leaving) / 2600);
    walk.gates.forEach(function (g) {
      if (ctx.playing && !ctx.reduce && walk.lastT != null && walk.lastT < g.t && t >= g.t && t - walk.lastT < 2) ripple(g.x, g.y);
    });
    walk.lastT = t;
    walk.walked.setAttribute('stroke-dasharray', (u * 1000).toFixed(1) + ' 1000');
    walk.walkers.forEach(function (wk, i) {
      var lag = i * 30 / (walk.x1 - walk.x0), p = pointAt(u - lag), ahead = pointAt(u - lag + .004);
      var tilt = Math.atan2(ahead.y - p.y, ahead.x - p.x) * 57.3 * .4;
      if (u - lag < 0) p = { x: walk.x0 + (u - lag) * (walk.x1 - walk.x0), y: walk.pts[0].y };
      var x = p.x + leave * root.innerWidth * .2 - (leave ? i * 30 : 0);
      wk.el.style.transform = 'translate(' + (x - 22).toFixed(1) + 'px,' + (p.y - 67).toFixed(1) + 'px) rotate(' + tilt.toFixed(1) + 'deg)';
      wk.el.style.opacity = leave ? String(1 - leave) : '';
      wk.el.classList.toggle('walking', (ctx.playing || leave > 0) && !ctx.reduce);
      wk.el.classList.toggle('speaking', ctx.playing && (!wk.spk || (wk.spk === ctx.speaker && ctx.sp.speaking)));
    });
    band.setAttribute('aria-valuenow', String(Math.round(u * 100)));
    band.setAttribute('aria-valuetext', P.captions.clock(t) + ' of ' + P.captions.clock(ep.duration));
  }
  function seekTo(ctx, e) {
    var b = band.getBoundingClientRect(), u = ink.clamp((e.clientX - b.left - walk.x0) / (walk.x1 - walk.x0), 0, 1);
    ctx.player.seek(speech.timeAtU(u, ctx.ep.duration));
    P.loop.wake(.5);
  }
  function wire(ctx) {
    band.addEventListener('pointerdown', function (e) {
      if (!walk || ctx.ending) return;
      dragging = true;
      if (band.setPointerCapture) band.setPointerCapture(e.pointerId);
      seekTo(ctx, e);
    });
    band.addEventListener('pointermove', function (e) { if (dragging) seekTo(ctx, e); });
    band.addEventListener('pointerup', function () { dragging = false; });
    band.addEventListener('pointercancel', function () { dragging = false; });
  }
  function rebuild(ctx) {
    build(ctx);
    if (!wired && band) { wire(ctx); wired = true; }
  }

  P.room.register({
    name: 'walk',
    episode: function (ctx) { if (ctx.open) rebuild(ctx); },
    show: rebuild,
    transcript: function (ctx) { if (ctx.open) rebuild(ctx); },
    layout: rebuild,
    tick: function (ctx) {
      if (ctx.open) update(ctx);
      return ctx.leaving != null;
    }
  });
})(this);
```

- [ ] **Step 2: Append the walk styles to `css/room.css`**

```css
.room-walk svg.walk-svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.walker { position: absolute; left: 0; top: 0; width: 44px; height: 70px; pointer-events: none; will-change: transform; }
.walker svg { width: 100%; height: 100%; overflow: visible; }
.walker .lantern-glow { left: 33px; top: 52px; opacity: .45; transition: opacity .5s, transform .5s; }
.walker.speaking .lantern-glow { opacity: 1; transform: translate(-50%, -50%) scale(1.25); }
.gate { position: absolute; width: 24px; height: 22px; transform: translate(-50%, -100%); pointer-events: auto; }
.gate svg { width: 100%; height: 100%; overflow: visible; }
.ink-ripple { position: absolute; width: 20px; height: 20px; border-radius: 50%; border: 1.5px solid rgba(var(--ink-rgb), .6); transform: translate(-50%, -50%) scale(1); animation: ripple 2.2s ease-out forwards; pointer-events: none; }
@keyframes ripple { to { transform: translate(-50%, -50%) scale(16); opacity: 0; border-width: .3px; } }
@media (prefers-reduced-motion: reduce) {
  .walker .lantern-glow { transition: none; }
}
```

- [ ] **Step 3: Load it and verify**

Add `<script src="js/room-walk.js"></script>` after `js/room-words.js`. Run `node --test`.
- **The band at 1:37.** Run the Task 6 probe on `'http://localhost:8000/#listen-11@95'` with `--shot=.shots/room-walk.png`. Expected: the shot shows the dotted guide intro, the brush walk, the walked stroke reaching about 2% across, and two walkers (amber and blue lanterns) for Episode 11.
- **Scrubbing.** Run this probe on `'http://localhost:8000/#listen-11@95'`:

  ```bash
  cat > .shots/room-scrub.js <<'PROBE'
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const band = document.getElementById('room-walk'), b = band.getBoundingClientRect();
  const x = b.left + b.width * .06 + .5 * b.width * .88, y = b.top + b.height * .6;
  band.dispatchEvent(new PointerEvent('pointerdown', { clientX: x, clientY: y, pointerId: 1, bubbles: true }));
  band.dispatchEvent(new PointerEvent('pointerup', { clientX: x, clientY: y, pointerId: 1, bubbles: true }));
  await wait(600);
  return { now: document.getElementById('t-now').textContent, value: band.getAttribute('aria-valuenow'), text: band.getAttribute('aria-valuetext') };
  PROBE
  ```

  Expected: `now` is about `44:08` (half of 1:28:16), `value` is `50`, and `text` reads "44:08 of 1:28:16".
- **Solo walk.** Open Episode 14 (solo). Expected: one walker.
- **No transcript.** Block `*transcripts/ep14.json*`. Expected: the band is one plain stroke with no dotted ends (Review Focus 1).
- **Gates.** Make a copy of `episodes.json` where ep 14 has `"recordingStarts": [53.8, 1040, 2080]` and probe with `--episodes=` that file. Expected: two vermilion gates at a third and two-thirds of the walk. Seeking with the band from 1030 to 1045 during playback leaves an ink ripple.

- [ ] **Step 4: Commit**

```bash
git add js/room-walk.js css/room.css index.html
git commit -m "feat(listening-room): the walk is the player, with lanterns, gates and scrubbing"
```

---

### Task 8: The voice is the wind: the corona (`room-corona.js`)

**Files:**
- Create: `js/room-corona.js`
- Modify: `index.html` (script tag after `js/room-walk.js`)

**Interfaces:**
- Consumes: `ctx.amp` and `ctx.ampSlow` (the speech envelope, smoothed in `room.js`), `ctx.speaker`, `ctx.playing`, `ctx.reduce`, `sky.cssVar`, `sky.sizeCanvas`, `ink.guideColor`. The same envelope already drives the sky's mist and the grass's lean in `room-sky.js`.
- Produces: a room feature named `corona`. It draws `#corona` (a glow and 96 bars that swell with the voice, in the speaker's color), adds a ripple when the speaker changes, and turns the seal: faster while speaking, slowly when paused, not at all under reduced motion.

- [ ] **Step 1: Write `js/room-corona.js`**

`draw` is the mockup's `drawCorona`.

```js
(function (root) {
  'use strict';
  var P = root.Pilgrim, doc = root.document;
  var corona = { canvas: null, lastSpeaker: '', ripples: [], spin: 0 };

  function hexA(color, a) {
    if (color.charAt(0) !== '#') return color;
    var n = parseInt(color.slice(1), 16);
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a.toFixed(3) + ')';
  }
  function voiceColor(ctx, spk) {
    if (spk === 'A') return P.sky.cssVar('--voice-a');
    if (spk === 'B') return P.sky.cssVar('--voice-b');
    var theme = P.theme.current();
    return theme === 'light' ? P.sky.cssVar('--voice-solo') : P.ink.guideColor(ctx.ep.guide, theme);
  }
  function size() {
    corona.canvas = doc.getElementById('corona');
    P.sky.sizeCanvas(corona.canvas);
  }
  function draw(ctx, time) {
    var c2d = corona.canvas.getContext('2d'), w = corona.canvas.clientWidth, h = corona.canvas.clientHeight, cx = w / 2, cy = h / 2;
    var base = doc.getElementById('room-seal').clientWidth / 2 + 8, col = voiceColor(ctx, ctx.speaker), amp = ctx.amp;
    c2d.clearRect(0, 0, w, h);
    var glow = c2d.createRadialGradient(cx, cy, base * .6, cx, cy, base + 110);
    glow.addColorStop(0, hexA(col, 0)); glow.addColorStop(.4, hexA(col, .16 * amp)); glow.addColorStop(1, hexA(col, 0));
    c2d.fillStyle = glow; c2d.beginPath(); c2d.arc(cx, cy, base + 110, 0, 6.283); c2d.fill();
    c2d.lineCap = 'round';
    c2d.lineWidth = 1.6;
    for (var i = 0; i < 96; i++) {
      var a = i / 96 * 6.283 + corona.spin * .0174, n = .5 + .5 * Math.sin(i * 1.7 + time * 3.1) * Math.cos(i * .53 - time * 1.3), len = 3 + amp * 52 * (.3 + .7 * n);
      c2d.strokeStyle = hexA(col, .25 + .5 * amp * n);
      c2d.beginPath(); c2d.moveTo(cx + Math.cos(a) * base, cy + Math.sin(a) * base); c2d.lineTo(cx + Math.cos(a) * (base + len), cy + Math.sin(a) * (base + len)); c2d.stroke();
    }
    corona.ripples = corona.ripples.filter(function (r) { return time - r.t < 1.6; });
    corona.ripples.forEach(function (r) {
      var k = (time - r.t) / 1.6;
      c2d.strokeStyle = hexA(r.color, .55 * (1 - k)); c2d.lineWidth = 2 * (1 - k) + .4;
      c2d.beginPath(); c2d.arc(cx, cy, base + k * 150, 0, 6.283); c2d.stroke();
    });
  }

  P.room.register({
    name: 'corona',
    show: size,
    layout: size,
    episode: function () { corona.lastSpeaker = ''; corona.ripples = []; },
    tick: function (ctx, dt, time) {
      if (!ctx.open || !corona.canvas) return false;
      if (ctx.speaker !== corona.lastSpeaker) {
        if (corona.lastSpeaker && ctx.speaker && ctx.playing && !ctx.reduce) corona.ripples.push({ t: time, color: voiceColor(ctx, ctx.speaker) });
        corona.lastSpeaker = ctx.speaker;
      }
      if (!ctx.reduce) {
        corona.spin += dt * (ctx.playing ? 5 + ctx.ampSlow * 14 : .6);
        doc.getElementById('room-seal').style.transform = 'rotate(' + corona.spin.toFixed(2) + 'deg)';
      }
      draw(ctx, ctx.reduce ? 0 : time);
      return false;
    }
  });
})(this);
```

- [ ] **Step 2: Load it and verify**

Add `<script src="js/room-corona.js"></script>` after `js/room-walk.js`. Run `node --test`.

```bash
cat > .shots/room-corona.js <<'PROBE'
const wait = ms => new Promise(r => setTimeout(r, ms));
const inked = () => { const c = document.getElementById('corona'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 20) n++; return n; };
document.getElementById('room-state').click();
await wait(2500);
const speaking = inked(), spin1 = document.getElementById('room-seal').style.transform;
await wait(500);
const spin2 = document.getElementById('room-seal').style.transform;
document.getElementById('room-state').click();
await wait(1500);
return { speaking, paused: inked(), turning: spin1 !== spin2, transform: spin2 };
PROBE
node scripts/probe.mjs 'http://localhost:8000/#listen-11@95' .shots/room-corona.js 1280 900 --theme=dark --settle=3000
node scripts/probe.mjs 'http://localhost:8000/#listen-11@95' .shots/room-corona.js 1280 900 --theme=dark --settle=3000 --reduced-motion
```

Expected:
- Normal run: `speaking` is clearly larger than `paused` (the bars swell with the voice and settle when paused), and `turning` is `true`.
- Reduced motion: `transform` is empty and the two counts are equal (a still ring).

- [ ] **Step 3: Commit**

```bash
git add js/room-corona.js index.html
git commit -m "feat(listening-room): the seal's corona swells with the voice"
```

---

### Task 9: The gift and keep walking (`room-ending.js`)

**Files:**
- Create: `js/room-ending.js`
- Modify: `index.html` (script tag after `js/room-corona.js`), `css/room.css` (append)

**Interfaces:**
- Consumes: the `ended` and `episode` hooks; `ctx.newer()`, `ctx.openWalk(n)`, `ctx.closeRoom()`, `ctx.leaving` (honored by the walk band), `ctx.track`, `ctx.reduce`; `ink.whisperCategory/WHISPER_GLYPHS/escapeHtml`; `captions.gapCaption/capitalize`; `resume.setFlag`.
- Produces: a room feature named `ending`.
  - **When the audio ends:** the seal dims, the transport and words hide, and the episode's whisper glyph falls in its category color with "A whisper of *category*, left for you at the end of the path. *tap to receive*".
  - **Tapping the glyph:** it blooms, the whisper plays (`whisper_played`; `whisper-received-N` once it ends), then the echo-chime plays at 0.38.
  - **The card:** 1.6 s later it shows the gap caption to the next newer walk, its title, *keep walking* and *rest here*. At the newest walk: "This is the newest walk. The next one has not been walked yet." with *back to the path*.
  - **Keep walking:** the gap caption drifts across the sky, the pilgrims walk off, the room fades, and the newer walk opens and plays.
  - **No whisper:** the card shows right away.

- [ ] **Step 1: Write `js/room-ending.js`**

This is the mockup's `showEnding`, its whisper-leaf click, `showKeepWalking` and `walkOn`. Colors come from the theme's `--whisper-<category>` tokens.

```js
(function (root) {
  'use strict';
  var P = root.Pilgrim, doc = root.document, esc = P.ink.escapeHtml;
  var CHIME = 'https://cdn.pilgrimapp.org/audio/bell/echo-chime.aac';
  var wired = false;

  function $(id) { return doc.getElementById(id); }
  function gap(newer, older) { return P.captions.capitalize(P.captions.gapCaption(newer.date, older.date)); }
  function reset(ctx) {
    $('ending').className = 'ending';
    ctx.el.classList.remove('ending-on');
    $('whisper-leaf').className = 'whisper-leaf';
    $('whisper-leaf').innerHTML = '';
    $('whisper-line').className = 'whisper-line';
    $('whisper-line').innerHTML = '';
    $('keep').className = 'keep';
    $('keep').innerHTML = '';
  }
  function showKeepWalking(ctx) {
    var ep = ctx.ep, newer = ctx.newer(), keep = $('keep');
    keep.innerHTML = newer
      ? '<p class="keep-gap">' + esc(gap(newer, ep)) + '…</p><p class="keep-next">Episode ' + newer.number + ' · <em>' + esc(newer.title) + '</em></p>' +
        '<div class="keep-actions"><button type="button" class="primary" data-keep="go">keep walking</button><button type="button" data-keep="rest">rest here</button></div>'
      : '<p class="keep-gap">This is the newest walk.</p><p class="keep-next">The next one has not been walked yet.</p>' +
        '<div class="keep-actions"><button type="button" class="primary" data-keep="rest">back to the path</button></div>';
    $('whisper-line').classList.add('gone');
    keep.classList.add('show');
    keep.querySelector('button').focus({ preventScroll: true });
  }
  function showEnding(ctx) {
    var ep = ctx.ep, cat = P.ink.whisperCategory(ep.whisper);
    reset(ctx);
    ctx.el.classList.add('ending-on');
    $('ending').classList.add('on');
    if (!cat) { showKeepWalking(ctx); return; }
    $('ending').style.setProperty('--wc', 'var(--whisper-' + cat + ')');
    $('whisper-leaf').innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true">' + P.ink.WHISPER_GLYPHS[cat] + '</svg>';
    $('whisper-leaf').setAttribute('aria-label', 'Receive the whisper of ' + cat);
    $('whisper-line').innerHTML = '<span style="color:var(--whisper-' + cat + ')">A whisper of ' + esc(cat) + '</span>, left for you at the end of the path.<em>tap to receive</em>';
    setTimeout(function () {
      $('whisper-line').classList.add('show');
      if (ctx.open) $('whisper-leaf').focus({ preventScroll: true });
    }, ctx.reduce ? 0 : 4200);
  }
  function receive(ctx) {
    var leaf = $('whisper-leaf'), ep = ctx.ep, cat = P.ink.whisperCategory(ep.whisper), done = false;
    if (!cat || leaf.classList.contains('received')) return;
    leaf.classList.add('received');
    $('whisper-line').innerHTML = '<span style="color:var(--whisper-' + cat + ')">Received.</span><em>carry it with you</em>';
    var whisper = new root.Audio(ep.whisper);
    function next() {
      if (done) return;
      done = true;
      var chime = new root.Audio(CHIME);
      chime.volume = .38;
      chime.play().catch(function () {});
      setTimeout(function () { if (ctx.ending && ctx.ep === ep) showKeepWalking(ctx); }, 1600);
    }
    whisper.addEventListener('ended', function () { P.resume.setFlag('whisper-received-' + ep.number); next(); });
    whisper.addEventListener('error', next);
    whisper.play().then(function () { ctx.track('whisper_played', { number: ep.number, title: ep.title, category: cat }); }, next);
    setTimeout(next, 14000);
  }
  function walkOn(ctx, newer) {
    var drift = $('sky-drift');
    reset(ctx);
    drift.textContent = gap(newer, ctx.ep) + '…';
    if (ctx.reduce) { ctx.openWalk(newer.number); return; }
    drift.classList.remove('go');
    void drift.offsetWidth;
    drift.classList.add('go');
    ctx.leaving = root.performance.now();
    P.loop.wake(3.6);
    setTimeout(function () { ctx.el.classList.add('changing'); }, 2600);
    setTimeout(function () { ctx.el.classList.remove('changing'); ctx.openWalk(newer.number); }, 3500);
  }
  function wire(ctx) {
    if (wired) return;
    wired = true;
    $('whisper-leaf').addEventListener('click', function () { receive(ctx); });
    $('keep').addEventListener('click', function (e) {
      var b = e.target.closest('[data-keep]');
      if (!b) return;
      if (b.dataset.keep === 'go' && ctx.newer()) walkOn(ctx, ctx.newer());
      else { reset(ctx); ctx.closeRoom(); }
    });
  }

  P.room.register({
    name: 'ending',
    episode: function (ctx) { wire(ctx); reset(ctx); ctx.el.classList.remove('changing'); },
    ended: function (ctx) { wire(ctx); showEnding(ctx); }
  });
})(this);
```

- [ ] **Step 2: Append the ending styles to `css/room.css`**

```css
.room.changing { opacity: 0; transition: opacity .9s ease; }
.sky-drift { position: absolute; top: 26vh; left: 0; white-space: nowrap; font-style: italic; font-size: clamp(30px, 3.6vw, 52px); color: rgba(var(--ink-rgb), .5); pointer-events: none; opacity: 0; z-index: 3; }
.sky-drift.go { animation: drift 7.5s ease-in-out forwards; }
@keyframes drift { 0% { opacity: 0; transform: translateX(100vw); } 15% { opacity: .9; } 80% { opacity: .7; } 100% { opacity: 0; transform: translateX(-60vw); } }
.ending { position: absolute; inset: 0; z-index: 7; pointer-events: none; }
.ending.on { pointer-events: auto; }
.ending:not(.on) .whisper-leaf, .ending:not(.on) .keep button { visibility: hidden; }
.whisper-leaf { position: absolute; left: 50%; top: 0; width: 76px; height: 76px; margin-left: -38px; color: var(--wc); opacity: 0; filter: drop-shadow(0 0 14px var(--wc)); }
.whisper-leaf svg { width: 100%; height: 100%; }
.ending.on .whisper-leaf { animation: leaf-fall 5.2s cubic-bezier(.3, .1, .3, 1) forwards; }
@keyframes leaf-fall { 0% { opacity: 0; transform: translate(-120px, -40px) rotate(-40deg); } 12% { opacity: 1; } 35% { transform: translate(70px, calc(var(--land) * .5)) rotate(25deg); } 60% { transform: translate(-50px, calc(var(--land) * .8)) rotate(-14deg); } 82% { transform: translate(14px, calc(var(--land) * .95)) rotate(6deg); } 100% { opacity: 1; transform: translate(0, var(--land)) rotate(0); } }
.whisper-leaf.received { animation: bloom 2.6s ease-out forwards !important; }
@keyframes bloom { 0% { opacity: 1; transform: translate(0, var(--land)) scale(1); } 40% { transform: translate(0, var(--land)) scale(1.7); filter: drop-shadow(0 0 30px var(--wc)); } 100% { opacity: .9; transform: translate(0, var(--land)) scale(1.15); } }
.whisper-line { position: absolute; left: 50%; top: calc(var(--land) + 94px); transform: translateX(-50%); width: min(560px, 88vw); text-align: center; font-style: italic; font-size: 22px; color: rgba(var(--ink-rgb), .85); opacity: 0; transition: opacity 1.4s; margin: 0; }
.whisper-line em { display: block; font-family: var(--ui); font-style: normal; font-size: 11.5px; letter-spacing: .16em; text-transform: uppercase; color: var(--ink-muted); margin-top: 10px; }
.whisper-line.show { opacity: 1; }
.whisper-line.show.gone { opacity: 0; }
.keep { position: absolute; left: 50%; top: calc(var(--land) + 94px); transform: translateX(-50%); text-align: center; opacity: 0; transition: opacity 1.4s; width: min(560px, 88vw); }
.keep.show { opacity: 1; }
.keep-gap { font-style: italic; font-size: 20px; color: var(--ink-muted); margin: 0; }
.keep-next { font-size: 26px; margin: 4px 0 18px; }
.keep-next em { font-weight: 400; }
.keep-actions { display: flex; gap: 14px; justify-content: center; }
.keep-actions button { font-family: var(--ui); font-size: 12px; letter-spacing: .12em; text-transform: uppercase; padding: 10px 18px; border-radius: 22px; border: 1px solid rgba(var(--ink-rgb), .3); color: rgba(var(--ink-rgb), .85); }
.keep-actions button.primary { border-color: var(--vermilion); color: var(--ink); background: rgba(194, 78, 54, .14); }
@media (prefers-reduced-motion: reduce) {
  .ending.on .whisper-leaf, .whisper-leaf.received { animation: none !important; opacity: 1; transform: translate(0, var(--land)); }
  .sky-drift.go { animation: none; }
  .whisper-line, .keep, .room.changing { transition: none; }
}
```

- [ ] **Step 3: Load it and verify**

Add `<script src="js/room-ending.js"></script>` after `js/room-corona.js`. Run `node --test`. The probe starts Episode 13 two seconds before its end, receives the gift and keeps walking:

```bash
cat > .shots/room-ending.js <<'PROBE'
const wait = ms => new Promise(r => setTimeout(r, ms));
const events = [];
window.umami = { track: (name, props) => events.push(name) };
document.getElementById('room-state').click();
await wait(7000);
const ending = { on: document.getElementById('ending').className, line: document.getElementById('whisper-line').textContent, leafFocused: document.activeElement.id };
document.getElementById('whisper-leaf').click();
await wait(16500);
const card = { keep: document.getElementById('keep').textContent, focused: document.activeElement.textContent };
document.querySelector('[data-keep="go"]').click();
await wait(5000);
return { ending, card, now: Pilgrim.room.current.state(), title: document.getElementById('room-title').textContent, events, received: localStorage.getItem('whisper-received-13') };
PROBE
node scripts/probe.mjs 'http://localhost:8000/#listen-13@2447' .shots/room-ending.js 1280 900 --theme=dark --settle=3000 --problems
```

Expected:
- `ending.on` contains `on`. The line reads "A whisper of play, left for you at the end of the path. tap to receive", and focus is on `whisper-leaf`.
- The card reads "Two months passed…Episode 14 · Warmth Of Analog…keep walking…rest here", with focus on *keep walking*.
- After keep walking, `now.episode` is 14, the title is "Warmth Of Analog", `events` includes `episode_ended` and `whisper_played`, and `received` is `'1'`.

Run it again on `#listen-14@3118` (the newest). Expected: the card reads "This is the newest walk. The next one has not been walked yet." with *back to the path*.

- [ ] **Step 4: Commit**

```bash
git add js/room-ending.js css/room.css index.html
git commit -m "feat(listening-room): the whisper's gift at the end, then keep walking"
```

---

### Task 10: The dock (`dock.js`)

**Files:**
- Create: `js/dock.js`
- Modify: `index.html` (markup and script tag), `css/room.css` (append), `js/site.js` (mount)

**Interfaces:**
- Consumes: the player, `pilgrim:room` events, `PilgrimSeal.generate`, `ink.guideColor`, `captions.clock`, `loop`.
- Produces: `Pilgrim.dock.mount({ player, onOpen(number) })`. The dock shows when the room closes while the player is playing, and hides when the room opens. It has:
  - a progress ring around the turning seal
  - the title and "m:ss of h:mm:ss · walking/resting"
  - a play/pause toggle
  - tapping the seal or the title reopens the room, keeping the play state

  While the dock shows, `body.docked` lifts the phone scroll-sound pill above it.

- [ ] **Step 1: Add the markup**

In `index.html`, directly after the room's closing `</div>`:

```html
  <div class="dock" id="dock" aria-label="Now playing" aria-hidden="true" inert>
    <button class="dock-seal" id="dock-open" type="button" aria-label="Return to the Listening Room">
      <svg class="ring" viewBox="0 0 54 54" aria-hidden="true"><circle cx="27" cy="27" r="25" fill="none" style="stroke:rgba(var(--ink-rgb),.15)" stroke-width="1.5"/><circle id="dock-ring" cx="27" cy="27" r="25" fill="none" style="stroke:var(--vermilion)" stroke-width="1.8" stroke-linecap="round" pathLength="1000" stroke-dasharray="0 1000"/></svg>
      <span class="inner" id="dock-seal-inner"></span>
    </button>
    <button class="dock-text" id="dock-open-2" type="button"><span class="dock-title" id="dock-title"></span><span class="dock-time" id="dock-time"></span></button>
    <button class="dock-toggle" id="dock-toggle" type="button" aria-label="Pause"></button>
  </div>
```

Add `<script src="js/dock.js"></script>` after `js/room-ending.js`.

- [ ] **Step 2: Write `js/dock.js`**

`tick` is the mockup's `updateDock`.

```js
(function (root) {
  'use strict';
  var P = root.Pilgrim, doc = root.document;
  var PLAY_ICON = '<svg viewBox="0 0 10 12" aria-hidden="true"><path d="M0 0L10 6L0 12Z"/></svg>';
  var PAUSE_ICON = '<svg viewBox="0 0 10 12" aria-hidden="true"><path d="M0 0h3.4v12H0zM6.6 0H10v12H6.6z"/></svg>';

  function mount(opts) {
    var el = doc.getElementById('dock'), player = opts.player, visible = false, spin = 0, lastPlaying = null;
    var reduce = root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function $(id) { return doc.getElementById(id); }
    function show() {
      var ep = player.episode();
      if (!ep) return;
      $('dock-seal-inner').innerHTML = root.PilgrimSeal.generate(ep, 44, P.ink.guideColor(ep.guide, P.theme.current()));
      $('dock-title').textContent = ep.title;
      visible = true;
      lastPlaying = null;
      el.classList.add('show');
      el.removeAttribute('inert');
      el.setAttribute('aria-hidden', 'false');
      doc.body.classList.add('docked');
      P.loop.wake(1);
    }
    function hide() {
      visible = false;
      el.classList.remove('show');
      el.setAttribute('inert', '');
      el.setAttribute('aria-hidden', 'true');
      doc.body.classList.remove('docked');
    }
    function reopen() {
      var ep = player.episode();
      if (ep) opts.onOpen(ep.number);
    }
    function tick(dt) {
      if (!visible) return false;
      var ep = player.episode(), t = player.time(), playing = player.playing();
      $('dock-ring').setAttribute('stroke-dasharray', (t / ep.duration * 1000).toFixed(1) + ' 1000');
      $('dock-time').textContent = P.captions.clock(t) + ' of ' + P.captions.clock(ep.duration) + (playing ? ' · walking' : ' · resting');
      if (playing !== lastPlaying) {
        lastPlaying = playing;
        $('dock-toggle').innerHTML = playing ? PAUSE_ICON : PLAY_ICON;
        $('dock-toggle').setAttribute('aria-label', playing ? 'Pause' : 'Play');
      }
      if (playing && !reduce) {
        spin += dt * 5;
        $('dock-seal-inner').style.transform = 'rotate(' + spin.toFixed(1) + 'deg)';
      }
      return playing;
    }
    $('dock-open').addEventListener('click', reopen);
    $('dock-open-2').addEventListener('click', reopen);
    $('dock-toggle').addEventListener('click', function () { player.toggle(); P.loop.wake(.5); });
    doc.addEventListener('pilgrim:room', function (e) {
      if (e.detail.open) hide();
      else if (player.playing()) show();
    });
    player.on(function (e) { if (visible && (e.type === 'play' || e.type === 'pause')) P.loop.wake(.5); });
    P.loop.add(tick);
    return { show: show, hide: hide };
  }

  (root.Pilgrim = root.Pilgrim || {}).dock = { mount: mount };
})(this);
```

- [ ] **Step 3: Mount it, and reopen without changing the play state**

In `js/site.js`, after `state.room = P.room.mount(...)` add:

```js
    P.dock.mount({ player: state.player, onOpen: function (n) { state.room.open(n, null, { paused: !state.player.playing() }); } });
```

- [ ] **Step 4: Append the dock styles to `css/room.css`**

```css
.dock { position: fixed; right: 22px; bottom: 22px; z-index: 45; display: flex; align-items: center; gap: 12px; padding: 8px 16px 8px 8px; border-radius: 40px; background: rgba(var(--paper-rgb), .86); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); border: 1px solid rgba(var(--ink-rgb), .14); box-shadow: 0 10px 40px rgba(0, 0, 0, .25); transform: translateY(140%); transition: transform .7s cubic-bezier(.2, .8, .2, 1); }
.dock.show { transform: translateY(0); }
.dock-seal { position: relative; width: 54px; height: 54px; flex: none; }
.dock-seal .ring { position: absolute; inset: 0; transform: rotate(-90deg); }
.dock-seal .inner { position: absolute; inset: 5px; }
.dock-seal .inner svg { width: 44px; height: 44px; display: block; }
.dock-text { text-align: left; line-height: 1.2; }
.dock-title { display: block; font-style: italic; font-size: 17px; }
.dock-time { font-family: var(--ui); font-size: 11.5px; color: var(--ink-muted); }
.dock-toggle { width: 30px; height: 30px; border-radius: 50%; border: 1px solid rgba(var(--ink-rgb), .3); display: grid; place-items: center; }
.dock-toggle svg { width: 10px; height: 10px; fill: currentColor; }
@media (max-width: 760px) {
  .dock { left: 12px; right: 12px; bottom: 12px; }
  .dock-text { flex: 1; min-width: 0; }
  .dock-title { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  body.docked .scroll-sound-invite, body.docked .scroll-sound-mute { bottom: 96px; }
}
@media (prefers-reduced-motion: reduce) {
  .dock { transition: none; }
}
```

Also append `'.dock-time'` to `SMALL_TEXT` in `js/contrast.test.js`.

- [ ] **Step 5: Verify**

Run `node --test`.

```bash
cat > .shots/room-dock.js <<'PROBE'
const wait = ms => new Promise(r => setTimeout(r, ms));
const dock = document.getElementById('dock');
document.querySelector('.listen-act[data-listen="12"]').click();
await wait(2000);
document.getElementById('room-close').click();
await wait(1500);
const shown = { cls: dock.className, inert: dock.inert, title: document.getElementById('dock-title').textContent, time: document.getElementById('dock-time').textContent };
document.getElementById('dock-toggle').click();
await wait(600);
const paused = document.getElementById('dock-time').textContent;
document.getElementById('dock-open').click();
await wait(1200);
return { shown, paused, reopened: Pilgrim.room.current.state(), stillPaused: !Pilgrim.room.current.isPlaying(), dockAfter: dock.className };
PROBE
node scripts/probe.mjs http://localhost:8000/ .shots/room-dock.js 1280 900 --theme=dark --settle=3000 --problems
```

Expected:
- **After closing:**
  - `shown.cls` contains `show`, `inert` is `false`, and the title reads "Honor The Path".
  - The time reads "… · walking".
- **After the dock toggle:** it reads "… · resting".
- **After reopening:** the room is open on 12, playback is still paused, and the dock no longer has `show`.

Take a 390 × 844 shot with the dock showing: it spans the bottom edge, and the sound pill sits above it.

- [ ] **Step 6: Commit**

```bash
git add js/dock.js css/room.css js/contrast.test.js index.html js/site.js
git commit -m "feat(listening-room): a dock keeps the walk playing while you browse the road"
```

---

### Task 11: The lock screen (`lock-screen.js`)

**Files:**
- Create: `js/lock-screen.js`
- Modify: `index.html` (script tag after `js/dock.js`), `js/site.js` (bind)
- Test: `js/lock-screen.test.js`

**Interfaces:**
- Consumes: the player (`on`, `episode`, `time`, `rate`, `play`, `pause`, `skip`, `seek`).
- Produces: `Pilgrim.lockScreen.bind(player, { mediaSession, MediaMetadata, nextOf(ep) → ep | null, open(number), guideName(id) }) → boolean`. It returns `false` when Media Session is unavailable.
  - **On load:** sets metadata (title, "Pilgrim on the Path", "Episode N · Guide", artwork) and the next-track handler.
  - **Playback state:** follows play and pause.
  - **Position:** updated at most once a second.
  - **Actions:** play, pause, seekbackward −15, seekforward +30, seekto.

- [ ] **Step 1: Write the failing test**

```js
const test = require('node:test');
const assert = require('node:assert/strict');
const { bind } = require('./lock-screen.js');

function fakeSession() {
  return { handlers: {}, metadata: null, playbackState: 'none', position: null,
    setActionHandler(action, handler) { this.handlers[action] = handler; },
    setPositionState(state) { this.position = state; } };
}
class FakeMetadata { constructor(init) { Object.assign(this, init); } }
function fakePlayer(ep) {
  const calls = [], listeners = [];
  return {
    calls, emit: type => listeners.forEach(fn => fn({ type })),
    on: fn => listeners.push(fn), episode: () => ep, time: () => 120, rate: () => 1,
    play: () => calls.push('play'), pause: () => calls.push('pause'),
    skip: d => calls.push('skip ' + d), seek: t => calls.push('seek ' + t)
  };
}
const ep14 = { number: 14, title: 'Warmth Of Analog', guide: 'drift', duration: 3120, artworkUrl: 'https://cdn.pilgrimapp.org/podcast/ep14-artwork.png' };
const ep13 = { number: 13, title: 'The Final Exam', guide: 'drift', duration: 2449 };
const deps = (session, opened) => ({ mediaSession: session, MediaMetadata: FakeMetadata, nextOf: ep => (ep.number === 13 ? ep14 : null), open: n => opened.push(n), guideName: id => id[0].toUpperCase() + id.slice(1) });

test('loading a walk sets the lock-screen metadata', () => {
  const session = fakeSession(), player = fakePlayer(ep14);
  assert.equal(bind(player, deps(session, [])), true);
  player.emit('load');
  assert.equal(session.metadata.title, 'Warmth Of Analog');
  assert.equal(session.metadata.artist, 'Pilgrim on the Path');
  assert.equal(session.metadata.album, 'Episode 14 · Drift');
  assert.equal(session.metadata.artwork[0].src, ep14.artworkUrl);
  assert.deepEqual(session.position, { duration: 3120, playbackRate: 1, position: 120 });
});

test('lock-screen actions drive the player', () => {
  const session = fakeSession(), player = fakePlayer(ep14);
  bind(player, deps(session, []));
  session.handlers.play();
  session.handlers.pause();
  session.handlers.seekbackward();
  session.handlers.seekforward();
  session.handlers.seekto({ seekTime: 300 });
  assert.deepEqual(player.calls, ['play', 'pause', 'skip -15', 'skip 30', 'seek 300']);
});

test('next track keeps walking to the newer walk, and is cleared at the newest', () => {
  const session = fakeSession(), opened = [], older = fakePlayer(ep13);
  bind(older, deps(session, opened));
  older.emit('load');
  session.handlers.nexttrack();
  assert.deepEqual(opened, [14]);
  const newest = fakePlayer(ep14), session2 = fakeSession();
  bind(newest, deps(session2, opened));
  newest.emit('load');
  assert.equal(session2.handlers.nexttrack, null);
});

test('playback state follows the player', () => {
  const session = fakeSession(), player = fakePlayer(ep14);
  bind(player, deps(session, []));
  player.emit('play');
  assert.equal(session.playbackState, 'playing');
  player.emit('pause');
  assert.equal(session.playbackState, 'paused');
});

test('without Media Session nothing is bound', () => {
  assert.equal(bind(fakePlayer(ep14), { mediaSession: undefined, MediaMetadata: FakeMetadata }), false);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test js/lock-screen.test.js`
Expected: FAIL with `Cannot find module './lock-screen.js'`.

- [ ] **Step 3: Write `js/lock-screen.js`**

```js
(function (root) {
  'use strict';

  function bind(player, opts) {
    var session = opts.mediaSession, Metadata = opts.MediaMetadata, lastPosition = 0;
    if (!session || !Metadata) return false;
    function handle(action, handler) {
      try { session.setActionHandler(action, handler); } catch (e) {}
    }
    function position(force) {
      var ep = player.episode(), now = Date.now();
      if (!ep || !session.setPositionState || (!force && now - lastPosition < 1000)) return;
      lastPosition = now;
      try { session.setPositionState({ duration: ep.duration, playbackRate: player.rate(), position: Math.min(player.time(), ep.duration) }); } catch (e) {}
    }
    function nextTrack(ep) {
      var next = opts.nextOf(ep);
      handle('nexttrack', next ? function () { opts.open(next.number); } : null);
    }
    handle('play', function () { player.play(); });
    handle('pause', function () { player.pause(); });
    handle('seekbackward', function () { player.skip(-15); });
    handle('seekforward', function () { player.skip(30); });
    handle('seekto', function (details) { if (details && typeof details.seekTime === 'number') player.seek(details.seekTime); });
    player.on(function (e) {
      var ep = player.episode();
      if (!ep) return;
      if (e.type === 'load') {
        session.metadata = new Metadata({
          title: ep.title, artist: 'Pilgrim on the Path', album: 'Episode ' + ep.number + ' · ' + opts.guideName(ep.guide),
          artwork: ep.artworkUrl ? [{ src: ep.artworkUrl, type: 'image/png' }] : []
        });
        nextTrack(ep);
        position(true);
      }
      if (e.type === 'play') session.playbackState = 'playing';
      if (e.type === 'pause' || e.type === 'ended') session.playbackState = 'paused';
      if (e.type === 'time') position(false);
    });
    return true;
  }

  var api = { bind: bind };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else (root.Pilgrim = root.Pilgrim || {}).lockScreen = api;
})(this);
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `node --test js/lock-screen.test.js`
Expected: PASS, 5 tests. Then `node --test`.

- [ ] **Step 5: Bind it in `js/site.js`**

Add `<script src="js/lock-screen.js"></script>` after `js/dock.js` in `index.html`. In `site.js`, after the dock mount:

```js
    P.lockScreen.bind(state.player, {
      mediaSession: root.navigator.mediaSession, MediaMetadata: root.MediaMetadata,
      nextOf: state.room.newerOf, guideName: P.captions.guideName,
      open: function (n) { state.room.open(n); }
    });
```

Probe check: open 13 and return `{ title: navigator.mediaSession.metadata.title, album: navigator.mediaSession.metadata.album, state: navigator.mediaSession.playbackState }`. Expected: `"The Final Exam"`, `"Episode 13 · Drift"`, `"playing"`. On an iPhone (hands-on), the lock screen shows the artwork, and its skip buttons move 15 s back and 30 s forward.

- [ ] **Step 6: Commit**

```bash
git add js/lock-screen.js js/lock-screen.test.js js/site.js index.html
git commit -m "feat(listening-room): lock-screen controls and next walk through Media Session"
```

---

### Task 12: Let the room and the road share the air (`room.js`, `road.js`)

**Files:**
- Modify: `js/room.js`, `js/road.js`

**Interfaces:**
- Consumes: `pilgrim:whisper` (phase 1, from a station whisper), `pilgrim:room`, `Pilgrim.room.current.isPlaying()`.
- Produces:
  - A station whisper pauses the walk.
  - Opening the room stops a station whisper that is playing.
  - A seal's hover preview does not start while a walk is playing.

- [ ] **Step 1: Write the probe that shows the overlap (it should fail first)**

```bash
cat > .shots/share-air.js <<'PROBE'
const wait = ms => new Promise(r => setTimeout(r, ms));
document.querySelector('.listen-act[data-listen="12"]').click();
await wait(2000);
document.getElementById('room-close').click();
await wait(1200);
const before = Pilgrim.room.current.isPlaying();
document.querySelector('[data-whisper="13"]').click();
await wait(800);
return { before, afterWhisper: Pilgrim.room.current.isPlaying() };
PROBE
node scripts/probe.mjs http://localhost:8000/ .shots/share-air.js 1280 900 --theme=dark --settle=3000
```

Expected before the change: `{ before: true, afterWhisper: true }`, meaning the two sounds overlap.

- [ ] **Step 2: Pause the walk for a whisper, and silence a whisper when the room opens**

In `js/room.js`, after the `pilgrim:listen` listener, add:

```js
    doc.addEventListener('pilgrim:whisper', function () { player.pause(); });
```

In `js/road.js`, give the whisper player a way to stop from outside, and use it when the room opens. Change `return { toggle: toggle };` in `whisperPlayer` to `return { toggle: toggle, stop: stop };`. Then, in `wireActions`, after `recolorOnTheme(rootEl, eps);`, add:

```js
    root.document.addEventListener('pilgrim:room', function (e) { if (e.detail.open) whisperPlayer.stop(); });
```

In `hoverPreview`, change the first line of the `mouseenter` handler from `if (!interacted) return;` to:

```js
        if (!interacted || (P.room && P.room.current && P.room.current.isPlaying())) return;
```

- [ ] **Step 3: Re-run the probe**

Run the Step 1 command. Expected: `{ before: true, afterWhisper: false }`.

Then check the hover preview with an `--init` that counts audio elements: `window.__audios = 0; const A = window.Audio; window.Audio = function (src) { window.__audios++; return new A(src); };`. The probe starts a walk, closes the room, records a pointerdown, dispatches `mouseenter` on `.station-seal[data-seal="11"]`, waits 2.5 s, and returns `window.__audios`. Expected: no new audio beyond the walk's own.

- [ ] **Step 4: Commit**

```bash
git add js/room.js js/road.js
git commit -m "feat(listening-room): whispers and previews never talk over a walk"
```

---

### Task 13: Full verification and the README

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Run every test**

Run: `node --test`
Expected: all suites pass.

- [ ] **Step 2: Analytics contract**

Write `.shots/stub-umami.js` (the probe blocks the analytics host, so this stub stays in place):

```js
window.umami = { track: (name, props) => { (window.__events = window.__events || []).push([name, props]); } };
```

```bash
cat > .shots/analytics.js <<'PROBE'
const wait = ms => new Promise(r => setTimeout(r, ms));
const band = document.getElementById('room-walk');
const seekTo = seconds => {
  const b = band.getBoundingClientRect(), x = b.left + b.width * .06 + seconds / 3120 * b.width * .88, y = b.top + b.height * .6;
  band.dispatchEvent(new PointerEvent('pointerdown', { clientX: x, clientY: y, pointerId: 1, bubbles: true }));
  band.dispatchEvent(new PointerEvent('pointerup', { clientX: x, clientY: y, pointerId: 1, bubbles: true }));
};
document.getElementById('room-state').click();
await wait(4000);
document.getElementById('room-state').click();
await wait(600);
document.getElementById('room-state').click();
await wait(600);
seekTo(3116);
await wait(6000);
return window.__events.map(([name, props]) => [name, props.percent || '', props.number, props.guide || '']);
PROBE
node scripts/probe.mjs 'http://localhost:8000/#listen-14@775' .shots/analytics.js 1280 900 --theme=dark --settle=3000 --init=.shots/stub-umami.js
```

Expected:
- These `episode_*` events, in this order: `episode_play`, `episode_progress` 25, `episode_pause`, `episode_resume`, `episode_progress` 50, `episode_progress` 75, `episode_ended`. Each carries `14` and `drift`.
- `transcript_open` appears exactly once, anywhere in the list, without a guide.
- Nothing else.

- [ ] **Step 3: Screens**

For each theme in day, night and star, at 1280 × 900 and 390 × 844, shoot the room on `#listen-11@95` after pressing play and waiting 2.5 s (`--shot=`). Check against the mockup's room:
- header, moon and caption (hidden on phones), seal with corona, transport
- the read-along line with the speaker label in its color
- the walk band with two lanterns, and the time row
- the sky's season and weather

Text must read clearly in every theme.

- [ ] **Step 4: Reduced motion, errors and keyboard**

Run these probes:
- **Reduced motion:** open `#listen-11@95` with `--reduced-motion` and press play. Expected: no seal rotation, sky drawn once, no walker `walking` class, and words still highlight.
- **Blocked audio:** use `--block=*ep11.m4a*`. Expected: the error line and *Try again*.
- **Blocked transcript:** use `--block=*transcripts/ep11.json*`. Expected: the walk plays, and the read-along and status show "on the path".
- **Keyboard:** use `--tabs=` from the open room. Expected: focus cycles only inside the room (the close button, seal, transport, band, and the ending's buttons when shown), and never reaches the road.
- **Console:** `--problems` shows nothing across these runs except the deliberately blocked requests.

- [ ] **Step 5: Performance**

The probe opens a walk and plays it for 10 s, wrapping `requestAnimationFrame` to count frames and running a `PerformanceObserver` for long tasks. Expected: no long task over 50 ms. Then close the room and pause from the dock. Expected: after 2 s the frame count stops growing, so the loop sleeps.

- [ ] **Step 6: Update `README.md`**

Replace the paragraph that begins "The site is the Night Road:" with:

```markdown
The site is the Night Road: an ink-wash night scene under tonight's real moon, then every episode as a station on a brush-stroke path, newest first. Listening opens the Listening Room, where the walk itself is the player: the walk date's sky, a two-voice read-along synced to the words, a seal that breathes with the voice, the whisper's gift at the end and a way to keep walking to the next walk. It is drawn with plain HTML, CSS and JavaScript, with no framework and no npm dependencies. Episodes come from `episodes/episodes.json` and their transcripts from `episodes/transcripts/`, both written by the publishing pipeline; `episodes/voices.json` holds the lines that drift across the hero.
```

- [ ] **Step 7: Commit**

```bash
git add README.md
git commit -m "docs: describe the Listening Room"
```

**Hands-on before Release 1 (needs a real device or the live site):**
- **iPhone:** lock-screen artwork and controls, background playback, and scrolling during the arrival.
- **Safari:** private mode, and the full-height road line.
- **Real pointer:** the hover preview and the expired-walk fade.
- **Live site after merge:** the scroll sound on `podcast.pilgrimapp.org`, and the shared theme cookie with the landing.

