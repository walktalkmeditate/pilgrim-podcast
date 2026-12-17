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

test('the meta line can wrap between its parts on a narrow screen', () => {
  assert.ok(headerHtml(ep14).includes('</span> <span class="dot">·</span> <span class="seg">'));
});

test('the walk link on an episode page goes through plgr.im', () => {
  assert.ok(headerHtml(ep14, { now: new Date(2026, 11, 16) }).includes('<a class="act-link walk-link" href="https://plgr.im/ep14"'));
});
