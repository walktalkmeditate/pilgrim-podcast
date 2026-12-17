import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { metaDescription, isoDuration, homeHead, episodeHead, sitemapXml, llmsTxt, siteCardAlt, episodeCardAlt } from './meta.mjs';

const require = createRequire(import.meta.url);
const episodes = require('../../episodes/episodes.json');
const ep14 = episodes.find(e => e.number === 14);
const jsonLdOf = html => JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);

test('the description is the longest run of whole sentences that fits in 160 characters', () => {
  assert.equal(metaDescription('One two three. Four five six. ' + 'x'.repeat(140) + '.'), 'One two three. Four five six.');
});

test('every published summary gives a description that fits', () => {
  for (const ep of episodes) assert.ok(metaDescription(ep.summary).length <= 160, 'episode ' + ep.number);
});

test('a first sentence longer than 160 characters is cut at a word and marked', () => {
  const d = metaDescription('word '.repeat(60).trim() + '.');
  assert.ok(d.length <= 160 && d.endsWith('word…'), d);
});

test('a short summary without a full stop is kept whole', () => {
  assert.equal(metaDescription('Just walking'), 'Just walking');
});

test('durations are ISO 8601', () => {
  assert.deepEqual([3120, 5296, 45, 3600].map(isoDuration), ['PT52M', 'PT1H28M16S', 'PT45S', 'PT1H']);
});

test('the podcast card alt counts the walks in words', () => {
  assert.equal(siteCardAlt(3), 'Pilgrim on the Path, under a vermilion 聴 seal: ink-wash ridges at night and three stars, one for each walk, climbing toward the moon.');
});

test('the home head points at the podcast card with its size and alt', () => {
  const head = homeHead(episodes);
  ['<title>Pilgrim on the Path</title>', '<link rel="canonical" href="https://podcast.pilgrimapp.org/">', 'property="og:image" content="https://podcast.pilgrimapp.org/og/site.png"',
    'property="og:image:width" content="1200"', 'property="og:image:height" content="630"', 'name="twitter:card" content="summary_large_image"',
    'property="og:image:alt" content="' + siteCardAlt(episodes.length) + '"'].forEach(part => assert.ok(head.includes(part), part));
});

test('the home JSON-LD describes the series, its feed and its publisher', () => {
  const data = jsonLdOf(homeHead(episodes));
  assert.deepEqual([data['@type'], data.webFeed, data.image, data.inLanguage, data.publisher.name, data.publisher.url],
    ['PodcastSeries', 'https://podcast.pilgrimapp.org/feed.xml', 'https://podcast.pilgrimapp.org/artwork.png', 'en', 'Pilgrim', 'https://pilgrimapp.org']);
});

test('an episode head has its title, canonical, audio and card', () => {
  const head = episodeHead(ep14);
  ['<title>Warmth Of Analog · Episode 14 · Pilgrim on the Path</title>', '<link rel="canonical" href="https://podcast.pilgrimapp.org/ep/14-warmth-of-analog/">',
    'property="og:audio" content="' + ep14.audioUrl + '"', 'property="og:audio:type" content="audio/mp4"',
    'property="og:image" content="https://podcast.pilgrimapp.org/og/ep-14.png"'].forEach(part => assert.ok(head.includes(part), part));
});

test('the episode card alt names the guide, the moon and the date', () => {
  assert.equal(episodeCardAlt(ep14), 'Episode 14 of Pilgrim on the Path, Warmth Of Analog: its seal drawn in Drift’s color over ink-wash ridges at night, under the waning gibbous of November 28, 2026.');
});

test('the episode JSON-LD links the audio and the series', () => {
  const data = jsonLdOf(episodeHead(ep14));
  assert.deepEqual([data['@type'], data.episodeNumber, data.datePublished, data.duration, data.associatedMedia.contentUrl, data.associatedMedia.encodingFormat, data.partOfSeries.url],
    ['PodcastEpisode', 14, '2026-11-28', 'PT52M', ep14.audioUrl, 'audio/mp4', 'https://podcast.pilgrimapp.org/']);
});

test('a title that looks like markup stays text, and JSON-LD cannot close its script', () => {
  const odd = { ...ep14, title: 'Rock & </script><b>Roll</b>', summary: 'A "quoted" walk. </script>' };
  const head = episodeHead(odd);
  assert.ok(head.includes('<title>Rock &amp; &lt;/script&gt;&lt;b&gt;Roll&lt;/b&gt; · Episode 14 · Pilgrim on the Path</title>'));
  assert.equal((head.match(/<\/script>/g) || []).length, 1);
  assert.equal(jsonLdOf(head).name, odd.title);
});

test('the sitemap dates the home page with the newest walk and lists every episode', () => {
  const xml = sitemapXml(episodes), newest = episodes.reduce((a, b) => (a.date > b.date ? a : b));
  assert.equal((xml.match(/<url>/g) || []).length, episodes.length + 1);
  assert.ok(xml.includes('<loc>https://podcast.pilgrimapp.org/</loc>\n    <lastmod>' + newest.date + '</lastmod>'));
  for (const ep of episodes) assert.ok(xml.includes('<loc>https://podcast.pilgrimapp.org/ep/' + ep.number + '-'), 'episode ' + ep.number);
});

test('llms.txt has a line per episode with its page and first sentence', () => {
  const text = llmsTxt(episodes);
  assert.ok(text.startsWith('# Pilgrim on the Path\n'));
  assert.ok(text.includes('- [Episode 14: Warmth Of Analog](https://podcast.pilgrimapp.org/ep/14-warmth-of-analog/): A pilgrim in northwest Austin, Texas.'));
  assert.equal(text.split('\n').filter(l => l.startsWith('- [Episode ')).length, episodes.length);
});
