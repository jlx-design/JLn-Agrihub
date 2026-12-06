// JLn AgriHub service worker.
// Caches only the public app shell and icons. API calls, sign-in and user data are never cached.
const CACHE = 'jln-shell-__VERSION__';
const SHELL = ['./', './index.html', './assets/app.js?v=__VERSION__', './assets/app.css?v=__VERSION__', './manifest.webmanifest',
  './icons/logo-192.webp', './icons/logo-192.png', './icons/favicon-64.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // never touch API, auth, storage or weather requests
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req, { cache: 'no-store' }).catch(() => caches.match('./index.html')));
    return;
  }
  event.respondWith(caches.match(req).then((hit) => hit || fetch(req)));
});
