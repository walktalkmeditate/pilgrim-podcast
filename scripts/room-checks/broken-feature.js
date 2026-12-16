const wait = ms => new Promise(r => setTimeout(r, ms));
Pilgrim.room.register({ name: 'broken', tick: function () { throw new Error('a broken feature'); } });
document.getElementById('room-state').click();
await wait(2500);
const a = document.getElementById('t-now').textContent;
await wait(1500);
const b = document.getElementById('t-now').textContent, label = document.getElementById('room-state').getAttribute('aria-label');
return { ok: a !== b && label === 'Pause', a, b, label };
