// js/hero-walker.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const walker = require('./hero-walker.js');

const heroPts = Array.from({ length: 11 }, (_, i) => ({ x: 0, y: i * 10 }));
const roadPts = Array.from({ length: 51 }, (_, i) => ({ x: 0, y: i * 10 }));

test('the trail joins the hero path to the road and stops above the newest seal', () => {
  const trail = walker.buildTrail(heroPts, roadPts, 100, 400, 1000);
  assert.equal(trail.heroCount, 11);
  assert.equal(trail.pts.length, 62);
  assert.ok(trail.pts[trail.end].y >= 400 - 92);
  assert.ok(trail.pts[trail.end - 1].y < 400 - 92);
  assert.equal(trail.endScroll, 240);
  assert.equal(walker.buildTrail(heroPts, roadPts, 100, 2000, 1000).endScroll, 1400);
});

test('pointAlong walks the trail by distance', () => {
  const trail = walker.buildTrail(heroPts, roadPts, 100, 400, 1000);
  assert.deepEqual(walker.pointAlong(trail, 0), { x: 0, y: 0, lo: 0, hi: 1 });
  const mid = walker.pointAlong(trail, 55);
  assert.equal(mid.y, 55);
  const end = walker.pointAlong(trail, trail.L[trail.end]);
  assert.equal(end.y, trail.pts[trail.end].y);
});
