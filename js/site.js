(function (root) {
  'use strict';
  var P = root.Pilgrim, doc = root.document, page = P.page;
  var state = { episodes: [], road: null, hero: null, pageSky: null };

  function scrollToHash(behavior) {
    var n = P.slug.parseEpisodeHash(root.location.hash);
    if (n == null) return;
    var target = doc.querySelector('.station[data-episode="' + n + '"]');
    if (target) target.scrollIntoView({ behavior: behavior, block: 'start' });
  }
  // Stations the build already wrote stay readable and linked; the note only says the live road couldn't load.
  function showResting() {
    var inner = doc.getElementById('road-inner'), note = '<p class="resting">The path is resting. Try again in a moment.</p>';
    if (!inner.querySelector('.station[data-episode]')) inner.innerHTML = note;
    else if (!inner.querySelector('.resting')) inner.insertAdjacentHTML('afterbegin', note);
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
      if (root.console) root.console.error('Night Road skipped episode ' + s.number + ' in /episodes/episodes.json: missing or invalid ' + s.missing.join(', '));
    });
    state.episodes = usable.kept.sort(function (a, b) { return b.number - a.number; });
    if (state.episodes.length) state.road = P.road.mount({ root: doc.getElementById('road'), episodes: state.episodes, onListen: page.listen, track: page.track });
    else showResting();
    state.hero = P.hero.mount({ episodes: state.episodes, voices: voices || [], onListen: page.listen, track: page.track });
    layout();
    state.hero.begin();
    P.loop.add(state.hero.tick);
    watchRoad();
    page.mountListening(state.episodes);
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
  function init() {
    var chrome = page.initChrome();
    state.pageSky = chrome.sky;
    P.scrollSound.init();
    root.addEventListener('hashchange', function () { scrollToHash(chrome.reduce ? 'auto' : 'smooth'); });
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
    var episodesLoaded = page.loadJson('/episodes/episodes.json').catch(function (err) {
      if (root.console) root.console.error('Night Road could not load /episodes/episodes.json', err);
      return [];
    });
    var voicesLoaded = page.loadJson('/episodes/voices.json').catch(function (err) {
      if (root.console) root.console.warn('Voices on the wind unavailable', err);
      return [];
    });
    Promise.all([episodesLoaded, voicesLoaded, doc.fonts ? doc.fonts.ready : null]).then(function (loaded) { start(loaded[0], loaded[1]); }).catch(fail);
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
})(this);
