// Service worker PWA minimal: precache shell app, offline-first untuk file sendiri (MS-0.1/0.3).
const CACHE = 'kuasir-shell-v2';
// Temuan #1: dulu precache './src/*.js' langsung -- sejak build lewat Vite (commit 8b1f6f1)
// nama bundel dpt hash (assets/index-XXXX.js), jadi addAll() itu akan 404 dan install GAGAL
// total. Precache cuma file bernama tetap; bundel JS/CSS ter-cache otomatis saat fetch
// pertama lwt handler di bawah (cache-first-with-network-fallback) -- offline butuh 1x buka
// online dulu, standar utk app yg di-build (bukan lagi "kosong" literal sblm load pertama).
const SHELL = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (e) => {
  // FR-SYN-05 AC1: JANGAN auto-skipWaiting -- versi baru menunggu di state 'waiting' sampai
  // klien (main.js) kirim pesan SKIP_WAITING, saat keranjang kosong & antrean kosong (TS-SYN-08).
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)));
});

self.addEventListener('message', (e) => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return; // jangan cache CDN/Supabase di sini
  e.respondWith(
    caches.match(e.request).then((cached) => cached || fetch(e.request).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy));
      return res;
    }).catch(() => cached))
  );
});
