const wait = ms => new Promise(r => setTimeout(r, ms));
Pilgrim.room.current.open(14);
await wait(300);
Pilgrim.room.current.close();
await wait(800);
return { ok: !Pilgrim.room.current.isOpen() && location.hash === '', hash: location.hash };
