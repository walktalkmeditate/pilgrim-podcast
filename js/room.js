(function (root) {
  'use strict';
  var P = root.Pilgrim, doc = root.document;
  var PLAY_ICON = '<svg viewBox="0 0 10 12" aria-hidden="true"><path d="M0 0L10 6L0 12Z"/></svg>';
  var PAUSE_ICON = '<svg viewBox="0 0 10 12" aria-hidden="true"><path d="M0 0h3.4v12H0zM6.6 0H10v12H6.6z"/></svg>';
  var features = [], transcripts = {}, transcriptOpened = {};

  function $(id) { return doc.getElementById(id); }
  function register(feature) { features.push(feature); }
  function loadTranscript(ep) {
    if (!ep.richTranscript) return Promise.resolve(null);
    if (!transcripts[ep.number]) {
      var url = '/episodes/transcripts/ep' + ep.number + '.json';
      transcripts[ep.number] = root.fetch(url).then(function (res) {
        if (!res.ok) throw new Error(url + ' returned ' + res.status);
        return res.json();
      }).then(P.speech.timeline).catch(function (err) {
        delete transcripts[ep.number];
        if (root.console) root.console.warn('Read-along unavailable for episode ' + ep.number, err);
        return null;
      });
    }
    return transcripts[ep.number];
  }

  function mount(opts) {
    var el = $('room'), player = opts.player, byNumber = {}, madeInert = [], opener = null, pushed = false, lastPlaying = null, tapToStart = false;
    opts.episodes.forEach(function (e) { byNumber[e.number] = e; });
    var ctx = {
      el: el, player: player, episodes: opts.episodes, track: opts.track, ep: null, tl: null, tlEpisode: null,
      open: false, ending: false, leaving: null, t: 0, playing: false, sp: { idx: -1, beyond: true }, segment: 'unknown',
      amp: 0, ampSlow: 0, speaker: '', reduce: root.matchMedia('(prefers-reduced-motion: reduce)').matches,
      dark: function () { return P.theme.isDark(); },
      newer: function () { return newerOf(ctx.ep); }
    };
    function each(hook) {
      var args = [ctx].concat(Array.prototype.slice.call(arguments, 1)), more = false;
      features.forEach(function (f) {
        if (!f[hook] || f.failed) return;
        try {
          if (f[hook].apply(null, args)) more = true;
        } catch (err) {
          // A broken feature is set aside so the clock, the controls and the rest of the room keep going.
          f.failed = true;
          if (root.console) root.console.error('The Listening Room stopped its ' + (f.name || 'unnamed') + ' feature', err);
        }
      });
      return more;
    }
    function newerOf(ep) {
      var i = ep ? opts.episodes.indexOf(ep) : -1;
      return i > 0 ? opts.episodes[i - 1] : null;
    }
    function sealHtml(ep) { return root.PilgrimSeal.generate(ep, 240, P.ink.guideColor(ep.guide, P.theme.current())); }
    function fillHeader(ep) {
      $('room-kicker').textContent = 'Episode ' + ep.number + ' · ' + P.captions.guideName(ep.guide);
      $('room-title').textContent = ep.title;
      $('room-meta').textContent = [P.captions.placeLabel(ep.location), P.captions.longDate(ep.date), P.weather.weatherLabel(ep.weather)].filter(Boolean).join(' · ');
      $('room-moon-svg').innerHTML = P.ink.moonSvg('room-moon', P.astro.moonPhase(P.astro.parseDate(ep.date)));
      $('room-seal').innerHTML = sealHtml(ep);
      $('t-total').textContent = P.captions.clock(ep.duration);
    }
    // Everything outside the dialog goes inert while it is open, which also traps Tab focus.
    function setInert(isOpen) {
      if (isOpen) {
        madeInert = Array.prototype.filter.call(doc.body.children, function (c) {
          return c !== el && c.id !== 'announcer' && c.tagName !== 'SCRIPT' && !c.hasAttribute('inert');
        });
        madeInert.forEach(function (c) { c.setAttribute('inert', ''); });
        el.removeAttribute('inert');
      } else {
        madeInert.forEach(function (c) { c.removeAttribute('inert'); });
        madeInert = [];
        el.setAttribute('inert', '');
      }
    }
    function announceRoom(isOpen) { doc.dispatchEvent(new root.CustomEvent('pilgrim:room', { detail: { open: isOpen } })); }
    function show() {
      if (ctx.open) return;
      opener = doc.activeElement && doc.activeElement !== doc.body ? doc.activeElement : null;
      ctx.open = true;
      setInert(true);
      el.classList.add('open');
      el.setAttribute('aria-hidden', 'false');
      doc.body.classList.add('in-room');
      $('room-state').focus({ preventScroll: true });
      each('show');
      announceRoom(true);
    }
    function hide() {
      if (!ctx.open) return;
      ctx.open = false;
      tapToStart = false;
      el.classList.remove('open');
      el.setAttribute('aria-hidden', 'true');
      doc.body.classList.remove('in-room');
      setInert(false);
      each('close');
      announceRoom(false);
      if (opener && doc.contains(opener)) {
        opener.focus({ preventScroll: true });
        if (doc.activeElement === opener) return;
      }
      // Otherwise go back to where this walk lives on the page: its station on the road, or its own listen button.
      var n = ctx.ep && ctx.ep.number;
      var home = n && (doc.querySelector('.station[data-episode="' + n + '"] .station-seal') || doc.querySelector('[data-listen="' + n + '"]'));
      if (home) { home.scrollIntoView({ block: 'center' }); home.focus({ preventScroll: true }); }
    }
    // One history entry per visit to the room: switching walks inside it replaces the entry,
    // so Back (or closing) always returns to the page rather than to an earlier walk.
    function remember(number, wasOpen) {
      var hash = '#listen-' + number;
      if (root.location.hash === hash) return;
      if (wasOpen) root.history.replaceState({ listen: number }, '', hash);
      else { root.history.pushState({ listen: number }, '', hash); pushed = true; }
    }
    function open(number, at, how) {
      var ep = byNumber[number];
      if (!ep) return;
      how = how || {};
      var wasOpen = ctx.open;
      P.resume.setFlag('visited-ep-' + number);
      var changed = !ctx.ep || ctx.ep.number !== number;
      var keepEnding = !changed && ctx.ending && at == null && how.paused;
      if (!keepEnding && (changed || ctx.ending || at != null)) {
        ctx.ending = false;
        ctx.leaving = null;
        if (changed) {
          ctx.ep = ep; ctx.tl = null; ctx.tlEpisode = null; ctx.speaker = '';
          fillHeader(ep);
          loadTranscript(ep).then(function (tl) {
            if (ctx.ep !== ep) return;
            ctx.tl = tl;
            ctx.tlEpisode = tl ? ep.number : null;
            if (tl && !transcriptOpened[ep.number]) {
              transcriptOpened[ep.number] = true;
              ctx.track('transcript_open', { number: ep.number, title: ep.title });
            }
            each('transcript');
          });
        }
        each('episode');
      }
      $('room-error').hidden = true;
      player.load(ep, at);
      show();
      if (wasOpen && (!doc.activeElement || doc.activeElement === doc.body)) $('room-state').focus({ preventScroll: true });
      if (!how.fromHistory) remember(number, wasOpen);
      if (!how.paused) player.play();
      // A link opens the walk paused because browsers block autoplay; the first tap anywhere starts it.
      tapToStart = !!(how.fromHistory && how.paused);
      P.loop.wake(1);
    }
    function close() {
      if (!ctx.open) return;
      hide();
      if (pushed) { pushed = false; root.history.back(); }
      else if (/^#listen-/.test(root.location.hash)) root.history.replaceState(null, '', root.location.pathname + root.location.search);
    }
    function sync() {
      var target = P.slug.parseListenHash(root.location.hash);
      if (target && (!ctx.open || !ctx.ep || ctx.ep.number !== target.number)) open(target.number, target.at, { fromHistory: true, paused: !ctx.open });
      else if (!target && ctx.open) { pushed = false; hide(); }
    }
    function renderPlayState() {
      if (ctx.playing === lastPlaying) return;
      lastPlaying = ctx.playing;
      var label = ctx.playing ? 'Pause' : 'Play';
      $('room-state').innerHTML = ctx.playing ? PAUSE_ICON : PLAY_ICON;
      $('room-state').setAttribute('aria-label', label);
      $('room-seal').setAttribute('aria-label', label);
    }
    function tick(dt, time) {
      if (!ctx.ep) return false;
      ctx.t = player.time();
      ctx.playing = player.playing();
      if (ctx.open) {
        ctx.sp = ctx.tl ? P.speech.speechAt(ctx.tl.words, ctx.t - P.speech.LAG) : { idx: -1, beyond: true };
        ctx.segment = P.speech.segmentAt(ctx.tl, ctx.t);
        var target = ctx.playing && !ctx.reduce ? P.speech.speechTarget(ctx.sp, ctx.segment, time) : 0;
        ctx.amp += (target - ctx.amp) * Math.min(1, dt * 14);
        ctx.ampSlow += (ctx.amp - ctx.ampSlow) * Math.min(1, dt * 1.6);
        if (!ctx.sp.beyond && ctx.sp.idx >= 0) ctx.speaker = ctx.sp.spk;
        $('t-now').textContent = P.captions.clock(ctx.t);
        $('t-status').textContent = P.speech.statusText(ctx.ep, ctx.tl, ctx.t);
        renderPlayState();
      }
      var more = each('tick', dt, time);
      return (ctx.open && (ctx.playing || !ctx.reduce)) || more;
    }

    ctx.openWalk = function (number) { open(number, null); };
    ctx.closeRoom = close;
    el.setAttribute('inert', '');
    $('room-hanko').innerHTML = P.ink.hankoSvg('room');
    $('room-close').addEventListener('click', close);
    el.addEventListener('pointerdown', function (e) {
      if (!tapToStart || (e.target.closest && e.target.closest('button, a'))) return;
      tapToStart = false;
      player.play();
    });
    $('room-seal').addEventListener('click', function () { player.toggle(); });
    $('room-state').addEventListener('click', function () { player.toggle(); });
    $('room-retry').addEventListener('click', function () { $('room-error').hidden = true; player.retry(); });
    $('room-speed').addEventListener('click', function () {
      var rate = player.cycleRate();
      this.textContent = rate + '×';
      this.setAttribute('aria-label', 'Playback speed, ' + rate + '×');
    });
    el.querySelectorAll('[data-skip]').forEach(function (b) {
      b.addEventListener('click', function () { player.skip(+b.dataset.skip); P.loop.wake(.5); });
    });
    doc.addEventListener('keydown', function (e) {
      if (!ctx.open || e.altKey || e.metaKey || e.ctrlKey) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key === ' ' && !(e.target.closest && e.target.closest('button'))) { e.preventDefault(); if (!e.repeat) player.toggle(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); player.skip(-15); P.loop.wake(.5); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); player.skip(30); P.loop.wake(.5); }
    });
    doc.addEventListener('pilgrim:listen', function (e) { open(e.detail.number, e.detail.at); });
    doc.addEventListener('pilgrim:whisper', function () { player.pause(); });
    doc.addEventListener('pilgrim:theme', function () {
      if (ctx.ep) $('room-seal').innerHTML = sealHtml(ctx.ep);
      each('theme');
    });
    root.addEventListener('popstate', sync);
    root.addEventListener('hashchange', sync);
    var resizeTimer = 0;
    root.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { if (ctx.open) each('layout'); }, 150);
    });
    player.on(function (e) {
      if (e.type === 'error') $('room-error').hidden = false;
      if (e.type === 'play') {
        $('room-error').hidden = true;
        tapToStart = false;
        if (ctx.ending) { ctx.ending = false; ctx.leaving = null; each('episode'); }
        doc.dispatchEvent(new root.CustomEvent('pilgrim:playing', { detail: { number: player.episode().number } }));
        P.loop.wake(1);
      }
      if (e.type === 'ended') { ctx.ending = true; each('ended'); P.loop.wake(1); }
    });
    P.loop.add(tick);

    var api = {
      open: open, close: close, sync: sync,
      isOpen: function () { return ctx.open; },
      isPlaying: function () { return player.playing(); },
      newerOf: newerOf,
      state: function () { return { open: ctx.open, episode: ctx.ep ? ctx.ep.number : null, transcriptEpisode: ctx.tlEpisode }; }
    };
    P.room.current = api;
    return api;
  }

  (root.Pilgrim = root.Pilgrim || {}).room = { register: register, mount: mount, current: null };
})(this);
