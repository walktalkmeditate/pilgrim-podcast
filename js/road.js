(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var P = isNode ? null : root.Pilgrim;
  var astro = isNode ? require('./astro.js') : P.astro;
  var captions = isNode ? require('./captions.js') : P.captions;
  var weather = isNode ? require('./weather.js') : P.weather;
  var slug = isNode ? require('./slug.js') : P.slug;
  var ink = isNode ? require('./ink.js') : P.ink;
  var Seal = isNode ? require('./seal.js').PilgrimSeal : root.PilgrimSeal;
  var esc = ink.escapeHtml;

  var SEASON_KANJI = { spring: '春', summer: '夏', autumn: '秋', winter: '冬' };
  var APP_STORE_URL = 'https://apps.apple.com/app/pilgrim-mindful-walking/id6760921056';
  var PLAY_ICON = '<svg viewBox="0 0 10 12" aria-hidden="true"><path d="M0 0L10 6L0 12Z"/></svg>';
  var DOT = '<span class="dot">·</span>';

  var REQUIRED = ['number', 'title', 'date', 'guide', 'duration'];
  function missingFields(ep) {
    if (!ep || typeof ep !== 'object') return REQUIRED.slice();
    return REQUIRED.filter(function (field) {
      if (field === 'date') return !/^\d{4}-\d{2}-\d{2}$/.test(ep.date || '');
      if (field === 'number' || field === 'duration') return !(typeof ep[field] === 'number' && isFinite(ep[field]));
      return !ep[field];
    });
  }
  function usableEpisodes(list) {
    var kept = [], skipped = [];
    if (!Array.isArray(list)) return { kept: kept, skipped: skipped };
    list.forEach(function (ep) {
      var missing = missingFields(ep);
      if (missing.length) skipped.push({ number: ep && typeof ep.number === 'number' ? ep.number : null, missing: missing });
      else kept.push(ep);
    });
    return { kept: kept, skipped: skipped };
  }
  function isWalkExpired(ep, now) {
    return !!(ep.walkPage && ep.walkPageExpires && new Date(ep.walkPageExpires + 'T00:00:00') < now);
  }
  function metaLine(ep, theme) {
    var parts = [captions.runtime(ep.duration)];
    if (ep.recordingCount) parts.push(ep.recordingCount + (ep.recordingCount === 1 ? ' recording' : ' recordings'));
    parts.push('<span class="guide" style="--g:' + ink.guideColor(ep.guide, theme) + '">' + esc(captions.guideName(ep.guide)) + '</span>');
    if (ep.location) parts.push(esc(captions.placeLabel(ep.location)));
    if (ep.weather) parts.push(esc(weather.weatherLabel(ep.weather)));
    return parts.join(DOT);
  }
  function seasonMarks(episodes) {
    var previous = null;
    return episodes.map(function (ep) {
      var season = weather.walkSeason(ep), mark = season !== previous ? season : null;
      previous = season;
      return mark;
    });
  }

  function walkLinkHtml(ep, ctx) {
    if (!/^https?:\/\//i.test(ep.walkPage || '')) return '';
    var link = '<a class="act-link walk-link" href="' + esc(ep.walkPage) + '" target="_blank" rel="noopener">the walk ↗</a>';
    var returned = '<span class="walk-returned">This walk has returned to the trail.</span>';
    if (!isWalkExpired(ep, ctx.now)) return link;
    return ctx.returnedSeen ? returned : '<span class="walk-returned-swap" data-returned="' + ep.number + '">' + link + returned + '</span>';
  }
  function whisperHtml(ep, ctx) {
    var cat = ink.whisperCategory(ep.whisper);
    if (!cat) return '';
    return '<button type="button" class="act whisper-btn whisper-' + cat + (ctx.whisperReceived ? ' received' : '') + '" data-whisper="' + ep.number + '" aria-label="Play a whisper of ' + cat + ' from the guest">' +
      '<span class="whisper-icon"><svg viewBox="0 0 32 32" aria-hidden="true">' + ink.WHISPER_GLYPHS[cat] + '</svg></span>a whisper of ' + cat + '</button>';
  }
  function resumeHtml(ep, resumeAt) {
    if (!resumeAt) return '';
    var at = captions.clock(resumeAt);
    return '<p class="resume">You stopped at ' + at + '. The pilgrim is waiting there. <button type="button" data-listen="' + ep.number + '" data-at="' + Math.floor(resumeAt) + '">continue from ' + at + '</button></p>';
  }

  function stationHtml(ep, ctx) {
    var phase = astro.moonPhase(astro.parseDate(ep.date));
    return '<section class="station' + (ctx.visited ? ' visited' : '') + '" id="' + slug.episodeAnchor(ep) + '" data-episode="' + ep.number + '" data-guide="' + esc(ep.guide) + '">' +
      (ctx.seasonMark ? '<span class="season-mark" aria-hidden="true">' + SEASON_KANJI[ctx.seasonMark] + '</span>' : '') +
      ink.particlesHtml(weather.walkSeason(ep), 'p' + ep.number) +
      '<button type="button" class="station-seal" data-seal="' + ep.number + '" aria-label="Listen to episode ' + ep.number + ', ' + esc(ep.title) + '">' + Seal.generate(ep, 136, ink.guideColor(ep.guide, ctx.theme)) + '</button>' +
      (ctx.resumeAt ? '<div class="waiting" aria-hidden="true"><div class="lantern-glow"></div>' + ink.pilgrimSvg() + '</div>' : '') +
      '<div class="station-body">' +
      '<div class="st-head">' + ink.moonGlyphSvg(phase) + '<span class="st-ep">Episode ' + ep.number + '</span><span class="st-phase">' + captions.shortDate(ep.date) + ' · ' + astro.phaseName(phase) + '</span>' + (ctx.newest ? '<span class="badge">newest</span>' : '') + '</div>' +
      '<h2 class="st-title">' + esc(ep.title) + '</h2>' +
      (ep.summary ? '<p class="st-summary">' + esc(ep.summary) + '</p>' : '') +
      '<p class="st-meta">' + metaLine(ep, ctx.theme) + '</p>' +
      '<div class="st-actions"><button type="button" class="act listen-act" data-listen="' + ep.number + '" aria-label="Listen to episode ' + ep.number + ', ' + esc(ep.title) + '"><span class="mini-ring">' + PLAY_ICON + '</span>listen</button>' +
      whisperHtml(ep, ctx) + walkLinkHtml(ep, ctx) + '<button type="button" class="act-link copy-link" data-copy="' + ep.number + '" aria-label="Copy link to episode ' + ep.number + ', ' + esc(ep.title) + '">copy link</button></div>' +
      resumeHtml(ep, ctx.resumeAt) + '</div></section>';
  }

  function frontierSealSvg(number) {
    return '<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" fill="none" style="stroke:rgba(var(--ink-rgb),.35)" stroke-width="1" stroke-dasharray="2 5" filter="url(#rough)"/>' +
      '<circle cx="60" cy="60" r="42" fill="none" style="stroke:rgba(var(--ink-rgb),.18)" stroke-width=".8" stroke-dasharray="1 7"/>' +
      '<text x="60" y="64" text-anchor="middle" font-family="Lato" font-weight="300" font-size="24" style="fill:rgba(var(--ink-rgb),.35)">' + number + '</text></svg>';
  }
  function frontierHtml(nextNumber, season) {
    return '<section class="station frontier" data-frontier="' + nextNumber + '"><div class="mist" aria-hidden="true"></div>' + ink.particlesHtml(season, 'pfrontier') +
      '<div class="station-seal" aria-hidden="true">' + frontierSealSvg(nextNumber) + '</div>' +
      '<div class="station-body"><p class="kicker">The next walk</p><h2 class="st-title">Not yet walked</h2>' +
      '<p class="st-summary">The path keeps going. Walk with Pilgrim, share the walk, and the next voice on it could be yours.</p>' +
      '<div class="st-actions"><a class="act-link" href="' + APP_STORE_URL + '" target="_blank" rel="noopener">Pilgrim on the App Store ↗</a></div></div></section>';
  }
  function gapHtml(newer, older) { return '<div class="gap"><p>' + captions.capitalize(captions.gapCaption(newer.date, older.date)) + '</p></div>'; }
  function reflectionsOf(episodes) {
    return episodes.slice().sort(function (a, b) { return a.number - b.number; }).map(function (e) { return e.reflection; }).filter(Boolean);
  }
  function roadEndHtml(episodes, reflectionIndex) {
    if (!episodes.length) return '';
    var first = episodes.reduce(function (a, b) { return a.number < b.number ? a : b; });
    var reflections = reflectionsOf(episodes), city = captions.cityOf(first.location);
    var html = '<div class="road-end"><div class="road-end-body">' +
      '<p class="began">Where the path began: <em>' + esc(first.title) + '</em>' + (city ? ', ' + esc(city) : '') + ', ' + captions.longDate(first.date) + '.</p>' +
      '<p class="cumulative">' + esc(captions.cumulativeLine(episodes)) + '</p>';
    if (reflections.length) {
      html += '<div class="koan"><p class="koan-text">' + esc(reflections[reflectionIndex % reflections.length]) + '</p>' +
        (reflections.length > 1 ? '<button type="button" class="koan-cycle" aria-label="Show another reflection">❦</button>' : '') + '</div>';
    }
    return html + '</div></div>';
  }
  function roadHtml(episodes, contextFor, visitorSeason, reflectionIndex) {
    if (!episodes.length) return '';
    var marks = seasonMarks(episodes), html = frontierHtml(episodes[0].number + 1, visitorSeason);
    episodes.forEach(function (ep, i) {
      if (i > 0) html += gapHtml(episodes[i - 1], ep);
      var ctx = contextFor(ep);
      ctx.newest = i === 0;
      ctx.seasonMark = marks[i];
      html += stationHtml(ep, ctx);
    });
    return html + roadEndHtml(episodes, reflectionIndex);
  }

  function contextFor(theme, now) {
    var store = P.resume;
    return function (ep) {
      return {
        theme: theme, now: now,
        visited: store.hasFlag('visited-ep-' + ep.number),
        returnedSeen: store.hasFlag('returned-ep-' + ep.number),
        whisperReceived: store.hasFlag('whisper-received-' + ep.number),
        resumeAt: store.readResume(ep.number)
      };
    };
  }
  function revealSeals(inner) {
    inner.querySelectorAll('.station').forEach(function (station) {
      var svg = station.querySelector('.station-seal svg.seal-svg');
      if (!svg || station.classList.contains('visited')) return;
      var reveal = Seal.animate(svg);
      new root.IntersectionObserver(function (entries, observer) {
        entries.forEach(function (e) { if (e.isIntersecting) { reveal(); observer.disconnect(); } });
      }, { threshold: .4 }).observe(svg);
    });
  }
  function paintRoadLine(rootEl) {
    var svg = rootEl.querySelector('#road-line'), box = rootEl.getBoundingClientRect(), W = rootEl.clientWidth, H = rootEl.clientHeight;
    var seals = Array.prototype.map.call(rootEl.querySelectorAll('.station-seal'), function (s) {
      var b = s.getBoundingClientRect();
      return { x: b.left - box.left + b.width / 2, y: b.top - box.top + b.height / 2 };
    });
    if (!seals.length) { svg.innerHTML = ''; return null; }
    var r = ink.seeded('road'), ctrl = [{ x: W / 2, y: -2 }, { x: (W / 2 + seals[0].x) / 2 + 30, y: seals[0].y * .45 }];
    seals.forEach(function (s, i) {
      ctrl.push(s);
      var next = seals[i + 1];
      if (next) ctrl.push({ x: s.x + (r() - .5) * 46 + (i % 2 ? 18 : -18), y: (s.y + next.y) / 2 });
    });
    var last = seals[seals.length - 1];
    ctrl.push({ x: last.x + 14, y: last.y + 260 }, { x: last.x - 6, y: H - 40 });
    var pts = ink.catmull(ctrl, 22), pr = ink.pressure('road-line');
    var d = ink.ribbon(pts, function (u) { return 3.6 * pr(u * 6); });
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.innerHTML = '<defs><linearGradient id="rl-fade" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="' + H + '"><stop offset="0" stop-color="#fff"/><stop offset="' + ((last.y + 120) / H).toFixed(3) + '" stop-color="#fff"/><stop offset="' + ((H - 40) / H).toFixed(3) + '" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="rl-mask"><rect width="' + W + '" height="' + H + '" fill="url(#rl-fade)"/></mask></defs>' +
      '<g mask="url(#rl-mask)"><path d="' + ink.pathFrom(pts) + '" fill="none" style="stroke:rgba(var(--ink-rgb),.07)" stroke-width="22" filter="url(#wash-blur)"/><path d="' + d + '" style="fill:rgba(var(--ink-rgb),.8)" filter="url(#brush-edge)"/></g>';
    return pts;
  }
  function byNumber(episodes) {
    var map = {};
    episodes.forEach(function (e) { map[e.number] = e; });
    return map;
  }
  function prefersReducedMotion() { return root.matchMedia('(prefers-reduced-motion: reduce)').matches; }

  var whisperPlayer = (function () {
    var audio = null, button = null;
    function stop() {
      if (audio) audio.pause();
      if (button) button.classList.remove('playing');
      audio = null; button = null;
    }
    function toggle(btn, ep, track) {
      if (button === btn && audio && !audio.paused) { stop(); return; }
      stop();
      var category = ink.whisperCategory(ep.whisper), a = new root.Audio(ep.whisper);
      function release() { if (audio === a) { audio = null; button = null; } }
      audio = a; button = btn;
      btn.classList.add('playing');
      root.document.dispatchEvent(new root.CustomEvent('pilgrim:whisper', { detail: { number: ep.number } }));
      a.addEventListener('ended', function () {
        btn.classList.remove('playing');
        btn.classList.add('received');
        P.resume.setFlag('whisper-received-' + ep.number);
        release();
      });
      a.addEventListener('error', function () { btn.classList.remove('playing'); release(); });
      a.play().then(function () {
        track('whisper_played', { number: ep.number, title: ep.title, category: category });
      }).catch(function () { btn.classList.remove('playing'); release(); });
    }
    return { toggle: toggle, stop: stop };
  })();

  function copyWithSelection(text) {
    var doc = root.document, ta = doc.createElement('textarea'), ok = false;
    ta.value = text;
    ta.style.position = 'fixed'; ta.style.top = '-9999px'; ta.style.opacity = '0';
    doc.body.appendChild(ta);
    ta.select();
    try { ok = doc.execCommand('copy'); } catch (e) { ok = false; }
    doc.body.removeChild(ta);
    return ok;
  }
  function copyText(text) {
    if (root.navigator.clipboard && root.isSecureContext) {
      return root.navigator.clipboard.writeText(text).then(function () { return true; }, function () { return copyWithSelection(text); });
    }
    return Promise.resolve(copyWithSelection(text));
  }
  function announce(text) {
    var region = root.document.getElementById('announcer');
    if (!region) return;
    region.textContent = '';
    setTimeout(function () { region.textContent = text; }, 50);
  }
  function copyLink(btn, ep, track) {
    if (btn.classList.contains('copied')) return;
    copyText(slug.shareLink(ep)).then(function (ok) {
      if (!ok) return;
      track('share_copied', { number: ep.number, title: ep.title });
      announce('Link to episode ' + ep.number + ' copied');
      btn.classList.add('copied');
      btn.textContent = 'link copied';
      setTimeout(function () { btn.classList.remove('copied'); btn.textContent = 'copy link'; }, 1400);
    });
  }

  function hoverPreview(rootEl, eps) {
    if (!root.matchMedia('(hover: hover)').matches) return;
    var interacted = false, audio = null, startTimer = 0, fadeTimer = 0, fadeInterval = 0;
    function noteGesture() { interacted = true; }
    root.addEventListener('pointerdown', noteGesture, { once: true });
    root.addEventListener('keydown', noteGesture, { once: true });
    function stop() {
      clearTimeout(startTimer); clearTimeout(fadeTimer); clearInterval(fadeInterval);
      if (audio) { audio.pause(); audio = null; }
    }
    rootEl.querySelectorAll('.station-seal[data-seal]').forEach(function (seal) {
      var ep = eps[seal.dataset.seal];
      seal.addEventListener('mouseenter', function () {
        if (!interacted || (P.room && P.room.current && P.room.current.isPlaying())) return;
        stop();
        startTimer = setTimeout(function () {
          var a = new root.Audio(ep.audioUrl);
          audio = a;
          a.volume = .15;
          a.addEventListener('loadedmetadata', function () { if (audio === a) a.currentTime = Math.floor(ep.duration / 3); });
          a.play().catch(function () {});
          fadeTimer = setTimeout(function () {
            fadeInterval = setInterval(function () {
              if (audio === a && a.volume > .02) a.volume = Math.max(0, a.volume - .02);
              else stop();
            }, 100);
          }, 5000);
        }, 2000);
      });
      seal.addEventListener('mouseleave', stop);
      seal.addEventListener('click', stop);
    });
  }

  function returnedCeremony(rootEl) {
    rootEl.querySelectorAll('[data-returned]').forEach(function (swap) {
      function done() {
        swap.classList.add('returned');
        P.resume.setFlag('returned-ep-' + swap.dataset.returned);
      }
      if (prefersReducedMotion()) { swap.classList.add('instant'); done(); return; }
      new root.IntersectionObserver(function (entries, observer) {
        entries.forEach(function (e) { if (e.isIntersecting) { setTimeout(done, 900); observer.disconnect(); } });
      }, { threshold: .8 }).observe(swap);
    });
  }

  function recolorOnTheme(rootEl, eps) {
    root.document.addEventListener('pilgrim:theme', function (e) {
      rootEl.querySelectorAll('.station[data-guide="breeze"]').forEach(function (station) {
        var ep = eps[station.dataset.episode], color = ink.guideColor(ep.guide, e.detail.theme), guide = station.querySelector('.st-meta .guide');
        station.querySelector('.station-seal').innerHTML = Seal.generate(ep, 136, color);
        if (guide) guide.style.setProperty('--g', color);
      });
    });
  }

  var koanBusy = false;
  function cycleKoan(rootEl, episodes) {
    var reflections = reflectionsOf(episodes), text = rootEl.querySelector('.koan-text');
    if (koanBusy || !text || reflections.length < 2) return;
    var current = reflections.indexOf(text.textContent), next;
    do { next = Math.floor(Math.random() * reflections.length); } while (next === current);
    koanBusy = true;
    text.classList.add('fading');
    setTimeout(function () { text.textContent = reflections[next]; text.classList.remove('fading'); koanBusy = false; }, 400);
  }

  function wireActions(rootEl, episodes, opts) {
    var eps = byNumber(episodes);
    rootEl.addEventListener('click', function (e) {
      var t = e.target.closest('[data-listen]');
      if (t) { opts.onListen(+t.dataset.listen, t.dataset.at ? +t.dataset.at : null); return; }
      t = e.target.closest('.station-seal[data-seal]');
      if (t) {
        var ep = eps[t.dataset.seal];
        opts.track('seal_click', { number: ep.number, title: ep.title, guide: ep.guide });
        opts.onListen(ep.number, null);
        return;
      }
      t = e.target.closest('[data-whisper]');
      if (t) { whisperPlayer.toggle(t, eps[t.dataset.whisper], opts.track); return; }
      t = e.target.closest('[data-copy]');
      if (t) { copyLink(t, eps[t.dataset.copy], opts.track); return; }
      if (e.target.closest('.koan-cycle')) cycleKoan(rootEl, episodes);
    });
    hoverPreview(rootEl, eps);
    returnedCeremony(rootEl);
    recolorOnTheme(rootEl, eps);
    root.document.addEventListener('pilgrim:room', function (e) { if (e.detail.open) whisperPlayer.stop(); });
    root.document.addEventListener('pilgrim:playing', function () { whisperPlayer.stop(); });
  }
  function mount(opts) {
    var rootEl = opts.root, inner = rootEl.querySelector('#road-inner'), episodes = opts.episodes;
    var reflectionIndex = Math.floor(Math.random() * Math.max(1, reflectionsOf(episodes).length));
    inner.innerHTML = roadHtml(episodes, contextFor(P.theme.current(), new Date()), astro.seasonOf(new Date()), reflectionIndex);
    revealSeals(inner);
    wireActions(rootEl, episodes, opts);
    return {
      layout: function () {
        var pts = paintRoadLine(rootEl);
        return pts ? { pts: pts, top: rootEl.offsetTop } : null;
      },
      newestSeal: function () { return rootEl.querySelector('.station[data-episode] .station-seal'); }
    };
  }
  var api = { SEASON_KANJI: SEASON_KANJI, APP_STORE_URL: APP_STORE_URL, isWalkExpired: isWalkExpired, metaLine: metaLine, seasonMarks: seasonMarks, stationHtml: stationHtml,
    frontierHtml: frontierHtml, gapHtml: gapHtml, reflectionsOf: reflectionsOf, roadEndHtml: roadEndHtml, roadHtml: roadHtml, usableEpisodes: usableEpisodes, mount: mount };
  if (isNode) module.exports = api;
  else (root.Pilgrim = root.Pilgrim || {}).road = api;
})(this);
