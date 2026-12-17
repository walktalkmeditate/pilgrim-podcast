(function (root) {
  'use strict';
  var P = root.Pilgrim, doc = root.document;
  var audio = null, button = null;

  function stop() {
    if (audio) audio.pause();
    if (button) button.classList.remove('playing');
    audio = null; button = null;
  }
  function toggle(btn, ep, track) {
    if (button === btn && audio && !audio.paused) { stop(); return; }
    stop();
    var category = P.ink.whisperCategory(ep.whisper), a = new root.Audio(ep.whisper);
    function release() { if (audio === a) { audio = null; button = null; } }
    audio = a; button = btn;
    btn.classList.add('playing');
    doc.dispatchEvent(new root.CustomEvent('pilgrim:whisper', { detail: { number: ep.number } }));
    a.addEventListener('ended', function () {
      btn.classList.remove('playing');
      btn.classList.add('received');
      P.resume.setFlag('whisper-received-' + ep.number);
      release();
    });
    a.addEventListener('error', function () { btn.classList.remove('playing'); release(); });
    a.play().then(function () {
      track('whisper_played', { number: ep.number, title: ep.title, category: category });
    }).catch(function () { btn.classList.remove('playing'); release(); });
  }

  // A whisper never talks over a walk: opening the room or starting a walk silences it.
  doc.addEventListener('pilgrim:room', function (e) { if (e.detail.open) stop(); });
  doc.addEventListener('pilgrim:playing', stop);

  (root.Pilgrim = root.Pilgrim || {}).whisper = { toggle: toggle, stop: stop };
})(this);
