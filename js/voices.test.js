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
