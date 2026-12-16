(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var glyph = isNode ? require('./glyph.js') : root.Pilgrim.glyph;
  var Seal = isNode ? require('./seal.js').PilgrimSeal : root.PilgrimSeal;

  var NIGHT_GUIDE_COLORS = { breeze: '#7FA6BA' };
  var WHISPER_GLYPHS = {
    presence: '<circle cx="16" cy="16" r="3" fill="currentColor"/><circle cx="16" cy="16" r="9" fill="none" stroke="currentColor" stroke-width="1.5"/>',
    lightness: '<circle cx="9" cy="22" r="1.8" fill="currentColor"/><circle cx="16" cy="16" r="1.5" fill="currentColor"/><circle cx="22" cy="9" r="1.2" fill="currentColor"/>',
    wonder: '<line x1="16" y1="6" x2="16" y2="26" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><line x1="6" y1="16" x2="26" y2="16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><line x1="9" y1="9" x2="23" y2="23" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><line x1="9" y1="23" x2="23" y2="9" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>',
    gratitude: '<path d="M16 25 C9 19 6 14 9 11 C12 8 15 11 16 13 C17 11 20 8 23 11 C26 14 23 19 16 25 Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>',
    compassion: '<circle cx="12" cy="16" r="6" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="20" cy="16" r="6" fill="none" stroke="currentColor" stroke-width="1.5"/>',
    courage: '<path d="M16 6 C19 11 22 14 22 19 C22 22.5 19.3 25 16 25 C12.7 25 10 22.5 10 19 C10 14 13 11 16 6 Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
    stillness: '<circle cx="16" cy="16" r="3.5" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="16" cy="16" r="7" fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.55"/><circle cx="16" cy="16" r="10.5" fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.28"/>',
    play: '<path d="M7 18 Q11 8 15 14 T22 14 Q25 13 25 11" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>'
  };
  var FILTERS = [
    '<filter id="rough" x="-10%" y="-60%" width="120%" height="220%"><feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="4" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="2.4" xChannelSelector="R" yChannelSelector="G"/></filter>',
    '<filter id="brush-edge" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.42" numOctaves="2" seed="21" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="1.6" xChannelSelector="R" yChannelSelector="G"/></filter>',
    '<filter id="soft-1" color-interpolation-filters="sRGB" x="-10%" y="-60%" width="120%" height="220%"><feGaussianBlur stdDeviation="2.6"/></filter>',
    '<filter id="soft-2" color-interpolation-filters="sRGB" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation="0.9"/></filter>',
    '<filter id="wash-blur" color-interpolation-filters="sRGB" x="-5%" y="-200%" width="110%" height="500%"><feGaussianBlur stdDeviation="9"/></filter>',
    '<filter id="sealtex" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="3" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -5 0 0 0 4.1" result="speck"/><feComposite in="SourceGraphic" in2="speck" operator="in" result="sp"/><feTurbulence type="fractalNoise" baseFrequency="0.07" numOctaves="2" seed="11" result="w"/><feDisplacementMap in="sp" in2="w" scale="1.2" xChannelSelector="R" yChannelSelector="G"/></filter>'
  ];
  var HERO_LAYERS = [
    { id: 'far', base: .5, amp: .5, ampWide: 40, bumps: 3, lift: .75, alpha: .16, blur: 'soft-1', wash: 30, edge: .3, edgeW: 1, folds: 1, foldGap: .08, lamp: .8, depth: .12, mist: .56, mistDur: 74 },
    { id: 'mid', base: .68, amp: .36, ampWide: 20, bumps: 4, lift: .6, alpha: .26, blur: 'soft-2', wash: 24, edge: .55, edgeW: 1.2, folds: 2, foldGap: .07, depth: .3, mist: .76, mistDur: 52 },
    { id: 'near', base: .86, amp: .22, bumps: 5, lift: .4, alpha: .4, wash: 20, edge: .8, edgeW: 1.5, folds: 1, foldGap: .06, trees: 26, depth: .55 }
  ];

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function smoothstep(t) { return t * t * (3 - 2 * t); }
  function seeded(text) {
    var h = 1779033703 ^ text.length;
    for (var i = 0; i < text.length; i++) { h = Math.imul(h ^ text.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    var a = h >>> 0;
    return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function escapeHtml(text) {
    return String(text == null ? '' : text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function guideColor(guide, theme) {
    return theme !== 'light' && NIGHT_GUIDE_COLORS[guide] ? NIGHT_GUIDE_COLORS[guide] : Seal.guideColor(guide);
  }
  function whisperCategory(url) {
    var m = String(url || '').match(/whisper-([a-z]+)-\d+\.[a-z0-9]+$/i), cat = m ? m[1].toLowerCase() : null;
    return cat && WHISPER_GLYPHS[cat] ? cat : null;
  }

  function ridgePoints(width, baseY, amp, seedText, bumps, roughness, lift) {
    var random = seeded(seedText), n = 129, md = new Array(n).fill(0);
    md[0] = random(); md[n - 1] = random();
    var step = n - 1, scale = 1;
    while (step > 1) { var half = step / 2; for (var i = half; i < n; i += step) md[i] = (md[i - half] + md[i + half]) / 2 + (random() - .5) * scale; step = half; scale *= roughness; }
    var peaks = [];
    for (var k = 0; k < bumps; k++) peaks.push({ x: ((k + .2 + random() * .6) / bumps) * width, h: .4 + random() * .6, wl: width / bumps * (.3 + random() * .4), wr: width / bumps * (.3 + random() * .4) });
    var points = [];
    for (var j = 0; j < n; j++) {
      var x = -40 + (j / (n - 1)) * (width + 80), sum = Math.exp(.7);
      peaks.forEach(function (p) { var d = (x - p.x) / (x < p.x ? p.wl : p.wr); sum += Math.exp(7 * p.h / (1 + d * d * 1.6)); });
      var env = Math.log(sum) / 7, u = clamp((x / width - .3) / .7, 0, 1), reach = lift ? 1 - lift + lift * 1.9 * smoothstep(u) : 1;
      points.push({ x: x, y: baseY - amp * reach * (env * .8 + (md[j] - .5) * .46) });
    }
    return points;
  }
  function pathFrom(points) {
    var d = 'M' + points[0].x.toFixed(1) + ' ' + points[0].y.toFixed(1);
    for (var i = 1; i < points.length - 1; i++) { var mx = (points[i].x + points[i + 1].x) / 2, my = (points[i].y + points[i + 1].y) / 2; d += 'Q' + points[i].x.toFixed(1) + ' ' + points[i].y.toFixed(1) + ' ' + mx.toFixed(1) + ' ' + my.toFixed(1); }
    return d;
  }
  function rangeSvg(id, width, height, points, o) {
    var ridge = pathFrom(points), top = Math.min.apply(null, points.map(function (p) { return p.y; }));
    var shape = ridge + 'L' + (width + 40) + ' ' + height + 'L-40 ' + height + 'Z', a = o.alpha, random = seeded(id + '-tex'), folds = '', texture = '';
    for (var f = 0; f < (o.folds || 0); f++) {
      var fr = pathFrom(ridgePoints(width, o.base + (f + 1) * o.foldGap, o.amp * (.55 - f * .12), id + '-fold-' + f, o.bumps + 2, .62, o.lift));
      folds += '<path d="' + fr + '" fill="none" style="stroke:rgba(var(--mtn-rgb),calc(' + (a * .7).toFixed(3) + ' * var(--mtn-k)))" stroke-width="' + o.wash * .8 + '" filter="url(#wash-blur)"/>';
      folds += '<path d="' + fr + '" fill="none" style="stroke:rgba(var(--mtn-rgb),calc(' + (a * .55).toFixed(3) + ' * var(--mtn-k)))" stroke-width="' + (o.edgeW * .8).toFixed(2) + '" stroke-dasharray="' + (60 + random() * 90).toFixed(0) + ' ' + (20 + random() * 60).toFixed(0) + ' ' + (30 + random() * 120).toFixed(0) + ' ' + (30 + random() * 40).toFixed(0) + '" filter="url(#rough)"/>';
    }
    if (o.trees) {
      for (var t = 0; t < o.trees; t++) {
        var p = points[Math.floor(4 + random() * (points.length - 8))], cluster = 2 + Math.floor(random() * 4);
        for (var c = 0; c < cluster; c++) {
          var s = 3.2 + random() * 4.2, x = p.x + (c - cluster / 2) * s * .7 + (random() - .5) * 2, y = p.y + 2 + random() * 5 + Math.abs(c - cluster / 2) * 1.6;
          texture += '<path d="M' + x.toFixed(1) + ' ' + (y - s * 2.2).toFixed(1) + 'L' + (x - s * .42).toFixed(1) + ' ' + y.toFixed(1) + 'L' + (x + s * .42).toFixed(1) + ' ' + y.toFixed(1) + 'Z" style="fill:rgba(var(--mtn-rgb),calc(' + (a * (.9 + random() * .5)).toFixed(3) + ' * var(--mtn-k)))"/>';
        }
      }
    }
    if (o.lamp) {
      var lp = points[Math.floor(points.length * o.lamp)];
      texture += '<circle cx="' + lp.x.toFixed(1) + '" cy="' + (lp.y + 3).toFixed(1) + '" r="7" style="fill:rgba(var(--lantern-rgb),.35)" filter="url(#soft-1)"/><rect x="' + (lp.x - 1.1).toFixed(1) + '" y="' + (lp.y + 1.8).toFixed(1) + '" width="2.2" height="2.4" style="fill:rgb(var(--lantern-rgb))"/>';
    }
    return '<svg width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + ' ' + height + '"><defs><linearGradient id="g-' + id + '" gradientUnits="userSpaceOnUse" x1="0" y1="' + top + '" x2="0" y2="' + height + '">' +
      '<stop offset="0" style="stop-color:rgb(var(--mtn-rgb));stop-opacity:calc(' + a.toFixed(3) + ' * var(--mtn-k))"/><stop offset=".45" style="stop-color:rgb(var(--mtn-rgb));stop-opacity:calc(' + (a * .45).toFixed(3) + ' * var(--mtn-k))"/><stop offset="1" style="stop-color:rgb(var(--mtn-rgb));stop-opacity:0"/></linearGradient>' +
      '<clipPath id="c-' + id + '"><path d="' + shape + '"/></clipPath></defs>' +
      '<path d="' + shape + '" fill="url(#g-' + id + ')"' + (o.blur ? ' filter="url(#' + o.blur + ')"' : '') + '/>' +
      '<g clip-path="url(#c-' + id + ')"><path d="' + ridge + '" fill="none" style="stroke:rgba(var(--mtn-rgb),calc(' + (a * .9).toFixed(3) + ' * var(--mtn-k)))" stroke-width="' + o.wash + '" filter="url(#wash-blur)"/>' + folds + '</g>' +
      '<path d="' + ridge + '" fill="none" style="stroke:rgba(var(--mtn-rgb),calc(' + (a * o.edge).toFixed(3) + ' * var(--mtn-k)))" stroke-width="' + o.edgeW + '" stroke-linecap="round" filter="url(#rough)"/>' + texture + '</svg>';
  }

  function rangesHtml(seed, width, height, layers) {
    var wide = width > 760, html = '', ridges = {};
    layers.forEach(function (L) {
      var o = { base: height * L.base, amp: height * L.amp + (wide ? L.ampWide || 0 : 0), bumps: wide ? L.bumps : Math.max(2, L.bumps - 2), lift: wide ? L.lift : 0,
        alpha: L.alpha, blur: L.blur, wash: L.wash, edge: L.edge, edgeW: L.edgeW, folds: L.folds, foldGap: height * L.foldGap,
        trees: wide ? L.trees : Math.round((L.trees || 0) / 2.5), lamp: L.lamp };
      var pts = ridgePoints(width, o.base, o.amp, seed + '-' + L.id, o.bumps, .66, o.lift);
      ridges[L.id] = pts;
      html += '<div class="range" data-depth="' + (L.depth || 0) + '">' + rangeSvg(seed + '-' + L.id, width, height, pts, o) +
        (L.mist ? '<div class="mist-band" style="top:' + (L.mist * 100) + '%;--dur:' + (L.mistDur || 60) + 's"></div>' : '') + '</div>';
    });
    return { html: html, ridges: ridges };
  }

  function catmull(pts, seg) {
    var out = [];
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      for (var j = 0; j < seg; j++) {
        var t = j / seg, t2 = t * t, t3 = t2 * t;
        out.push({ x: .5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3), y: .5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3) });
      }
    }
    out.push(pts[pts.length - 1]);
    return out;
  }
  function ribbon(pts, widthAt) {
    var L = [], R = [];
    for (var i = 0; i < pts.length; i++) {
      var a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len, w = widthAt(i / (pts.length - 1), i) / 2;
      L.push((pts[i].x + nx * w).toFixed(1) + ' ' + (pts[i].y + ny * w).toFixed(1));
      R.push((pts[i].x - nx * w).toFixed(1) + ' ' + (pts[i].y - ny * w).toFixed(1));
    }
    return 'M' + L.join('L') + 'L' + R.reverse().join('L') + 'Z';
  }
  function pressure(seed) { var r = seeded(seed), ph = r() * 9, ph2 = r() * 9; return function (u) { return .82 + .18 * Math.sin(u * 23 + ph) * Math.sin(u * 7 + ph2); }; }
  function moonPath(f, cx, cy, r) {
    var rx = (Math.abs(Math.cos(2 * Math.PI * f)) * r).toFixed(2), top = cx + ' ' + (cy - r), bottom = cx + ' ' + (cy + r);
    if (f < .5) return 'M' + top + 'A' + r + ' ' + r + ' 0 0 1 ' + bottom + 'A' + rx + ' ' + r + ' 0 0 ' + (f < .25 ? 0 : 1) + ' ' + top + 'Z';
    return 'M' + top + 'A' + r + ' ' + r + ' 0 0 0 ' + bottom + 'A' + rx + ' ' + r + ' 0 0 ' + (f > .75 ? 1 : 0) + ' ' + top + 'Z';
  }
  function smoothClosed(points) {
    var d = 'M' + points[0].x.toFixed(2) + ' ' + points[0].y.toFixed(2);
    for (var i = 1; i < points.length - 1; i++) { var mx = (points[i].x + points[i + 1].x) / 2, my = (points[i].y + points[i + 1].y) / 2; d += 'Q' + points[i].x.toFixed(2) + ' ' + points[i].y.toFixed(2) + ' ' + mx.toFixed(2) + ' ' + my.toFixed(2); }
    return d + 'Z';
  }
  function pilgrimSvg() {
    var robe = 'M21 33 C 18 46, 15 64, 13 86 C 20 89, 34 89, 41 86 C 39 70, 37 50, 34 33 Z';
    return '<svg viewBox="0 0 60 96"><path d="M17 89.5 l-3 4 M34 89.5 l3 4" style="stroke:var(--ink)" stroke-width="1.6" stroke-linecap="round"/><g class="p-all">' +
      '<g class="p-staff"><path d="M13 38 C 11 56, 9 76, 7 95" fill="none" style="stroke:var(--ink)" stroke-width="1.7" stroke-linecap="round"/></g>' +
      '<g class="p-body"><path d="' + robe + '" style="fill:rgba(var(--paper-rgb),.97)"/><path d="M21 33 C 18 46, 15 64, 13 86 C 16 87, 19 87.6, 22 87.8 C 21 70, 22 50, 24 34 Z" style="fill:rgba(var(--ink-rgb),.2)"/>' +
      '<path d="M21 33 C 18 46, 15 64, 13 86" fill="none" style="stroke:var(--ink)" stroke-width="2.6" stroke-linecap="round"/><path d="M34.5 36 C 36.5 52, 38.5 68, 41 86" fill="none" style="stroke:var(--ink)" stroke-width="1.1" stroke-linecap="round" opacity=".75"/>' +
      '<path d="M14 86 C 22 88.5, 33 88.5, 41 86" fill="none" style="stroke:var(--ink)" stroke-width="1.3" stroke-linecap="round" opacity=".85"/><path d="M21.5 34.5 C 25 41, 30 41.5, 34 35" fill="none" style="stroke:var(--ink)" stroke-width="1.8" stroke-linecap="round"/>' +
      '<path d="M27 41 C 27.5 47, 28 52, 27.4 57" fill="none" style="stroke:rgba(var(--ink-rgb),.7)" stroke-width="1.4" stroke-linecap="round"/></g>' +
      '<g class="p-arm"><path d="M33 34 C 37 44, 39 52, 42 60" fill="none" style="stroke:var(--ink)" stroke-width="2.4" stroke-linecap="round"/><path d="M42.5 60 L 44.3 65" style="stroke:var(--ink)" stroke-width=".8"/>' +
      '<ellipse cx="44.5" cy="71.5" rx="4.6" ry="5.8" style="fill:rgb(var(--lantern-rgb))" opacity=".95"/><ellipse cx="44.5" cy="72.4" rx="2" ry="2.8" style="fill:#FFF3D6" opacity=".55"/>' +
      '<rect x="41.4" y="64.6" width="6.2" height="1.8" rx=".6" style="fill:var(--ink)"/><rect x="41.4" y="76.6" width="6.2" height="1.6" rx=".6" style="fill:var(--ink)"/></g>' +
      '<g class="p-hat"><path d="M2 30 C 12 21, 24 13, 30 11 C 37 13, 48 21, 57 28 C 44 31.5, 16 32.5, 2 30 Z" style="fill:var(--ink)"/><path d="M8 31 C 22 33, 40 32.6, 52 29.6" fill="none" style="stroke:rgba(var(--paper-rgb),.35)" stroke-width=".7"/></g></g></svg>';
  }
  function particlesHtml(season, seed) {
    var r = seeded(seed), out = '';
    var i;
    if (season === 'autumn') {
      var cs = ['#B8653F', '#C98A3E', '#9E5A3A', '#D1A05A'];
      for (i = 0; i < 9; i++) out += '<span class="leaf" style="left:' + (r() * 100).toFixed(1) + '%;--c:' + cs[i % 4] + ';--d:' + (9 + r() * 7).toFixed(1) + 's;--delay:' + (-r() * 14).toFixed(1) + 's;--sway:' + (40 + r() * 70).toFixed(0) + '"></span>';
    } else if (season === 'spring') {
      for (i = 0; i < 11; i++) out += '<span class="petal" style="left:' + (r() * 100).toFixed(1) + '%;--d:' + (11 + r() * 8).toFixed(1) + 's;--delay:' + (-r() * 18).toFixed(1) + 's;--sway:' + (50 + r() * 80).toFixed(0) + '"></span>';
    } else if (season === 'winter') {
      for (i = 0; i < 18; i++) out += '<span class="flake" style="left:' + (r() * 100).toFixed(1) + '%;--s:' + (3 + r() * r() * 6).toFixed(1) + 'px;--d:' + (10 + r() * 9).toFixed(1) + 's;--delay:' + (-r() * 19).toFixed(1) + 's;--sway:' + (20 + r() * 50).toFixed(0) + '"></span>';
    } else {
      for (i = 0; i < 12; i++) out += '<span class="firefly" style="left:' + (r() * 100).toFixed(1) + '%;top:' + (35 + r() * 55).toFixed(1) + '%;--d:' + (6 + r() * 6).toFixed(1) + 's;--delay:' + (-r() * 10).toFixed(1) + 's;--sway:' + (-40 + r() * 80).toFixed(0) + '"></span>';
    }
    return '<div class="particles">' + out + '</div>';
  }

  function moonSvg(id, phase) {
    return '<defs><radialGradient id="halo-' + id + '"><stop offset="0.18" style="stop-color:var(--moon-lit);stop-opacity:.7"/><stop offset="0.45" style="stop-color:var(--moon-lit);stop-opacity:.18"/><stop offset="1" style="stop-color:var(--moon-lit);stop-opacity:0"/></radialGradient></defs>' +
      '<circle cx="60" cy="60" r="60" fill="url(#halo-' + id + ')"/><circle cx="60" cy="60" r="21" style="fill:var(--moon-shade)"/><path d="' + moonPath(phase, 60, 60, 21) + '" style="fill:var(--moon-lit)"/><circle cx="60" cy="60" r="21" fill="none" style="stroke:rgba(var(--ink-rgb),.14)" stroke-width=".6"/>';
  }
  function moonGlyphSvg(phase) {
    return '<svg class="moon-glyph" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7.4" style="fill:rgba(var(--ink-rgb),.12)"/><path d="' + moonPath(phase, 9, 9, 7.4) + '" style="fill:var(--ink)"/><circle cx="9" cy="9" r="7.4" fill="none" style="stroke:rgba(var(--ink-rgb),.4)" stroke-width=".6"/></svg>';
  }
  function hankoSvg(seed) {
    var r = seeded(seed), inset = 2.2;
    var c = [{ x: inset + r() * .8, y: inset + r() * .8 }, { x: 40 - inset - r() * .8, y: inset + r() * .8 }, { x: 40 - inset - r() * .8, y: 40 - inset - r() * .8 }, { x: inset + r() * .8, y: 40 - inset - r() * .8 }];
    var pts = [];
    for (var s = 0; s < 4; s++) {
      var a = c[s], b = c[(s + 1) % 4];
      for (var i = 0; i < 9; i++) { var t = i / 9, w = (r() - .5) * .9; pts.push({ x: a.x + (b.x - a.x) * t - ((b.y - a.y) / 36) * w, y: a.y + (b.y - a.y) * t + ((b.x - a.x) / 36) * w }); }
    }
    pts.push(pts[0]);
    return '<svg viewBox="0 0 40 40" aria-hidden="true"><g filter="url(#sealtex)"><path class="body" d="' + smoothClosed(pts) + '"/>' +
      '<rect class="frame" x="5.4" y="5.4" width="29.2" height="29.2" rx="1.6" stroke-dasharray="' + (26 + r() * 30).toFixed(1) + ' 1.6 ' + (40 + r() * 20).toFixed(1) + ' 1.4"/>' +
      glyph.tingPath(10, 10, 20) + '</g></svg>';
  }
  function filtersSvg() {
    return '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>' + FILTERS.join('') + '</defs></svg>';
  }

  var api = { clamp: clamp, smoothstep: smoothstep, seeded: seeded, escapeHtml: escapeHtml, guideColor: guideColor, WHISPER_GLYPHS: WHISPER_GLYPHS,
    whisperCategory: whisperCategory, ridgePoints: ridgePoints, pathFrom: pathFrom, rangeSvg: rangeSvg, HERO_LAYERS: HERO_LAYERS, rangesHtml: rangesHtml,
    catmull: catmull, ribbon: ribbon, pressure: pressure, moonPath: moonPath, moonSvg: moonSvg, moonGlyphSvg: moonGlyphSvg, smoothClosed: smoothClosed,
    hankoSvg: hankoSvg, pilgrimSvg: pilgrimSvg, particlesHtml: particlesHtml, filtersSvg: filtersSvg };
  if (isNode) module.exports = api;
  else (root.Pilgrim = root.Pilgrim || {}).ink = api;
})(this);
