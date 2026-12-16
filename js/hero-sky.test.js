// js/hero-sky.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const heroSky = require('./hero-sky.js');

const walks = [
  { number: 1, title: 'One', date: '2026-03-30', duration: 2981, guide: 'drift' },
  { number: 2, title: 'Two', date: '2026-03-31', duration: 2474, guide: 'sage' },
  { number: 3, title: 'Three', date: '2026-07-19', duration: 5296, guide: 'sage' },
  { number: 4, title: 'Four', date: '2026-11-28', duration: 3120, guide: 'drift' }
];
const anchors = [{ x: 100, y: 500 }, { x: 300, y: 400 }, { x: 500, y: 200 }, { x: 600, y: 100 }];

test('one star per walk, climbing from the first anchor to the last', () => {
  const stars = heroSky.skyStarLayout(walks, anchors);
  assert.equal(stars.length, 4);
  assert.ok(Math.hypot(stars[0].x - 100, stars[0].y - 500) < 20);
  assert.ok(Math.hypot(stars[3].x - 600, stars[3].y - 100) < 20);
  assert.ok(stars[3].size > stars[1].size);
  assert.deepEqual(heroSky.skyStarLayout(walks, anchors), stars);
});

test('a single walk still gets a star', () => {
  const stars = heroSky.skyStarLayout([walks[0]], anchors);
  assert.equal(stars.length, 1);
  assert.ok(Number.isFinite(stars[0].x) && Number.isFinite(stars[0].y));
});

test('isFresh holds for a week and only until the visitor has seen it', () => {
  const newest = { number: 15, date: '2026-12-12' };
  assert.equal(heroSky.isFresh(newest, new Date(2026, 11, 16), null), true);
  assert.equal(heroSky.isFresh(newest, new Date(2026, 11, 16), 15), false);
  assert.equal(heroSky.isFresh(newest, new Date(2026, 11, 20), null), false);
  assert.equal(heroSky.isFresh(null, new Date(2026, 11, 16), null), false);
});
