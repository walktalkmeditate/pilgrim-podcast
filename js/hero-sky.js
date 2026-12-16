(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var P = isNode ? null : root.Pilgrim;
  var astro = isNode ? require('./astro.js') : P.astro;
  var captions = isNode ? require('./captions.js') : P.captions;
  var ink = isNode ? require('./ink.js') : P.ink;

  var DESKTOP_ANCHORS = [[.585, .6], [.70, .53], [.765, .43], [.735, .32], [.775, .21], [.755, .1]];
  var PHONE_ANCHORS = [[.08, 40], [.3, 10], [.52, 46], [.74, 8], [.93, 30]];
  var box = null, wired = false, freshNumber = null;

  function skyStarLayout(walks, anchors) {
    var curve = ink.catmull(anchors, 40), L = [0];
    for (var i = 1; i < curve.length; i++) L.push(L[i - 1] + Math.hypot(curve[i].x - curve[i - 1].x, curve[i].y - curve[i - 1].y));
    var count = walks.length, total = L[L.length - 1], r = ink.seeded('walk-sky');
    var t0 = astro.parseDate(walks[0].date), t1 = astro.parseDate(walks[count - 1].date);
    return walks.map(function (e, n) {
      var byIndex = count > 1 ? n / (count - 1) : 0, byDate = t1 > t0 ? (astro.parseDate(e.date) - t0) / (t1 - t0) : byIndex;
      var at = (.5 * byIndex + .5 * byDate) * total, k = 0;
      while (k < L.length - 2 && L[k + 1] < at) k++;
      return { ep: e, x: curve[k].x + (r() - .5) * 18, y: curve[k].y + (r() - .5) * 14, size: 2.4 + ink.clamp((e.duration - 2000) / 3700, 0, 1) * 3 + (n === count - 1 ? 1.6 : 0) };
    });
  }
  function isFresh(newest, now, seenNewest) {
    return !!newest && (now - astro.parseDate(newest.date)) / 864e5 < 7 && seenNewest !== newest.number;
  }

  function oldestFirst(episodes) { return episodes.slice().sort(function (a, b) { return a.number - b.number; }); }
  function anchorsFor(ctx) {
    var W = ctx.el.clientWidth, H = ctx.el.clientHeight;
    if (W < 760) {
      var cta = root.document.getElementById('listen-cta').getBoundingClientRect(), hb = ctx.el.getBoundingClientRect(), y0 = cta.bottom - hb.top + 30;
      return PHONE_ANCHORS.map(function (a) { return { x: a[0] * W, y: y0 + a[1] }; });
    }
    return DESKTOP_ANCHORS.map(function (a) { return { x: a[0] * W, y: a[1] * H }; });
  }
  function build(ctx) {
    var walks = oldestFirst(ctx.episodes);
    if (!walks.length) { box.innerHTML = ''; return; }
    var theme = P.theme.current(), grow = theme === 'star' ? 1.4 : 1, stars = skyStarLayout(walks, anchorsFor(ctx)), newest = walks[walks.length - 1];
    var html = '<svg aria-hidden="true"><path class="walk-line" d="' + ink.pathFrom(stars) + '"/></svg>';
    stars.forEach(function (st, i) {
      var e = st.ep, rs = ink.seeded('star-' + e.number);
      html += '<button type="button" class="walk-star' + (e === newest ? ' newest' : '') + (e.number === freshNumber ? ' fresh' : '') + '" data-listen="' + e.number + '" aria-label="Listen to episode ' + e.number + ', ' + ink.escapeHtml(e.title) + '"' +
        ' style="left:' + st.x.toFixed(1) + 'px;top:' + st.y.toFixed(1) + 'px;--c:' + ink.guideColor(e.guide, theme) + ';--s:' + (st.size * grow).toFixed(1) + 'px;--i:' + i + ';--per:' + (3 + rs() * 3).toFixed(1) + 's;--ph:' + (-rs() * 5).toFixed(1) + 's">' +
        '<span class="dot"></span><span class="tip"><b>' + e.number + '</b>' + ink.escapeHtml(e.title) + '<em>' + ink.escapeHtml(captions.guideName(e.guide)) + ' · ' + captions.shortDate(e.date) + '</em></span></button>';
    });
    box.innerHTML = html;
  }
  function flare(star) {
    star.classList.remove('flare');
    void star.offsetWidth;
    star.classList.add('flare');
  }
  function wire(ctx) {
    box.addEventListener('click', function (e) {
      var star = e.target.closest('[data-listen]');
      if (star) ctx.onListen(+star.dataset.listen, null);
    });
    ctx.el.addEventListener('click', function (e) {
      if (ctx.reduce || e.target.closest('button, a')) return;
      box.querySelectorAll('.walk-star').forEach(function (s) {
        var b = s.getBoundingClientRect();
        if (Math.hypot(b.left + 12 - e.clientX, b.top + 12 - e.clientY) < 90) flare(s);
      });
    });
  }
  function shootingStar(ctx, star) {
    var streak = root.document.createElement('span');
    streak.className = 'streak';
    streak.style.left = star.style.left;
    streak.style.top = star.style.top;
    streak.addEventListener('animationend', function () {
      streak.remove();
      freshNumber = +star.dataset.listen;
      var live = box.querySelector('.walk-star[data-listen="' + freshNumber + '"]');
      flare(live);
      live.classList.add('fresh');
    });
    box.appendChild(streak);
  }

  var feature = {
    name: 'sky',
    layout: function (ctx) {
      box = root.document.getElementById('walk-sky');
      build(ctx);
      if (!wired) { wire(ctx); wired = true; }
    },
    theme: function (ctx) { if (box) build(ctx); },
    tick: function (ctx) {
      if (!ctx.reduce && box) box.style.transform = 'translate3d(' + ctx.skyOffset.x.toFixed(2) + 'px,' + ctx.skyOffset.y.toFixed(1) + 'px,0)';
      return false;
    },
    arrived: function (ctx) {
      var walks = oldestFirst(ctx.episodes), newest = walks[walks.length - 1];
      if (!isFresh(newest, new Date(), P.resume.readSeenNewest())) return;
      P.resume.saveSeenNewest(newest.number);
      var star = box.querySelector('.walk-star[data-listen="' + newest.number + '"]');
      if (!star) return;
      if (ctx.reduce) { freshNumber = newest.number; star.classList.add('fresh'); }
      else shootingStar(ctx, star);
    }
  };

  var api = { skyStarLayout: skyStarLayout, isFresh: isFresh };
  if (isNode) module.exports = api;
  else {
    P.heroSky = api;
    P.hero.register(feature);
  }
})(this);
