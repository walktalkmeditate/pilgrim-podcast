const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const road = require('./road.js');
const episodes = require('../episodes/episodes.json');

const page = fs.readFileSync(path.join(__dirname, '..', 'templates', 'index.html'), 'utf8');
const ep14 = episodes.find(e => e.number === 14);
const ctx = { theme: 'dark', now: new Date(2026, 11, 16), visited: false, returnedSeen: false, whisperReceived: false, resumeAt: null, newest: true, seasonMark: null };

test('Tab reaches the hero listen button before the sky of walks', () => {
  assert.ok(page.indexOf('id="listen-cta"') < page.indexOf('id="walk-sky"'));
});

test('the page has a polite live region for announcements', () => {
  assert.match(page, /<p class="visually-hidden" id="announcer" aria-live="polite"><\/p>/);
});

test('station titles are second-level headings under the page title', () => {
  const html = road.stationHtml(ep14, ctx);
  assert.ok(html.includes('<h2 class="st-title"><a href="/ep/14-warmth-of-analog/">Warmth Of Analog</a></h2>'));
  assert.ok(road.frontierHtml(15, 'winter').includes('<h2 class="st-title">Not yet walked</h2>'));
});

test('station actions name their episode for screen readers', () => {
  const html = road.stationHtml(ep14, ctx);
  assert.ok(html.includes('data-listen="14" aria-label="Listen to episode 14, Warmth Of Analog"'));
  assert.ok(html.includes('data-copy="14" aria-label="Copy link to episode 14, Warmth Of Analog"'));
});

test('the room covers the page controls that stay fixed on screen', () => {
  const css = ['tokens.css', 'home.css', 'room.css'].map(f => fs.readFileSync(path.join(__dirname, '..', 'css', f), 'utf8')).join('\n');
  const zOf = selector => {
    const rule = css.match(new RegExp('(?:^|\\n|,\\s*)' + selector.replace('.', '\\.') + '\\s*[,{][^}]*z-index:\\s*(\\d+)'));
    assert.ok(rule, 'no z-index for ' + selector);
    return Number(rule[1]);
  };
  for (const control of ['.theme-toggle', '.scroll-sound-invite', '.scroll-sound-mute']) {
    assert.ok(zOf('.room') > zOf(control), `.room must sit above ${control}`);
  }
  assert.ok(zOf('.room') < zOf('.grain'), 'the paper grain stays on top of the room');
});
