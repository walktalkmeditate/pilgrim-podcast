(function (root) {
  'use strict';

  function bind(player, opts) {
    var session = opts.mediaSession, Metadata = opts.MediaMetadata, lastPosition = 0;
    if (!session || !Metadata) return false;
    function handle(action, handler) {
      try { session.setActionHandler(action, handler); } catch (e) {}
    }
    function position(force) {
      var ep = player.episode(), now = Date.now();
      if (!ep || !session.setPositionState || (!force && now - lastPosition < 1000)) return;
      lastPosition = now;
      try { session.setPositionState({ duration: ep.duration, playbackRate: player.rate(), position: Math.min(player.time(), ep.duration) }); } catch (e) {}
    }
    function nextTrack(ep) {
      var next = opts.nextOf(ep);
      handle('nexttrack', next ? function () { opts.open(next.number); } : null);
    }
    handle('play', function () { player.play(); });
    handle('pause', function () { player.pause(); });
    handle('seekbackward', function () { player.skip(-15); });
    handle('seekforward', function () { player.skip(30); });
    handle('seekto', function (details) { if (details && typeof details.seekTime === 'number') player.seek(details.seekTime); });
    player.on(function (e) {
      var ep = player.episode();
      if (!ep) return;
      if (e.type === 'load') {
        session.metadata = new Metadata({
          title: ep.title, artist: 'Pilgrim on the Path', album: 'Episode ' + ep.number + ' · ' + opts.guideName(ep.guide),
          artwork: ep.artworkUrl ? [{ src: ep.artworkUrl, type: 'image/png' }] : []
        });
        nextTrack(ep);
        position(true);
      }
      if (e.type === 'play') session.playbackState = 'playing';
      if (e.type === 'pause' || e.type === 'ended') session.playbackState = 'paused';
      if (e.type === 'time') position(false);
    });
    return true;
  }

  var api = { bind: bind };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else (root.Pilgrim = root.Pilgrim || {}).lockScreen = api;
})(this);
