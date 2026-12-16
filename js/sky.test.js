// js/sky.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const sky = require('./sky.js');
const ink = require('./ink.js');

function fakeContext() {
  const calls = [];
  return new Proxy({ calls }, {
    get(target, key) {
      if (key in target) return target[key];
      return (...args) => { calls.push(key); return { addColorStop() {} }; };
    },
    set(target, key, value) { target[key] = value; return true; }
  });
}

test('seasonParticles uses each season\'s count and keeps fireflies low', () => {
  assert.equal(sky.seasonParticles('winter', 1000, 600, ink.seeded('a'), 1).length, 70);
  assert.equal(sky.seasonParticles('spring', 1000, 600, ink.seeded('a'), 1).length, 34);
  assert.equal(sky.seasonParticles('autumn', 1000, 600, ink.seeded('a'), 1).length, 26);
  assert.equal(sky.seasonParticles('winter', 1000, 600, ink.seeded('a'), .5).length, 35);
  const flies = sky.seasonParticles('summer', 1000, 600, ink.seeded('a'), 1);
  assert.equal(flies.length, 30);
  flies.forEach(p => assert.ok(p.y >= 600 * .45 && p.y <= 600 * .98));
});

test('flocks are geese in autumn and winter, swallows otherwise', () => {
  const geese = sky.spawnFlock('winter', 1200, 700, ink.seeded('f'));
  assert.equal(geese.birds.length, 7);
  assert.equal(Math.abs(geese.vx), 46);
  const swallows = sky.spawnFlock('summer', 1200, 700, ink.seeded('f'));
  assert.equal(swallows.birds.length, 5);
  assert.equal(Math.abs(swallows.vx), 92);
});

test('makeStars is deterministic and normalized', () => {
  const stars = sky.makeStars(50, 'sky', .6);
  assert.deepEqual(sky.makeStars(50, 'sky', .6), stars);
  stars.forEach(s => { assert.ok(s.x >= 0 && s.x < 1); assert.ok(s.y >= 0 && s.y < .6); });
});

test('rings and meteors expire after their lifetimes', () => {
  const ctx = fakeContext();
  assert.equal(sky.drawRings(ctx, [{ x: 0, y: 0, t: 1.95 }], .1, '0,0,0').length, 0);
  assert.equal(sky.drawRings(ctx, [{ x: 0, y: 0, t: 0 }], .1, '0,0,0').length, 1);
  const meteor = sky.spawnMeteor(1000, 600, ink.seeded('m'));
  assert.equal(sky.drawMeteors(ctx, [meteor], 2, '0,0,0', true).length, 0);
  assert.equal(sky.drawMeteors(ctx, [sky.spawnMeteor(1000, 600, ink.seeded('m'))], .1, '0,0,0', true).length, 1);
});
