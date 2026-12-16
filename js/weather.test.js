// js/weather.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const w = require('./weather.js');

test('weatherKind maps every weather string the episodes use', () => {
  assert.equal(w.weatherKind('clear, 72°F'), 'clear');
  assert.equal(w.weatherKind('partlyCloudy, 92°F'), 'partly');
  assert.equal(w.weatherKind('overcast, 77°F'), 'overcast');
  assert.equal(w.weatherKind('wind, 24°C'), 'wind');
});

test('weatherKind maps future weather words', () => {
  assert.equal(w.weatherKind('light rain, 60°F'), 'rain');
  assert.equal(w.weatherKind('drizzle'), 'rain');
  assert.equal(w.weatherKind('thunderstorm'), 'rain');
  assert.equal(w.weatherKind('snow, 28°F'), 'snow');
  assert.equal(w.weatherKind('sleet'), 'snow');
  assert.equal(w.weatherKind('fog'), 'overcast');
  assert.equal(w.weatherKind('mostlyCloudy, 70°F'), 'overcast');
  assert.equal(w.weatherKind(''), 'clear');
  assert.equal(w.weatherKind(undefined), 'clear');
});

test('weatherLabel splits camelCase and keeps units', () => {
  assert.equal(w.weatherLabel('partlyCloudy, 92°F'), 'partly cloudy, 92°F');
  assert.equal(w.weatherLabel('clear, 72°F'), 'clear, 72°F');
});

test('weatherAdjective reads naturally after "a"', () => {
  assert.equal(w.weatherAdjective('clear'), 'clear');
  assert.equal(w.weatherAdjective('partly'), 'partly cloudy');
  assert.equal(w.weatherAdjective('overcast'), 'gray');
  assert.equal(w.weatherAdjective('wind'), 'windy');
  assert.equal(w.weatherAdjective('rain'), 'rainy');
  assert.equal(w.weatherAdjective('snow'), 'snowy');
});

test('walkSeason uses the date, and snow always means winter', () => {
  assert.equal(w.walkSeason({ date: '2026-04-01', weather: 'clear, 70°F' }), 'spring');
  assert.equal(w.walkSeason({ date: '2026-04-01', weather: 'snow, 30°F' }), 'winter');
  assert.equal(w.walkSeason({ date: '2026-11-28' }), 'autumn');
});
