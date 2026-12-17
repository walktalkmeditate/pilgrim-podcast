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
    'data-whisper="14"', 'a whisper of play', 'the walk ↗', 'data-copy="14"', '<h2 class="st-title"><a href="/ep/14-warmth-of-analog/">Warmth Of Analog</a></h2>'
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

test('the guide name carries its color as a variable so the day theme can deepen it', () => {
  assert.ok(road.metaLine(ep14, 'light').includes('<span class="guide" style="--g:#C2A68C">Drift</span>'));
  assert.ok(road.metaLine({ ...bare, guide: 'breeze' }, 'dark').includes('style="--g:#7FA6BA"'));
});

test('usableEpisodes keeps renderable episodes and names what each skipped one lacks', () => {
  const { kept, skipped } = road.usableEpisodes([
    ep14,
    { ...bare, date: undefined },
    { ...bare, number: 21, date: '2027-1-5' },
    { number: 22, title: 'No Guide', date: '2027-02-01', duration: 60 },
    null
  ]);
  assert.deepEqual(kept.map(e => e.number), [14]);
  assert.deepEqual(skipped, [
    { number: 20, missing: ['date'] },
    { number: 21, missing: ['date'] },
    { number: 22, missing: ['guide'] },
    { number: null, missing: ['number', 'title', 'date', 'guide', 'duration'] }
  ]);
});

test('usableEpisodes treats anything but a list as no episodes', () => {
  assert.deepEqual(road.usableEpisodes({ oops: true }), { kept: [], skipped: [] });
});

test('a walk link is only drawn for http and https addresses', () => {
  for (const walkPage of ['javascript:alert(1)', 'data:text/html,hi', '//evil.example/x', 'walk.pilgrimapp.org/x']) {
    assert.ok(!road.stationHtml({ ...bare, walkPage }, base).includes('walk-link'), walkPage);
  }
  assert.ok(road.stationHtml({ ...bare, walkPage: 'https://walk.pilgrimapp.org/JLSQ_xmjpU' }, base).includes('href="https://plgr.im/ep20"'));
  assert.ok(road.stationHtml({ ...bare, walkPage: 'http://example.org/w' }, base).includes('walk-link'));
});

test('a station title links to its walk page, escaped', () => {
  const odd = { ...bare, title: 'Rock & <Roll>' };
  assert.ok(road.stationHtml(odd, base).includes('<h2 class="st-title"><a href="/ep/20-rock-roll/">Rock &amp; &lt;Roll&gt;</a></h2>'));
});

test('the walk link goes through plgr.im, which counts the click and redirects to the walk', () => {
  assert.ok(road.stationHtml(ep14, base).includes('<a class="act-link walk-link" href="https://plgr.im/ep14"'));
});

test('the next walk offers Pilgrim on both app stores, with the click events the landing uses', () => {
  const html = road.frontierHtml(15, 'winter');
  assert.ok(html.includes('href="https://apps.apple.com/app/pilgrim-mindful-walking/id6760921056" data-umami-event="click-app-store" data-umami-event-placement="podcast-next-walk"'));
  assert.ok(html.includes('href="https://play.google.com/store/apps/details?id=org.walktalkmeditate.pilgrim" data-umami-event="click-google-play" data-umami-event-placement="podcast-next-walk"'));
});
