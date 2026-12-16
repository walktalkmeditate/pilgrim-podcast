(function (root) {
  'use strict';
  var tasks = [], rafId = 0, last = 0, awakeUntil = 0;

  function frame(tm) {
    rafId = 0;
    var time = tm / 1000, dt = last ? Math.min(.05, time - last) : 1 / 60, more = false;
    last = time;
    for (var i = 0; i < tasks.length; i++) {
      try {
        if (tasks[i](dt, time)) more = true;
      } catch (err) {
        if (root.console) root.console.error('Night Road stopped a failing animation', err);
        tasks.splice(i--, 1);
      }
    }
    if (more || tm < awakeUntil) rafId = root.requestAnimationFrame(frame);
    else last = 0;
  }
  function start() { if (!rafId) rafId = root.requestAnimationFrame(frame); }
  function add(task) { tasks.push(task); start(); }
  function wake(seconds) { awakeUntil = Math.max(awakeUntil, root.performance.now() + seconds * 1000); start(); }

  root.addEventListener('scroll', function () { wake(1.5); }, { passive: true });
  root.addEventListener('resize', function () { wake(.5); });
  root.document.addEventListener('visibilitychange', function () { if (!root.document.hidden) wake(.5); });

  (root.Pilgrim = root.Pilgrim || {}).loop = { add: add, wake: wake };
})(this);
