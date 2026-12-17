// Runs the Listening Room's browser checks in real-time headless Chrome (scripts/probe.mjs) against
// a local preview: `node scripts/build.mjs && python3 -m http.server 8000 -d _site`, then `node scripts/check-room.mjs [base-url] [name-filter]`.
// Each check in scripts/room-checks/ returns { ok, ...details }; the run fails if any check isn't ok.
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const base = (process.argv[2] || 'http://localhost:8000').replace(/\/$/, '');
const only = process.argv[3] || '';
const checks = join(here, 'room-checks');
const night = ['--theme=dark', '--settle=3000'];
const init = name => '--init=' + join(checks, 'init-' + name + '.js');

const LAYOUT_SIZES = [[1280, 900], [1440, 800], [1280, 720], [1024, 680], [1366, 650], [390, 844], [390, 667], [375, 667], [375, 548], [844, 390], [667, 375]];
const CASES = [
  { name: 'open and close', page: '/', file: 'open-and-close.js' },
  { name: 'deep link opens paused and closes in place', page: '/#listen-12@600', file: 'deep-link-close.js' },
  { name: 'Back closes the room', page: '/', file: 'back-closes.js' },
  { name: 'switching walks keeps one history entry', page: '/#listen-13@600', file: 'switch-keeps-one-entry.js' },
  { name: 'blocked audio offers Try again', page: '/', file: 'blocked-audio.js', flags: ['--block=*ep14.m4a*'] },
  { name: 'a late transcript never replaces the current walk', page: '/', file: 'late-transcript.js', flags: [init('slow-ep14')] },
  { name: 'no transcript still plays', page: '/#listen-11@95', file: 'no-transcript.js', flags: ['--block=*transcripts/ep11.json*'] },
  { name: 'analytics events in order', page: '/#listen-14@778', file: 'analytics-order.js', flags: [init('stub-umami')] },
  { name: 'closing during keep walking stays closed', page: '/#listen-13@2447', file: 'keep-walking-close.js' },
  { name: 'the gift whisper stops when the room closes', page: '/#listen-4@5660', file: 'gift-stops-on-close.js', flags: [init('keep-audio')] },
  { name: 'a station whisper yields to the walk', page: '/', file: 'station-whisper-yields.js' },
  { name: 'replay leaves the ending; close stays reachable', page: '/#listen-14@3118', file: 'ending-replay-and-close.js' },
  { name: 'a walk that ends in the dock keeps its gift', page: '/', file: 'dock-keeps-gift.js' },
  { name: 'closing a dock-opened room keeps focus on the road', page: '/', file: 'dock-close-focus.js' },
  { name: 'keys: modifiers pass through, slider keys work', page: '/#listen-11@600', file: 'keys.js' },
  { name: 'close target on a phone', page: '/#listen-11@600', file: 'close-target.js', size: [390, 844] },
  { name: 'close target on a desktop', page: '/#listen-11@600', file: 'close-target.js' },
  { name: 'a broken feature does not stop the room', page: '/#listen-11@95', file: 'broken-feature.js' },
  { name: 'keep walking leaves focus on play', page: '/#listen-13@2447', file: 'keep-walking-focus.js' },
  { name: "the dock's seal follows the theme", page: '/', file: 'dock-seal-theme.js', flags: [init('breeze-12')] },
  { name: 'any tap starts a deep-linked walk', page: '/#listen-12@600', file: 'tap-starts-deep-link.js' },
  { name: 'the frame loop sleeps while the dock plays', page: '/', file: 'dock-lets-loop-sleep.js' },
  { name: 'an episode page prints its transcript and listens from a time', page: '/ep/11-stories-we-tell/', file: 'episode-page.js' },
  { name: 'a deep link on an episode page opens paused and closes in place', page: '/ep/12-honor-the-path/#listen-12@600', file: 'episode-deep-link.js' },
  { name: 'an expired walk link turns into its note', page: '/ep/14-warmth-of-analog/', file: 'episode-expired-walk.js', flags: ['--date=2028-01-01T12:00:00'] },
  { name: 'an episode page plays without the episode list', page: '/ep/12-honor-the-path/', file: 'episode-without-list.js', flags: ['--block=*episodes/episodes.json*'] },
  { name: 'the home page keeps its written stations when the episode list fails', page: '/', file: 'home-without-list.js', flags: ['--block=*episodes/episodes.json*'] },
  { name: 'focus returns to a time button tapped without focus (as Safari taps)', page: '/ep/11-stories-we-tell/', file: 'episode-unfocused-tap.js' },
  ...LAYOUT_SIZES.map(size => ({ name: 'read-along clear of the walk at ' + size.join('×'), page: '/#listen-11@95', file: 'layout-clear.js', size })),
  ...LAYOUT_SIZES.map(size => ({ name: "guide's welcome clear of the walk at " + size.join('×'), page: '/#listen-9@20', file: 'intro-clear.js', size }))
].filter(c => c.name.includes(only));

function run(c) {
  const [w, h] = c.size || [1280, 900];
  const args = [join(here, 'probe.mjs'), base + c.page, join(checks, c.file), String(w), String(h), ...night, ...(c.flags || [])];
  return new Promise(resolve => {
    const child = spawn(process.execPath, args);
    let out = '';
    child.stdout.on('data', d => { out += d; });
    child.stderr.on('data', d => { out += d; });
    child.on('close', () => {
      let result;
      try { result = JSON.parse(out); } catch { result = { ok: false, output: out.trim().slice(0, 400) }; }
      resolve({ c, result });
    });
  });
}

let failed = 0;
const queue = CASES.slice();
async function worker() {
  for (let c = queue.shift(); c; c = queue.shift()) {
    const { result } = await run(c);
    if (!result.ok) failed++;
    console.log((result.ok ? 'ok    ' : 'FAIL  ') + c.name + (result.ok ? '' : '\n      ' + JSON.stringify(result)));
  }
}
await Promise.all([1, 2, 3, 4].map(worker));
console.log(`${CASES.length - failed}/${CASES.length} room checks passed`);
process.exit(failed ? 1 : 0);
