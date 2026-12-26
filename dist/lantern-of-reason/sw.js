/* Lantern of Reason: offline play. The newest page is always asked for first; when there is no connection, or no answer within
   3 seconds, the copy kept from the last visit is used. Only the game's own page is kept. Saves live in the page's own storage
   and are never read or changed here. Other games on the same website share this browser's cache list, so only names that
   start with this game's own prefix are ever removed. */
const PREFIX = 'lantern-of-reason-', CACHE = PREFIX + '630ca3a8c8b0', PAGE = './';
const keep = (res) => { const copy = res.clone(); return caches.open(CACHE).then((c) => c.put(PAGE, copy)).catch(() => {}); };
const usable = (res) => res && res.ok && !res.redirected && /text\/html/.test(res.headers.get('content-type') || '');
self.addEventListener('install', (e) => {
  e.waitUntil(fetch(PAGE).then((res) => { if (!usable(res)) throw new Error('page not ready'); return caches.open(CACHE).then((c) => c.put(PAGE, res)); }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url), home = new URL(PAGE, self.location);
  if (e.request.method !== 'GET' || e.request.mode !== 'navigate' || url.origin !== home.origin || (url.pathname !== home.pathname && url.pathname !== home.pathname + 'index.html')) return;
  const saved = () => caches.open(CACHE).then((c) => c.match(PAGE));
  const net = fetch(e.request); e.waitUntil(net.then((res) => (usable(res) ? keep(res) : null)).catch(() => {}));
  e.respondWith(new Promise((resolve, reject) => {
    const slow = setTimeout(() => saved().then((c) => { if (c) resolve(c); }, () => {}), 3000);
    /* an error page from the website (busy, moved or missing) gives way to the copy; a hotel sign-in page answers differently and is passed on */
    net.then((res) => { clearTimeout(slow); if (res.status >= 400) return saved().then((c) => resolve(c || res)); resolve(res); })
      .catch((err) => { clearTimeout(slow); saved().then((c) => (c ? resolve(c) : reject(err)), () => reject(err)); });
  }));
});
