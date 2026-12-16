(function (root) {
  'use strict';
  var P = root.Pilgrim, doc = root.document, ink = P.ink, speech = P.speech;
  var GATE = '<svg viewBox="0 0 24 22" aria-hidden="true"><path d="M1 3.5 C 7 1.6, 17 1.6, 23 3.5" fill="none" style="stroke:var(--vermilion)" stroke-width="2.2" stroke-linecap="round"/><path d="M4 7.5 H20" style="stroke:var(--vermilion)" stroke-width="1.5"/><path d="M6.5 3 V21 M17.5 3 V21" style="stroke:var(--vermilion)" stroke-width="1.8" stroke-linecap="round"/></svg>';
  var LANTERNS = { A: '226,166,90', B: '141,182,228' };
  var walk = null, band = null, dragging = false, wired = false;

  function pointAt(u) {
    var f = ink.clamp(u, 0, 1) * (walk.N - 1), i = Math.floor(f), a = walk.pts[i], b = walk.pts[Math.min(walk.N - 1, i + 1)], k = f - i;
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
  }
  function build(ctx) {
    band = doc.getElementById('room-walk');
    var W = band.clientWidth, H = band.clientHeight, ep = ctx.ep;
    if (!W || !ep) return;
    var r = ink.seeded('walk-' + ep.number), ph1 = r() * 6, ph2 = r() * 6, N = 320, pts = [], x0 = W * .06, x1 = W * .94;
    for (var i = 0; i < N; i++) {
      var u = i / (N - 1);
      pts.push({ x: x0 + u * (x1 - x0), y: H * .62 + 16 * Math.sin(u * 6.283 * 1.15 + ph1) + 7 * Math.sin(u * 6.283 * 3.3 + ph2) });
    }
    var seg = speech.bandSegments(ep.duration, ctx.tl), pr = ink.pressure('walk-' + ep.number);
    function part(a, b) { return pts.slice(Math.floor(a * (N - 1)), Math.ceil(b * (N - 1)) + 1); }
    var dotted = function (a, b) { return '<path d="' + ink.pathFrom(part(a, b)) + '" fill="none" style="stroke:rgba(var(--ink-rgb),.4)" stroke-width="1.6" stroke-dasharray=".5 6" stroke-linecap="round"/>'; };
    var full = ink.pathFrom(pts);
    var html = '<svg class="walk-svg" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">' +
      '<path d="' + full + '" fill="none" style="stroke:rgba(var(--ink-rgb),.06)" stroke-width="18" filter="url(#wash-blur)"/>' +
      (seg.introU > 0 ? dotted(0, seg.introU) : '') +
      '<path d="' + ink.ribbon(part(seg.introU, seg.outroU), function (u) { return 3 * pr(u * 4); }) + '" style="fill:rgba(var(--ink-rgb),.22)" filter="url(#brush-edge)"/>' +
      (seg.outroU < 1 ? dotted(seg.outroU, 1) : '') +
      '<path class="walked" d="' + full + '" fill="none" style="stroke:rgba(var(--ink-rgb),.88)" stroke-width="2.6" stroke-linecap="round" pathLength="1000" stroke-dasharray="0 1000" filter="url(#brush-edge)"/></svg>';
    band.innerHTML = html;
    var gates = (ep.recordingStarts || []).slice(1).map(function (start, g) {
      var p = pts[Math.round(speech.uAt(start, ep.duration) * (N - 1))], gate = doc.createElement('div');
      gate.className = 'gate';
      gate.innerHTML = GATE;
      gate.style.left = p.x + 'px';
      gate.style.top = (p.y - 2) + 'px';
      gate.title = 'recording ' + (g + 2) + ' begins';
      band.appendChild(gate);
      return { t: start, x: p.x, y: p.y };
    });
    var walkers = (ctx.tl && ctx.tl.duet ? ['A', 'B'] : ['']).map(function (spk) {
      var w = doc.createElement('div');
      w.className = 'walker';
      w.innerHTML = '<div class="lantern-glow"></div>' + ink.pilgrimSvg();
      if (spk) w.style.setProperty('--lantern-rgb', LANTERNS[spk]);
      band.appendChild(w);
      return { el: w, spk: spk };
    });
    walk = { pts: pts, N: N, x0: x0, x1: x1, gates: gates, walkers: walkers, walked: band.querySelector('.walked'), lastT: null };
  }
  function ripple(x, y) {
    var rp = doc.createElement('div');
    rp.className = 'ink-ripple';
    rp.style.left = x + 'px';
    rp.style.top = y + 'px';
    band.appendChild(rp);
    setTimeout(function () { rp.remove(); }, 2300);
  }
  function update(ctx) {
    if (!walk) return;
    var ep = ctx.ep, t = ctx.t, u = speech.uAt(t, ep.duration), leave = 0;
    if (ctx.leaving != null) leave = Math.min(1, (root.performance.now() - ctx.leaving) / 2600);
    walk.gates.forEach(function (g) {
      if (ctx.playing && !ctx.reduce && walk.lastT != null && walk.lastT < g.t && t >= g.t && t - walk.lastT < 2) ripple(g.x, g.y);
    });
    walk.lastT = t;
    walk.walked.setAttribute('stroke-dasharray', (u * 1000).toFixed(1) + ' 1000');
    walk.walkers.forEach(function (wk, i) {
      var lag = i * 30 / (walk.x1 - walk.x0), p = pointAt(u - lag), ahead = pointAt(u - lag + .004);
      var tilt = Math.atan2(ahead.y - p.y, ahead.x - p.x) * 57.3 * .4;
      if (u - lag < 0) p = { x: walk.x0 + (u - lag) * (walk.x1 - walk.x0), y: walk.pts[0].y };
      var x = p.x + leave * root.innerWidth * .2 - (leave ? i * 30 : 0);
      wk.el.style.transform = 'translate(' + (x - 22).toFixed(1) + 'px,' + (p.y - 67).toFixed(1) + 'px) rotate(' + tilt.toFixed(1) + 'deg)';
      wk.el.style.opacity = leave ? String(1 - leave) : '';
      wk.el.classList.toggle('walking', (ctx.playing || leave > 0) && !ctx.reduce);
      wk.el.classList.toggle('speaking', ctx.playing && (!wk.spk || (wk.spk === ctx.speaker && ctx.sp.speaking)));
    });
    band.setAttribute('aria-valuenow', String(Math.round(u * 100)));
    band.setAttribute('aria-valuetext', P.captions.clock(t) + ' of ' + P.captions.clock(ep.duration));
  }
  function seekTo(ctx, e) {
    var b = band.getBoundingClientRect(), u = ink.clamp((e.clientX - b.left - walk.x0) / (walk.x1 - walk.x0), 0, 1);
    ctx.player.seek(speech.timeAtU(u, ctx.ep.duration));
    P.loop.wake(.5);
  }
  function wire(ctx) {
    band.addEventListener('pointerdown', function (e) {
      if (!walk || ctx.ending) return;
      dragging = true;
      if (band.setPointerCapture) band.setPointerCapture(e.pointerId);
      seekTo(ctx, e);
    });
    band.addEventListener('pointermove', function (e) { if (dragging) seekTo(ctx, e); });
    band.addEventListener('pointerup', function () { dragging = false; });
    band.addEventListener('pointercancel', function () { dragging = false; });
    // ← and → come from the room's own keys; the slider adds the rest of the slider keys.
    var SLIDER_KEYS = { ArrowUp: 30, ArrowDown: -15, PageUp: 300, PageDown: -300 };
    band.addEventListener('keydown', function (e) {
      if (!walk || e.altKey || e.metaKey || e.ctrlKey) return;
      if (e.key === 'Home') ctx.player.seek(0);
      else if (e.key === 'End') ctx.player.seek(ctx.ep.duration);
      else if (SLIDER_KEYS[e.key]) ctx.player.skip(SLIDER_KEYS[e.key]);
      else return;
      e.preventDefault();
      P.loop.wake(.5);
    });
  }
  function rebuild(ctx) {
    build(ctx);
    if (!wired && band) { wire(ctx); wired = true; }
  }

  P.room.register({
    name: 'walk',
    episode: function (ctx) { if (ctx.open) rebuild(ctx); },
    show: rebuild,
    transcript: function (ctx) { if (ctx.open) rebuild(ctx); },
    layout: rebuild,
    tick: function (ctx) {
      if (ctx.open) update(ctx);
      return ctx.leaving != null;
    }
  });
})(this);
