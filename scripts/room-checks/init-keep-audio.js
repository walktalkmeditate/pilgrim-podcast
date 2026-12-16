window.__all = [];
const RealAudio = window.Audio;
window.Audio = function (src) { const a = new RealAudio(src); window.__all.push(a); return a; };
