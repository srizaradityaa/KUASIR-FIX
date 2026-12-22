// Service worker PWA minimal: precache shell app, offline-first untuk file sendiri (MS-0.1/0.3).
const CACHE = 'kuasir-shell-v7';
// Temuan #1: dulu precache './src/*.js' langsung -- sejak build lewat Vite (commit 8b1f6f1)
// nama bundel dpt hash (assets/index-XXXX.js), jadi addAll() itu akan 404 dan install GAGAL
// total. Precache cuma file bernama tetap; bundel JS/CSS ter-cache otomatis saat fetch
// pertama lwt handler di bawah (cache-first-with-network-fallback) -- offline butuh 1x buka
// online dulu, standar utk app yg di-build (bukan lagi "kosong" literal sblm load pertama).
const SHELL = ['/', '/index.html', '/manifest.json', '/icon-192.png', '/icon-512.png',
  '/fonts/archivo-latin-600-normal.woff2', '/fonts/archivo-latin-700-normal.woff2', '/fonts/archivo-latin-800-normal.woff2', '/fonts/archivo-latin-900-normal.woff2'];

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
  // Halaman (index.html) network-first: bila cache-first, app lama tak pernah berganti walau sudah deploy ulang.
  if (e.request.mode === 'navigate') {
    // Path apa pun (/kasir/bayar, /riwayat ...) = shell yang sama (SPA). Offline -> index.html dari cache (navigation fallback, UI-UX §3a aturan 7).
    e.respondWith(fetch(e.request).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put('/index.html', copy)); } return res; })
      .catch(() => caches.match('/index.html')));
    return;
  }
  e.respondWith(
    caches.match(e.request).then((cached) => cached || fetch(e.request).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy));
      return res;
    }).catch(() => cached))
  );
});

// MS-4.4 (NFR-SEC-10): teks push generik dari server; tak ada nominal. Ketuk -> buka app.
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { /* abaikan payload rusak */ }
  e.waitUntil(self.registration.showNotification(d.title || 'Kuasir', { body: d.body || 'Ada pemberitahuan baru.', tag: d.tag, icon: '/icon-192.png' }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((cs) => (cs[0] ? cs[0].focus() : self.clients.openWindow('/'))));
});
