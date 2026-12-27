/* mulai.js — urutan saat aplikasi dibuka: tampilkan data terakhir seketika, segarkan di latar. */
(function () {
  var t = Simpan.baca('token'), b = Simpan.baca('boot');
  if (DEMO) { if (t && !/^demo\./.test(t)) t = b = null; } else if (/^demo\./.test(t || '')) t = b = null;
  API.hangatkan();
  var asli = Sesi.masuk; Sesi.masuk = function (a, p) { return asli.call(Sesi, a, p).then(function () { Router.hangat(); }); };
  if (!DEMO && Sso.kembali()) { /* dilanjutkan oleh Sso */ }
  else if (t && b) { API.token = t; Sesi.terapkan(b); Data.pulihkan(); Antre.pulihkan(); Router.kerangka(); Router.tampil(); Sesi.segarkan(); Router.hangat(); } else Router.tampil();
  /* saat kembali ke aplikasi setelah lama ditinggal, segarkan halaman yang terbuka */
  var pergi = 0; document.addEventListener('visibilitychange', function () { if (document.hidden) { pergi = Date.now(); return; } if (Sesi.boot && Date.now() - pergi > 60000 && !st('scan').buka) { Sesi.segarkan(); Router.segarkanDiam(); } });
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.TANPA_SW) navigator.serviceWorker.register('sw.js').catch(function () { });
})();
