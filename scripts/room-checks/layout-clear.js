const wait = ms => new Promise(r => setTimeout(r, ms));
document.getElementById('room-state').click();
await wait(2500);
document.getElementById('room-state').click();
await wait(400);
const now = document.querySelector('#room-words .words-now');
if (now) now.innerHTML = 'and then we walked a long way down toward the river before the light went'.split(' ').map(w => '<span class="w">' + w + '</span>').join(' ');
const prev = document.querySelector('#room-words .words-prev');
if (prev) prev.textContent = 'Okay, we are live downtown doing a seek with a great intention.';
await wait(100);
const rect = el => el.getBoundingClientRect();
const kids = [...document.getElementById('room-words').children].map(rect).filter(r => r.height > 0);
const wordsTop = Math.min(...kids.map(r => r.top)), wordsBottom = Math.max(...kids.map(r => r.bottom));
const walkerTop = rect(document.querySelector('#room-walk .walked')).top - 67;
const transport = rect(document.querySelector('.room-transport')), seal = rect(document.querySelector('.room-center')), head = rect(document.querySelector('.room-head')), close = rect(document.getElementById('room-close'));
const hit = (a, b) => a.width > 0 && b.width > 0 && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
const r = {
  walkerClear: Math.round(walkerTop - wordsBottom), transportClear: Math.round(wordsTop - transport.bottom),
  headSeal: hit(head, seal), headTransport: hit(head, transport), headClose: hit(head, close),
  onScreen: wordsBottom < innerHeight && transport.top > 0
};
r.ok = r.walkerClear >= 0 && r.transportClear >= 0 && !r.headSeal && !r.headTransport && !r.headClose && r.onScreen;
return r;
