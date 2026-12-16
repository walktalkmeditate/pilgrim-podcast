// js/hero.js
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var P = isNode ? null : root.Pilgrim;
  var astro = isNode ? require('./astro.js') : P.astro;
  var captions = isNode ? require('./captions.js') : P.captions;
  var weather = isNode ? require('./weather.js') : P.weather;
  var ink = isNode ? require('./ink.js') : P.ink;

  var HOUR_GLOW = {
    dawn: 'radial-gradient(ellipse 60% 38% at 74% 64%, rgba(238,172,150,.30), rgba(238,172,150,0) 70%), linear-gradient(180deg, rgba(130,150,200,.10), rgba(130,150,200,0) 55%)',
    dusk: 'radial-gradient(ellipse 66% 40% at 28% 66%, rgba(232,142,74,.32), rgba(232,142,74,0) 70%), linear-gradient(180deg, rgba(90,60,110,.10), rgba(90,60,110,0) 60%)',
    day: 'none',
    night: 'none'
  };
  var features = [];

  function heroCopy(episodes) {
    if (!episodes.length) return null;
    var e = episodes[0], city = captions.cityOf(e.location);
    return {
      number: e.number,
      title: e.title,
      meta: [captions.runtime(e.duration), captions.guideName(e.guide), captions.placeLabel(e.location), captions.monthDay(e.date)].filter(Boolean).join(' · '),
      rest: captions.walksSoFar(episodes.length) + ', each one recorded by the pilgrim who walked it and carried home by a voice guide.',
      sub: 'a ' + weather.weatherAdjective(weather.weatherKind(e.weather)) + ' ' + captions.weekday(e.date) + (city ? ' in ' + city : '')
    };
  }
  function moonCaption(date) {
    var shower = astro.activeShower(date);
    return { phase: 'tonight · ' + astro.phaseName(astro.moonPhase(date)), shower: shower ? 'the ' + shower.name + ' are falling' : null };
  }
  function shouldPlayArrival(hash, reduce) { return !reduce && !/^#(ep|listen)-/.test(hash || ''); }
  function register(feature) { features.push(feature); }

  function fillCopy(ctx) {
    var doc = root.document, copy = heroCopy(ctx.episodes);
    if (!copy) { ctx.el.querySelector('.hero-copy').classList.add('no-newest'); return; }
    doc.getElementById('newest-title').textContent = copy.title;
    doc.getElementById('newest-meta').textContent = copy.meta;
    doc.getElementById('statement-rest').textContent = copy.rest;
    doc.getElementById('listen-sub').textContent = copy.sub;
    var cta = doc.getElementById('listen-cta');
    cta.hidden = false;
    cta.addEventListener('click', function () { ctx.onListen(copy.number, null); });
  }
  function paintMoon(now) {
    var doc = root.document, caption = moonCaption(now), capEl = doc.getElementById('hero-moon-cap');
    doc.getElementById('hero-moon-svg').innerHTML = ink.moonSvg('hero-moon', astro.moonPhase(now));
    capEl.textContent = caption.phase;
    if (caption.shower) { capEl.appendChild(doc.createElement('br')); capEl.appendChild(doc.createTextNode(caption.shower)); }
  }
  function paintScene(ctx) {
    var box = root.document.getElementById('hero-ridges'), W = ctx.el.clientWidth, H = ctx.el.clientHeight, top = H - box.clientHeight;
    var painted = ink.rangesHtml('hero', box.clientWidth, box.clientHeight, ink.HERO_LAYERS);
    box.innerHTML = painted.html;
    var saddle = painted.ridges.near.reduce(function (best, p) { return Math.abs(p.x - W * .6) < Math.abs(best.x - W * .6) ? p : best; });
    var pts = ink.catmull([
      { x: saddle.x, y: top + saddle.y + 4 },
      { x: W * .63, y: top + saddle.y + (H - top - saddle.y) * .35 },
      { x: W * .53, y: top + saddle.y + (H - top - saddle.y) * .7 },
      { x: W / 2, y: H + 2 }
    ], 24);
    var pr = ink.pressure('hero-line');
    ctx.line.innerHTML = '<defs><linearGradient id="hl-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".35" stop-color="#fff" stop-opacity="1"/></linearGradient>' +
      '<mask id="hl-mask"><rect x="0" y="' + (top + saddle.y - 4) + '" width="' + W + '" height="' + (H - top - saddle.y + 10) + '" fill="url(#hl-fade)"/></mask>' +
      '<mask id="hl-draw"><path id="hl-draw-path" d="' + ink.pathFrom(pts) + '" fill="none" stroke="#fff" stroke-width="24" stroke-linecap="round" pathLength="1" stroke-dasharray="1 1"/></mask></defs>' +
      '<g mask="url(#hl-mask)"><path d="' + ink.ribbon(pts, function (u) { return (.6 + 3.8 * u * u) * pr(u); }) + '" style="fill:rgba(var(--ink-rgb),.82)" filter="url(#brush-edge)" mask="url(#hl-draw)"/></g>';
    ctx.heroPts = pts;
    ctx.ridges = painted.ridges;
    ctx.layers = Array.prototype.map.call(box.querySelectorAll('.range'), function (wrap) { return { el: wrap, depth: +wrap.dataset.depth }; });
  }
  function parallax(ctx, y) {
    ctx.layers.forEach(function (L) {
      L.el.style.transform = 'translate3d(' + (ctx.smx * L.depth * 22).toFixed(2) + 'px,' + (y * (.55 - L.depth) * .35).toFixed(2) + 'px,0)';
    });
    ctx.nearShift = ctx.smx * .55 * 22;
    ctx.skyOffset = { x: ctx.smx * 5, y: y * .3 };
    ctx.line.style.transform = 'translate3d(' + ctx.nearShift.toFixed(2) + 'px,0,0)';
    ctx.moon.style.transform = 'translate3d(' + (ctx.smx * 3).toFixed(2) + 'px,' + (y * .35).toFixed(1) + 'px,0)';
  }

  function mount(opts) {
    var doc = root.document, el = doc.getElementById('hero'), now = new Date();
    var ctx = {
      el: el, line: doc.getElementById('hero-line'), moon: el.querySelector('.hero-moon'),
      episodes: opts.episodes, voices: opts.voices || [], onListen: opts.onListen, track: opts.track,
      season: astro.seasonOf(now), hour: astro.hourOf(now), shower: astro.activeShower(now),
      reduce: root.matchMedia('(prefers-reduced-motion: reduce)').matches, arrived: false,
      mx: 0, smx: 0, gust: 0, lastMouseX: null, nearShift: 0, skyOffset: { x: 0, y: 0 }, heroPts: null, ridges: null, layers: [],
      dark: function () { return P.theme.isDark(); },
      visible: function () { return root.scrollY < el.clientHeight + 200; }
    };
    function each(hook) {
      var args = [ctx].concat(Array.prototype.slice.call(arguments, 1)), more = false;
      features.forEach(function (f) { if (f[hook] && f[hook].apply(null, args)) more = true; });
      return more;
    }
    ctx.finishArrival = function () { ctx.arrived = true; each('arrived'); };

    fillCopy(ctx);
    paintMoon(now);
    doc.getElementById('hero-glow').style.background = HOUR_GLOW[ctx.hour];
    doc.getElementById('hero-hanko').innerHTML = ink.hankoSvg('hero');
    root.addEventListener('mousemove', function (e) {
      ctx.mx = (e.clientX / root.innerWidth - .5) * 2;
      if (ctx.lastMouseX != null) ctx.gust = Math.min(1.4, ctx.gust + Math.abs(e.clientX - ctx.lastMouseX) / root.innerWidth * 2.5);
      ctx.lastMouseX = e.clientX;
    });
    doc.addEventListener('pilgrim:theme', function () { each('theme'); });

    return {
      layout: function () { paintScene(ctx); each('layout'); },
      tick: function (dt, time) {
        ctx.smx += (ctx.mx - ctx.smx) * Math.min(1, dt * 3);
        ctx.gust *= Math.pow(.2, dt);
        if (!ctx.reduce) parallax(ctx, root.scrollY);
        var more = each('tick', dt, time);
        return (!ctx.reduce && ctx.visible()) || more;
      },
      road: function (info) { each('road', info); },
      begin: function () {
        var arrival = features.filter(function (f) { return f.arrival; })[0];
        if (arrival) { arrival.arrival(ctx); return; }
        el.classList.remove('pre');
        doc.body.classList.remove('pre-arrival');
        ctx.finishArrival();
      }
    };
  }

  var api = { heroCopy: heroCopy, moonCaption: moonCaption, shouldPlayArrival: shouldPlayArrival, register: register, mount: mount };
  if (isNode) module.exports = api;
  else (root.Pilgrim = root.Pilgrim || {}).hero = api;
})(this);
