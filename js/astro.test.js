const test = require('node:test');
const assert = require('node:assert/strict');
const astro = require('./astro.js');

test('moonPhase names the moon on known walk dates', () => {
  const name = iso => astro.phaseName(astro.moonPhase(astro.parseDate(iso)));
  assert.equal(name('2026-11-28'), 'waning gibbous');
  assert.equal(name('2026-12-16'), 'first quarter');
  assert.equal(name('2026-09-12'), 'new moon');
});

test('moonPhase stays within [0, 1)', () => {
  for (let d = 0; d < 90; d++) {
    const p = astro.moonPhase(new Date(2026, 0, 1 + d, 12));
    assert.ok(p >= 0 && p < 1, `phase ${p} on day ${d}`);
  }
});

test('seasonOf follows meteorological seasons for strings and dates', () => {
  assert.equal(astro.seasonOf('2026-02-28'), 'winter');
  assert.equal(astro.seasonOf('2026-03-01'), 'spring');
  assert.equal(astro.seasonOf('2026-05-31'), 'spring');
  assert.equal(astro.seasonOf('2026-06-01'), 'summer');
  assert.equal(astro.seasonOf('2026-08-31'), 'summer');
  assert.equal(astro.seasonOf('2026-09-01'), 'autumn');
  assert.equal(astro.seasonOf('2026-11-30'), 'autumn');
  assert.equal(astro.seasonOf('2026-12-01'), 'winter');
  assert.equal(astro.seasonOf(new Date(2026, 6, 4, 9)), 'summer');
});

test('hourOf buckets the hour into dawn, day, dusk and night', () => {
  const at = h => astro.hourOf(new Date(2026, 11, 16, h, 30));
  assert.equal(at(0), 'night');
  assert.equal(at(4), 'night');
  assert.equal(at(5), 'dawn');
  assert.equal(at(7), 'dawn');
  assert.equal(at(8), 'day');
  assert.equal(at(16), 'day');
  assert.equal(at(17), 'dusk');
  assert.equal(at(19), 'dusk');
  assert.equal(at(20), 'night');
});

test('activeShower finds showers, wraps the new year and prefers the first listed', () => {
  assert.equal(astro.activeShower(new Date(2026, 11, 16)).name, 'Geminids');
  assert.equal(astro.activeShower(new Date(2026, 11, 18)).name, 'Geminids');
  assert.equal(astro.activeShower(new Date(2026, 11, 28)).name, 'Quadrantids');
  assert.equal(astro.activeShower(new Date(2027, 0, 5)).name, 'Quadrantids');
  assert.equal(astro.activeShower(new Date(2026, 3, 20)).name, 'Lyrids');
  assert.equal(astro.activeShower(new Date(2027, 2, 1)), null);
});

test('isoDay formats the local calendar day', () => {
  assert.equal(astro.isoDay(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
});

test('a walk date gives the same moon wherever the site is built or viewed', () => {
  const saved = process.env.TZ, seen = new Set();
  for (const tz of ['UTC', 'America/Chicago', 'America/Los_Angeles', 'Pacific/Auckland', 'Asia/Tokyo']) {
    process.env.TZ = tz;
    for (const date of ['2026-03-31', '2026-04-11', '2026-11-28']) seen.add(date + ' ' + astro.phaseName(astro.moonPhase(astro.parseDate(date))));
  }
  if (saved === undefined) delete process.env.TZ; else process.env.TZ = saved;
  assert.equal(seen.size, 3, [...seen].join(', '));
});
