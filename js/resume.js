// js/resume.js
(function (root) {
  'use strict';

  function storageOf(storage) {
    if (storage) return storage;
    try { return root.localStorage || null; } catch (e) { return null; }
  }
  function read(key, storage) {
    try { var s = storageOf(storage); return s ? s.getItem(key) : null; } catch (e) { return null; }
  }
  function write(key, value, storage) {
    try { var s = storageOf(storage); if (s) s.setItem(key, String(value)); } catch (e) {}
  }
  function remove(key, storage) {
    try { var s = storageOf(storage); if (s) s.removeItem(key); } catch (e) {}
  }

  function readResume(n, storage) {
    var v = parseFloat(read('resume-ep-' + n, storage));
    return isFinite(v) && v > 0 ? v : null;
  }
  function saveResume(n, seconds, storage) { write('resume-ep-' + n, Math.floor(seconds), storage); }
  function clearResume(n, storage) { remove('resume-ep-' + n, storage); }
  function hasFlag(key, storage) { return read(key, storage) === '1'; }
  function setFlag(key, storage) { write(key, '1', storage); }
  function readSeenNewest(storage) {
    var v = parseInt(read('seen-newest', storage), 10);
    return isFinite(v) ? v : null;
  }
  function saveSeenNewest(n, storage) { write('seen-newest', n, storage); }

  var api = { read: read, write: write, remove: remove, readResume: readResume, saveResume: saveResume, clearResume: clearResume,
    hasFlag: hasFlag, setFlag: setFlag, readSeenNewest: readSeenNewest, saveSeenNewest: saveSeenNewest };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else (root.Pilgrim = root.Pilgrim || {}).resume = api;
})(this);
