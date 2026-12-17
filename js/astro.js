(function (root) {
  'use strict';

  var SYNODIC_DAYS = 29.530588853;
  var KNOWN_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
  var SHOWERS = [
    { name: 'Quadrantids', from: 1228, to: 112 },
    { name: 'Lyrids', from: 414, to: 430 },
    { name: 'Eta Aquariids', from: 419, to: 528 },
    { name: 'Perseids', from: 717, to: 824 },
    { name: 'Orionids', from: 1002, to: 1107 },
    { name: 'Leonids', from: 1106, to: 1130 },
    { name: 'Geminids', from: 1204, to: 1220 },
    { name: 'Ursids', from: 1217, to: 1226 }
  ];

  // A walk date is noon UTC, so its moon and its season are the same wherever the site is built or viewed.
  function parseDate(iso) {
    var p = iso.split('-');
    return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2], 12));
  }
  function toDate(value) { return typeof value === 'string' ? parseDate(value) : value; }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function isoDay(date) { return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate()); }

  function moonPhase(date) {
    var days = (date.getTime() - KNOWN_NEW_MOON) / 864e5;
    return (((days % SYNODIC_DAYS) + SYNODIC_DAYS) % SYNODIC_DAYS) / SYNODIC_DAYS;
  }
  function phaseName(p) {
    return p < .0625 ? 'new moon' : p < .1875 ? 'waxing crescent' : p < .3125 ? 'first quarter' : p < .4375 ? 'waxing gibbous'
      : p < .5625 ? 'full moon' : p < .6875 ? 'waning gibbous' : p < .8125 ? 'last quarter' : p < .9375 ? 'waning crescent' : 'new moon';
  }
  function seasonOf(value) {
    var d = toDate(value), m = typeof value === 'string' ? d.getUTCMonth() : d.getMonth();
    return m >= 2 && m <= 4 ? 'spring' : m >= 5 && m <= 7 ? 'summer' : m >= 8 && m <= 10 ? 'autumn' : 'winter';
  }
  function hourOf(date) {
    var h = date.getHours();
    return h >= 5 && h < 8 ? 'dawn' : h >= 8 && h < 17 ? 'day' : h >= 17 && h < 20 ? 'dusk' : 'night';
  }
  function activeShower(date) {
    var md = (date.getMonth() + 1) * 100 + date.getDate();
    for (var i = 0; i < SHOWERS.length; i++) {
      var s = SHOWERS[i];
      var inside = s.from <= s.to ? md >= s.from && md <= s.to : md >= s.from || md <= s.to;
      if (inside) return s;
    }
    return null;
  }

  var api = { SHOWERS: SHOWERS, parseDate: parseDate, isoDay: isoDay, moonPhase: moonPhase, phaseName: phaseName, seasonOf: seasonOf, hourOf: hourOf, activeShower: activeShower };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else (root.Pilgrim = root.Pilgrim || {}).astro = api;
})(this);
