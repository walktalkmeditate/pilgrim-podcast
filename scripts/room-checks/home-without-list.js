await new Promise(r => setTimeout(r, 500));
const stations = document.querySelectorAll('.station[data-episode]').length, links = document.querySelectorAll('.st-title a[href^="/ep/"]').length;
const note = document.querySelector('#road-inner .resting');
return { ok: stations >= 14 && links === stations && !!note, stations, links, note: note && note.textContent };
