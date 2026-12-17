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

test('a walk with no voices on the wind yet still builds, and the build says so', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'pilgrim-build-voices-'));
  const result = build({ out: tmp, episodes: fixture, transcriptOf: () => null, voices: [], now: new Date(2026, 2, 1) });
  assert.deepEqual(result.warnings, ['episode 2 has no voices on the wind yet', 'episode 1 has no voices on the wind yet']);
});

test('an episode page carries the walks it plays, without their transcripts', () => {
  const walks = JSON.parse(read('ep/2-second-walk/index.html').match(/<script type="application\/json" id="walks">([\s\S]*?)<\/script>/)[1]);
  assert.deepEqual([walks.map(w => w.number), walks[0].audioUrl, walks.some(w => 'transcript' in w)], [[2, 1], 'https://cdn.example/ep2.m4a', false]);
});
