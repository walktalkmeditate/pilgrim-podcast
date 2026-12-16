const wait = ms => new Promise(r => setTimeout(r, ms));
document.querySelector('.listen-act[data-listen="14"]').click();
await wait(300);
document.querySelector('.listen-act[data-listen="13"]').click();
await wait(4000);
const s = Pilgrim.room.current.state();
return { ok: s.open && s.episode === 13 && s.transcriptEpisode === 13, state: s };
