const wait = ms => new Promise(r => setTimeout(r, ms));
await wait(500);
const before = { open: Pilgrim.room.current.isOpen(), now: document.getElementById('t-now').textContent, label: document.getElementById('room-state').getAttribute('aria-label') };
Pilgrim.room.current.close();
await wait(800);
return { ok: before.open && before.now === '10:00' && before.label === 'Play' && location.pathname === '/ep/12-honor-the-path/' && location.hash === '' && !Pilgrim.room.current.isOpen(),
  before, path: location.pathname, hash: location.hash };
