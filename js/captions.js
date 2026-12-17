(function (root) {
  'use strict';
  var astro = typeof module !== 'undefined' && module.exports ? require('./astro.js') : root.Pilgrim.astro;

  var NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
    'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];

  var TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  function numberWord(n) {
    if (n >= 0 && n < NUMBER_WORDS.length) return NUMBER_WORDS[n];
    if (n > 20 && n < 100 && n === Math.floor(n)) return TENS[Math.floor(n / 10)] + (n % 10 ? '-' + NUMBER_WORDS[n % 10] : '');
    return String(n);
  }
  function capitalize(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function daysBetween(newerIso, olderIso) { return Math.round((astro.parseDate(newerIso) - astro.parseDate(olderIso)) / 864e5); }

  function elapsed(days) {
    if (days <= 0) return 'the same day';
    if (days === 1) return 'a day passed';
    if (days < 7) return numberWord(days) + ' days passed';
    if (days < 14) return 'a week passed';
    if (days < 30) return numberWord(Math.floor(days / 7)) + ' weeks passed';
    if (days < 60) return 'a month passed';
    if (days < 365) return numberWord(Math.floor(days / 30)) + ' months passed';
    if (days < 730) return 'a year passed';
    return numberWord(Math.floor(days / 365)) + ' years passed';
  }
  function gapCaption(newerIso, olderIso) {
    var text = elapsed(daysBetween(newerIso, olderIso));
    var before = astro.seasonOf(olderIso), after = astro.seasonOf(newerIso);
    return before !== after ? text + ', and ' + after + ' arrived' : text;
  }
  function walksSoFar(count) { return count === 1 ? 'One walk so far' : capitalize(numberWord(count)) + ' walks so far'; }

  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function clock(seconds) {
    var s = Math.max(0, Math.floor(seconds)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return h > 0 ? h + ':' + pad2(m) + ':' + pad2(sec) : m + ':' + pad2(sec);
  }
  function runtime(seconds) {
    var mins = Math.round(seconds / 60), h = Math.floor(mins / 60), m = mins % 60;
    if (!h) return m + ' min';
    return m ? h + ' hr ' + m + ' min' : h + ' hr';
  }
  function plural(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }
  function talkedFor(seconds) {
    var mins = Math.round(seconds / 60), h = Math.floor(mins / 60), m = mins % 60, parts = [];
    if (h) parts.push(plural(h, 'hour'));
    if (m || !h) parts.push(plural(m, 'minute'));
    return parts.join(' and ');
  }

  function formatDate(iso, options) { return astro.parseDate(iso).toLocaleDateString('en-US', Object.assign({ timeZone: 'UTC' }, options)); }
  function shortDate(iso) { return formatDate(iso, { month: 'short', day: 'numeric', year: 'numeric' }); }
  function longDate(iso) { return formatDate(iso, { month: 'long', day: 'numeric', year: 'numeric' }); }
  function monthDay(iso) { return formatDate(iso, { month: 'short', day: 'numeric' }); }
  function weekday(iso) { return formatDate(iso, { weekday: 'long' }); }

  function segments(location) { return String(location || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean); }
  function placeLabel(location) {
    var segs = segments(location);
    return segs.filter(function (s, i) { return i === 0 || segs[i - 1].indexOf(s) < 0; }).join(', ');
  }
  function cityOf(location) {
    var segs = segments(location);
    return segs.length > 1 ? segs[segs.length - 2] : segs[0] || '';
  }
  function guideName(id) { return capitalize(String(id || '')); }

  function cumulativeLine(episodes) {
    var km = 0, talk = 0;
    episodes.forEach(function (ep) { km += ep.distance_km || 0; talk += ep.duration || 0; });
    return 'Together, pilgrims have walked ' + km.toFixed(1) + ' km and talked for ' + talkedFor(talk);
  }

  var api = { numberWord: numberWord, capitalize: capitalize, gapCaption: gapCaption, walksSoFar: walksSoFar, clock: clock, runtime: runtime, talkedFor: talkedFor,
    shortDate: shortDate, longDate: longDate, monthDay: monthDay, weekday: weekday, placeLabel: placeLabel, cityOf: cityOf, guideName: guideName, cumulativeLine: cumulativeLine };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else (root.Pilgrim = root.Pilgrim || {}).captions = api;
})(this);
