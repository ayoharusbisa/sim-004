const CACHE_NAME = 'sim004-shell-v2.0-fase2a';
const SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './css/styles.css?v=4',
  './js/config.js',
  './js/api.js',
  './js/ui.js?v=3',
  './js/auth.js',
  './js/modules/dashboard.js?v=2',
  './js/modules/settings.js?v=2',
  './js/modules/users.js?v=1',
  './js/modules/tahun-pelajaran.js?v=1',
  './js/modules/kelas.js?v=1',
  './js/modules/siswa.js?v=1',
  './js/modules/orang-tua.js?v=1',
  './js/modules/gtk.js?v=1',
  './js/modules/import-dapodik.js?v=1',
  './js/app.js?v=4'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request, { cache: 'no-cache' })
      .then((resp) => {
        if (resp && resp.ok) {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return resp;
      })
      .catch(() => caches.match(event.request))
  );
});
