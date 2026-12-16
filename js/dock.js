(function (root) {
  'use strict';
  var P = root.Pilgrim, doc = root.document;
  var PLAY_ICON = '<svg viewBox="0 0 10 12" aria-hidden="true"><path d="M0 0L10 6L0 12Z"/></svg>';
  var PAUSE_ICON = '<svg viewBox="0 0 10 12" aria-hidden="true"><path d="M0 0h3.4v12H0zM6.6 0H10v12H6.6z"/></svg>';

  function mount(opts) {
    var el = doc.getElementById('dock'), player = opts.player, visible = false, spin = 0, lastPlaying = null;
    var reduce = root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function $(id) { return doc.getElementById(id); }
    function show() {
      var ep = player.episode();
      if (!ep) return;
      $('dock-seal-inner').innerHTML = root.PilgrimSeal.generate(ep, 44, P.ink.guideColor(ep.guide, P.theme.current()));
      $('dock-title').textContent = ep.title;
      visible = true;
      lastPlaying = null;
      el.classList.add('show');
      el.removeAttribute('inert');
      el.setAttribute('aria-hidden', 'false');
      doc.body.classList.add('docked');
      P.loop.wake(1);
    }
    function hide() {
      visible = false;
      el.classList.remove('show');
      el.setAttribute('inert', '');
      el.setAttribute('aria-hidden', 'true');
      doc.body.classList.remove('docked');
    }
    function reopen() {
      var ep = player.episode();
      if (ep) opts.onOpen(ep.number);
    }
    function tick(dt) {
      if (!visible) return false;
      var ep = player.episode(), t = player.time(), playing = player.playing();
      $('dock-ring').setAttribute('stroke-dasharray', (t / ep.duration * 1000).toFixed(1) + ' 1000');
      $('dock-time').textContent = P.captions.clock(t) + ' of ' + P.captions.clock(ep.duration) + (playing ? ' · walking' : ' · resting');
      if (playing !== lastPlaying) {
        lastPlaying = playing;
        $('dock-toggle').innerHTML = playing ? PAUSE_ICON : PLAY_ICON;
        $('dock-toggle').setAttribute('aria-label', playing ? 'Pause' : 'Play');
      }
      if (playing && !reduce) {
        spin += dt * 5;
        $('dock-seal-inner').style.transform = 'rotate(' + spin.toFixed(1) + 'deg)';
      }
      return playing;
    }
    $('dock-open').addEventListener('click', reopen);
    $('dock-open-2').addEventListener('click', reopen);
    $('dock-toggle').addEventListener('click', function () { player.toggle(); P.loop.wake(.5); });
    doc.addEventListener('pilgrim:room', function (e) {
      if (!e.detail.open && player.playing()) show();
      else hide();
    });
    player.on(function (e) { if (visible && (e.type === 'play' || e.type === 'pause')) P.loop.wake(.5); });
    P.loop.add(tick);
    return { show: show, hide: hide };
  }

  (root.Pilgrim = root.Pilgrim || {}).dock = { mount: mount };
})(this);
