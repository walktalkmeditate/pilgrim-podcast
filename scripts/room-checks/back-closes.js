const wait = ms => new Promise(r => setTimeout(r, ms));
document.querySelector('.listen-act[data-listen="12"]').click();
await wait(1500);
const opened = Pilgrim.room.current.isOpen() && location.hash === '#listen-12';
history.back();
await wait(500);
return { ok: opened && !Pilgrim.room.current.isOpen() && location.pathname + location.hash === '/', opened, href: location.pathname + location.hash };
