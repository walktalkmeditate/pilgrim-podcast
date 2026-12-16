// js/scroll-sound.js
(function (root) {
  'use strict';
  var P = root.Pilgrim, doc = root.document;
  var SOUNDS = {
    spring: 'https://cdn.pilgrimapp.org/audio/scroll/spring.aac',
    summer: 'https://cdn.pilgrimapp.org/audio/scroll/summer.aac',
    autumn: 'https://cdn.pilgrimapp.org/audio/scroll/autumn.aac',
    winter: 'https://cdn.pilgrimapp.org/audio/scroll/winter.aac'
  };
  var MAX_VOLUME = .08;
  var ctx = null, gain = null, source = null, enabled = false, velocity = 0, lastY = 0;

  function play(buffer) {
    if (source) { try { source.stop(); } catch (e) {} source.disconnect(); }
    source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(gain);
    source.start();
  }
  function load(season) {
    root.fetch(SOUNDS[season]).then(function (res) {
      if (!res.ok) throw new Error('scroll sound ' + season + ' returned ' + res.status);
      return res.arrayBuffer();
    }).then(function (data) {
      return new Promise(function (resolve, reject) { ctx.decodeAudioData(data, resolve, reject); });
    }).then(play).catch(function (err) {
      if (root.console) root.console.warn('Scroll sound unavailable', err);
    });
  }
  function onScroll() {
    var y = root.scrollY;
    velocity = Math.min(velocity + Math.abs(y - lastY) * 0.0008, MAX_VOLUME);
    lastY = y;
  }
  function addMute() {
    var mute = doc.createElement('button');
    mute.type = 'button';
    mute.className = 'scroll-sound-mute';
    function render() {
      mute.textContent = enabled ? 'sound on' : 'sound off';
      mute.setAttribute('aria-label', enabled ? 'Mute scroll sound' : 'Unmute scroll sound');
    }
    mute.addEventListener('click', function () {
      enabled = !enabled;
      if (!enabled) gain.gain.value = 0;
      P.resume.write('scroll-sound', enabled ? 'on' : 'off');
      render();
    });
    render();
    doc.body.appendChild(mute);
  }
  function enable(season) {
    if (ctx) return;
    ctx = new (root.AudioContext || root.webkitAudioContext)();
    gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(ctx.destination);
    enabled = true;
    Promise.resolve(ctx.resume()).then(function () { load(season); });
    addMute();
    lastY = root.scrollY;
    root.addEventListener('scroll', onScroll, { passive: true });
    setInterval(function () {
      velocity *= 0.75;
      if (enabled) gain.gain.value = Math.min(velocity, MAX_VOLUME);
    }, 50);
  }
  function init() {
    var invite = doc.getElementById('scroll-sound-invite');
    if (!invite || root.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var season = P.astro.seasonOf(new Date());
    if (P.resume.read('scroll-sound') === 'on') {
      var startOnGesture = function () {
        doc.removeEventListener('click', startOnGesture);
        doc.removeEventListener('touchstart', startOnGesture);
        enable(season);
      };
      doc.addEventListener('click', startOnGesture);
      doc.addEventListener('touchstart', startOnGesture);
      return;
    }
    invite.classList.remove('hidden');
    invite.addEventListener('click', function () {
      enable(season);
      invite.classList.add('hidden');
      P.resume.write('scroll-sound', 'on');
    });
  }

  P.scrollSound = { init: init };
})(this);
