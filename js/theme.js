// js/theme.js
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;

  var THEMES = ['light', 'dark', 'star'];
  var THEME_COLORS = { light: '#F3F1EB', dark: '#12161D', star: '#0A0A12' };
  var NAMES = { light: 'day', dark: 'night', star: 'star' };
  var currentTheme = null;

  function isTheme(value) { return THEMES.indexOf(value) >= 0; }
  function nextTheme(theme) { return theme === 'dark' ? 'star' : theme === 'star' ? 'light' : 'dark'; }
  function toggleLabel(theme) { return 'Switch to ' + NAMES[nextTheme(theme)]; }
  function themeFromCookie(cookie) {
    var m = String(cookie || '').match(/(?:^|;\s*)theme=(light|dark|star)\b/);
    return m ? m[1] : null;
  }
  function themeCookie(theme, hostname, protocol) {
    var attrs = 'theme=' + theme + '; Path=/; Max-Age=31536000; SameSite=Lax';
    if (/(^|\.)pilgrimapp\.org$/.test(hostname)) attrs += '; Domain=.pilgrimapp.org';
    if (protocol === 'https:') attrs += '; Secure';
    return attrs;
  }
  function resolveInitialTheme(saved, prefersDark) { return isTheme(saved) ? saved : prefersDark ? 'dark' : 'light'; }
  function current() { return currentTheme || 'light'; }
  function isDark(theme) { return (theme || current()) !== 'light'; }

  // Cookie first so the choice follows the visitor between the landing and
  // the podcast; localStorage covers localhost, where the cookie domain is rejected.
  function readSavedTheme() {
    var fromCookie = themeFromCookie(root.document.cookie);
    if (fromCookie) return fromCookie;
    try {
      var legacy = root.localStorage.getItem('pilgrim-theme');
      if (isTheme(legacy)) {
        root.localStorage.setItem('theme', legacy);
        root.localStorage.removeItem('pilgrim-theme');
        return legacy;
      }
      var stored = root.localStorage.getItem('theme');
      if (isTheme(stored)) return stored;
    } catch (e) {}
    return null;
  }
  function writeSavedTheme(theme) {
    try {
      if (root.localStorage.getItem('theme') !== theme) root.localStorage.setItem('theme', theme);
    } catch (e) {}
    try { root.document.cookie = themeCookie(theme, root.location.hostname, root.location.protocol); } catch (e) {}
  }

  function apply(theme) {
    if (!isTheme(theme)) theme = 'light';
    currentTheme = theme;
    var doc = root.document;
    doc.documentElement.setAttribute('data-theme', theme);
    var meta = doc.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', THEME_COLORS[theme]);
    writeSavedTheme(theme);
    doc.dispatchEvent(new root.CustomEvent('pilgrim:theme', { detail: { theme: theme } }));
  }
  function cycle() { apply(nextTheme(current())); }
  function init() {
    var prefersDark = !!(root.matchMedia && root.matchMedia('(prefers-color-scheme: dark)').matches);
    apply(resolveInitialTheme(readSavedTheme(), prefersDark));
  }

  var api = { THEMES: THEMES, THEME_COLORS: THEME_COLORS, nextTheme: nextTheme, toggleLabel: toggleLabel, themeFromCookie: themeFromCookie,
    themeCookie: themeCookie, resolveInitialTheme: resolveInitialTheme, isDark: isDark, current: current, apply: apply, cycle: cycle, init: init };
  if (isNode) module.exports = api;
  else {
    (root.Pilgrim = root.Pilgrim || {}).theme = api;
    init();
  }
})(this);
