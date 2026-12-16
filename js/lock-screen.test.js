const test = require('node:test');
const assert = require('node:assert/strict');
const { bind } = require('./lock-screen.js');

function fakeSession() {
  return { handlers: {}, metadata: null, playbackState: 'none', position: null,
    setActionHandler(action, handler) { this.handlers[action] = handler; },
    setPositionState(state) { this.position = state; } };
}
class FakeMetadata { constructor(init) { Object.assign(this, init); } }
function fakePlayer(ep) {
  const calls = [], listeners = [];
  return {
    calls, emit: type => listeners.forEach(fn => fn({ type })),
    on: fn => listeners.push(fn), episode: () => ep, time: () => 120, rate: () => 1,
    play: () => calls.push('play'), pause: () => calls.push('pause'),
    skip: d => calls.push('skip ' + d), seek: t => calls.push('seek ' + t)
  };
}
const ep14 = { number: 14, title: 'Warmth Of Analog', guide: 'drift', duration: 3120, artworkUrl: 'https://cdn.pilgrimapp.org/podcast/ep14-artwork.png' };
const ep13 = { number: 13, title: 'The Final Exam', guide: 'drift', duration: 2449 };
const deps = (session, opened) => ({ mediaSession: session, MediaMetadata: FakeMetadata, nextOf: ep => (ep.number === 13 ? ep14 : null), open: n => opened.push(n), guideName: id => id[0].toUpperCase() + id.slice(1) });

test('loading a walk sets the lock-screen metadata', () => {
  const session = fakeSession(), player = fakePlayer(ep14);
  assert.equal(bind(player, deps(session, [])), true);
  player.emit('load');
  assert.equal(session.metadata.title, 'Warmth Of Analog');
  assert.equal(session.metadata.artist, 'Pilgrim on the Path');
  assert.equal(session.metadata.album, 'Episode 14 · Drift');
  assert.equal(session.metadata.artwork[0].src, ep14.artworkUrl);
  assert.deepEqual(session.position, { duration: 3120, playbackRate: 1, position: 120 });
});

test('lock-screen actions drive the player', () => {
  const session = fakeSession(), player = fakePlayer(ep14);
  bind(player, deps(session, []));
  session.handlers.play();
  session.handlers.pause();
  session.handlers.seekbackward();
  session.handlers.seekforward();
  session.handlers.seekto({ seekTime: 300 });
  assert.deepEqual(player.calls, ['play', 'pause', 'skip -15', 'skip 30', 'seek 300']);
});

test('next track keeps walking to the newer walk, and is cleared at the newest', () => {
  const session = fakeSession(), opened = [], older = fakePlayer(ep13);
  bind(older, deps(session, opened));
  older.emit('load');
  session.handlers.nexttrack();
  assert.deepEqual(opened, [14]);
  const newest = fakePlayer(ep14), session2 = fakeSession();
  bind(newest, deps(session2, opened));
  newest.emit('load');
  assert.equal(session2.handlers.nexttrack, null);
});

test('playback state follows the player', () => {
  const session = fakeSession(), player = fakePlayer(ep14);
  bind(player, deps(session, []));
  player.emit('play');
  assert.equal(session.playbackState, 'playing');
  player.emit('pause');
  assert.equal(session.playbackState, 'paused');
});

test('without Media Session nothing is bound', () => {
  assert.equal(bind(fakePlayer(ep14), { mediaSession: undefined, MediaMetadata: FakeMetadata }), false);
});
