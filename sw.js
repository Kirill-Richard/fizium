/* ФИЗИУМ — service worker: офлайн-доступ к интерфейсу, банкам задач и картинкам */
const CACHE = 'fizium-v2';
const CORE = [
  './',
  'index.html',
  'manifest.webmanifest',
  'assets/css/fonts.css',
  'assets/fonts/jetbrains-mono-cyr.woff2',
  'assets/fonts/jetbrains-mono-lat.woff2',
  'assets/fonts/onest-cyr.woff2',
  'assets/fonts/onest-lat.woff2',
  'assets/fonts/unbounded-cyr.woff2',
  'assets/fonts/unbounded-lat.woff2',
  'assets/css/base.css',
  'assets/css/views.css',
  'assets/js/engine.js',
  'assets/js/core.js',
  'assets/js/api.js',
  'assets/js/labs.js',
  'assets/js/visuals.js',
  'assets/js/views/home.js',
  'assets/js/views/theory.js',
  'assets/js/views/practice.js',
  'assets/js/views/catalog.js',
  'assets/js/views/learning.js',
  'assets/js/views/contest.js',
  'assets/js/views/favorites.js',
  'assets/js/views/tutor.js',
  'assets/js/app.js',
  'assets/js/data.js',
  'icons/fizium.svg',
  'icons/icon-192.png',
  'icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => Promise.all(CORE.map((url) => cache.add(url).catch(() => null)))).then(() => self.skipWaiting())
  );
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
  if (url.origin !== self.location.origin) return; // шрифты Google и внешние ссылки — обычной сетью
  // Сеть в приоритете, кэш — запасной вариант для офлайна
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())))
  );
});
