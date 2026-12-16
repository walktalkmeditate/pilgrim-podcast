// js/slug.js
(function (root) {
  'use strict';

  function slugify(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }
  function episodeAnchor(ep) { return 'ep-' + ep.number + '-' + slugify(ep.title); }
  function shareLink(ep) { return 'https://p.plgr.im/#' + episodeAnchor(ep); }
  function parseEpisodeHash(hash) {
    var m = String(hash || '').match(/^#ep-(\d+)(?:-|$)/);
    return m ? parseInt(m[1], 10) : null;
  }

  var api = { slugify: slugify, episodeAnchor: episodeAnchor, shareLink: shareLink, parseEpisodeHash: parseEpisodeHash };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else (root.Pilgrim = root.Pilgrim || {}).slug = api;
})(this);
