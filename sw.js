/* sw.js — menyimpan aset aplikasi agar terbuka instan. Data dari Apps Script tidak pernah disimpan di sini. Naikkan VERSI setiap rilis. */
var VERSI = 'sj-1.12.0', ASET = ['./', 'css/style.css?v=1.12.0', 'manifest.json', 'ikon/ikon.svg'].concat(['ikon', 'logika', 'inti', 'demo', 'pdf', 'ljk', 'omr', 'berkas', 'halaman', 'halaman-ujian', 'scan', 'mulai'].map(function (f) { return 'js/' + f + '.js?v=1.12.0'; }));
self.addEventListener('install', function (e) { e.waitUntil(caches.open(VERSI).then(function (c) { return c.addAll(ASET); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== VERSI && x.indexOf('sj-') === 0; }).map(function (x) { return caches.delete(x); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  var jaringan = function () { return fetch(e.request).then(function (r) { if (r.ok) { var s = r.clone(); caches.open(VERSI).then(function (c) { c.put(e.request, s); }); } return r; }); };
  if (e.request.mode === 'navigate' || /config\.js$/.test(u.pathname)) e.respondWith(jaringan().catch(function () { return caches.match(e.request, { ignoreSearch: true }).then(function (r) { return r || caches.match('./'); }); }));
  else e.respondWith(caches.match(e.request).then(function (r) { return r || jaringan(); }));
});
