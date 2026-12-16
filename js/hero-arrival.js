// js/hero-arrival.js
(function (root) {
  'use strict';
  var P = root.Pilgrim, doc = root.document, sky = P.sky;
  var corona = { hover: false, amp: 0, canvas: null, wired: false };

  function withAlpha(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a.toFixed(3) + ')';
  }
  function drawCorona(dt, time) {
    var c2d = corona.canvas.getContext('2d'), target = corona.hover ? .55 + .4 * Math.abs(Math.sin(time * 7.3) * Math.sin(time * 2.1)) : 0;
    corona.amp += (target - corona.amp) * Math.min(1, dt * 8);
    c2d.clearRect(0, 0, 150, 150);
    if (corona.amp < .01) return corona.hover;
    var color = sky.cssVar('--vermilion');
    c2d.lineCap = 'round';
    c2d.lineWidth = 1.3;
    for (var i = 0; i < 48; i++) {
      var a = i / 48 * 6.283 + time * .3, n = .5 + .5 * Math.sin(i * 1.9 + time * 4) * Math.cos(i * .7 - time * 1.7), len = 2 + corona.amp * 16 * (.3 + .7 * n);
      c2d.strokeStyle = withAlpha(color, .2 + .6 * corona.amp * n);
      c2d.beginPath();
      c2d.moveTo(75 + Math.cos(a) * 31, 75 + Math.sin(a) * 31);
      c2d.lineTo(75 + Math.cos(a) * (31 + len), 75 + Math.sin(a) * (31 + len));
      c2d.stroke();
    }
    return true;
  }

  P.hero.register({
    name: 'arrival',
    layout: function (ctx) {
      corona.canvas = doc.getElementById('cta-corona');
      sky.sizeCanvas(corona.canvas);
      if (corona.wired) return;
      corona.wired = true;
      var button = doc.getElementById('listen-cta');
      button.addEventListener('mouseenter', function () { corona.hover = !ctx.reduce; });
      button.addEventListener('mouseleave', function () { corona.hover = false; });
    },
    tick: function (ctx, dt, time) { return corona.canvas && ctx.visible() ? drawCorona(dt, time) : false; },
    arrival: function (ctx) {
      ctx.el.classList.remove('pre');
      doc.body.classList.remove('pre-arrival');
      if (!P.hero.shouldPlayArrival(root.location.hash, ctx.reduce)) { ctx.finishArrival(); return; }
      void ctx.el.offsetWidth;
      ctx.el.classList.add('arrive');
      doc.body.classList.add('arriving');
      setTimeout(function () {
        ctx.el.classList.remove('arrive');
        doc.body.classList.remove('arriving');
        ctx.finishArrival();
      }, 5200);
    }
  });
})(this);
