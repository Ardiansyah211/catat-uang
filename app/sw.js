/* Catat Uang - service worker.
   Precache everything the app needs, then serve cache-first and fill the
   cache from the network.

   CACHE is derived from the bytes of ASSETS by `node tools/bump-cache.js`.
   Never edit it by hand: add the file to ASSETS, then run the tool so the
   name changes with the content. `node tools/bump-cache.js --check` fails
   when the name is stale. */

const CACHE = 'catat-uang-59376ceb';

const ASSETS = [
  './',
  './index.html',
  './tambah.html',
  './riwayat.html',
  './analitik.html',
  './pengaturan.html',
  './css/style.css',
  './css/fonts.css',
  './js/app.js',
  './js/navigation.js',
  './js/beranda.js',
  './js/tambah.js',
  './js/riwayat.js',
  './js/analitik.js',
  './js/pengaturan.js',
  './fonts/pjs-1.woff2',
  './fonts/pjs-2.woff2',
  './fonts/pjs-3.woff2',
  './fonts/pjs-4.woff2',
  './fonts/ms-subset.woff2',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './manifest.json'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;

  event.respondWith(
    caches.match(req).then(cached => {
      if (cached) return cached;
      return fetch(req).then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(cache => cache.put(req, copy));
        }
        return res;
      }).catch(() => {
        if (req.mode === 'navigate') return caches.match('./index.html');
        return Response.error();
      });
    })
  );
});
