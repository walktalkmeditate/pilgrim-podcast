(function (root) {
  'use strict';
  var P = root.Pilgrim, doc = root.document;
  var corona = { canvas: null, lastSpeaker: '', ripples: [], spin: 0 };

  function hexA(color, a) {
    if (color.charAt(0) !== '#') return color;
    var n = parseInt(color.slice(1), 16);
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a.toFixed(3) + ')';
  }
  function voiceColor(ctx, spk) {
    if (spk === 'A') return P.sky.cssVar('--voice-a');
    if (spk === 'B') return P.sky.cssVar('--voice-b');
    var theme = P.theme.current();
    return theme === 'light' ? P.sky.cssVar('--voice-solo') : P.ink.guideColor(ctx.ep.guide, theme);
  }
  function size() {
    corona.canvas = doc.getElementById('corona');
    P.sky.sizeCanvas(corona.canvas);
  }
  function draw(ctx, time) {
    var c2d = corona.canvas.getContext('2d'), w = corona.canvas.clientWidth, h = corona.canvas.clientHeight, cx = w / 2, cy = h / 2;
    var base = doc.getElementById('room-seal').clientWidth / 2 + 8, col = voiceColor(ctx, ctx.speaker), amp = ctx.amp;
    c2d.clearRect(0, 0, w, h);
    var glow = c2d.createRadialGradient(cx, cy, base * .6, cx, cy, base + 110);
    glow.addColorStop(0, hexA(col, 0)); glow.addColorStop(.4, hexA(col, .16 * amp)); glow.addColorStop(1, hexA(col, 0));
    c2d.fillStyle = glow; c2d.beginPath(); c2d.arc(cx, cy, base + 110, 0, 6.283); c2d.fill();
    c2d.lineCap = 'round';
    c2d.lineWidth = 1.6;
    for (var i = 0; i < 96; i++) {
      var a = i / 96 * 6.283 + corona.spin * .0174, n = .5 + .5 * Math.sin(i * 1.7 + time * 3.1) * Math.cos(i * .53 - time * 1.3), len = 3 + amp * 52 * (.3 + .7 * n);
      c2d.strokeStyle = hexA(col, .25 + .5 * amp * n);
      c2d.beginPath(); c2d.moveTo(cx + Math.cos(a) * base, cy + Math.sin(a) * base); c2d.lineTo(cx + Math.cos(a) * (base + len), cy + Math.sin(a) * (base + len)); c2d.stroke();
    }
    corona.ripples = corona.ripples.filter(function (r) { return time - r.t < 1.6; });
    corona.ripples.forEach(function (r) {
      var k = (time - r.t) / 1.6;
      c2d.strokeStyle = hexA(r.color, .55 * (1 - k)); c2d.lineWidth = 2 * (1 - k) + .4;
      c2d.beginPath(); c2d.arc(cx, cy, base + k * 150, 0, 6.283); c2d.stroke();
    });
  }

  P.room.register({
    name: 'corona',
    show: size,
    layout: size,
    episode: function () { corona.lastSpeaker = ''; corona.ripples = []; },
    tick: function (ctx, dt, time) {
      if (!ctx.open || !corona.canvas) return false;
      if (ctx.speaker !== corona.lastSpeaker) {
        if (corona.lastSpeaker && ctx.speaker && ctx.playing && !ctx.reduce) corona.ripples.push({ t: time, color: voiceColor(ctx, ctx.speaker) });
        corona.lastSpeaker = ctx.speaker;
      }
      if (!ctx.reduce) {
        corona.spin += dt * (ctx.playing ? 5 + ctx.ampSlow * 14 : .6);
        doc.getElementById('room-seal').style.transform = 'rotate(' + corona.spin.toFixed(2) + 'deg)';
      }
      draw(ctx, ctx.reduce ? 0 : time);
      return false;
    }
  });
})(this);
