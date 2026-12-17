// Builds the site into _site/: the static files, the home page with its stations already written, a page for
// every episode, the 404 page, the sitemap and llms.txt. Node built-ins only.
// Usage: node scripts/build.mjs, then python3 -m http.server 8000 -d _site to preview.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { homeHead, episodeHead, sitemapXml, llmsTxt } from './lib/meta.mjs';
import { episodeBody } from './lib/episode-page.mjs';

const require = createRequire(import.meta.url);
const astro = require('../js/astro.js');
const ink = require('../js/ink.js');
const road = require('../js/road.js');
const slug = require('../js/slug.js');
const { ROOM_LAYERS } = require('../js/room-sky.js');

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const REQUIRED = ['number', 'title', 'date', 'guide', 'duration', 'summary', 'audioUrl'];
const STATIC = ['css', 'js', 'assets', 'episodes', 'feed.xml', 'artwork.png', 'CNAME', 'robots.txt', 'manifest.webmanifest'];

export function validate(episodes) {
  if (!Array.isArray(episodes) || !episodes.length) throw new Error('episodes/episodes.json has no episodes');
  const seen = new Set();
  episodes.forEach((ep, i) => {
    const name = ep && ep.number != null ? 'episode ' + ep.number : 'entry ' + (i + 1);
    const missing = REQUIRED.filter(field => !ep || ep[field] == null || ep[field] === '');
    if (missing.length) throw new Error('episodes/episodes.json: ' + name + ' is missing ' + missing.join(', '));
    if (seen.has(ep.number)) throw new Error('episodes/episodes.json: episode ' + ep.number + ' appears twice');
    seen.add(ep.number);
  });
}

// A transcript that can't be read leaves its page with the plain text instead of failing the deploy.
export function readTranscript(root, ep, warn = console.warn) {
  if (!ep.richTranscript) return null;
  const file = join(root, 'episodes', 'transcripts', 'ep' + ep.number + '.json');
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (err) {
    warn('episode ' + ep.number + ': ' + file + ' could not be read, so its page prints the plain transcript (' + err.message + ')');
    return null;
  }
}

function expand(template, dir) {
  return template.replace(/\{\{> ([a-z-]+)\}\}/g, (m, name) => expand(readFileSync(join(dir, name + '.html'), 'utf8').replace(/\n$/, ''), dir));
}
// Values go in with one pass, so text inside a value that looks like a placeholder is never expanded.
export function render(template, vars, partialsDir) {
  return expand(template, partialsDir).replace(/\{\{([a-zA-Z]+)\}\}/g, (m, key) => {
    if (!(key in vars)) throw new Error('template placeholder {{' + key + '}} has no value');
    return String(vars[key]);
  });
}

function write(file, text) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
}

export function build({ root = ROOT, out = join(ROOT, '_site'), episodes = null, transcriptOf = null, voices = null, now = new Date() } = {}) {
  const data = episodes || JSON.parse(readFileSync(join(root, 'episodes', 'episodes.json'), 'utf8'));
  validate(data);
  const list = data.slice().sort((a, b) => b.number - a.number), warnings = [];
  const transcript = transcriptOf || (ep => readTranscript(root, ep, w => warnings.push(w)));
  // A new walk publishes before anyone has picked its voices on the wind; the build only reminds.
  const lines = voices || (existsSync(join(root, 'episodes', 'voices.json')) ? JSON.parse(readFileSync(join(root, 'episodes', 'voices.json'), 'utf8')) : []);
  list.forEach(ep => { if (!lines.some(v => v.ep === ep.number)) warnings.push('episode ' + ep.number + ' has no voices on the wind yet'); });
  const templates = join(root, 'templates'), partials = join(templates, 'partials');
  const page = (name, vars) => render(readFileSync(join(templates, name), 'utf8'), vars, partials);

  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  for (const item of STATIC) {
    const from = join(root, item);
    if (existsSync(from)) cpSync(from, join(out, item), { recursive: true, filter: src => !src.endsWith('.test.js') });
  }
  const favicon = join(root, 'assets', 'icons', 'favicon.ico');
  if (existsSync(favicon)) cpSync(favicon, join(out, 'favicon.ico'));

  // Stations are written in the day palette; the road script redraws them for the visitor once it runs.
  const stationContext = () => ({ theme: 'light', now: now, visited: false, returnedSeen: true, whisperReceived: false, resumeAt: null });
  write(join(out, 'index.html'), page('index.html', { head: homeHead(list), road: road.roadHtml(list, stationContext, astro.seasonOf(now), 0) }));

  // Each episode page carries the walks the room plays (without their transcripts), so listening never waits on a second fetch.
  const walks = JSON.stringify(list.map(({ transcript, ...walk }) => walk)).replace(/</g, '\\u003c');
  list.forEach((ep, i) => {
    write(join(out, slug.episodePath(ep), 'index.html'), page('episode.html', {
      head: episodeHead(ep), number: ep.number, walks: walks, back: '/#' + slug.episodeAnchor(ep), hanko: ink.hankoSvg('nav'),
      body: episodeBody(ep, { doc: transcript(ep), older: list[i + 1] || null, newer: list[i - 1] || null, now: now })
    }));
  });

  write(join(out, '404.html'), page('404.html', {
    filters: ink.filtersSvg(), hanko: ink.hankoSvg('lost'), moon: ink.moonSvg('lost', astro.moonPhase(now)),
    ridges: ink.rangesHtml('lost', 1600, 360, ROOM_LAYERS).html
  }));
  write(join(out, 'sitemap.xml'), sitemapXml(list));
  write(join(out, 'llms.txt'), llmsTxt(list));
  return { episodes: list.length, warnings: warnings };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const result = build();
    result.warnings.forEach(w => console.warn((process.env.GITHUB_ACTIONS ? '::warning::' : 'warning: ') + w));
    console.log('built _site/ with ' + result.episodes + ' episode pages');
  } catch (err) {
    console.error('build failed: ' + err.message);
    process.exit(1);
  }
}
