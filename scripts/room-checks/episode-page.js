const wait = ms => new Promise(r => setTimeout(r, ms));
const secs = clock => clock.split(':').reduce((a, b) => a * 60 + Number(b), 0);
await wait(500);
const doc = await (await fetch('/episodes/transcripts/ep11.json')).json();
const spoken = doc.turns.filter(t => (t.words || []).some(w => String(w.w).trim())).length;
const turns = document.querySelectorAll('.turn').length;
const labels = [...new Set([...document.querySelectorAll('.turn .who')].map(e => e.textContent))];
const ridges = document.querySelectorAll('#ep-ridges svg').length;
const button = document.querySelectorAll('.turn .t')[5];
button.focus(); button.click();
await wait(1800);
const opened = { open: Pilgrim.room.current.isOpen(), at: secs(document.getElementById('t-now').textContent), asked: Number(button.dataset.at) };
document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
await wait(1000);
const after = { focusBack: document.activeElement === button, path: location.pathname, hash: location.hash };
return {
  ok: turns === spoken && labels.every(l => /^Pilgrim [AB]$/.test(l)) && ridges > 0 && opened.open && Math.abs(opened.at - opened.asked) <= 4 &&
    after.focusBack && after.path === '/ep/11-stories-we-tell/' && after.hash === '',
  turns, spoken, labels, ridges, opened, after
};
