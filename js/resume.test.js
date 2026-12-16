// js/resume.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const r = require('./resume.js');

function memoryStorage() {
  const m = new Map();
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), map: m };
}
const throwing = {
  getItem() { throw new Error('denied'); },
  setItem() { throw new Error('denied'); },
  removeItem() { throw new Error('denied'); }
};

test('resume times round-trip as whole seconds and clear', () => {
  const s = memoryStorage();
  r.saveResume(12, 1366.7, s);
  assert.equal(s.map.get('resume-ep-12'), '1366');
  assert.equal(r.readResume(12, s), 1366);
  r.clearResume(12, s);
  assert.equal(r.readResume(12, s), null);
});

test('readResume ignores missing, zero and garbage values', () => {
  const s = memoryStorage();
  assert.equal(r.readResume(3, s), null);
  s.setItem('resume-ep-3', '0');
  assert.equal(r.readResume(3, s), null);
  s.setItem('resume-ep-3', 'abc');
  assert.equal(r.readResume(3, s), null);
});

test('flags store "1" under the journey page keys', () => {
  const s = memoryStorage();
  assert.equal(r.hasFlag('visited-ep-3', s), false);
  r.setFlag('visited-ep-3', s);
  assert.equal(s.map.get('visited-ep-3'), '1');
  assert.equal(r.hasFlag('visited-ep-3', s), true);
});

test('seen-newest round-trips', () => {
  const s = memoryStorage();
  assert.equal(r.readSeenNewest(s), null);
  r.saveSeenNewest(14, s);
  assert.equal(r.readSeenNewest(s), 14);
});

test('storage that throws degrades to nothing saved', () => {
  assert.doesNotThrow(() => r.saveResume(1, 100, throwing));
  assert.doesNotThrow(() => r.setFlag('visited-ep-1', throwing));
  assert.doesNotThrow(() => r.clearResume(1, throwing));
  assert.equal(r.readResume(1, throwing), null);
  assert.equal(r.hasFlag('visited-ep-1', throwing), false);
  assert.equal(r.readSeenNewest(throwing), null);
});
