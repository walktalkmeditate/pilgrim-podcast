(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var P = isNode ? null : root.Pilgrim, doc = isNode ? null : root.document;
  var VOICE_LIFETIME = 24.5;
  var order = [], index = 0, nextIn = 2;

  function nextVoiceDelay(random) { return VOICE_LIFETIME + 1.5 + random() * 8; }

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
    setTimeout(function () { line.remove(); }, VOICE_LIFETIME * 1000);
  }

  var feature = {
    name: 'voices',
    arrived: function (ctx) { order = shuffled(ctx.voices); index = 0; nextIn = 2; },
    tick: function (ctx, dt) {
      if (ctx.reduce || !ctx.arrived || !order.length || !ctx.visible()) return false;
      nextIn -= dt;
      if (nextIn <= 0) { spawn(ctx); nextIn = nextVoiceDelay(Math.random); }
      return false;
    }
  };

  var api = { VOICE_LIFETIME: VOICE_LIFETIME, nextVoiceDelay: nextVoiceDelay };
  if (isNode) module.exports = api;
  else P.hero.register(feature);
})(this);
