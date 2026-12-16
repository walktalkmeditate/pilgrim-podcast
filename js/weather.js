// js/weather.js
(function (root) {
  'use strict';
  var astro = typeof module !== 'undefined' && module.exports ? require('./astro.js') : root.Pilgrim.astro;

  var ADJECTIVES = { clear: 'clear', partly: 'partly cloudy', overcast: 'gray', wind: 'windy', rain: 'rainy', snow: 'snowy' };

  function weatherKind(text) {
    var l = String(text || '').toLowerCase();
    if (/rain|drizzle|storm|thunder|shower/.test(l)) return 'rain';
    if (/snow|sleet/.test(l)) return 'snow';
    if (/partly/.test(l)) return 'partly';
    if (/overcast|cloud|fog|mist/.test(l)) return 'overcast';
    if (/wind/.test(l)) return 'wind';
    return 'clear';
  }
  function weatherLabel(text) {
    return String(text || '').replace(/\b([a-z]+)([A-Z][a-z]+)\b/g, function (m, a, b) { return a + ' ' + b.toLowerCase(); });
  }
  function weatherAdjective(kind) { return ADJECTIVES[kind] || 'clear'; }
  function walkSeason(ep) { return weatherKind(ep.weather) === 'snow' ? 'winter' : astro.seasonOf(ep.date); }

  var api = { weatherKind: weatherKind, weatherLabel: weatherLabel, weatherAdjective: weatherAdjective, walkSeason: walkSeason };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else (root.Pilgrim = root.Pilgrim || {}).weather = api;
})(this);
