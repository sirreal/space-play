// Offline support: precache every file, then serve from cache and refresh in the background.
const CACHE = 'play-v6';
const FILES = [
  '/',
  '/index.html',
  '/style.css',
  '/pwa.js',
  '/manifest.webmanifest',
  '/icon.svg',
  '/made-with-spacefast.svg',
  '/octicons-mit.txt',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/apple-touch-icon.png',
  '/charades/',
  '/charades/index.html',
  '/charades/charades.css',
  '/charades/words.js',
  '/charades/app.js',
  '/shared/common.js',
  '/spy/',
  '/spy/index.html',
  '/spy/spy.css',
  '/spy/app.js',
  '/stop/',
  '/stop/index.html',
  '/stop/stop.css',
  '/stop/app.js',
  '/connect4/',
  '/connect4/index.html',
  '/connect4/connect4.css',
  '/connect4/app.js',
  '/dots/',
  '/dots/index.html',
  '/dots/dots.css',
  '/dots/app.js',
  '/ultimate/',
  '/ultimate/index.html',
  '/ultimate/ultimate.css',
  '/ultimate/app.js',
  '/codebreaker/',
  '/codebreaker/index.html',
  '/codebreaker/codebreaker.css',
  '/codebreaker/app.js',
  '/wavelength/',
  '/wavelength/index.html',
  '/wavelength/wavelength.css',
  '/wavelength/app.js',
  '/telephone/',
  '/telephone/index.html',
  '/telephone/telephone.css',
  '/telephone/app.js',
  '/corpse/',
  '/corpse/index.html',
  '/corpse/corpse.css',
  '/corpse/app.js',
];

// Only keep real files. A redirect usually means the sign-in page, which must not replace a game file.
const cacheable = (res) => res && res.ok && !res.redirected && res.type === 'basic';

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(FILES.map(async (url) => {
      try {
        const res = await fetch(url, { cache: 'reload', credentials: 'same-origin' });
        if (cacheable(res)) await cache.put(url, res);
      } catch (e) { /* offline during install: next visit retries */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.startsWith('/__spacefast/')) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const key = url.pathname;
    const cached = await cache.match(key, { ignoreSearch: true })
      || (req.mode === 'navigate' && !key.endsWith('/') && await cache.match(key + '/', { ignoreSearch: true }));

    const refresh = fetch(req).then((res) => {
      if (cacheable(res)) cache.put(key, res.clone());
      return res;
    });

    if (cached) {
      event.waitUntil(refresh.catch(() => {}));
      return cached;
    }
    try {
      return await refresh;
    } catch (e) {
      if (req.mode === 'navigate') {
        const home = await cache.match('/');
        if (home) return home;
      }
      return new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } });
    }
  })());
});
