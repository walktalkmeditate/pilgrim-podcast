const test = require('node:test');
const assert = require('node:assert/strict');
const slug = require('./slug.js');
const episodes = require('../episodes/episodes.json');

const legacySlugify = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

test('slugify matches the journey page for every published title', () => {
  for (const ep of episodes) assert.equal(slug.slugify(ep.title), legacySlugify(ep.title), ep.title);
  assert.equal(slug.slugify('Warmth Of Analog'), 'warmth-of-analog');
  assert.equal(slug.slugify("  Don't Stop!  "), 'don-t-stop');
});

test('anchors, page addresses and share links use the slug', () => {
  const ep = { number: 14, title: 'Warmth Of Analog' };
  assert.equal(slug.episodeAnchor(ep), 'ep-14-warmth-of-analog');
  assert.equal(slug.episodePath(ep), '/ep/14-warmth-of-analog/');
  assert.equal(slug.episodeUrl(ep), 'https://podcast.pilgrimapp.org/ep/14-warmth-of-analog/');
  assert.equal(slug.shareLink(ep), 'https://p.plgr.im/ep/14-warmth-of-analog/');
  assert.equal(slug.walkLink(ep), 'https://plgr.im/ep14');
});

test('every page address carries the same slug as its station anchor', () => {
  for (const ep of episodes) assert.equal(slug.episodePath(ep), '/ep/' + slug.episodeAnchor(ep).replace(/^ep-/, '') + '/', ep.title);
});

test('parseEpisodeHash accepts both anchor forms and rejects everything else', () => {
  assert.equal(slug.parseEpisodeHash('#ep-5'), 5);
  assert.equal(slug.parseEpisodeHash('#ep-5-discernment-is-key'), 5);
  assert.equal(slug.parseEpisodeHash('#ep-99'), 99);
  assert.equal(slug.parseEpisodeHash('#ep-'), null);
  assert.equal(slug.parseEpisodeHash('#ep-12abc'), null);
  assert.equal(slug.parseEpisodeHash('#listen-5'), null);
  assert.equal(slug.parseEpisodeHash(''), null);
  assert.equal(slug.parseEpisodeHash(undefined), null);
});

test('parseListenHash reads the room links', () => {
  assert.deepEqual(slug.parseListenHash('#listen-14'), { number: 14, at: null });
  assert.deepEqual(slug.parseListenHash('#listen-14@1328'), { number: 14, at: 1328 });
  assert.deepEqual(slug.parseListenHash('#listen-14@13.5'), { number: 14, at: 13.5 });
  assert.equal(slug.parseListenHash('#listen-'), null);
  assert.equal(slug.parseListenHash('#listen-14@'), null);
  assert.equal(slug.parseListenHash('#ep-14'), null);
  assert.equal(slug.parseListenHash(undefined), null);
});
