(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var P = isNode ? null : root.Pilgrim;
  var astro = isNode ? require('./astro.js') : P.astro;
  var weather = isNode ? require('./weather.js') : P.weather;
  var ink = isNode ? require('./ink.js') : P.ink;
  var sky = isNode ? require('./sky.js') : P.sky;

  var SEASON_TINT = { summer: 'rgba(214,140,70,.10)', autumn: 'rgba(186,96,58,.11)', spring: 'rgba(220,170,190,.09)', winter: 'rgba(160,184,220,.09)' };
  var WEATHER_STARS = { clear: .85, wind: .85, partly: .55, overcast: .2, snow: .3, rain: .15 };
  var CLOUDS = { partly: 3, overcast: 6, rain: 7, snow: 5 };
  var ROOM_LAYERS = [
    { id: 'far', base: .46, amp: .44, ampWide: 30, bumps: 3, lift: .7, alpha: .13, blur: 'soft-1', wash: 30, edge: .3, edgeW: 1, folds: 1, foldGap: .08 },
    { id: 'mid', base: .66, amp: .32, bumps: 4, lift: .5, alpha: .2, blur: 'soft-2', wash: 24, edge: .5, edgeW: 1.2, folds: 1, foldGap: .07, trees: 18 }
  ];

  function walkSky(ep) {
    var kind = weather.weatherKind(ep.weather), season = kind === 'snow' ? 'winter' : weather.walkSeason(ep);
    var hidden = kind === 'overcast' || kind === 'rain' || kind === 'snow';
    return {
      season: season, weather: kind, tint: SEASON_TINT[season], starAlpha: WEATHER_STARS[kind], hidden: hidden,
      caption: 'the moon that day · ' + astro.phaseName(astro.moonPhase(astro.parseDate(ep.date))) + (hidden ? ', behind cloud' : '')
    };
  }

  var scene = { look: null, stars: [], particles: [], clouds: [], drops: [], blades: [], mists: [], drawnStill: false };

  function seed(ctx) {
    var canvas = root.document.getElementById('room-sky'), grass = root.document.getElementById('room-grass');
    var w = canvas.clientWidth, h = canvas.clientHeight, r = ink.seeded('room-sky-' + ctx.ep.number), look = scene.look, i;
    scene.stars = sky.makeStars(150, 'room-' + ctx.ep.number, .62);
    scene.particles = sky.seasonParticles(look.season, w, h, r, look.weather === 'rain' ? .4 : 1);
    scene.clouds = [];
    for (i = 0; i < (CLOUDS[look.weather] || 0); i++) scene.clouds.push({ x: r() * w, y: h * (.04 + r() * .38), rx: w * (.16 + r() * .22), ry: 24 + r() * 34, v: .3 + r() * .5 });
    scene.drops = [];
    if (look.weather === 'rain') for (i = 0; i < 110; i++) scene.drops.push({ x: r() * w, y: r() * h, len: 9 + r() * 15, v: .7 + r() * .6 });
    scene.blades = [];
    var gw = grass.clientWidth, gh = grass.clientHeight;
    for (i = 0; i < Math.round(gw / 5); i++) scene.blades.push({ x: r() * gw, base: gh - r() * gh * .4, h: 10 + r() * r() * 46, lean: (r() - .35) * .9, curl: .25 + r() * .5, ph: r() * 6, a: .1 + r() * .18, wdt: .7 + r() * .9 });
    scene.mists = [];
    for (i = 0; i < 4; i++) scene.mists.push({ x: r() * w, y: h * (.5 + r() * .25), rx: w * (.25 + r() * .2), ry: 30 + r() * 40, v: .4 + r() * .6 });
    scene.drawnStill = false;
  }
  function ellipse(c2d, x, y, rx, ry, inner, outer, mtn) {
    var g = c2d.createRadialGradient(x, y, 0, x, y, rx);
    g.addColorStop(0, 'rgba(' + mtn + ',' + inner + ')');
    if (outer != null) g.addColorStop(.6, 'rgba(' + mtn + ',' + outer + ')');
    g.addColorStop(1, 'rgba(' + mtn + ',0)');
    c2d.save(); c2d.scale(1, ry / rx); c2d.fillStyle = g; c2d.beginPath(); c2d.arc(x, y * rx / ry, rx, 0, 6.283); c2d.fill(); c2d.restore();
  }
  function draw(ctx, time, dt) {
    var canvas = root.document.getElementById('room-sky'), grass = root.document.getElementById('room-grass');
    var c2d = canvas.getContext('2d'), g2d = grass.getContext('2d'), w = canvas.clientWidth, h = canvas.clientHeight, dark = ctx.dark(), mtn = sky.cssVar('--mtn-rgb');
    var wind = .15 + ctx.ampSlow * 1.5 + ctx.amp * .4, look = scene.look;
    if (look.weather === 'wind') wind += .7 + .9 * Math.pow(Math.max(0, Math.sin(time * .45)), 4);
    c2d.clearRect(0, 0, w, h);
    if (dark) sky.drawStars(c2d, scene.stars, w, h, time, look.starAlpha, 0);
    scene.clouds.forEach(function (c) {
      c.x += (4 + wind * 16) * c.v * dt; if (c.x - c.rx > w) c.x = -c.rx;
      ellipse(c2d, c.x, c.y, c.rx, c.ry, dark ? .12 : .11, dark ? .055 : .05, mtn);
    });
    scene.mists.forEach(function (m) {
      m.x += (6 + wind * 34) * m.v * dt; if (m.x - m.rx > w) m.x = -m.rx;
      ellipse(c2d, m.x, m.y, m.rx, m.ry, ((dark ? .05 : .07) + ctx.ampSlow * .03).toFixed(3), null, mtn);
    });
    if (!ctx.reduce) sky.drawSeasonParticles(c2d, scene.particles, look.season, time, dt, wind, w, h, dark);
    if (scene.drops.length && !ctx.reduce) {
      c2d.strokeStyle = 'rgba(' + mtn + ',' + (dark ? .2 : .26) + ')'; c2d.lineWidth = .8; c2d.lineCap = 'round';
      c2d.beginPath();
      scene.drops.forEach(function (d) {
        var lean = .12 + wind * .22;
        d.y += 560 * d.v * dt; d.x += 560 * d.v * lean * dt;
        if (d.y > h) { d.y = -d.len; d.x = Math.random() * w * 1.2 - w * .2; }
        c2d.moveTo(d.x, d.y); c2d.lineTo(d.x - d.len * lean, d.y - d.len);
      });
      c2d.stroke();
    }
    var gw = grass.clientWidth, gh = grass.clientHeight;
    g2d.clearRect(0, 0, gw, gh);
    g2d.lineCap = 'round';
    scene.blades.forEach(function (b) {
      var sway = Math.sin(time * 1.3 + b.ph + b.x * .01) * .12 + b.lean + wind * .6, tipX = b.x + sway * b.h, tipY = b.base - b.h * (1 - Math.min(.6, Math.abs(sway) * .45));
      g2d.strokeStyle = 'rgba(' + mtn + ',' + (b.a * (dark ? 1 : 1.3)).toFixed(3) + ')';
      g2d.lineWidth = b.wdt;
      g2d.beginPath(); g2d.moveTo(b.x, b.base); g2d.quadraticCurveTo(b.x + sway * b.h * b.curl * .3, b.base - b.h * .7, tipX, tipY); g2d.stroke();
    });
  }
  function dress(ctx) {
    var doc = root.document;
    scene.look = walkSky(ctx.ep);
    doc.getElementById('room-tint').style.setProperty('--tint', scene.look.tint);
    ctx.el.dataset.weather = scene.look.weather;
    doc.getElementById('room-moon-cap').textContent = scene.look.caption;
  }
  function paint(ctx) {
    var doc = root.document, box = doc.getElementById('room-ridges');
    if (!scene.look) dress(ctx);
    box.innerHTML = ink.rangesHtml('room-' + ctx.ep.number, box.clientWidth, box.clientHeight, ROOM_LAYERS).html;
    sky.sizeCanvas(doc.getElementById('room-sky'));
    sky.sizeCanvas(doc.getElementById('room-grass'));
    seed(ctx);
  }

  var feature = {
    name: 'sky',
    episode: function (ctx) { dress(ctx); if (ctx.open) paint(ctx); },
    show: paint,
    layout: paint,
    tick: function (ctx, dt, time) {
      if (!ctx.open || !scene.look) return false;
      if (ctx.reduce) {
        if (!scene.drawnStill) { draw(ctx, 0, 0); scene.drawnStill = true; }
        return false;
      }
      draw(ctx, time, dt);
      return false;
    },
    theme: function (ctx) { scene.drawnStill = false; }
  };

  var api = { SEASON_TINT: SEASON_TINT, WEATHER_STARS: WEATHER_STARS, ROOM_LAYERS: ROOM_LAYERS, walkSky: walkSky };
  if (isNode) module.exports = api;
  else {
    P.roomSky = api;
    P.room.register(feature);
  }
})(this);
