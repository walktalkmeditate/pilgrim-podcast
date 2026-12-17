(function (root) {
  'use strict';
  var LAG = 0.25;

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function speakerLetter(label) {
    var m = /Pilgrim ([A-Z])/.exec(label || '');
    return m ? m[1] : '';
  }
  function buildLines(words) {
    var lines = [], cur = [];
    words.forEach(function (w, i) {
      var prev = words[i - 1];
      if (cur.length && (prev.spk !== w.spk || cur.length >= 11 || (/[.?!]$/.test(prev.w) && cur.length >= 5) || w.s - prev.e > 2.2)) { lines.push(cur); cur = []; }
      cur.push(i);
    });
    if (cur.length) lines.push(cur);
    return lines;
  }
  function timeline(doc) {
    var offset = doc && typeof doc.audioOffset === 'number' ? doc.audioOffset : 0;
    var duet = !!(doc && doc.diarized && doc.speakers && doc.speakers.length > 1), words = [];
    ((doc && doc.turns) || []).forEach(function (turn) {
      var spk = duet ? speakerLetter(turn.speaker) : '';
      (turn.words || []).forEach(function (w) {
        var text = String(w.w || '').trim();
        if (text) words.push({ spk: spk, w: text, s: w.s + offset, e: w.e + offset });
      });
    });
    var lines = buildLines(words), lineOf = [];
    lines.forEach(function (line, li) { line.forEach(function (k) { lineOf[k] = li; }); });
    return { offset: offset, duet: duet, words: words, lines: lines, lineOf: lineOf, lastEnd: words.length ? words[words.length - 1].e : offset };
  }
  function speechAt(words, t) {
    var lo = 0, hi = words.length - 1, idx = -1;
    if (!words.length || t < words[0].s - 1.5 || t > words[words.length - 1].e + 2.5) return { idx: -1, beyond: true };
    while (lo <= hi) { var mid = (lo + hi) >> 1; if (words[mid].s <= t) { idx = mid; lo = mid + 1; } else hi = mid - 1; }
    if (idx < 0) return { idx: -1, beyond: false, speaking: false, spk: words[0].spk };
    var w = words[idx], next = words[idx + 1];
    if (next && next.s - w.e > 12 && t > w.e + 2.5) return { idx: -1, beyond: true };
    return { idx: idx, speaking: t <= w.e + 0.12, since: t - w.e, spk: w.spk, beyond: false };
  }
  function segmentAt(tl, t) {
    if (!tl || !tl.words.length) return 'unknown';
    if (t < tl.offset) return 'guide-intro';
    if (t > tl.lastEnd + 1) return 'guide-outro';
    return 'walk';
  }
  function speechTarget(sp, segment, time) {
    if (segment === 'guide-intro' || segment === 'guide-outro') return .32 + .14 * Math.sin(time * 5.1) * Math.sin(time * 1.7);
    if (segment === 'unknown') return .2 + .08 * Math.sin(time * 1.3);
    if (sp.beyond || sp.idx < 0) return .03;
    if (sp.speaking) return .55 + .4 * Math.abs(Math.sin(time * 9.5 + sp.idx));
    return sp.since < .3 ? .3 * (1 - sp.since / .3) : .03;
  }
  function uAt(t, duration) { return duration > 0 ? clamp(t / duration, 0, 1) : 0; }
  function timeAtU(u, duration) { return clamp(u, 0, 1) * duration; }
  function bandSegments(duration, tl) {
    if (!tl || !tl.words.length) return { introU: 0, outroU: 1 };
    return { introU: uAt(tl.offset, duration), outroU: uAt(tl.lastEnd, duration) };
  }
  function recordingAt(t, starts) {
    if (!starts || !starts.length) return null;
    var k = 0;
    starts.forEach(function (s) { if (t >= s) k++; });
    return Math.max(1, k);
  }
  function statusText(ep, tl, t) {
    var segment = segmentAt(tl, t);
    if (segment === 'guide-intro') return "the guide's welcome";
    if (segment === 'guide-outro') return "the guide's farewell";
    var starts = ep.recordingStarts;
    if (starts && starts.length > 1) return 'on the path · recording ' + recordingAt(t, starts) + ' of ' + starts.length;
    return tl && tl.duet ? 'on the path with two pilgrims' : 'on the path';
  }

  var api = { LAG: LAG, timeline: timeline, buildLines: buildLines, speakerLetter: speakerLetter, speechAt: speechAt, segmentAt: segmentAt, speechTarget: speechTarget,
    uAt: uAt, timeAtU: timeAtU, bandSegments: bandSegments, recordingAt: recordingAt, statusText: statusText };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else (root.Pilgrim = root.Pilgrim || {}).speech = api;
})(this);
