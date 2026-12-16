// js/sky.js
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var ink = isNode ? require('./ink.js') : root.Pilgrim.ink;

  var SEASON_COUNT = { winter: 70, spring: 34, summer: 30, autumn: 26 };

  function cssVar(name) { return root.getComputedStyle(root.document.documentElement).getPropertyValue(name).trim(); }
  function sizeCanvas(c) {
    var dpr = Math.min(2, root.devicePixelRatio || 1);
    c.width = c.clientWidth * dpr; c.height = c.clientHeight * dpr;
    c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function makeStars(n, seed, yMax) {
    var r = ink.seeded(seed), s = [];
    for (var i = 0; i < n; i++) s.push({ x: r(), y: r() * yMax, r: .4 + r() * r() * 1.6, ph: r() * 6.3, per: 2.5 + r() * 4, warm: r() < .12 });
    return s;
  }
  function drawStars(ctx, stars, w, h, t, alpha, dy) {
    stars.forEach(function (s) {
      var y = ((s.y * h - (dy || 0)) % h + h) % h, a = alpha * (.55 + .45 * Math.sin(t / s.per + s.ph)) * (s.r > 1.2 ? 1 : .7);
      ctx.fillStyle = s.warm ? 'rgba(255,228,206,' + a.toFixed(3) + ')' : 'rgba(232,230,255,' + a.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(s.x * w, y, s.r, 0, 6.283); ctx.fill();
    });
  }

  function seasonParticles(season, w, h, rand, scale) {
    var out = [], n = Math.round(SEASON_COUNT[season] * (scale == null ? 1 : scale));
    for (var i = 0; i < n; i++) out.push({ x: rand() * w, y: season === 'summer' ? h * (.45 + .53 * rand()) : rand() * h, v: .4 + rand() * .6, s: .6 + rand() * rand() * 2.2, ph: rand() * 6.3, rot: rand() * 6, vr: (rand() - .5) * 2, hue: rand(), vx: 0, vy: 0 });
    return out;
  }
  function drawSeasonParticles(ctx, list, season, time, dt, wind, w, h, dark) {
    list.forEach(function (p) {
      var damp = Math.pow(.25, dt);
      p.vx *= damp; p.vy *= damp;
      if (season === 'winter') {
        p.y += ((10 + 22 * p.v) + p.vy) * dt; p.x += ((Math.sin(time * .7 + p.ph) * 10 + wind * 26) * p.v + p.vx) * dt;
        var fr = 1.2 + p.s * 1.5, fa = (.32 + .45 * p.v), flake = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, fr);
        flake.addColorStop(0, dark ? 'rgba(246,246,252,' + fa.toFixed(3) + ')' : 'rgba(130,142,162,' + fa.toFixed(3) + ')'); flake.addColorStop(.55, dark ? 'rgba(246,246,252,' + (fa * .5).toFixed(3) + ')' : 'rgba(130,142,162,' + (fa * .5).toFixed(3) + ')'); flake.addColorStop(1, 'rgba(246,246,252,0)');
        ctx.fillStyle = flake; ctx.beginPath(); ctx.arc(p.x, p.y, fr, 0, 6.283); ctx.fill();
      } else if (season === 'spring') {
        p.y += ((9 + 14 * p.v) + p.vy) * dt; p.x += ((Math.sin(time * .8 + p.ph) * 16 + wind * 40) * p.v + p.vx) * dt; p.rot += (p.vr + wind) * dt;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = 'rgba(232,176,188,' + (dark ? .62 : .75) + ')';
        ctx.beginPath(); ctx.ellipse(0, 0, 2.2 + p.s, 1.3 + p.s * .4, 0, 0, 6.283); ctx.fill(); ctx.restore();
      } else if (season === 'summer') {
        p.x += (Math.sin(time * .5 + p.ph) * 12 + wind * 8 + p.vx) * dt; p.y += (Math.cos(time * .4 + p.ph * 1.3) * 8 + p.vy) * dt;
        if (dark) {
          var blink = Math.pow(Math.max(0, Math.sin(time * 1.3 + p.ph * 3)), 6), gl = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 9);
          gl.addColorStop(0, 'rgba(214,236,120,' + (.9 * blink).toFixed(3) + ')'); gl.addColorStop(1, 'rgba(214,236,120,0)');
          ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(p.x, p.y, 9, 0, 6.283); ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(196,160,80,' + (.25 + .2 * Math.sin(time + p.ph)).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, 1.2, 0, 6.283); ctx.fill();
        }
        if (p.y < h * .42) p.y = h * .42; if (p.y > h) p.y = h * .5;
      } else {
        p.y += ((16 + 24 * p.v) + p.vy) * dt; p.x += ((Math.sin(time * .9 + p.ph) * 14 + wind * 60) * p.v + p.vx) * dt; p.rot += (p.vr + wind * 1.4) * dt;
        var cols = ['184,101,63', '201,138,62', '158,90,58', '209,160,90'];
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = 'rgba(' + cols[Math.floor(p.hue * 4)] + ',.62)';
        ctx.beginPath(); ctx.ellipse(0, 0, 2 + p.s * 1.4, 1 + p.s * .6, 0, 0, 6.283); ctx.fill(); ctx.restore();
      }
      if (p.y > h + 8) { p.y = -8; p.x = Math.random() * w; }
      if (p.x > w + 8) p.x = -8; else if (p.x < -8) p.x = w + 8;
    });
  }

  function spawnMeteor(W, H, rand) {
    rand = rand || Math.random;
    return { x: W * (.35 + rand() * .6), y: H * (.02 + rand() * .18), vx: -(240 + rand() * 160), vy: 130 + rand() * 90, t: 0, dur: .95 };
  }
  function drawMeteors(ctx, meteors, dt, inkRgb, dark) {
    var alive = meteors.filter(function (m) { m.t += dt; return m.t < m.dur; });
    ctx.lineCap = 'round';
    alive.forEach(function (m) {
      var k = m.t / m.dur, e = 1 - Math.pow(1 - k, 2), hx = m.x + m.vx * e, hy = m.y + m.vy * e, len = 150 * (k < .2 ? k / .2 : 1 - (k - .2) * .6);
      var ang = Math.atan2(m.vy, m.vx), tx = hx - Math.cos(ang) * len, ty = hy - Math.sin(ang) * len, a = k < .8 ? 1 : (1 - k) / .2;
      var g = ctx.createLinearGradient(tx, ty, hx, hy);
      g.addColorStop(0, dark ? 'rgba(240,236,255,0)' : 'rgba(' + inkRgb + ',0)');
      g.addColorStop(1, dark ? 'rgba(240,236,255,' + (.9 * a).toFixed(3) + ')' : 'rgba(' + inkRgb + ',' + (.5 * a).toFixed(3) + ')');
      ctx.strokeStyle = g; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
    });
    return alive;
  }
  function spawnFlock(season, W, H, rand) {
    rand = rand || Math.random;
    var dir = rand() < .5 ? 1 : -1, birds = [], cold = season === 'autumn' || season === 'winter', i;
    if (cold) {
      birds.push({ dx: 0, dy: 0, s: 6, rate: 5, ph: 0 });
      for (i = 1; i <= 3; i++) {
        birds.push({ dx: -i * 19, dy: -i * 10, s: 5.6, rate: 5, ph: i * .9 });
        birds.push({ dx: -i * 19, dy: i * 10, s: 5.6, rate: 5, ph: i * .7 + .4 });
      }
    } else {
      for (i = 0; i < 5; i++) birds.push({ dx: -rand() * 70, dy: (rand() - .5) * 40, s: season === 'summer' ? 3.6 : 4.4, rate: season === 'summer' ? 11 : 8.5, ph: rand() * 6 });
    }
    var speed = cold ? 46 : 92;
    return { x: dir > 0 ? -90 : W + 90, y: H * (.28 + rand() * .14), vx: dir * speed, dir: dir, birds: birds };
  }
  function drawFlocks(ctx, flocks, dt, time, w, inkRgb, dark) {
    var alive = flocks.filter(function (f) { f.x += f.vx * dt; return f.x > -320 && f.x < w + 320; });
    ctx.strokeStyle = 'rgba(' + inkRgb + ',' + (dark ? .55 : .62) + ')'; ctx.lineWidth = 1.25; ctx.lineCap = 'round';
    alive.forEach(function (f) {
      f.birds.forEach(function (b) {
        var x = f.x + b.dx * f.dir, y = f.y + b.dy + Math.sin(time * .8 + b.ph) * 3, s = b.s, wy = -s * (.35 + .45 * Math.sin(time * b.rate + b.ph));
        ctx.beginPath(); ctx.moveTo(x - s, y + wy); ctx.quadraticCurveTo(x - s * .45, y - s * .12, x, y); ctx.quadraticCurveTo(x + s * .45, y - s * .12, x + s, y + wy); ctx.stroke();
      });
    });
    return alive;
  }
  function drawRings(ctx, rings, dt, inkRgb) {
    var alive = rings.filter(function (g) { g.t += dt; return g.t < 2; });
    alive.forEach(function (g) {
      var k = g.t / 2, e = 1 - Math.pow(1 - k, 3);
      ctx.strokeStyle = 'rgba(' + inkRgb + ',' + (.5 * (1 - k)).toFixed(3) + ')'; ctx.lineWidth = 1.8 * (1 - k) + .3;
      ctx.beginPath(); ctx.arc(g.x, g.y, 6 + e * 120, 0, 6.283); ctx.stroke();
      if (k < .5) {
        var blot = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, 26);
        blot.addColorStop(0, 'rgba(' + inkRgb + ',' + (.35 * (1 - k * 2)).toFixed(3) + ')'); blot.addColorStop(1, 'rgba(' + inkRgb + ',0)');
        ctx.fillStyle = blot; ctx.beginPath(); ctx.arc(g.x, g.y, 26, 0, 6.283); ctx.fill();
      }
    });
    return alive;
  }

  function pageSky(canvas) {
    var c2d = canvas.getContext('2d'), stars = [], theme = null;
    return {
      resize: function () { sizeCanvas(canvas); },
      draw: function (time) {
        var t = root.Pilgrim.theme.current(), w = canvas.clientWidth, h = canvas.clientHeight;
        if (t !== theme) { theme = t; stars = makeStars(t === 'star' ? 340 : 170, 'sky', 1); }
        c2d.clearRect(0, 0, w, h);
        if (t !== 'light') drawStars(c2d, stars, w, h, time, t === 'star' ? .9 : .75, root.scrollY * .08);
      }
    };
  }
  var api = { SEASON_COUNT: SEASON_COUNT, cssVar: cssVar, sizeCanvas: sizeCanvas, makeStars: makeStars, drawStars: drawStars, seasonParticles: seasonParticles,
    drawSeasonParticles: drawSeasonParticles, spawnMeteor: spawnMeteor, drawMeteors: drawMeteors, spawnFlock: spawnFlock, drawFlocks: drawFlocks, drawRings: drawRings, pageSky: pageSky };
  if (isNode) module.exports = api;
  else (root.Pilgrim = root.Pilgrim || {}).sky = api;
})(this);
