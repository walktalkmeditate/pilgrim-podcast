(function (root) {
  'use strict';
  var P = root.Pilgrim, doc = root.document, esc = P.ink.escapeHtml;
  var CHIME = 'https://cdn.pilgrimapp.org/audio/bell/echo-chime.aac';
  var wired = false, gift = null;
  // Walking on is cancelled by closing the room; the ending's own reveals are cancelled only by a new walk,
  // so an ending that happened while docked is complete when the room reopens.
  var timers = { walk: [], ending: [] };

  function $(id) { return doc.getElementById(id); }
  function later(kind, fn, ms) { timers[kind].push(setTimeout(fn, ms)); }
  function cancel(kind) { timers[kind].forEach(clearTimeout); timers[kind] = []; }
  function silenceGift() { if (gift) { gift.pause(); gift = null; } }
  function gap(newer, older) { return P.captions.capitalize(P.captions.gapCaption(newer.date, older.date)); }
  function reset(ctx) {
    $('ending').className = 'ending';
    ctx.el.classList.remove('ending-on');
    $('whisper-leaf').className = 'whisper-leaf';
    $('whisper-leaf').innerHTML = '';
    $('whisper-line').className = 'whisper-line';
    $('whisper-line').innerHTML = '';
    $('keep').className = 'keep';
    $('keep').innerHTML = '';
  }
  function showKeepWalking(ctx) {
    var ep = ctx.ep, newer = ctx.newer(), keep = $('keep');
    keep.innerHTML = newer
      ? '<p class="keep-gap">' + esc(gap(newer, ep)) + '…</p><p class="keep-next">Episode ' + newer.number + ' · <em>' + esc(newer.title) + '</em></p>' +
        '<div class="keep-actions"><button type="button" class="primary" data-keep="go">keep walking</button><button type="button" data-keep="rest">rest here</button></div>'
      : '<p class="keep-gap">This is the newest walk.</p><p class="keep-next">The next one has not been walked yet.</p>' +
        '<div class="keep-actions"><button type="button" class="primary" data-keep="rest">back to the path</button></div>';
    $('whisper-line').classList.add('gone');
    keep.classList.add('show');
    keep.querySelector('button').focus({ preventScroll: true });
  }
  function showEnding(ctx) {
    var ep = ctx.ep, cat = P.ink.whisperCategory(ep.whisper);
    reset(ctx);
    ctx.el.classList.add('ending-on');
    $('ending').classList.add('on');
    if (!cat) { showKeepWalking(ctx); return; }
    $('ending').style.setProperty('--wc', 'var(--whisper-' + cat + ')');
    $('whisper-leaf').innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true">' + P.ink.WHISPER_GLYPHS[cat] + '</svg>';
    $('whisper-leaf').setAttribute('aria-label', 'Receive the whisper of ' + cat);
    $('whisper-line').innerHTML = '<span style="color:var(--whisper-' + cat + ')">A whisper of ' + esc(cat) + '</span>, left for you at the end of the path.<em>tap to receive</em>';
    later('ending', function () {
      $('whisper-line').classList.add('show');
      if (ctx.open) $('whisper-leaf').focus({ preventScroll: true });
    }, ctx.reduce ? 0 : 4200);
  }
  function receive(ctx) {
    var leaf = $('whisper-leaf'), ep = ctx.ep, cat = P.ink.whisperCategory(ep.whisper), done = false;
    if (!cat || leaf.classList.contains('received')) return;
    leaf.classList.add('received');
    $('whisper-line').innerHTML = '<span style="color:var(--whisper-' + cat + ')">Received.</span><em>carry it with you</em>';
    var whisper = new root.Audio(ep.whisper), fallback = setTimeout(next, 14000);
    gift = whisper;
    function next() {
      if (done || gift !== whisper) return;
      done = true;
      gift = null;
      clearTimeout(fallback);
      var chime = new root.Audio(CHIME);
      chime.volume = .38;
      chime.play().catch(function () {});
      later('ending', function () { if (ctx.ending && ctx.ep === ep) showKeepWalking(ctx); }, 1600);
    }
    whisper.addEventListener('ended', function () { P.resume.setFlag('whisper-received-' + ep.number); next(); });
    whisper.addEventListener('error', next);
    // The fixed fallback covers a whisper that never starts; once one plays, wait out its own length
    // so the chime never sounds over a long whisper.
    whisper.addEventListener('playing', function () {
      clearTimeout(fallback);
      var left = isFinite(whisper.duration) ? (whisper.duration - whisper.currentTime) / (whisper.playbackRate || 1) : 10;
      fallback = setTimeout(next, (left + 4) * 1000);
    });
    whisper.play().then(function () { ctx.track('whisper_played', { number: ep.number, title: ep.title, category: cat }); }, next);
  }
  function walkOn(ctx, newer) {
    var drift = $('sky-drift');
    reset(ctx);
    drift.textContent = gap(newer, ctx.ep) + '…';
    if (ctx.reduce) { ctx.openWalk(newer.number); return; }
    drift.classList.remove('go');
    void drift.offsetWidth;
    drift.classList.add('go');
    ctx.leaving = root.performance.now();
    P.loop.wake(3.6);
    later('walk', function () { ctx.el.classList.add('changing'); }, 2600);
    later('walk', function () { ctx.el.classList.remove('changing'); ctx.openWalk(newer.number); }, 3500);
  }
  function wire(ctx) {
    if (wired) return;
    wired = true;
    $('whisper-leaf').addEventListener('click', function () { receive(ctx); });
    $('keep').addEventListener('click', function (e) {
      var b = e.target.closest('[data-keep]');
      if (!b) return;
      if (b.dataset.keep === 'go' && ctx.newer()) walkOn(ctx, ctx.newer());
      else { reset(ctx); ctx.closeRoom(); }
    });
  }

  P.room.register({
    name: 'ending',
    episode: function (ctx) {
      wire(ctx);
      cancel('walk');
      cancel('ending');
      silenceGift();
      reset(ctx);
      ctx.el.classList.remove('changing');
    },
    ended: function (ctx) { wire(ctx); showEnding(ctx); },
    show: function (ctx) {
      if (!ctx.ending) return;
      var leaf = $('whisper-leaf'), target = $('keep').querySelector('button') || (leaf.firstChild && !leaf.classList.contains('received') ? leaf : null);
      if (target) target.focus({ preventScroll: true });
    },
    close: function (ctx) {
      cancel('walk');
      silenceGift();
      if (ctx.leaving == null) return;
      ctx.leaving = null;
      ctx.el.classList.remove('changing');
      $('sky-drift').classList.remove('go');
    }
  });
})(this);
