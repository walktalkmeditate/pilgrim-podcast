const wait = ms => new Promise(r => setTimeout(r, ms));
const before = { now: document.getElementById('t-now').textContent, label: document.getElementById('room-state').getAttribute('aria-label'), open: Pilgrim.room.current.isOpen() };
Pilgrim.room.current.close();
await wait(800);
const after = location.pathname + location.hash;
return { ok: before.open && before.now === '10:00' && before.label === 'Play' && after === '/' && !Pilgrim.room.current.isOpen(), before, after };
