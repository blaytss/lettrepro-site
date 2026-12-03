const CACHE = 'lettrepro-v3';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  // On ne gère que les pages du site (on laisse passer l'API Railway)
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  e.respondWith((async () => {
    try {
      // réseau d'abord, en revalidant auprès du serveur (sinon le cache HTTP de 10 min resservait l'ancienne version)
      const fresh = await fetch(req.url, { cache: 'no-cache', credentials: 'same-origin', redirect: req.redirect });
      const cache = await caches.open(CACHE);
      if (fresh.ok) cache.put(req, fresh.clone()); // garder une copie pour le hors-ligne
      return fresh;
    } catch (err) {
      const cached = await caches.match(req);      // hors-ligne : servir la copie
      // page de secours seulement pour une page entière, jamais à la place d'un script, d'un style ou d'une image
      return cached || (req.mode === 'navigate' && await caches.match('index.html')) || Response.error();
    }
  })());
});