(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var resume = isNode ? require('./resume.js') : root.Pilgrim.resume;
  var RATES = [1, 1.25, 1.5, 1.75, 2];
  var SAVE_EVERY = 5;
  var NEAR_END = 5;

  function createPlayer(audio, deps) {
    var track = deps.track, storage = deps.storage, listeners = [];
    var ep = null, started = false, failed = false, marks = {}, lastSaved = 0, pendingSeek = null, rateIndex = 0;

    function props() { return { number: ep.number, title: ep.title, guide: ep.guide }; }
    function emit(type) { listeners.forEach(function (fn) { fn({ type: type }); }); }
    function time() { return audio.currentTime || 0; }
    // A media error and the rejected play() of the same attempt are one failure.
    function fail() {
      if (failed) return;
      failed = true;
      track('episode_play_failed', props());
      emit('error');
    }
    function save() {
      if (!ep || time() < 1) return;
      resume.saveResume(ep.number, time(), storage);
      lastSaved = time();
    }

    audio.addEventListener('loadedmetadata', function () {
      if (pendingSeek == null) return;
      audio.currentTime = pendingSeek;
      pendingSeek = null;
    });
    audio.addEventListener('timeupdate', function () {
      if (!ep) return;
      var t = time(), pct = t / ep.duration * 100;
      [25, 50, 75].forEach(function (m) {
        if (marks[m] || pct < m) return;
        marks[m] = true;
        var p = props();
        p.percent = m;
        track('episode_progress', p);
      });
      if (!audio.paused && Math.abs(t - lastSaved) >= SAVE_EVERY) save();
      emit('time');
    });
    audio.addEventListener('pause', function () {
      if (!ep || audio.ended) return;
      if (started) track('episode_pause', props());
      save();
      emit('pause');
    });
    audio.addEventListener('ended', function () {
      if (!ep) return;
      track('episode_ended', props());
      resume.clearResume(ep.number, storage);
      started = false;
      marks = {};
      emit('ended');
    });
    audio.addEventListener('error', function () { if (ep) fail(); });

    var api = {
      on: function (fn) { listeners.push(fn); },
      episode: function () { return ep; },
      load: function (episode, at) {
        // The walk already here moves to its new time instead of reloading, so a hop is not a new play.
        if (ep && ep.number === episode.number && !failed) {
          if (at != null) api.seek(at >= 0 && at < ep.duration ? at : 0);
          return;
        }
        var saved = resume.readResume(episode.number, storage), start;
        if (at != null) start = at >= 0 && at < episode.duration ? at : 0;
        else start = saved && saved < episode.duration - NEAR_END ? saved : 0;
        ep = episode; started = false; failed = false; marks = {}; lastSaved = start;
        audio.src = episode.audioUrl || '';
        audio.playbackRate = RATES[rateIndex];
        pendingSeek = start > 0 ? start : null;
        audio.currentTime = start;
        emit('load');
      },
      play: function () {
        if (!ep) return Promise.resolve(false);
        if (started && !audio.paused && !failed) return Promise.resolve(true);
        var attempt = ep;
        failed = false;
        return Promise.resolve().then(function () { return audio.play(); }).then(function () {
          if (ep !== attempt) return false;
          track(started ? 'episode_resume' : 'episode_play', props());
          started = true;
          emit('play');
          return true;
        }, function (err) {
          // A pause or a new walk interrupts a pending play() with an AbortError; that is not a failure.
          if (ep === attempt && !(err && err.name === 'AbortError')) fail();
          return false;
        });
      },
      pause: function () { audio.pause(); },
      toggle: function () {
        if (failed) return api.retry();
        if (audio.paused) return api.play();
        audio.pause();
        return Promise.resolve(false);
      },
      seek: function (t) {
        if (!ep) return;
        var target = Math.max(0, Math.min(ep.duration - 0.5, t));
        if (pendingSeek != null) pendingSeek = target;
        audio.currentTime = target;
        emit('time');
      },
      skip: function (delta) { api.seek(time() + delta); },
      cycleRate: function () {
        rateIndex = (rateIndex + 1) % RATES.length;
        audio.playbackRate = RATES[rateIndex];
        return RATES[rateIndex];
      },
      rate: function () { return RATES[rateIndex]; },
      time: time,
      duration: function () { return ep ? ep.duration : 0; },
      playing: function () { return !!ep && !audio.paused && !failed; },
      retry: function () {
        if (!ep) return Promise.resolve(false);
        var t = pendingSeek != null ? pendingSeek : time();
        audio.src = ep.audioUrl || '';
        pendingSeek = t > 0 ? t : null;
        return api.play();
      }
    };
    return api;
  }

  var api = { RATES: RATES, createPlayer: createPlayer };
  if (isNode) module.exports = api;
  else (root.Pilgrim = root.Pilgrim || {}).player = api;
})(this);
