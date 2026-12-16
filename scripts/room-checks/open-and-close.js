const wait = ms => new Promise(r => setTimeout(r, ms));
const room = document.getElementById('room'), btn = document.querySelector('.listen-act[data-listen="14"]');
btn.focus(); btn.click();
await wait(2500);
const opened = { open: room.classList.contains('open'), hash: location.hash, focused: document.activeElement.id, roadInert: document.getElementById('road').inert, state: Pilgrim.room.current.state() };
document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
await wait(1200);
const closed = { open: room.classList.contains('open'), hash: location.hash, focusedListen: document.activeElement === btn, roadInert: document.getElementById('road').inert };
return { ok: opened.open && opened.hash === '#listen-14' && opened.focused === 'room-state' && opened.roadInert && opened.state.transcriptEpisode === 14 && !closed.open && closed.hash === '' && closed.focusedListen && !closed.roadInert, opened, closed };
