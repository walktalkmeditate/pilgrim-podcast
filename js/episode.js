(function (root) {
  'use strict';
  var P = root.Pilgrim, doc = root.document, page = P.page;
  var number = +doc.body.dataset.episode, byNumber = {};

  function paintRidges() {
    var box = doc.getElementById('ep-ridges');
    box.innerHTML = P.ink.rangesHtml('room-' + number, box.clientWidth, box.clientHeight, P.roomSky.ROOM_LAYERS).html;
  }
  function paintSeals() {
    var theme = P.theme.current();
    Array.prototype.forEach.call(doc.querySelectorAll('[data-seal]'), function (el) {
      var ep = byNumber[el.dataset.seal];
      if (ep) el.innerHTML = root.PilgrimSeal.generate(ep, +el.dataset.size, P.ink.guideColor(ep.guide, theme));
    });
  }
  // The page outlives the walk's map: once its link has expired, say so instead of linking to nothing.
  function retireExpiredWalk() {
    Array.prototype.forEach.call(doc.querySelectorAll('a[data-expires]'), function (link) {
      if (new Date(link.dataset.expires + 'T00:00:00') >= new Date()) return;
      var note = doc.createElement('span');
      note.className = 'walk-returned';
      note.textContent = 'This walk has returned to the trail.';
      link.replaceWith(note);
    });
  }
  function wire() {
    var whisper = doc.querySelector('[data-whisper]');
    if (whisper && P.resume.hasFlag('whisper-received-' + number)) whisper.classList.add('received');
    doc.addEventListener('click', function (e) {
      var target = e.target.closest && e.target.closest('[data-listen], [data-whisper]');
      if (!target) return;
      // Safari doesn't focus a tapped button; the room returns focus to whatever had it, so give it to the button.
      target.focus({ preventScroll: true });
      if (target.dataset.listen) page.listen(+target.dataset.listen, target.dataset.at != null ? +target.dataset.at : null);
      else if (byNumber[number]) P.whisper.toggle(target, byNumber[number], page.track);
    });
  }
  function init() {
    var chrome = page.initChrome(), width = root.innerWidth, timer = 0;
    var walks = JSON.parse(doc.getElementById('walks').textContent);
    walks.forEach(function (ep) { byNumber[ep.number] = ep; });
    paintRidges();
    paintSeals();
    retireExpiredWalk();
    wire();
    root.addEventListener('resize', function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        if (root.innerWidth === width) return;
        width = root.innerWidth;
        chrome.sky.resize();
        paintRidges();
      }, 150);
    });
    doc.addEventListener('pilgrim:theme', paintSeals);
    page.mountListening(walks);
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
})(this);
