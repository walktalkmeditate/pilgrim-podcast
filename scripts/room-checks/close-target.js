await new Promise(r => setTimeout(r, 300));
const r = document.getElementById('room-close').getBoundingClientRect();
return { ok: r.width >= 44 && r.height >= 44, width: Math.round(r.width), height: Math.round(r.height) };
