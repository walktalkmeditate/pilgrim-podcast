await new Promise(r => setTimeout(r, 300));
const note = document.querySelector('.ep-actions .walk-returned'), link = document.querySelector('.ep-actions .walk-link');
return { ok: !!note && !link, note: note && note.textContent };
