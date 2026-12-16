const wait = ms => new Promise(r => setTimeout(r, ms));
Pilgrim.room.current.open(14, 3112);
await wait(1500);
document.getElementById('room-close').click();
await wait(9000);
document.getElementById('dock-open').click();
await wait(1500);
const ending = document.getElementById('ending').className, leaf = !!document.querySelector('#whisper-leaf svg'), focused = document.activeElement.id;
return { ok: /\bon\b/.test(ending) && leaf && focused === 'whisper-leaf', ending, leaf, focused };
