const wait = ms => new Promise(r => setTimeout(r, ms));
document.getElementById('room-state').click();
await wait(2500);
const words = document.getElementById('room-words').textContent, playing = Pilgrim.room.current.isPlaying();
const dotted = document.querySelectorAll('#room-walk path[stroke-dasharray=".5 6"]').length;
return { ok: words === 'on the path' && playing && dotted === 0, words, playing, dotted };
