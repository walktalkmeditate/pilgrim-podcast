// The body of an episode page: the walk's scene, its header, the summary, the whole transcript and the
// neighboring walks. Built once per episode by scripts/build.mjs; js/episode.js brings it to life.
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const astro = require('../../js/astro.js');
const captions = require('../../js/captions.js');
const weather = require('../../js/weather.js');
const slug = require('../../js/slug.js');
const ink = require('../../js/ink.js');
const road = require('../../js/road.js');
const speech = require('../../js/speech.js');
const Seal = require('../../js/seal.js').PilgrimSeal;

const esc = ink.escapeHtml;
const PLAY_ICON = '<svg viewBox="0 0 10 12" aria-hidden="true"><path d="M0 0L10 6L0 12Z"/></svg>';
// Seals are drawn in the day palette here; the page redraws them in the visitor's theme.
const sealOf = (ep, size) => Seal.generate(ep, size, ink.guideColor(ep.guide, 'light'));

export function splitTranscript(text) {
  const result = [];
  String(text || '').split(/\n\n+/).forEach(section => {
    const trimmed = section.trim();
    if (!trimmed) return;
    let chunk = [];
    for (const sentence of trimmed.match(/[^.!?]*[.!?]+[\s]*/g) || [trimmed]) {
      chunk.push(sentence.trim());
      if (chunk.length >= 4) { result.push(chunk.join(' ')); chunk = []; }
    }
    if (chunk.length) result.push(chunk.join(' '));
  });
  return result;
}

export function transcriptTurns(doc) {
  const offset = typeof doc.audioOffset === 'number' ? doc.audioOffset : 0;
  const duet = !!(doc.diarized && doc.speakers && doc.speakers.length > 1);
  return (doc.turns || []).map(turn => {
    const words = turn.words || [];
    return {
      spk: duet ? speech.speakerLetter(turn.speaker) : '',
      at: (typeof turn.start === 'number' ? turn.start : words.length ? words[0].s : 0) + offset,
      text: words.map(w => String(w.w || '').trim()).filter(Boolean).join(' ')
    };
  }).filter(turn => turn.text);
}

export function transcriptHtml(ep, doc) {
  if (!doc) return splitTranscript(ep.transcript).map(p => '<p class="plain">' + esc(p) + '</p>').join('');
  const turns = transcriptTurns(doc), duet = turns.some(turn => turn.spk);
  let html = duet ? '<p class="voices"><span class="voice-a"><i></i>Pilgrim A</span><span class="voice-b"><i></i>Pilgrim B</span></p>' : '';
  let last = null;
  for (const turn of turns) {
    const clock = captions.clock(turn.at), who = turn.spk && turn.spk !== last ? '<span class="who">Pilgrim ' + turn.spk + '</span>' : '';
    html += '<div class="turn' + (turn.spk ? ' voice-' + turn.spk.toLowerCase() : '') + '">' +
      '<button type="button" class="t" data-listen="' + ep.number + '" data-at="' + Math.floor(turn.at) + '" aria-label="Listen from ' + clock + '">' + clock + '</button>' +
      '<p>' + who + esc(turn.text) + '</p></div>';
    last = turn.spk;
  }
  return html;
}

function walkHtml(ep, now) {
  if (!/^https?:\/\//i.test(ep.walkPage || '')) return '';
  if (road.isWalkExpired(ep, now)) return '<span class="walk-returned">This walk has returned to the trail.</span>';
  return '<a class="act-link walk-link" href="' + slug.walkLink(ep) + '" target="_blank" rel="noopener"' +
    (ep.walkPageExpires ? ' data-expires="' + esc(ep.walkPageExpires) + '"' : '') + '>the walk ↗</a>';
}

export function headerHtml(ep, { duet = false, now = new Date() } = {}) {
  const meta = [captions.longDate(ep.date), ep.location && esc(captions.placeLabel(ep.location)), ep.weather && esc(weather.weatherLabel(ep.weather)), ep.distance_km && ep.distance_km + ' km']
    .filter(Boolean).map(part => '<span class="seg">' + part + '</span>').join(' <span class="dot">·</span> ');
  return '<div class="ep-seal" data-seal="' + ep.number + '" data-size="170">' + sealOf(ep, 170) + '</div>' +
    '<div class="ep-head-text"><p class="kicker">Episode ' + ep.number + ' · ' + esc(captions.guideName(ep.guide)) + (duet ? ' · two voices' : '') + '</p>' +
    '<h1>' + esc(ep.title) + '</h1><p class="ep-meta">' + meta + '</p>' +
    '<div class="ep-actions"><button type="button" class="listen-cta ep-listen" data-listen="' + ep.number + '"><span class="play-ring">' + PLAY_ICON + '</span>' +
    '<span class="lbl">Listen to this walk<span class="sub">' + captions.runtime(ep.duration) + ' · opens the Listening Room</span></span></button>' +
    road.whisperHtml(ep, { whisperReceived: false }) + walkHtml(ep, now) + '</div></div>';
}

export function sceneHtml(ep) {
  const phase = astro.moonPhase(astro.parseDate(ep.date));
  return '<div class="ep-ridges" id="ep-ridges" aria-hidden="true"></div>' + ink.particlesHtml(weather.walkSeason(ep), 'ep' + ep.number) +
    '<div class="ep-moon" aria-hidden="true"><svg viewBox="0 0 120 120">' + ink.moonSvg('ep-moon', phase) + '</svg>' +
    '<span class="moon-cap">the moon that day · ' + astro.phaseName(phase) + '</span></div>';
}

function neighborHtml(ep, newer) {
  return '<a class="neighbor' + (newer ? ' newer' : '') + '" href="' + slug.episodePath(ep) + '">' +
    '<span class="s" data-seal="' + ep.number + '" data-size="62" aria-hidden="true">' + sealOf(ep, 62) + '</span>' +
    '<span class="n-text"><small>' + (newer ? 'the walk after →' : '← the walk before') + '</small><b>' + esc(ep.title) + '</b>' +
    '<span class="n-meta">Episode ' + ep.number + ' · ' + captions.shortDate(ep.date) + '</span></span></a>';
}
export function neighborsHtml(older, newer) {
  if (!older && !newer) return '';
  return '<nav class="neighbors" aria-label="The walks before and after">' + (older ? neighborHtml(older, false) : '') + (newer ? neighborHtml(newer, true) : '') + '</nav>';
}

export function episodeBody(ep, { doc = null, older = null, newer = null, now = new Date() } = {}) {
  const duet = !!(doc && doc.diarized && doc.speakers && doc.speakers.length > 1);
  return '<header class="ep-scene">' + sceneHtml(ep) + '<div class="ep-head">' + headerHtml(ep, { duet, now }) + '</div></header>\n' +
    '<main class="ep-body" id="main"><p class="ep-summary">' + esc(ep.summary) + '</p>' +
    '<section class="ep-words" aria-labelledby="in-their-words"><div class="ep-sub"><h2 id="in-their-words">In their words</h2>' +
    '<p>' + (doc ? 'tap a time to listen from there' : 'the walk, as it was said') + '</p></div>' + transcriptHtml(ep, doc) + '</section>' +
    neighborsHtml(older, newer) + '</main>';
}
