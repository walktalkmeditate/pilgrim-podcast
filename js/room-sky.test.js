const test = require('node:test');
const assert = require('node:assert/strict');
const roomSky = require('./room-sky.js');
const episodes = require('../episodes/episodes.json');
const ep14 = episodes.find(e => e.number === 14);

test('a clear autumn walk has full stars and an unveiled moon', () => {
  const look = roomSky.walkSky(ep14);
  assert.equal(look.season, 'autumn');
  assert.equal(look.weather, 'clear');
  assert.equal(look.starAlpha, 0.85);
  assert.equal(look.hidden, false);
  assert.equal(look.tint, roomSky.SEASON_TINT.autumn);
  assert.equal(look.caption, 'the moon that day · waning gibbous');
});

test('snow makes any walk winter and veils the moon', () => {
  const look = roomSky.walkSky({ date: '2026-04-20', weather: 'snow, 30°F' });
  assert.equal(look.season, 'winter');
  assert.equal(look.hidden, true);
  assert.equal(look.starAlpha, 0.3);
  assert.ok(look.caption.endsWith(', behind cloud'));
});

test('partly cloudy dims the stars without veiling the moon', () => {
  const look = roomSky.walkSky({ date: '2026-06-30', weather: 'partlyCloudy, 92°F' });
  assert.equal(look.starAlpha, 0.55);
  assert.equal(look.hidden, false);
});

test('the room has two ridge layers', () => {
  assert.deepEqual(roomSky.ROOM_LAYERS.map(l => l.id), ['far', 'mid']);
});
