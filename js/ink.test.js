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

test('the ridge blurs interpolate in sRGB so faint fills and folds do not band into tints', () => {
  const svg = ink.filtersSvg();
  assert.match(svg, /<filter id="soft-1"[^>]*color-interpolation-filters="sRGB"/);
  assert.match(svg, /<filter id="soft-2"[^>]*color-interpolation-filters="sRGB"/);
  assert.match(svg, /<filter id="wash-blur"[^>]*color-interpolation-filters="sRGB"/);
});
