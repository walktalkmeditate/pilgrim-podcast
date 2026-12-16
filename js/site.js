(function (root) {
  'use strict';
  var P = root.Pilgrim, doc = root.document;
  var state = { episodes: [], road: null, hero: null, player: null, room: null };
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
  function renderToggle() {
    var btn = doc.getElementById('theme-toggle'), theme = P.theme.current(), label = P.theme.toggleLabel(theme);
    btn.innerHTML = theme === 'star' ? STAR_ICON : P.ink.moonGlyphSvg(P.astro.moonPhase(new Date()));
    btn.setAttribute('aria-label', label);
    btn.title = label;
  }
  function scrollToHash(behavior) {
    var n = P.slug.parseEpisodeHash(root.location.hash);
    if (n == null) return;
    var target = doc.querySelector('.station[data-episode="' + n + '"]');
    if (target) target.scrollIntoView({ behavior: behavior, block: 'start' });
  }
  function showResting() {
    doc.getElementById('road-inner').innerHTML = '<p class="resting">The path is resting. Try again in a moment.</p>';
  }
  // A failure anywhere in start() must still leave a readable page, not the pre-arrival blank.
  function fail(err) {
    if (root.console) root.console.error('Night Road could not start', err);
    doc.getElementById('hero').classList.remove('pre');
    doc.body.classList.remove('pre-arrival');
    showResting();
  }
  function layout() {
    if (state.pageSky) state.pageSky.resize();
    var roadInfo = state.road ? state.road.layout() : null;
    if (!state.hero) return;
    state.hero.layout();
    state.hero.road(roadInfo ? { pts: roadInfo.pts, top: roadInfo.top, seal: state.road.newestSeal() } : null);
  }
  function start(episodes, voices) {
    var usable = P.road.usableEpisodes(episodes);
    usable.skipped.forEach(function (s) {
      if (root.console) root.console.error('Night Road skipped episode ' + s.number + ' in episodes/episodes.json: missing or invalid ' + s.missing.join(', '));
    });
    state.episodes = usable.kept.sort(function (a, b) { return b.number - a.number; });
    if (state.episodes.length) state.road = P.road.mount({ root: doc.getElementById('road'), episodes: state.episodes, onListen: listen, track: track });
    else showResting();
    state.hero = P.hero.mount({ episodes: state.episodes, voices: voices || [], onListen: listen, track: track });
    layout();
    state.hero.begin();
    P.loop.add(state.hero.tick);
    watchRoad();
    var audio = new root.Audio();
    audio.preload = 'metadata';
    state.player = P.player.createPlayer(audio, { track: track });
    state.room = P.room.mount({ episodes: state.episodes, player: state.player, track: track });
    P.dock.mount({ player: state.player, onOpen: function (n) { state.room.open(n, null, { paused: !state.player.playing() }); } });
    P.lockScreen.bind(state.player, {
      mediaSession: root.navigator.mediaSession, MediaMetadata: root.MediaMetadata,
      nextOf: state.room.newerOf, guideName: P.captions.guideName,
      open: function (n) { state.room.open(n); }
    });
    state.room.sync();
    scrollToHash('auto');
  }
  function relayRoad() {
    var info = state.road.layout();
    if (state.hero) state.hero.road(info ? { pts: info.pts, top: info.top, seal: state.road.newestSeal() } : null);
  }
  // The road's height can change after layout (a longer reflection, a late font); its line and the walker's path must follow.
  function watchRoad() {
    if (!root.ResizeObserver || !state.road) return;
    var inner = doc.getElementById('road-inner'), lastHeight = inner.offsetHeight, timer = 0;
    new root.ResizeObserver(function () {
      if (inner.offsetHeight === lastHeight) return;
      lastHeight = inner.offsetHeight;
      clearTimeout(timer);
      timer = setTimeout(relayRoad, 120);
    }).observe(inner);
  }
  function loadJson(url) {
    return root.fetch(url).then(function (res) {
      if (!res.ok) throw new Error(url + ' returned ' + res.status);
      return res.json();
    });
  }
  function init() {
    doc.body.insertAdjacentHTML('afterbegin', P.ink.filtersSvg());
    doc.getElementById('theme-toggle').addEventListener('click', function () { P.theme.cycle(); });
    doc.addEventListener('pilgrim:theme', renderToggle);
    renderToggle();
    var reduce = root.matchMedia('(prefers-reduced-motion: reduce)').matches, page = P.sky.pageSky(doc.getElementById('sky'));
    state.pageSky = page;
    page.resize();
    P.loop.add(function (dt, time) { page.draw(reduce ? 0 : time); return false; });
    doc.addEventListener('pilgrim:theme', function () { P.loop.wake(.2); });
    P.scrollSound.init();
    root.addEventListener('hashchange', function () { scrollToHash(reduce ? 'auto' : 'smooth'); });
    // Phones fire resize when the URL bar hides; the scene is sized by width (and svh), so only a width change relays it out.
    var resizeTimer = 0, laidOutWidth = root.innerWidth;
    root.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        if (root.innerWidth === laidOutWidth) return;
        laidOutWidth = root.innerWidth;
        layout();
      }, 150);
    });
    var episodesLoaded = loadJson('episodes/episodes.json').catch(function (err) {
      if (root.console) root.console.error('Night Road could not load episodes/episodes.json', err);
      return [];
    });
    var voicesLoaded = loadJson('episodes/voices.json').catch(function (err) {
      if (root.console) root.console.warn('Voices on the wind unavailable', err);
      return [];
    });
    Promise.all([episodesLoaded, voicesLoaded, doc.fonts ? doc.fonts.ready : null]).then(function (loaded) { start(loaded[0], loaded[1]); }).catch(fail);
  }

  P.track = track;
  P.listen = listen;
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
})(this);
