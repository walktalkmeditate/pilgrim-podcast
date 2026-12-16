// js/theme.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const t = require('./theme.js');

test('the toggle cycles day, night, star', () => {
  assert.equal(t.nextTheme('light'), 'dark');
  assert.equal(t.nextTheme('dark'), 'star');
  assert.equal(t.nextTheme('star'), 'light');
  assert.equal(t.nextTheme(undefined), 'dark');
  assert.equal(t.toggleLabel('light'), 'Switch to night');
  assert.equal(t.toggleLabel('dark'), 'Switch to star');
  assert.equal(t.toggleLabel('star'), 'Switch to day');
});

test('themeFromCookie reads only the shared theme cookie', () => {
  assert.equal(t.themeFromCookie('a=1; theme=star; b=2'), 'star');
  assert.equal(t.themeFromCookie('theme=dark'), 'dark');
  assert.equal(t.themeFromCookie('theme=blue'), null);
  assert.equal(t.themeFromCookie('xtheme=dark'), null);
  assert.equal(t.themeFromCookie(''), null);
});

test('themeCookie scopes to .pilgrimapp.org and secures https', () => {
  assert.equal(t.themeCookie('dark', 'podcast.pilgrimapp.org', 'https:'), 'theme=dark; Path=/; Max-Age=31536000; SameSite=Lax; Domain=.pilgrimapp.org; Secure');
  assert.equal(t.themeCookie('light', 'pilgrimapp.org', 'https:'), 'theme=light; Path=/; Max-Age=31536000; SameSite=Lax; Domain=.pilgrimapp.org; Secure');
  assert.equal(t.themeCookie('dark', 'localhost', 'http:'), 'theme=dark; Path=/; Max-Age=31536000; SameSite=Lax');
  assert.equal(t.themeCookie('dark', 'evilpilgrimapp.org', 'https:'), 'theme=dark; Path=/; Max-Age=31536000; SameSite=Lax; Secure');
});

test('resolveInitialTheme prefers the saved theme, then the system', () => {
  assert.equal(t.resolveInitialTheme('star', false), 'star');
  assert.equal(t.resolveInitialTheme(null, true), 'dark');
  assert.equal(t.resolveInitialTheme(null, false), 'light');
  assert.equal(t.resolveInitialTheme('bogus', false), 'light');
});

test('theme colors and darkness', () => {
  assert.deepEqual(t.THEME_COLORS, { light: '#F3F1EB', dark: '#12161D', star: '#0A0A12' });
  assert.equal(t.isDark('light'), false);
  assert.equal(t.isDark('dark'), true);
  assert.equal(t.isDark('star'), true);
});
