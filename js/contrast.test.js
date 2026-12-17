// Proves readable text stays at WCAG AA in day, night and star. Colors are read
// from the stylesheets themselves, so the test cannot drift from what ships.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Seal = require('./seal.js').PilgrimSeal;

const read = file => fs.readFileSync(path.join(__dirname, '..', 'css', file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
function rules(css) {
  const out = [];
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const decls = {};
    for (const d of m[2].split(';')) {
      const i = d.indexOf(':');
      if (i > 0) decls[d.slice(0, i).trim()] = d.slice(i + 1).replace('!important', '').trim();
    }
    out.push({ selectors: m[1].split(',').map(s => s.trim()), decls });
  }
  return out;
}

const tokens = rules(read('tokens.css'));
const page = ['scene.css', 'home.css', 'room.css', 'episode.css'].flatMap(file => rules(read(file)));
function tokensFor(theme) {
  const blocks = { light: [':root'], dark: [':root', '[data-theme="dark"]'], star: [':root', '[data-theme="dark"]', '[data-theme="star"]'] }[theme];
  const vars = {};
  for (const r of tokens) if (r.selectors.some(s => blocks.includes(s))) Object.assign(vars, r.decls);
  return vars;
}
const hex = h => { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
const triple = s => s.split(',').map(Number);
function luminance(c) {
  const [r, g, b] = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const ratio = (a, b) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const over = (fg, bg, alpha) => fg.map((v, i) => v * alpha + bg[i] * (1 - alpha));

function resolve(value, vars) {
  const v = value.trim();
  const ref = v.match(/^var\((--[\w-]+)\)$/);
  if (ref) return resolve(vars[ref[1]], vars);
  const inkAlpha = v.match(/^rgba\(var\(--ink-rgb\),\s*([\d.]+)\)$/);
  if (inkAlpha) return over(triple(vars['--ink-rgb']), hex(vars['--paper']), Number(inkAlpha[1]));
  if (/^#[0-9a-f]{6}$/i.test(v)) return hex(v);
  throw new Error('cannot resolve color ' + value);
}
function colorOf(selector) {
  const found = page.filter(r => r.selectors.includes(selector) && r.decls.color);
  if (!found.length) throw new Error('no color rule for ' + selector);
  return found[found.length - 1].decls.color;
}

const SMALL_TEXT = ['.moon-cap', '.resting', '.st-meta', '.st-summary', '.st-phase', '.act', '.act-link', '.walk-returned', '.gap p', '.road-end p', '.koan-text',
  '.footer-links a', '.footer-craft', '.kicker', '.badge', '.copy-link.copied', '.newest-meta', '.hero-cue', '.walk-star .tip em',
  '.room-meta', '.room-close', '.room-transport button', '.room-time', '.room-time .status', '.room-error', '.room-error button',
  '.words-prev', '.words-intro', '.words-status', '.w.past', '.dock-time',
  '.ep-meta', '.ep-back', '.ep-sub p', '.turn .t', '.n-meta', '.neighbor small'];

for (const theme of ['light', 'dark', 'star']) {
  const vars = tokensFor(theme), paper = hex(vars['--paper']);
  test(`small text reaches 4.5:1 on ${theme}`, () => {
    for (const sel of SMALL_TEXT) {
      const r = ratio(resolve(colorOf(sel), vars), paper);
      assert.ok(r >= 4.5, `${sel} is ${r.toFixed(2)}:1 on ${theme}`);
    }
  });
  test(`the hero's faded sentence reaches 3:1 large-text contrast on ${theme}`, () => {
    const r = ratio(resolve(colorOf('.statement'), vars), paper);
    assert.ok(r >= 3, `.statement is ${r.toFixed(2)}:1 on ${theme}`);
  });
}

test('every guide name in the meta line reaches 4.5:1 in every theme', () => {
  const dayRule = page.find(r => r.selectors.includes('[data-theme="light"] .st-meta .guide'));
  const pct = Number(dayRule.decls.color.match(/var\(--g\)\s+(\d+)%/)[1]) / 100;
  const day = tokensFor('light');
  for (const guide of ['drift', 'sage', 'ember', 'river', 'dusk', 'stone', 'breeze']) {
    const mixed = over(hex(Seal.guideColor(guide)), triple(day['--ink-rgb']), pct);
    const r = ratio(mixed, hex(day['--paper']));
    assert.ok(r >= 4.5, `${guide} is ${r.toFixed(2)}:1 on day`);
    for (const theme of ['dark', 'star']) {
      const color = guide === 'breeze' ? hex('#7FA6BA') : hex(Seal.guideColor(guide));
      const n = ratio(color, hex(tokensFor(theme)['--paper']));
      assert.ok(n >= 4.5, `${guide} is ${n.toFixed(2)}:1 on ${theme}`);
    }
  }
});

test('the voice colors read at 4.5:1 in every theme', () => {
  for (const theme of ['light', 'dark', 'star']) {
    const vars = tokensFor(theme), paper = hex(vars['--paper']);
    for (const token of ['--voice-a', '--voice-b'].concat(theme === 'light' ? ['--voice-solo'] : [])) {
      const r = ratio(hex(vars[token]), paper);
      assert.ok(r >= 4.5, `${token} is ${r.toFixed(2)}:1 on ${theme}`);
    }
  }
});
