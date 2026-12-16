const wait = ms => new Promise(r => setTimeout(r, ms));
document.getElementById('room-state').click();
await wait(1500);
document.getElementById('room-state').click();
await wait(300);
const intro = document.querySelector('#room-words .words-intro');
const walkerTop = document.querySelector('#room-walk .walked').getBoundingClientRect().top - 67;
const r = intro.getBoundingClientRect(), clear = Math.round(walkerTop - r.bottom);
return { ok: clear >= 0 && r.bottom < innerHeight, introClear: clear, scrolls: intro.scrollHeight > intro.clientHeight + 1 };
