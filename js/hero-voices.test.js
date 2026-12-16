const test = require('node:test');
const assert = require('node:assert/strict');
const voices = require('./hero-voices.js');

test('the next voice waits until the last one has fully faded', () => {
  for (const r of [0, 0.25, 0.5, 0.999]) assert.ok(voices.nextVoiceDelay(() => r) > voices.VOICE_LIFETIME, 'delay with random ' + r);
});

test('a line lives as long as its drift animation', () => {
  assert.equal(voices.VOICE_LIFETIME, 24.5);
});
