const test = require('node:test');
const assert = require('node:assert/strict');
const c = require('./captions.js');

test('gapCaption names the time between walks in words', () => {
  assert.equal(c.gapCaption('2026-03-30', '2026-03-30'), 'the same day');
  assert.equal(c.gapCaption('2026-03-31', '2026-03-30'), 'a day passed');
  assert.equal(c.gapCaption('2026-04-14', '2026-04-11'), 'three days passed');
  assert.equal(c.gapCaption('2026-04-26', '2026-04-17'), 'a week passed');
  assert.equal(c.gapCaption('2026-06-24', '2026-06-04'), 'two weeks passed');
  assert.equal(c.gapCaption('2026-07-19', '2026-06-04'), 'a month passed');
  assert.equal(c.gapCaption('2026-11-28', '2026-09-19'), 'two months passed');
  assert.equal(c.gapCaption('2027-12-20', '2026-12-01'), 'a year passed');
  assert.equal(c.gapCaption('2028-12-10', '2026-12-01'), 'two years passed');
});

test('gapCaption adds the season that arrived', () => {
  assert.equal(c.gapCaption('2026-09-12', '2026-08-15'), 'four weeks passed, and autumn arrived');
  assert.equal(c.gapCaption('2026-11-28', '2026-09-12'), 'two months passed');
});

test('numbers stay words up to ninety-nine, then digits', () => {
  assert.equal(c.numberWord(14), 'fourteen');
  assert.equal(c.numberWord(20), 'twenty');
  assert.equal(c.numberWord(21), 'twenty-one');
  assert.equal(c.numberWord(40), 'forty');
  assert.equal(c.numberWord(99), 'ninety-nine');
  assert.equal(c.numberWord(100), '100');
  assert.equal(c.walksSoFar(14), 'Fourteen walks so far');
  assert.equal(c.walksSoFar(1), 'One walk so far');
  assert.equal(c.walksSoFar(25), 'Twenty-five walks so far');
  assert.equal(c.walksSoFar(120), '120 walks so far');
});

test('clock, runtime and talkedFor format durations', () => {
  assert.equal(c.clock(59), '0:59');
  assert.equal(c.clock(1366.7), '22:46');
  assert.equal(c.clock(5296), '1:28:16');
  assert.equal(c.runtime(3120), '52 min');
  assert.equal(c.runtime(5296), '1 hr 28 min');
  assert.equal(c.runtime(3600), '1 hr');
  assert.equal(c.talkedFor(56590), '15 hours and 43 minutes');
  assert.equal(c.talkedFor(3600), '1 hour');
  assert.equal(c.talkedFor(3660), '1 hour and 1 minute');
  assert.equal(c.talkedFor(120), '2 minutes');
});

test('dates read in American English', () => {
  assert.equal(c.shortDate('2026-11-28'), 'Nov 28, 2026');
  assert.equal(c.longDate('2026-11-28'), 'November 28, 2026');
  assert.equal(c.monthDay('2026-11-28'), 'Nov 28');
  assert.equal(c.weekday('2026-11-28'), 'Saturday');
});

test('placeLabel drops a segment the previous one already says; cityOf picks the city', () => {
  assert.equal(c.placeLabel('Northwest Austin, Austin, Texas'), 'Northwest Austin, Texas');
  assert.equal(c.placeLabel('Downtown, Austin, Texas'), 'Downtown, Austin, Texas');
  assert.equal(c.placeLabel('Austin, Texas'), 'Austin, Texas');
  assert.equal(c.cityOf('Northwest Austin, Austin, Texas'), 'Austin');
  assert.equal(c.cityOf('Downtown Austin, Texas'), 'Downtown Austin');
  assert.equal(c.cityOf('Austin'), 'Austin');
  assert.equal(c.cityOf(''), '');
});

test('guideName capitalizes guide ids', () => {
  assert.equal(c.guideName('drift'), 'Drift');
  assert.equal(c.guideName('breeze'), 'Breeze');
});

test('cumulativeLine totals kilometers and talk time', () => {
  const line = c.cumulativeLine([{ distance_km: 4.2, duration: 3600 }, { distance_km: 1.8, duration: 1800 }, { duration: 60 }]);
  assert.equal(line, 'Together, pilgrims have walked 6.0 km and talked for 1 hour and 31 minutes');
});

test('a walk date reads the same in every time zone', () => {
  const saved = process.env.TZ, seen = new Set();
  for (const tz of ['UTC', 'America/Los_Angeles', 'Pacific/Kiritimati']) { process.env.TZ = tz; seen.add(c.longDate('2026-03-31')); }
  if (saved === undefined) delete process.env.TZ; else process.env.TZ = saved;
  assert.deepEqual([...seen], ['March 31, 2026']);
});
