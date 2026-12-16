// js/hero-walker.js
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var P = isNode ? null : root.Pilgrim;
  var ink = isNode ? require('./ink.js') : P.ink;
  var walker = { el: null, trail: null, p: 0, flip: 1 };

  function buildTrail(heroPts, roadPts, roadTop, sealPageY, viewportHeight) {
    var pts = heroPts.concat(roadPts.map(function (p) { return { x: p.x, y: p.y + roadTop }; })), heroCount = heroPts.length, end = pts.length - 1;
    for (var i = heroCount; i < pts.length; i++) if (pts[i].y >= sealPageY - 92) { end = i; break; }
    var L = [0];
    for (var j = 1; j <= end; j++) L.push(L[j - 1] + Math.hypot(pts[j].x - pts[j - 1].x, pts[j].y - pts[j - 1].y));
    return { pts: pts, L: L, end: end, heroCount: heroCount, endScroll: Math.max(240, sealPageY - viewportHeight * .6) };
  }
  function pointAlong(trail, distance) {
    var lo = 0, hi = trail.end;
    while (lo < hi - 1) {
      var mid = (lo + hi) >> 1;
      if (trail.L[mid] <= distance) lo = mid; else hi = mid;
    }
    var a = trail.pts[lo], b = trail.pts[hi], k = trail.L[hi] > trail.L[lo] ? (distance - trail.L[lo]) / (trail.L[hi] - trail.L[lo]) : 0;
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, lo: lo, hi: hi };
  }

  function update(ctx, dt) {
    var tr = walker.trail;
    if (!tr) return false;
    var target = ink.clamp(root.scrollY / tr.endScroll, 0, 1), prev = walker.p;
    walker.p += (target - walker.p) * Math.min(1, dt * (ctx.reduce ? 60 : 4));
    var at = pointAlong(tr, walker.p * tr.L[tr.end]), a = tr.pts[at.lo], b = tr.pts[at.hi];
    var inHero = at.lo < tr.heroCount, scale = inHero ? .3 + .7 * ink.smoothstep(at.lo / tr.heroCount) : 1, x = at.x + (inHero ? ctx.nearShift : 0);
    var moving = Math.abs(walker.p - prev) > .00004;
    if (moving && Math.abs(b.x - a.x) > .3) walker.flip = (b.x - a.x) * (walker.p - prev) < 0 ? -1 : 1;
    walker.el.style.transform = 'translate3d(' + (x - 22).toFixed(1) + 'px,' + (at.y - 67).toFixed(1) + 'px,0) scale(' + (walker.flip * scale).toFixed(3) + ',' + scale.toFixed(3) + ')';
    walker.el.classList.toggle('walking', moving && !ctx.reduce);
    return moving;
  }

  var feature = {
    name: 'walker',
    layout: function () {
      walker.el = root.document.getElementById('trail-walker');
      if (!walker.el.firstChild) walker.el.innerHTML = '<div class="lantern-glow"></div>' + ink.pilgrimSvg();
    },
    road: function (ctx, info) {
      var lost = !ctx.heroPts || !info || !info.pts || !info.seal;
      walker.el.classList.toggle('lost', lost);
      if (lost) { walker.trail = null; return; }
      var b = info.seal.getBoundingClientRect();
      walker.trail = buildTrail(ctx.heroPts, info.pts, info.top, b.top + root.scrollY + b.height / 2, root.innerHeight);
    },
    tick: function (ctx, dt) { return walker.el ? update(ctx, dt) : false; }
  };

  var api = { buildTrail: buildTrail, pointAlong: pointAlong };
  if (isNode) module.exports = api;
  else {
    P.heroWalker = api;
    P.hero.register(feature);
  }
})(this);
