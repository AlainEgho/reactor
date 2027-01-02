/* RoboMind: tiny service worker so mobile browsers can offer Add to Home Screen. */
const CACHE = 'robomind-shell-v9';
const SHELL = [
  './',
  './index.html',
  './play.html',
  './manifest.webmanifest',
  './icons/robomind.webp',
  './icons/chess.webp',
  './icons/hidden-hand.webp',
  './icons/golden-rush.webp',
  './icons/twotown.webp',
  './icons/f35.webp',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  if (/^\/(santa-chess|stratego|golden-rush|merge|f35)(\/|$)/.test(new URL(req.url).pathname)) return;
  event.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
      return res;
    }).catch(() => caches.match('./index.html')))
  );
});
