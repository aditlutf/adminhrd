/* Service worker Flyer Maker Shelter (hrdcentral.cloud/flyer-maker/).
 * Lingkupnya hanya folder /flyer-maker/ -> tidak memengaruhi /goda/ atau /absenmaganghub/.
 * Strategi: jaringan dulu (selalu dapat versi terbaru), cache sebagai cadangan saat offline.
 * Setiap rilis: samakan VERSION dengan VERSION di app.js (dicek CEK_SKRIP.js).
 */
const VERSION = 'flyer-maker-1.2';
const PHOTOS = ['driver_pria', 'driver_wanita', 'pabrik_pria', 'produksi_wanita', 'operator_wanita', 'kantor_pria', 'kantor_pria2',
  'kantor_wanita', 'security_pria', 'security_wanita', 'cs_pria', 'cs_wanita', 'fnb'];
const PRECACHE = ['./', 'index.html', 'app.js', 'data.js', 'render.js', 'config.js', 'copy.js', 'manifest.webmanifest',
  'assets/fonts/Arimo.woff2', 'assets/frames/loker.png', 'assets/frames/walkin.png', 'assets/logo_white.png',
  'assets/icon.png', 'assets/icon-192.png', 'assets/icon-512.png', 'assets/icon-maskable-512.png', 'assets/apple-touch-icon.png']
  .concat(PHOTOS.map(p => 'assets/photos/' + p + '.jpg'), PHOTOS.map(p => 'assets/thumbs/' + p + '.jpg'));

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // Hanya hapus cache milik Flyer Maker versi lama; cache aplikasi lain di domain yang sama dibiarkan.
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.indexOf('flyer-maker-') === 0 && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true })
      .then(hit => hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())))
  );
});
