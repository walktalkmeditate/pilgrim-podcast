(function (root) {
  'use strict';
  var SITE = 'https://podcast.pilgrimapp.org';

  function slugify(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }
  function episodeAnchor(ep) { return 'ep-' + ep.number + '-' + slugify(ep.title); }
  function episodePath(ep) { return '/ep/' + ep.number + '-' + slugify(ep.title) + '/'; }
  function episodeUrl(ep) { return SITE + episodePath(ep); }
  // The plgr.im short links: p.plgr.im forwards to the episode page, and plgr.im/epN counts the click
  // in umami before redirecting to the walk page.
  function shareLink(ep) { return 'https://p.plgr.im' + episodePath(ep); }
  function walkLink(ep) { return 'https://plgr.im/ep' + ep.number; }
  function parseEpisodeHash(hash) {
    var m = String(hash || '').match(/^#ep-(\d+)(?:-|$)/);
    return m ? parseInt(m[1], 10) : null;
  }
  function parseListenHash(hash) {
    var m = String(hash || '').match(/^#listen-(\d+)(?:@(\d+(?:\.\d+)?))?$/);
    return m ? { number: parseInt(m[1], 10), at: m[2] != null ? parseFloat(m[2]) : null } : null;
  }

  var api = { SITE: SITE, slugify: slugify, episodeAnchor: episodeAnchor, episodePath: episodePath, episodeUrl: episodeUrl, shareLink: shareLink, walkLink: walkLink,
    parseEpisodeHash: parseEpisodeHash, parseListenHash: parseListenHash };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else (root.Pilgrim = root.Pilgrim || {}).slug = api;
})(this);
