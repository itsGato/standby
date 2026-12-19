const VERSION = 'standby-mod-v6';
const CORE = [
  './', './index.html', './manifest.json',
  './icon-192.png', './icon-512.png',
  './src/styles.css', './src/main.js', './src/state.js', './src/storage.js',
  './src/utils.js', './src/audio.js', './src/clocks.js', './src/weather.js',
  './src/photos.js', './src/timer.js', './src/calendar.js', './src/world.js',
  './src/info.js', './src/ambient.js', './src/alarms.js', './src/bigclock.js',
  './src/settings.js', './src/calendarExport.js', './src/ui.js', './favicon.ico', './src/backup.js', './src/cookies.js', './src/govee.js'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()).catch(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== VERSION).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  e.respondWith(
    fetch(req, { cache:'no-store' })
      .then(res => {
        if (res && res.status === 200) { const c = res.clone(); caches.open(VERSION).then(cache => cache.put(req, c)); }
        return res;
      })
      .catch(() => caches.match(req).then(hit => hit || caches.match('./index.html')))
  );
});
self.addEventListener('message', e => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });
