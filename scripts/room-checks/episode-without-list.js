const wait = ms => new Promise(r => setTimeout(r, ms));
await wait(300);
document.querySelector('.ep-listen').click();
await wait(2000);
return { ok: Pilgrim.room.current.isOpen() && Pilgrim.room.current.state().episode === 12 && Pilgrim.room.current.isPlaying(), state: Pilgrim.room.current.state(), playing: Pilgrim.room.current.isPlaying() };
