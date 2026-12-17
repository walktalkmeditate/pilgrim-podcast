(function (root) {
  'use strict';
  var P = root.Pilgrim, doc = root.document;
  var STAR_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 L13.6 10.4 L21 12 L13.6 13.6 L12 21 L10.4 13.6 L3 12 L10.4 10.4 Z" fill="currentColor"/></svg>';

  function track(event, props) {
    if (root.umami && typeof root.umami.track === 'function') {
      try { root.umami.track(event, props || {}); } catch (e) {}
    }
  }
  function listen(number, at) {
    P.resume.setFlag('visited-ep-' + number);
    doc.dispatchEvent(new root.CustomEvent('pilgrim:listen', { detail: { number: number, at: at == null ? null : at } }));
  }
  function loadJson(url) {
    return root.fetch(url).then(function (res) {
      if (!res.ok) throw new Error(url + ' returned ' + res.status);
      return res.json();
    });
  }
  function renderToggle() {
    var btn = doc.getElementById('theme-toggle'), theme = P.theme.current(), label = P.theme.toggleLabel(theme);
    btn.innerHTML = theme === 'star' ? STAR_ICON : P.ink.moonGlyphSvg(P.astro.moonPhase(new Date()));
    btn.setAttribute('aria-label', label);
    btn.title = label;
  }
  // Every page shares the ink filters, the theme toggle and the star sky behind it.
  function initChrome() {
    doc.body.insertAdjacentHTML('afterbegin', P.ink.filtersSvg());
    doc.getElementById('theme-toggle').addEventListener('click', function () { P.theme.cycle(); });
    doc.addEventListener('pilgrim:theme', renderToggle);
    renderToggle();
    var reduce = root.matchMedia('(prefers-reduced-motion: reduce)').matches, sky = P.sky.pageSky(doc.getElementById('sky'));
    sky.resize();
    P.loop.add(function (dt, time) { sky.draw(reduce ? 0 : time); return false; });
    doc.addEventListener('pilgrim:theme', function () { P.loop.wake(.2); });
    return { sky: sky, reduce: reduce };
  }
  // One <audio> per page, shared by the room, the dock and the lock screen.
  function mountListening(episodes) {
    var audio = new root.Audio();
    audio.preload = 'metadata';
    var player = P.player.createPlayer(audio, { track: track });
    var room = P.room.mount({ episodes: episodes, player: player, track: track });
    P.dock.mount({ player: player, onOpen: function (n) { room.open(n, null, { paused: !player.playing() }); } });
    P.lockScreen.bind(player, {
      mediaSession: root.navigator.mediaSession, MediaMetadata: root.MediaMetadata,
      nextOf: room.newerOf, guideName: P.captions.guideName,
      open: function (n) { room.open(n); }
    });
    room.sync();
    return { player: player, room: room };
  }

  P.page = { track: track, listen: listen, loadJson: loadJson, initChrome: initChrome, mountListening: mountListening };
})(this);
