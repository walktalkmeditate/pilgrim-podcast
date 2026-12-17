const test = require('node:test');
const assert = require('node:assert/strict');
const { createPlayer, RATES } = require('./player.js');

class FakeAudio extends EventTarget {
  constructor() { super(); this.src = ''; this.currentTime = 0; this.paused = true; this.ended = false; this.playbackRate = 1; this.rejectPlay = false; }
  play() {
    if (this.rejectPlay) return Promise.reject(this.rejectPlay instanceof Error ? this.rejectPlay : new Error('blocked'));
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
  assert.deepEqual([s.player.cycleRate(), s.player.cycleRate(), s.player.cycleRate(), s.player.cycleRate(), s.player.cycleRate()], [1.25, 1.5, 1.75, 2, 1]);
  assert.deepEqual(RATES, [1, 1.25, 1.5, 1.75, 2]);
});

test('an audio error is tracked and reported', () => {
  const s = setup();
  s.player.load(ep);
  s.audio.dispatchEvent(new Event('error'));
  assert.equal(s.events[0][0], 'episode_play_failed');
  assert.ok(s.seen.includes('error'));
});

function abortError() { return Object.assign(new Error('The play() request was interrupted'), { name: 'AbortError' }); }

test('pausing before the audio has loaded is not a failure', async () => {
  const s = setup();
  s.player.load(ep);
  s.audio.rejectPlay = abortError();
  assert.equal(await s.player.play(), false);
  assert.deepEqual(s.events.map(e => e[0]), []);
  assert.ok(!s.seen.includes('error'));
});

test('a late rejection for the previous walk is not blamed on the next one', async () => {
  const s = setup();
  let reject;
  s.audio.play = () => new Promise((res, rej) => { reject = rej; });
  s.player.load(ep);
  const attempt = s.player.play();
  await Promise.resolve();
  s.player.load({ number: 13, title: 'The Final Exam', guide: 'drift', duration: 2449, audioUrl: 'https://cdn.example/ep13.m4a' });
  reject(new Error('NotSupportedError'));
  assert.equal(await attempt, false);
  assert.deepEqual(s.events.map(e => e[0]), []);
  assert.ok(!s.seen.includes('error'));
});

test('a walk that cannot load is tracked once per attempt', async () => {
  const s = setup();
  s.player.load(ep);
  s.audio.rejectPlay = Object.assign(new Error('no supported sources'), { name: 'NotSupportedError' });
  const attempt = s.player.play();
  s.audio.dispatchEvent(new Event('error'));
  await attempt;
  assert.deepEqual(s.events.map(e => e[0]), ['episode_play_failed']);
});

test('after a failure the walk does not claim to be playing, and play retries', async () => {
  const s = setup();
  s.player.load(ep);
  s.audio.rejectPlay = Object.assign(new Error('no supported sources'), { name: 'NotSupportedError' });
  s.audio.paused = false;
  await s.player.play();
  assert.equal(s.player.playing(), false);
  s.audio.rejectPlay = false;
  s.audio.src = '';
  await s.player.toggle();
  assert.equal(s.audio.src, ep.audioUrl);
  assert.ok(!s.events.some(e => e[0] === 'episode_pause'));
  assert.equal(s.events[s.events.length - 1][0], 'episode_play');
});

test('playing a finished walk again counts as a new play, with its own progress', async () => {
  const s = setup();
  s.player.load(ep);
  await s.player.play();
  s.audio.tick(800);
  s.audio.finish();
  s.audio.currentTime = 0;
  await s.player.play();
  s.audio.tick(800);
  const after = s.events.map(e => e[0]).slice(s.events.findIndex(e => e[0] === 'episode_ended') + 1);
  assert.deepEqual(after, ['episode_play', 'episode_progress']);
});

test('a start time past the end of the walk starts it from the beginning', () => {
  const s = setup();
  s.player.load(ep, 99999);
  assert.equal(s.audio.currentTime, 0);
  const t = setup();
  t.player.load(ep, -4);
  assert.equal(t.audio.currentTime, 0);
});

test('a seek before the audio is ready wins over the saved place', () => {
  const s = setup();
  s.storage.setItem('resume-ep-14', '900');
  s.player.load(ep);
  s.player.skip(-15);
  s.audio.dispatchEvent(new Event('loadedmetadata'));
  assert.equal(s.audio.currentTime, 885);
});

test('trying again before the audio is ready keeps the place it was going to', async () => {
  const s = setup();
  s.storage.setItem('resume-ep-14', '900');
  s.player.load(ep);
  s.audio.currentTime = 0;
  await s.player.retry();
  s.audio.dispatchEvent(new Event('loadedmetadata'));
  assert.equal(s.audio.currentTime, 900);
});

test('a new time in the walk already playing seeks there without reloading or counting a new play', async () => {
  const s = setup();
  s.player.load(ep, 100);
  await s.player.play();
  s.audio.src = 'loaded';
  s.player.load(ep, 500);
  await s.player.play();
  assert.deepEqual([s.audio.src, s.audio.currentTime, s.events.map(e => e[0])], ['loaded', 500, ['episode_play']]);
});
