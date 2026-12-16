// js/hero-life.js
(function (root) {
  'use strict';
  var P = root.Pilgrim, sky = P.sky;
  var life = { flakes: [], meteors: [], flocks: [], rings: [], nextMeteor: 6, nextFlock: 10, back: null, front: null, wired: false };

  function seed(ctx) {
    life.flakes = sky.seasonParticles(ctx.season, life.front.clientWidth, life.front.clientHeight, P.ink.seeded('season-' + ctx.season), root.innerWidth < 760 ? .5 : 1);
  }
  function spawn(ctx, dt, w, h) {
    life.nextMeteor -= dt;
    life.nextFlock -= dt;
    if (life.nextMeteor <= 0) {
      if (ctx.shower && (ctx.hour === 'dusk' || ctx.hour === 'night')) life.meteors.push(sky.spawnMeteor(w, h));
      life.nextMeteor = 20 + Math.random() * 20;
    }
    if (life.nextFlock <= 0) {
      life.flocks.push(sky.spawnFlock(ctx.season, w, h));
      life.nextFlock = 25 + Math.random() * 35;
    }
  }
  function wireTap(ctx) {
    ctx.el.addEventListener('click', function (e) {
      if (ctx.reduce || e.target.closest('button, a')) return;
      var b = ctx.el.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
      life.rings.push({ x: x, y: y, t: 0 });
      life.flakes.forEach(function (p) {
        var dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy);
        if (d < 160) { var f = (1 - d / 160) * 160; p.vx += dx / (d || 1) * f; p.vy += dy / (d || 1) * f; }
      });
    });
  }

  P.hero.register({
    name: 'life',
    layout: function (ctx) {
      life.back = root.document.getElementById('hero-back');
      life.front = root.document.getElementById('hero-front');
      sky.sizeCanvas(life.back);
      sky.sizeCanvas(life.front);
      seed(ctx);
      if (!life.wired) { wireTap(ctx); life.wired = true; }
    },
    tick: function (ctx, dt, time) {
      if (ctx.reduce || !life.back || !ctx.visible()) return false;
      var w = life.back.clientWidth, h = life.back.clientHeight, inkRgb = sky.cssVar('--ink-rgb'), dark = ctx.dark();
      var bctx = life.back.getContext('2d'), fctx = life.front.getContext('2d');
      bctx.clearRect(0, 0, w, h);
      life.meteors = sky.drawMeteors(bctx, life.meteors, dt, inkRgb, dark);
      life.flocks = sky.drawFlocks(bctx, life.flocks, dt, time, w, inkRgb, dark);
      fctx.clearRect(0, 0, w, h);
      sky.drawSeasonParticles(fctx, life.flakes, ctx.season, time, dt, .25 + ctx.gust, w, h, dark);
      life.rings = sky.drawRings(fctx, life.rings, dt, inkRgb);
      if (ctx.arrived) spawn(ctx, dt, w, h);
      return true;
    }
  });
})(this);
