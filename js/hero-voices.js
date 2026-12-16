// js/hero-voices.js
(function (root) {
  'use strict';
  var P = root.Pilgrim, doc = root.document;
  var order = [], index = 0, nextIn = 2;

  function shuffled(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i];
      a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function spawn(ctx) {
    var v = order[index++ % order.length], W = ctx.el.clientWidth, H = ctx.el.clientHeight;
    var line = doc.createElement('p'), cite = doc.createElement('cite');
    line.className = 'voice';
    line.appendChild(doc.createTextNode(v.text));
    cite.textContent = 'Episode ' + v.ep;
    line.appendChild(cite);
    line.style.left = (W * (W < 760 ? .06 : .1 + Math.random() * .3)).toFixed(0) + 'px';
    line.style.top = (H * (.66 + Math.random() * .12)).toFixed(0) + 'px';
    doc.getElementById('hero-voices').appendChild(line);
    setTimeout(function () { line.remove(); }, 24500);
  }

  P.hero.register({
    name: 'voices',
    arrived: function (ctx) { order = shuffled(ctx.voices); index = 0; nextIn = 2; },
    tick: function (ctx, dt) {
      if (ctx.reduce || !ctx.arrived || !order.length || !ctx.visible()) return false;
      nextIn -= dt;
      if (nextIn <= 0) { spawn(ctx); nextIn = 15 + Math.random() * 10; }
      return false;
    }
  });
})(this);
