const wait = ms => new Promise(r => setTimeout(r, ms));
document.querySelector('.listen-act[data-listen="14"]').click();
await wait(3000);
const err = document.getElementById('room-error');
return { ok: !err.hidden && /couldn't load/.test(err.textContent), text: err.textContent.trim() };
