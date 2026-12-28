/* sw.js — menyimpan berkas tampilan agar aplikasi terbuka cepat dan bisa dipasang di HP.
   Naikkan VERSI setiap kali ada berkas tampilan yang berubah, supaya HP pengguna ikut diperbarui.
   Data dari server (Apps Script) tidak pernah disimpan di sini. */
var VERSI = '1.16.0-1', NAMA = 'scan-jawaban-' + VERSI;
var BERKAS = ['./', 'css/style.css', 'manifest.json', 'ikon/ikon.svg', 'ikon/ikon-192.png',
  'js/config.js', 'js/ikon.js', 'js/logika.js', 'js/inti.js', 'js/demo.js', 'js/pdf.js', 'js/ljk.js', 'js/omr.js', 'js/berkas.js', 'js/halaman.js', 'js/halaman-ujian.js', 'js/scan.js', 'js/mulai.js'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(NAMA).then(function (c) { return Promise.all(BERKAS.map(function (u) { return c.add(new Request(u, { cache: 'reload' })).catch(function () { }); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x.indexOf('scan-jawaban-') === 0 && x !== NAMA; }).map(function (x) { return caches.delete(x); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  /* Halaman: ambil yang terbaru dulu, pakai simpanan saat tanpa internet */
  if (r.mode === 'navigate') { e.respondWith(fetch(r).catch(function () { return caches.match('./', { cacheName: NAMA }); })); return; }
  /* Berkas lain: tampilkan simpanan seketika, perbarui di latar untuk pembukaan berikutnya */
  e.respondWith(caches.open(NAMA).then(function (c) {
    return c.match(r).then(function (ada) {
      var baru = fetch(r, { cache: 'no-cache' }).then(function (x) { if (x.ok) c.put(r, x.clone()); return x; });
      if (ada) { e.waitUntil(baru.catch(function () { })); return ada; }
      return baru;
    });
  }));
});
