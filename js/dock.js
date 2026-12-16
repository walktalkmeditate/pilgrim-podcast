(function (root) {
  'use strict';
  var P = root.Pilgrim, doc = root.document;
  var PLAY_ICON = '<svg viewBox="0 0 10 12" aria-hidden="true"><path d="M0 0L10 6L0 12Z"/></svg>';
  var PAUSE_ICON = '<svg viewBox="0 0 10 12" aria-hidden="true"><path d="M0 0h3.4v12H0zM6.6 0H10v12H6.6z"/></svg>';

  // The dock follows the player's own events (a few a second) and turns its seal in CSS,
  // so browsing the road with a walk playing doesn't keep the frame loop running.
  function mount(opts) {
    var el = doc.getElementById('dock'), player = opts.player, visible = false, lastPlaying = null;
    function $(id) { return doc.getElementById(id); }
    function paintSeal() {
      var ep = player.episode();
      if (ep) $('dock-seal-inner').innerHTML = root.PilgrimSeal.generate(ep, 44, P.ink.guideColor(ep.guide, P.theme.current()));
    }
    function render() {
      var ep = player.episode();
      if (!visible || !ep) return;
      var t = player.time(), playing = player.playing();
      $('dock-ring').setAttribute('stroke-dasharray', (t / ep.duration * 1000).toFixed(1) + ' 1000');
      $('dock-time').textContent = P.captions.clock(t) + ' of ' + P.captions.clock(ep.duration) + (playing ? ' · walking' : ' · resting');
      if (playing === lastPlaying) return;
      lastPlaying = playing;
      el.classList.toggle('playing', playing);
      $('dock-toggle').innerHTML = playing ? PAUSE_ICON : PLAY_ICON;
      $('dock-toggle').setAttribute('aria-label', playing ? 'Pause' : 'Play');
    }
    function show() {
      var ep = player.episode();
      if (!ep) return;
      paintSeal();
      $('dock-title').textContent = ep.title;
      visible = true;
      lastPlaying = null;
      el.classList.add('show');
      el.removeAttribute('inert');
      el.setAttribute('aria-hidden', 'false');
      doc.body.classList.add('docked');
      render();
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
    $('dock-open').addEventListener('click', reopen);
    $('dock-open-2').addEventListener('click', reopen);
    $('dock-toggle').addEventListener('click', function () { player.toggle(); });
    doc.addEventListener('pilgrim:room', function (e) {
      if (!e.detail.open && player.playing()) show();
      else hide();
    });
    doc.addEventListener('pilgrim:theme', function () { if (visible) paintSeal(); });
    player.on(render);
    return { show: show, hide: hide };
  }

  (root.Pilgrim = root.Pilgrim || {}).dock = { mount: mount };
})(this);
