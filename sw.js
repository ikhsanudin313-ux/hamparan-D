/* Service worker Hamparan D — aplikasi bisa dipasang di HP dan terbuka cepat walau sinyal lemah.
   Data dari Google Apps Script TIDAK disimpan di sini (data tersimpan diatur oleh app.js). */
const VERSI = 'hamparan-d-v2';
const INTI = ['./', 'index.html', 'css/style.css', 'js/app.js', 'js/config.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png',
  'https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css',
  'https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js',
  'https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css',
  'https://cdn.jsdelivr.net/npm/chart.js@4.4.4/dist/chart.umd.min.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSI).then(c => Promise.all(INTI.map(u => c.add(u).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== VERSI).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});

/** Berkas aplikasi: ambil versi terbaru, tetapi jika server lambat (>2,5 dtk) atau offline, pakai simpanan. */
function jaringanDulu(req) {
  const simpan = res => { if (res && res.ok) { const s = res.clone(); caches.open(VERSI).then(c => c.put(req, s)); } return res; };
  const net = fetch(req).then(simpan);
  const cadangan = () => caches.match(req, { ignoreSearch: true }).then(m => m || (req.mode === 'navigate' ? caches.match('index.html') : null));
  return new Promise(ok => {
    let selesai = false;
    const t = setTimeout(() => cadangan().then(m => { if (m && !selesai) { selesai = true; ok(m); } }), 2500);
    net.then(res => { if (!selesai) { selesai = true; clearTimeout(t); ok(res); } })
      .catch(() => cadangan().then(m => { if (!selesai) { selesai = true; clearTimeout(t); ok(m || Response.error()); } }));
  });
}

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (/script\.google\.com|googleusercontent\.com/.test(u.hostname)) return;   // API data: tidak di-cache
  if (u.origin === self.location.origin) { e.respondWith(jaringanDulu(r)); return; }
  // pustaka CDN & font (alamat berversi): simpanan dulu
  e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { if (res.ok || res.type === 'opaque') { const s = res.clone(); caches.open(VERSI).then(c => c.put(r, s)); } return res; })));
});
