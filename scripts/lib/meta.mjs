// Head metadata, structured data, the sitemap and llms.txt for the built site (scripts/build.mjs).
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const astro = require('../../js/astro.js');
const captions = require('../../js/captions.js');
const slug = require('../../js/slug.js');

export const SITE = slug.SITE;
export const HOME = SITE + '/';
export const SERIES = 'Pilgrim on the Path';
export const DESCRIPTION = 'Real voices from the path. Each episode is one walk, recorded by a pilgrim and narrated by a voice guide.';
const CARD_WIDTH = 1200, CARD_HEIGHT = 630;

export function esc(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
// JSON inside a <script> must not be able to end the tag early.
export function jsonLd(data) {
  return '<script type="application/ld+json">' + JSON.stringify(data).replace(/</g, '\\u003c') + '</script>';
}
export function sentences(text) {
  return (String(text || '').match(/[^.!?]+[.!?]+["'”’)]*/g) || []).map(s => s.trim()).filter(Boolean);
}
export function metaDescription(summary, limit = 160) {
  let out = '';
  for (const sentence of sentences(summary)) {
    const next = out ? out + ' ' + sentence : sentence;
    if (next.length > limit) break;
    out = next;
  }
  if (out) return out;
  const text = String(summary || '').trim().replace(/\s+/g, ' ');
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit - 1);
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,;:]+$/, '') + '…';
}
export function isoDuration(seconds) {
  const s = Math.round(seconds), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return 'PT' + (h ? h + 'H' : '') + (m ? m + 'M' : '') + (sec || (!h && !m) ? sec + 'S' : '');
}
export function siteCardAlt(count) {
  return 'Pilgrim on the Path, under a vermilion 聴 seal: ink-wash ridges at night and ' + captions.numberWord(count) + ' stars, one for each walk, climbing toward the moon.';
}
export function episodeCardAlt(ep) {
  const phase = astro.phaseName(astro.moonPhase(astro.parseDate(ep.date)));
  return 'Episode ' + ep.number + ' of Pilgrim on the Path, ' + ep.title + ': its seal drawn in ' + captions.guideName(ep.guide) + '’s color over ink-wash ridges at night, under the ' + phase + ' of ' + captions.longDate(ep.date) + '.';
}
export function episodeTitle(ep) { return ep.title + ' · Episode ' + ep.number + ' · ' + SERIES; }

function meta(attr, key, value) { return '<meta ' + attr + '="' + key + '" content="' + esc(value) + '">'; }
function cardTags(image, alt) {
  return [meta('property', 'og:image', image), meta('property', 'og:image:width', CARD_WIDTH), meta('property', 'og:image:height', CARD_HEIGHT),
    meta('property', 'og:image:alt', alt), meta('name', 'twitter:card', 'summary_large_image'), meta('name', 'twitter:image', image), meta('name', 'twitter:image:alt', alt)];
}
function lines(list) { return list.map(line => '  ' + line).join('\n'); }

export function homeHead(episodes) {
  return lines([
    '<title>' + esc(SERIES) + '</title>',
    meta('name', 'description', DESCRIPTION),
    '<link rel="canonical" href="' + HOME + '">',
    meta('property', 'og:type', 'website'),
    meta('property', 'og:site_name', SERIES),
    meta('property', 'og:title', SERIES),
    meta('property', 'og:description', DESCRIPTION),
    meta('property', 'og:url', HOME),
    ...cardTags(SITE + '/og/site.png', siteCardAlt(episodes.length)),
    meta('name', 'twitter:title', SERIES),
    meta('name', 'twitter:description', DESCRIPTION),
    jsonLd({
      '@context': 'https://schema.org', '@type': 'PodcastSeries', name: SERIES, description: DESCRIPTION, url: HOME,
      webFeed: SITE + '/feed.xml', image: SITE + '/artwork.png', inLanguage: 'en',
      publisher: { '@type': 'Organization', name: 'Pilgrim', url: 'https://pilgrimapp.org' }
    })
  ]);
}

export function episodeHead(ep) {
  const url = slug.episodeUrl(ep), image = SITE + '/og/ep-' + ep.number + '.png', description = metaDescription(ep.summary), duration = isoDuration(ep.duration);
  const shortTitle = ep.title + ' · Episode ' + ep.number;
  return lines([
    '<title>' + esc(episodeTitle(ep)) + '</title>',
    meta('name', 'description', description),
    '<link rel="canonical" href="' + url + '">',
    meta('property', 'og:type', 'website'),
    meta('property', 'og:site_name', SERIES),
    meta('property', 'og:title', shortTitle),
    meta('property', 'og:description', description),
    meta('property', 'og:url', url),
    ...cardTags(image, episodeCardAlt(ep)),
    meta('property', 'og:audio', ep.audioUrl),
    meta('property', 'og:audio:type', 'audio/mp4'),
    meta('name', 'twitter:title', shortTitle),
    meta('name', 'twitter:description', description),
    jsonLd({
      '@context': 'https://schema.org', '@type': 'PodcastEpisode', url: url, name: ep.title, episodeNumber: ep.number, datePublished: ep.date,
      description: ep.summary, duration: duration, image: image,
      partOfSeries: { '@type': 'PodcastSeries', name: SERIES, url: HOME },
      associatedMedia: { '@type': 'AudioObject', contentUrl: ep.audioUrl, encodingFormat: 'audio/mp4', duration: duration }
    })
  ]);
}

export function sitemapXml(episodes) {
  const newest = episodes.reduce((a, b) => (a.date > b.date ? a : b));
  const urls = [{ loc: HOME, lastmod: newest.date }].concat(episodes.slice().sort((a, b) => a.number - b.number).map(ep => ({ loc: slug.episodeUrl(ep), lastmod: ep.date })));
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map(u => '  <url>\n    <loc>' + u.loc + '</loc>\n    <lastmod>' + u.lastmod + '</lastmod>\n  </url>\n').join('') + '</urlset>\n';
}

export function llmsTxt(episodes) {
  const list = episodes.slice().sort((a, b) => b.number - a.number);
  return [
    '# ' + SERIES, '',
    '> ' + DESCRIPTION, '',
    'A podcast from Pilgrim (https://pilgrimapp.org), the walking app. Every episode page prints the walk\'s full transcript. RSS: ' + SITE + '/feed.xml', '',
    '## Episodes', '',
    ...list.map(ep => '- [Episode ' + ep.number + ': ' + ep.title + '](' + slug.episodeUrl(ep) + '): ' + (sentences(ep.summary)[0] || ep.summary)),
    ''
  ].join('\n');
}
