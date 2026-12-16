// js/hero.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const hero = require('./hero.js');

const fixture = [
  { number: 14, title: 'Warmth Of Analog', date: '2026-11-28', location: 'Northwest Austin, Austin, Texas', weather: 'clear, 72°F', duration: 3120, guide: 'drift' },
  { number: 13, title: 'The Final Exam', date: '2026-09-12', location: 'Downtown, Austin, Texas', weather: 'clear, 80°F', duration: 2449, guide: 'drift' }
];

test('heroCopy introduces the newest walk', () => {
  assert.deepEqual(hero.heroCopy(fixture), {
    number: 14,
    title: 'Warmth Of Analog',
    meta: '52 min · Drift · Northwest Austin, Texas · Nov 28',
    rest: 'Two walks so far, each one recorded by the pilgrim who walked it and carried home by a voice guide.',
    sub: 'a clear Saturday in Austin'
  });
});

test('heroCopy copes with a missing place and with no episodes', () => {
  const noPlace = [{ ...fixture[0], location: undefined, weather: 'overcast, 70°F' }];
  assert.equal(hero.heroCopy(noPlace).sub, 'a gray Saturday');
  assert.equal(hero.heroCopy(noPlace).meta, '52 min · Drift · Nov 28');
  assert.equal(hero.heroCopy([]), null);
});

test('moonCaption names tonight\'s moon and any meteor shower', () => {
  assert.deepEqual(hero.moonCaption(new Date(2026, 11, 16, 21)), { phase: 'tonight · first quarter', shower: 'the Geminids are falling' });
  assert.equal(hero.moonCaption(new Date(2027, 2, 1, 21)).shower, null);
});

test('the arrival plays only on a plain visit', () => {
  assert.equal(hero.shouldPlayArrival('', false), true);
  assert.equal(hero.shouldPlayArrival('#about', false), true);
  assert.equal(hero.shouldPlayArrival('#ep-5', false), false);
  assert.equal(hero.shouldPlayArrival('#ep-5-discernment-is-key', false), false);
  assert.equal(hero.shouldPlayArrival('#listen-14@1328', false), false);
  assert.equal(hero.shouldPlayArrival('', true), false);
});
