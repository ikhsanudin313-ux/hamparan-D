/* Service worker Hamparan D — agar aplikasi bisa dipasang di HP dan tampilan dasarnya tetap terbuka saat sinyal lemah.
   Data (Google Apps Script) TIDAK pernah disimpan: selalu diambil langsung dari server. */
const VERSI = 'hamparan-d-v1';
const INTI = ['./', 'index.html', 'css/style.css', 'js/app.js', 'js/config.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSI).then(c => Promise.all(INTI.map(u => c.add(u).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== VERSI).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (/script\.google\.com|googleusercontent\.com/.test(u.hostname)) return;   // API data: jangan di-cache
  if (u.origin === self.location.origin) {
    // berkas aplikasi: utamakan versi terbaru dari server, cadangan dari cache (offline)
    e.respondWith(fetch(r).then(res => { if (res.ok) { const s = res.clone(); caches.open(VERSI).then(c => c.put(r, s)); } return res; })
      .catch(() => caches.match(r).then(m => m || (r.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
    return;
  }
  // pustaka CDN & font: cache dulu (alamatnya sudah berversi)
  e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { if (res.ok || res.type === 'opaque') { const s = res.clone(); caches.open(VERSI).then(c => c.put(r, s)); } return res; })));
});
