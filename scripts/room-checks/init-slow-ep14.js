  const realFetch = window.fetch;
  window.fetch = (u, o) => String(u).includes('ep14.json') ? new Promise(r => setTimeout(r, 2500)).then(() => realFetch(u, o)) : realFetch(u, o);
  