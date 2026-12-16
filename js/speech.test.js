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
