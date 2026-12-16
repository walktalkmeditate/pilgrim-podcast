const realFetch = window.fetch;
window.fetch = (url, opts) => realFetch(url, opts).then(res => {
  if (!String(url).includes('episodes/episodes.json')) return res;
  return res.json().then(eps => {
    eps.forEach(e => { if (e.number === 12) e.guide = 'breeze'; });
    return new Response(JSON.stringify(eps), { headers: { 'Content-Type': 'application/json' } });
  });
});
