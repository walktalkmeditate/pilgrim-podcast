(function (root) {
  'use strict';
  var P = root.Pilgrim, doc = root.document, ink = P.ink, esc = ink.escapeHtml;
  var key = null;

  function voice(ctx, spk) {
    if (spk === 'A') return 'var(--voice-a)';
    if (spk === 'B') return 'var(--voice-b)';
    var theme = P.theme.current();
    return theme === 'light' ? 'var(--voice-solo)' : ink.guideColor(ctx.ep.guide, theme);
  }
  function guideHtml(ctx, text) {
    return '<p class="speaker" style="color:' + voice(ctx, '') + '">' + esc(P.captions.guideName(ctx.ep.guide)) + ', your guide</p><p class="words-intro">' + esc(text) + '</p>';
  }
  function lineHtml(ctx, li) {
    var tl = ctx.tl, line = tl.lines[li], prev = tl.lines[li - 1], spk = tl.words[line[0]].spk;
    var prevText = prev && tl.words[prev[0]].spk === spk ? prev.map(function (k) { return esc(tl.words[k].w); }).join(' ') : '';
    return '<p class="words-prev">' + prevText + '</p>' +
      '<p class="speaker" style="color:' + voice(ctx, spk) + '">' + (spk ? 'Pilgrim ' + spk : '&nbsp;') + '</p>' +
      '<p class="words-now" style="--voice:' + voice(ctx, spk) + '">' +
      line.map(function (k) { return '<span class="w" data-k="' + k + '">' + esc(tl.words[k].w) + '</span>'; }).join(' ') + '</p>';
  }
  // A summary longer than the room has lines for scrolls through as the guide reads it in the welcome.
  function scrollIntro(box, ctx) {
    var intro = box.querySelector('.words-intro'), spare = intro.scrollHeight - intro.clientHeight;
    intro.classList.toggle('scrolls', spare > 1);
    if (spare > 1) intro.scrollTop = spare * Math.min(1, ctx.t / Math.max(1, ctx.tl.offset));
  }
  function render(ctx) {
    var box = doc.getElementById('room-words'), tl = ctx.tl, sp = ctx.sp, next;
    if (ctx.segment === 'guide-intro') next = 'intro';
    else if (ctx.segment === 'guide-outro') next = 'outro';
    else if (!tl || sp.beyond || sp.idx < 0) next = 'status:' + P.speech.statusText(ctx.ep, tl, ctx.t);
    else next = 'line:' + tl.lineOf[sp.idx];
    if (next !== key) {
      key = next;
      if (next === 'intro') box.innerHTML = guideHtml(ctx, ctx.ep.summary || '');
      else if (next === 'outro') box.innerHTML = guideHtml(ctx, 'The walk is complete.');
      else if (next.indexOf('status:') === 0) box.innerHTML = '<p class="words-status">' + esc(next.slice(7)) + '</p>';
      else box.innerHTML = lineHtml(ctx, tl.lineOf[sp.idx]);
    }
    if (next === 'intro') { scrollIntro(box, ctx); return; }
    if (next.indexOf('line:') !== 0) return;
    Array.prototype.forEach.call(box.querySelectorAll('.w'), function (span) {
      var k = +span.dataset.k, cls = 'w' + (k < sp.idx || (k === sp.idx && !sp.speaking) ? ' past' : k === sp.idx ? ' now' : '');
      if (span.className !== cls) span.className = cls;
    });
  }

  P.room.register({
    name: 'words',
    episode: function () { key = null; },
    transcript: function () { key = null; },
    theme: function () { key = null; },
    tick: function (ctx) {
      if (ctx.open && !ctx.ending) render(ctx);
      return false;
    }
  });
})(this);
