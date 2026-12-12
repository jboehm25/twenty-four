// Caches the whole app on first open, so it works with no signal.
const VERSION = 't24-496d4fdd4a';
const FILES = [
  './', 'index.html', 'app.css', 'manifest.webmanifest',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/app.js', 'js/core.js', 'js/art.js', 'js/boards.js',
  'data/index.js', 'data/ch1-2.js', 'data/ch3a.js', 'data/ch3b.js', 'data/ch4.js', 'data/ch5.js', 'data/stories.js', 'data/cards.js',
];
self.addEventListener('install', e => e.waitUntil(
  caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});
