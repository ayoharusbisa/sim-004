const CACHE_NAME = 'sim004-shell-v3.4-paket-d';
const SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './assets/logo-sekolah.png?v=2',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/bg-sekolah.jpg',
  './css/styles.css?v=8',
  './js/config.js',
  './js/api.js',
  './js/ui.js?v=6',
  './js/auth.js',
  './js/modules/print-preview.js?v=1',
  './js/modules/dashboard.js?v=5',
  './js/modules/settings.js?v=5',
  './js/modules/users.js?v=2',
  './js/modules/tahun-pelajaran.js?v=1',
  './js/modules/kelas.js?v=1',
  './js/modules/siswa.js?v=3',
  './js/modules/orang-tua.js?v=1',
  './js/modules/gtk.js?v=2',
  './js/modules/import-dapodik.js?v=2',
  './js/modules/ppdb.js?v=1',
  './js/modules/riwayat-pendidikan.js?v=1',
  './js/modules/kenaikan-kelas.js?v=1',
  './js/modules/mutasi.js?v=1',
  './js/modules/kelulusan.js?v=1',
  './js/modules/alumni.js?v=1',
  './js/modules/laporan.js?v=1',
  './js/modules/cetak-buku-induk.js?v=1',
  './js/modules/surat-masuk.js?v=1',
  './js/modules/generator-surat.js?v=4',
  './js/modules/sppd.js?v=3',
  './js/modules/buku-agenda.js?v=3',
  './js/modules/master-template.js?v=2',
  './js/app.js?v=10'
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
