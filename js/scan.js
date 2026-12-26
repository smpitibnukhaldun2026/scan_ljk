/* scan.js — kamera dengan 4 titik pojok, penyesuaian titik, tinjauan hasil baca, lalu simpan dan lanjut. */
'use strict';
var Kamera = { v: null, alir: null, loop: 0, cv: document.createElement('canvas'), stabil: 0, lalu: null, sibuk: false, kunciLayar: null };
Halaman.scan = {
  judul: 'Koreksi Scan', muat: muatU,
  tahan: function () { return st('scan').buka; }, keluar: function () { kameraMati(); var s = st('scan'); s.buka = false; s.antre = []; tutupPenuh(); },
  render: function (ctx) {
    if (!ctx.q.u) return pilihUjian('Koreksi Scan', 'Pilih mapel, lalu ujian yang lembarnya ingin dikoreksi.', 'scan', function (u) { return u.jml_soal > u.jml_manual; });
    return ambilU(ctx.q).then(function (d) {
      var kl = st('kscan' + ctx.q.u, { v: kelasAwal(d.u) }).v, semuaSis = d.siswa.length, adaManual = d.soal.some(CC.perluSkor); d.siswa = d.siswa.filter(function (x) { return !kl || x.kelas === kl; });
      var ada = {}; d.nilai.forEach(function (r) { ada[r.nis] = r; }); var n = d.siswa.filter(function (x) { return ada[x.nis]; }).length, s = st('scan', {}); if (s.oto === undefined) s.oto = !!Simpan.baca('oto'); var kr = d.soal.filter(CC.kunciKurang).length;
      if (!d.soal.some(function (q) { return !CC.manual(q); })) return kepala('Koreksi Scan', d.u.nama) + '<div class="badan">' + kosong('pena', 'Tidak ada soal objektif', 'Ujian ini hanya berisi isian dan uraian.', '<a class="tbl utama" href="#/nilai?u=' + d.u.id + '">Input Nilai</a>') + '</div>';
      return kepala('Koreksi Scan', d.u.nama) + '<div class="badan dua"><div><div class="kartu info-mapel"><span><small>Mapel</small><b>' + esc(d.u.mapel) + '</b></span>' + (kodeUjian(d.u) ? '<strong class="kode">' + kodeUjian(d.u) + '</strong>' : '') + '<a class="tbl" href="#/scan">Ganti</a></div>' + (d.u.kelas.length > 1 ? '<div class="tab-scan">' + tabKelas(d.u, kl) + '</div>' : '') + '<div class="kartu maju"><div><strong>' + n + '</strong><span>dari ' + d.siswa.length + ' lembar' + (kl ? ' kelas ' + esc(kl) : '') + ' dinilai</span></div><div class="bar"><i style="width:' + (d.siswa.length ? n / d.siswa.length * 100 : 0) + '%"></i></div></div>' + (kr ? '<p class="catatan">' + kr + ' soal belum punya kunci dan mendapat skor 0. <a href="#/soal?u=' + d.u.id + '">Isi kunci</a></p>' : '') + '<button class="tbl utama besar jumbo" data-aksi="kamera">' + ikon('scan') + 'Buka kamera</button><label class="tbl besar">' + ikon('gambar') + 'Pilih foto dari galeri<input type="file" accept="image/*" multiple hidden data-change="galeri"></label>' + (adaManual ? '<p class="ket sela">Setelah lembar terbaca, isi skor isian dan uraian di layar yang sama, lalu simpan.</p>' : '<label class="centang"><input type="checkbox" data-change="oto"' + (s.oto ? ' checked' : '') + '> Simpan otomatis bila NIS, kode mapel, dan semua jawaban terbaca jelas</label>') + '<div class="kartu tipis"><h3>Agar terbaca tepat</h3><ul><li>Letakkan lembar di tempat terang dan rata.</li><li>Pastikan 4 kotak hitam di pojok terlihat. Titik di layar berubah hijau.</li><li>Untuk lembar kembar, potong dulu menjadi dua.</li></ul></div></div><div><div class="sj"><h2>Belum dinilai</h2><span>' + (d.siswa.length - n) + ' siswa</span></div>' + (d.siswa.length - n ? '<div class="kartu rapat batas">' + d.siswa.filter(function (x) { return !ada[x.nis]; }).map(function (x) { return '<div class="orang"><b>' + esc(x.nama) + '</b><small>' + x.nis + ' · ' + esc(x.kelas) + '</small></div>'; }).join('') + '</div>' : kosong('cek', 'Semua lembar sudah dinilai', '', '<a class="tbl utama" href="#/rekap?u=' + d.u.id + '">Lihat rekap</a>')) + '</div></div>';
    });
  },
  aksi: {
    kelas: function (b) { var ks = st('kscan' + Router.q.u); ks.v = b.dataset.v; ks.p = undefined; Router.tampil(true); }, penuhSkor: function (b) {
      var t = b.closest('.tulis'), i = $('input', t), sama = b.getAttribute('aria-pressed') === 'true'; i.value = sama ? '' : String(b.dataset.v).replace('.', ','); ketikSkor(i); if (sama) return;      // ketuk lagi untuk mengosongkan
      var l = $$('#penuh .tulis'), n = l.slice(l.indexOf(t) + 1).find(function (x) { return !x.classList.contains('sudah'); }); if (n) n.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }, skorScan: function (i) { ketikSkor(i); },
    pilihSiswa: function (b) { pilihSiswa(b.dataset.v); }, gantiSiswa: function () { var s = st('scan'); s.ubah = true; s.cari = ''; panelSiswa(); }, batalGanti: function () { st('scan').ubah = false; panelSiswa(); },
    kelasSiswa: function (e) { st('kscan' + Router.q.u).p = e.value; daftarSiswa(); }, cariSiswa: function (i) { st('scan').cari = i.value; daftarSiswa(); }, semuaKelas: function () { st('kscan' + Router.q.u).p = ''; $('#psiswa select').value = ''; daftarSiswa(); }, besar: function (b) { b.classList.toggle('besar'); },
    kamera: function () { bukaKamera(); }, oto: function (i) { st('scan').oto = i.checked; Simpan.tulis('oto', i.checked); },
    galeri: function (i) { var f = Array.prototype.slice.call(i.files); i.value = ''; if (!f.length) return; var s = st('scan'); s.buka = true; s.dari = 'galeri'; s.antre = f; s.jml = f.length; fotoBerikut(); },
    tutup: function () { selesaiScan(); }, jepret: function () { jepret(); }, senter: function (b) { var t = Kamera.alir && Kamera.alir.getVideoTracks()[0]; if (!t) return; Kamera.nyala = !Kamera.nyala; t.applyConstraints({ advanced: [{ torch: Kamera.nyala }] }).catch(function () { }); b.classList.toggle('aktif', Kamera.nyala); },
    ulangFoto: function () { lanjutScan(); }, lewati: function () { lanjutScan(); }, titik: function () { aturTitik(); }, bacaTitik: function () { var s = st('scan'); prosesFoto(s.foto, s.titik, true); }, simpanScan: function () { simpanScan(); }, pindah: function (b) { pindahUjian(b.dataset.m, b.dataset.v); }
  }
};
function penuh(html, k) { var e = $('#penuh'); e.className = k || ''; e.innerHTML = html; e.hidden = false; document.body.classList.add('ada-penuh'); return e; }
function tutupPenuh() { var e = $('#penuh'); e.hidden = true; e.innerHTML = ''; document.body.classList.remove('ada-penuh'); }
function selesaiScan() { kameraMati(); var s = st('scan'); s.buka = false; s.antre = []; s.foto = null; tutupPenuh(); Router.tampil(true); }
function lanjutScan() { var s = st('scan'); s.foto = null; if (s.dari === 'galeri') fotoBerikut(); else bukaKamera(); }
function dataScan() { var d = Data.lihat('ujian.detail', { id: Router.q.u }); return d && { u: d.ujian, semua: d.soal, soal: d.soal.filter(CC.aktif), siswa: d.siswa, nilai: Data.lihat('nilai.data', { ujian: Router.q.u }) || [] }; }

function kodeUjian(u) { return u.template ? (Sesi.boot.kodeMapel || {})[u.mapel] || '' : ''; }
/* Lembar ternyata milik mapel lain yang juga diampu guru: pindah tanpa memotret ulang */
function cariUjianLain(mapel, d, nis) { var l = Data.lihat('ujian.list', { mapel: mapel }) || [], sis = (Data.lihat('siswa.list', {}) || []).find(function (x) { return x[0] === nis; }); return l.filter(function (u) { return u.template === d.u.template && (!sis || u.kelas.indexOf(sis[2]) > -1); })[0]; }
function pindahUjian(mapel, id) {
  var s = st('scan'), f = s.foto, t = s.titik, dari = s.dari, an = s.antre, jml = s.jml, oto = s.oto; Muat.mulai();
  Promise.all([Q('ujian.detail', { id: id }), Q('nilai.data', { ujian: id }), Q('ujian.list', { mapel: mapel })]).then(function () { Muat.selesai(); Sesi.pilihMapel(mapel); Object.assign(st('scan', {}), { buka: true, dari: dari, antre: an, jml: jml, oto: oto }); history.replaceState(null, '', '#/scan?u=' + id); Router.q = { u: id }; prosesFoto(f, t, true); toast('Pindah ke ' + mapel, 'ok'); }, function (e) { Muat.selesai(); gagal(e); });
}

/* ---------- Kamera ---------- */
function bukaKamera(tunggu) {
  var s = st('scan'); s.buka = true; s.dari = 'kamera';
  penuh('<div class="kam"><video playsinline muted autoplay></video><canvas class="lapis"></canvas><div class="kam-atas"><button class="bulat" data-aksi="tutup" aria-label="Tutup kamera">' + ikon('tutup') + '</button><p role="status">Menyalakan kamera…</p><button class="bulat" data-aksi="senter" aria-label="Senter" hidden>' + ikon('senter') + '</button></div><div class="kam-bawah"><span>' + dataScan().nilai.length + ' dinilai</span><button class="jepret" data-aksi="jepret" aria-label="Ambil foto" disabled></button><span>Otomatis saat 4 titik hijau</span></div></div>', 'gelap');
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return kameraGagal('Peramban ini tidak mendukung kamera. Buka lewat alamat https atau pilih foto dari galeri.');
  var pasang = function (a) {
    var v = $('#penuh video'); if (!v || !s.buka) { a.getTracks().forEach(function (t) { t.stop(); }); Kamera.alir = null; return; }
    Kamera.alir = a; Kamera.v = v; v.srcObject = a; v.onloadedmetadata = function () { v.play(); $('.jepret').disabled = false; Kamera.stabil = 0; Kamera.lalu = null; Kamera.sibuk = tunggu === true; if (tunggu !== true) $('.kam-atas p').textContent = 'Arahkan 4 pojok lembar ke 4 titik'; putar(); };
    var c = a.getVideoTracks()[0].getCapabilities; if (c && a.getVideoTracks()[0].getCapabilities().torch) $('[data-aksi=senter]').hidden = false;
    if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (w) { Kamera.kunciLayar = w; }).catch(function () { });
  };
  if (Kamera.alir && Kamera.alir.active) return pasang(Kamera.alir);        // kamera tetap hidup antarlembar, jadi langsung siap
  navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1440 } } }).then(pasang, function (e) { kameraGagal(e.name === 'NotAllowedError' ? 'Izin kamera ditolak. Izinkan kamera di pengaturan peramban, lalu coba lagi.' : 'Kamera tidak bisa dibuka. Tutup aplikasi lain yang memakai kamera, atau pilih foto dari galeri.'); });
}
function kameraGagal(t) { selesaiScan(); toast(t, 'galat'); }
function kameraMati() { cancelAnimationFrame(Kamera.loop); if (Kamera.alir) Kamera.alir.getTracks().forEach(function (t) { t.stop(); }); Kamera.alir = null; if (Kamera.kunciLayar) { Kamera.kunciLayar.release().catch(function () { }); Kamera.kunciLayar = null; } }
/* Tiap ±130 ms: cari 4 titik, gambar penandanya, dan jepret sendiri bila diam */
function putar() {
  var v = Kamera.v, lp = $('#penuh .lapis'); if (!lp || !v.videoWidth) return; var t0 = performance.now();
  if (t0 - (Kamera.t || 0) > 130 && !Kamera.sibuk) {
    Kamera.t = t0; var k = OMR.ambil(v, v.videoWidth, v.videoHeight, 800, Kamera.cv), q = OMR.cariTitik(k.g, k.w, k.h); gambarTitik(lp, v, k, q);
    if (q) { var g = Kamera.lalu ? Math.max.apply(null, q.map(function (p, i) { return Math.hypot(p[0] - Kamera.lalu[i][0], p[1] - Kamera.lalu[i][1]); })) : 99; Kamera.stabil = g < k.w * 0.012 ? Kamera.stabil + 1 : 0; Kamera.lalu = q; $('.kam-atas p').textContent = Kamera.stabil ? 'Tahan sebentar…' : 'Lembar ditemukan'; if (Kamera.stabil >= 4) { jepret(); return; } }
    else { Kamera.stabil = 0; Kamera.lalu = null; $('.kam-atas p').textContent = 'Arahkan 4 pojok lembar ke 4 titik'; }
  }
  Kamera.loop = requestAnimationFrame(putar);
}
function gambarTitik(lp, v, k, q) {
  var W = lp.clientWidth, H = lp.clientHeight, dp = Math.min(2, window.devicePixelRatio || 1); if (lp.width !== W * dp) { lp.width = W * dp; lp.height = H * dp; } var c = lp.getContext('2d'); c.setTransform(dp, 0, 0, dp, 0, 0); c.clearRect(0, 0, W, H);
  var s = Math.min(W / k.w, H / k.h), ox = (W - k.w * s) / 2, oy = (H - k.h * s) / 2, tt;                             // video ditampilkan utuh (contain)
  if (q) tt = q.map(function (p) { return [ox + p[0] * s, oy + p[1] * s]; });
  else { var iw = k.w * s, ih = k.h * s, h = Math.min(ih * 0.86, iw * 0.88 * 1.468), w = h / 1.468; tt = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (a) { return [W / 2 + a[0] * w / 2, oy + ih / 2 + a[1] * h / 2]; }); }
  c.lineWidth = q ? 3 : 2; c.strokeStyle = q ? '#4ade80' : 'rgba(255,255,255,.75)'; c.fillStyle = q ? 'rgba(74,222,128,.14)' : 'transparent'; c.beginPath(); tt.forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); c.closePath(); if (q) { c.fill(); c.stroke(); }
  tt.forEach(function (p) { c.beginPath(); c.arc(p[0], p[1], q ? 11 : 16, 0, 7); c.stroke(); c.beginPath(); c.arc(p[0], p[1], 4, 0, 7); c.fillStyle = q ? '#4ade80' : '#fff'; c.fill(); });
}
function jepret() { if (Kamera.sibuk || !Kamera.v || !Kamera.v.videoWidth) return; Kamera.sibuk = true; cancelAnimationFrame(Kamera.loop); if (navigator.vibrate) navigator.vibrate(40); var v = Kamera.v, f = OMR.ambil(v, v.videoWidth, v.videoHeight, 2200); prosesFoto(f); }
function fotoBerikut() {
  var s = st('scan'), f = s.antre.shift(); if (!f) { selesaiScan(); toast('Semua foto selesai diproses', 'ok'); return; }
  penuh('<div class="tunggu"><div class="putar"></div><p>Membaca foto ' + (s.jml - s.antre.length) + ' dari ' + s.jml + '…</p></div>');
  createImageBitmap(f, { imageOrientation: 'from-image' }).then(function (b) { var k = OMR.ambil(b, b.width, b.height, 2200); b.close(); prosesFoto(k); }).catch(function (e) { console.error(e); toast('Foto ' + f.name + ' tidak bisa dibaca.', 'galat'); fotoBerikut(); });
}

/* ---------- Baca ---------- */
function prosesFoto(f, titik, paksa) {
  var s = st('scan'), d = dataScan(); if (!d) return selesaiScan(); s.foto = f; titik = titik || OMR.titikFoto(f);
  if (!titik) { s.titik = [[0.12, 0.1], [0.88, 0.1], [0.88, 0.9], [0.12, 0.9]].map(function (p) { return [p[0] * f.w, p[1] * f.h]; }); aturTitik('4 kotak hitam tidak ditemukan. Geser titik ke tengah tiap kotak hitam.'); return; }
  s.titik = titik; s.lurus = OMR.luruskan(f.g, f.w, f.h, titik); var h = s.hasil = OMR.baca(s.lurus, LJK.tata(d.u, d.semua), d.u.opsi); s.jwb = h.jawaban;
  var x = d.siswa.find(function (y) { return y.nis === h.nis; }); s.nis = x && !h.nisRagu ? h.nis : x ? h.nis : ''; s.ubah = false; s.cari = ''; var ks = st('kscan' + Router.q.u); if (x && !ks.v) ks.p = x.kelas;      // lembar biasanya ditumpuk per kelas: kelas terakhir jadi filter awal
  s.lain = h.kode && h.kode !== d.u.kode_ljk ? h.kode : 0; s.tanda = {}; var ak = {}, ku = kodeUjian(d.u); d.soal.forEach(function (q) { ak[q.nomor] = 1; }); Object.keys(s.jwb).forEach(function (n) { if (!ak[n]) delete s.jwb[n]; }); var pk = function (n) { return ak[n]; }; h.ragu = h.ragu.filter(pk); h.ganda = h.ganda.filter(pk);
  s.beda = ku && h.mapel && h.mapel !== '?' && h.mapel !== ku ? h.mapel : ''; s.tanpaKode = ku && (!h.mapel || h.mapel === '?'); h.ragu.forEach(function (n) { s.tanda[n] = 'Kurang jelas, periksa'; }); h.ganda.forEach(function (n) { s.tanda[n] = 'Lebih dari satu jawaban'; });
  s.dobel = x && d.nilai.some(function (r) { return r.nis === h.nis && Object.keys(r.jawaban).length; });
  s.man = {}; s.ketik = false; muatManual();
  if (!paksa && s.oto && !d.soal.some(CC.perluSkor) && x && !h.nisRagu && !h.ragu.length && !h.ganda.length && !s.lain && !s.beda && !s.tanpaKode && !s.dobel && h.kode && !h.kosong) { simpanScan(true); return; }
  tinjau();
}
function tinjau() {
  var s = st('scan'), d = dataScan(), h = s.hasil, n = Object.keys(s.tanda).length;
  var e = penuh('<header class="kepala"><button class="bulat" data-aksi="tutup" aria-label="Tutup">' + ikon('tutup') + '</button><div><h1>Periksa hasil</h1><p>' + esc(d.u.nama) + '</p></div><div class="skor" id="skor"></div></header><div class="badan tinjau"><div class="tj-info">' + (s.lain ? '<p class="catatan bahaya">Lembar ini memakai LJK ' + s.lain + ', sedangkan ujian yang dibuka memakai LJK ' + d.u.kode_ljk + '. Hasil bacanya bisa salah.</p>' : !h.kode ? '<p class="catatan">Kode LJK di bagian bawah lembar tidak terbaca. Pastikan templatenya benar.</p>' : '') + catatanMapel(s, d) + '</div><div class="tj-isi"><div class="kartu form"><div id="psiswa"></div><p class="ket" id="knis"></p></div>' + formManual(d) + '</div><div class="tj-foto"><div class="kertas"><canvas id="cvlurus"></canvas></div><button class="tbl" data-aksi="titik">' + ikon('titik') + 'Atur 4 titik</button></div><div class="tj-jawab">' + (n ? '<p class="catatan">' + n + ' nomor ditandai. Ketuk pilihan untuk memperbaiki.</p>' : '') + infoAnulir(d.soal) + LEGENDA + '<div class="lembar-isi">' + barisJawab(d.soal, s.jwb, d.u.opsi, s.tanda) + '</div></div></div><div class="lekat-bawah"><button class="tbl" data-aksi="ulangFoto">' + (s.dari === 'galeri' ? 'Lewati' : 'Foto ulang') + '</button><button class="tbl utama" data-aksi="simpanScan" id="bsimpan">Simpan dan lanjut</button></div>', 'terang');
  gambarTulisan(d); $$('#penuh [data-input=skorScan]').forEach(tandaCip);
  e.scrollTop = 0; ubahJawab($('.lembar-isi', e), d.soal, s.jwb, function (no) { delete s.tanda[no]; $('[data-jno="' + no + '"]', e).outerHTML = barisJawab(d.soal.filter(function (x) { return x.nomor === no; }), s.jwb, d.u.opsi, s.tanda); skorScan(); gambarLurus(); });
  panelSiswa(); skorScan(); gambarLurus();
}
function catatanMapel(s, d) {
  if (s.tanpaKode) return '<p class="catatan">Kode mapel ' + (s.hasil.mapel ? 'tidak terbaca jelas' : 'tidak diisi siswa') + '. Lembar ini akan disimpan sebagai <b>' + esc(d.u.mapel) + '</b>.</p>';
  if (!s.beda) return '';
  var km = Sesi.boot.kodeMapel || {}, m = Object.keys(km).find(function (k) { return km[k] === s.beda; }), milik = m && Sesi.boot.me.mapel.indexOf(m) > -1, u = milik && cariUjianLain(m, d, s.hasil.nis);
  return '<div class="catatan bahaya"><p>Kode mapel di lembar <b>' + s.beda + (m ? ' (' + esc(m) + ')' : '') + '</b>, sedangkan yang dibuka <b>' + kodeUjian(d.u) + ' (' + esc(d.u.mapel) + ')</b>.' + (m && !milik ? ' Mapel itu tidak Anda ampu.' : !m ? ' Kode itu tidak terdaftar.' : u ? '' : ' Belum ada ujian ' + esc(m) + ' dengan LJK ini.') + '</p>' + (u ? '<button class="tbl" data-aksi="pindah" data-m="' + esc(m) + '" data-v="' + u.id + '">Pindah ke ' + esc(m) + ': ' + esc(u.nama) + '</button>' : '') + '</div>';
}
/* ---------- Skor isian & uraian di layar tinjauan ---------- */
function muatManual() { var s = st('scan'), d = dataScan(), l = s.nis && d.nilai.find(function (r) { return r.nis === s.nis; }); s.man = Object.assign({}, l && l.manual); }
function formManual(d) {
  var q = d.soal.filter(CC.perluSkor), s = st('scan'); if (!q.length) return '';
  return '<section class="nilai-manual"><h3 class="jd-bagian">Isian dan uraian<small>Ketuk skornya, atau ketik</small></h3>' + q.map(function (x) { var v = s.man[x.nomor]; return '<div class="tulis"><button type="button" class="tulis-gbr" data-aksi="besar" aria-label="Perbesar tulisan siswa untuk ' + noSoal(x) + '"><canvas data-tulis="' + x.nomor + '"></canvas></button><div class="tulis-skor"><b>' + (x.lb ? KD[x.tipe] + ' ' + x.lb : TIPE[x.tipe] + ' no ' + x.nomor) + '</b><label><input inputmode="decimal" autocomplete="off" enterkeyhint="next" data-input="skorScan" data-no="' + x.nomor + '" data-nm="' + noSoal(x) + '" data-maks="' + x.bobot + '" value="' + (v === undefined ? '' : String(v).replace('.', ',')) + '" aria-label="Skor ' + noSoal(x) + '"><span>/ ' + nf(x.bobot, 2) + '</span></label><div class="cip-skor" role="group" aria-label="Pilih skor ' + noSoal(x) + '">' + pilihanSkor(x.bobot).map(function (n) { return '<button type="button" data-aksi="penuhSkor" data-v="' + n + '" aria-pressed="' + (v === n) + '">' + nf(n, 2) + '</button>'; }).join('') + '</div></div></div>'; }).join('') + '</section>';
}
/* Skor yang bisa diketuk: 0,1,2,… sampai poin penuh. Poin di atas 10 memakai seperempatan. Nilai lain tetap bisa diketik. */
function pilihanSkor(m) { var h = [], i; if (m > 10) h = [0, 0.25, 0.5, 0.75].map(function (k) { return Math.round(m * k * 2) / 2; }); else for (i = 0; i < m; i++) h.push(i); if (m <= 1) h = [0, m / 2]; h.push(m); return h; }
function tandaCip(i) { var v = st('scan').man[i.dataset.no]; $$('.cip-skor button', i.closest('.tulis')).forEach(function (b) { b.setAttribute('aria-pressed', String(v !== undefined && +b.dataset.v === v)); }); i.closest('.tulis').classList.toggle('sudah', v !== undefined); }
function isiManual() { var s = st('scan'); $$('#penuh [data-input=skorScan]').forEach(function (i) { var v = s.man[i.dataset.no]; i.value = v === undefined ? '' : String(v).replace('.', ','); i.classList.remove('salah'); tandaCip(i); }); }
function gambarTulisan(d) {
  var s = st('scan'), t = LJK.tata(d.u, d.semua), f = s.foto, tk = s.titik; $$('#penuh [data-tulis]').forEach(function (cv) { var e = t.essay.find(function (x) { return x.s.nomor === +cv.dataset.tulis; }); if (!e) { cv.remove(); return; } var g = OMR.potong(f, tk, e.x - 1, e.y - 0.5, e.w + 2, e.h + 1, Math.min(9, 1100 / e.w)); cv.width = g.width; cv.height = g.height; cv.getContext('2d').drawImage(g, 0, 0); });
}
function ketikSkor(i) { var s = st('scan'), t = i.value.trim().replace(',', '.'), v = Number(t), ok = t === '' || (isFinite(v) && v >= 0 && v <= +i.dataset.maks); i.classList.toggle('salah', !ok); s.ketik = true; if (t === '' || !ok) delete s.man[i.dataset.no]; else s.man[i.dataset.no] = v; tandaCip(i); skorScan(); }
document.addEventListener('keydown', function (e) { if (e.key !== 'Enter' || !e.target.matches || !e.target.matches('[data-input=skorScan]')) return; e.preventDefault(); var a = $$('#penuh [data-input=skorScan]'), n = a[a.indexOf(e.target) + 1]; if (n) { n.focus(); n.select(); } else { e.target.blur(); $('#bsimpan').focus(); } });
function infoNis() {
  var s = st('scan'), d = dataScan(), k = $('#knis'), h = s.hasil, ada = s.nis && d.nilai.find(function (r) { return r.nis === s.nis && Object.keys(r.jawaban).length; }), baca = h.nis.replace(/_/g, '?');
  k.className = 'ket' + (!s.nis || ada || h.nisRagu ? ' awas' : '');
  k.textContent = s.ubah ? '' : !s.nis ? (/\d/.test(h.nis) ? 'NIS terbaca "' + baca + '" dan tidak ada di daftar kelas ujian ini.' : 'NIS tidak terbaca.') + ' Pilih siswanya di bawah ini.' : ada ? 'Siswa ini sudah punya nilai ' + nf(ada.nilai) + '. Menyimpan akan menggantinya.' : h.nisRagu && s.nis === h.nis ? 'NIS terbaca ' + s.nis + ', tetapi kurang jelas. Cocokkan dengan nama di lembar.' : s.nis === h.nis ? 'NIS terbaca ' + h.nis : 'Dipilih manual' + (/\d/.test(h.nis) ? '. Di lembar terbaca "' + baca + '".' : '.');
  $('[data-aksi=simpanScan]').disabled = !s.nis || s.ubah;
}
/* ---------- Pilih siswa saat NIS tidak cocok: filter kelas, cari, dan saran NIS yang mirip ---------- */
function panelSiswa() {
  var s = st('scan'), d = dataScan(), ks = st('kscan' + Router.q.u), el = $('#psiswa'), x = s.nis && d.siswa.find(function (y) { return y.nis === s.nis; }), kl = ks.p === undefined ? ks.v || '' : ks.p; el.dataset.nis = s.nis;
  if (x && !s.ubah) el.innerHTML = '<div class="terpilih"><span><small>Siswa</small><b>' + esc(x.nama) + '</b><small>Kelas ' + esc(x.kelas) + ' · NIS ' + esc(x.nis) + '</small></span><button type="button" class="tbl" data-aksi="gantiSiswa">Ganti</button></div>';
  else {
    el.innerHTML = '<div class="bar-siswa' + (d.u.kelas.length > 1 ? '' : ' satu') + '">' + (d.u.kelas.length > 1 ? '<label class="isian"><span>Kelas</span><select data-change="kelasSiswa">' + opsi([['', 'Semua']].concat(d.u.kelas), kl) + '</select></label>' : '') + '<label class="isian"><span>Cari siswa</span><input type="search" data-input="cariSiswa" autocomplete="off" placeholder="Nama atau NIS" value="' + esc(s.cari) + '"></label></div><div class="hasil-siswa"></div>' + (s.ubah ? '<button type="button" class="tbl" data-aksi="batalGanti">Batal ganti</button>' : '');
    daftarSiswa();
  }
  infoNis();
}
function daftarSiswa() {
  var s = st('scan'), d = dataScan(), ks = st('kscan' + Router.q.u), kl = ks.p === undefined ? ks.v || '' : ks.p, c = s.cari.trim().toLowerCase(), nl = {}, MAKS = 60; d.nilai.forEach(function (r) { if (Object.keys(r.jawaban).length) nl[r.nis] = r; });
  var l = d.siswa.filter(function (x) { return !kl || x.kelas === kl; }), mirip = c ? [] : l.map(function (x) { return [jarakNis(s.hasil.nis, x.nis) + (nl[x.nis] ? 0.1 : 0), x]; }).filter(function (a) { return a[0] < 1.5 && a[1].nis !== s.nis; }).sort(function (a, b) { return a[0] - b[0]; }).slice(0, 3).map(function (a) { return a[1]; });
  if (c) l = l.filter(function (x) { return (x.nama + ' ' + x.nis).toLowerCase().indexOf(c) > -1; });
  l = l.filter(function (x) { return !nl[x.nis]; }).concat(l.filter(function (x) { return nl[x.nis]; }));                       // yang belum dinilai lebih dulu
  var br = function (x) { return '<button type="button" class="orang" data-aksi="pilihSiswa" data-v="' + esc(x.nis) + '"><span><b>' + esc(x.nama) + '</b><small>' + esc(x.kelas) + ' · ' + esc(x.nis) + '</small></span>' + (nl[x.nis] ? '<small>Sudah dinilai</small>' : '') + '</button>'; };
  $('.hasil-siswa').innerHTML = (mirip.length ? '<h4>NIS paling mirip</h4>' + mirip.map(br).join('') : '') + (l.length ? '<h4>' + (c ? l.length + ' siswa cocok' : (kl ? 'Kelas ' + esc(kl) : 'Semua kelas') + ' · ' + l.length + ' siswa') + '</h4>' + l.slice(0, MAKS).map(br).join('') + (l.length > MAKS ? '<p class="ket">' + (l.length - MAKS) + ' siswa lain tidak ditampilkan. Pilih kelas atau ketik namanya.</p>' : '') : '<p class="ket">Tidak ada siswa yang cocok' + (kl ? ' di kelas ' + esc(kl) : '') + '.</p>' + (kl && d.u.kelas.length > 1 ? '<button type="button" class="tbl" data-aksi="semuaKelas">Cari di semua kelas</button>' : ''));
  $('.hasil-siswa').scrollTop = 0;
}
function pilihSiswa(nis) {
  var s = st('scan'), d = dataScan(), x = d.siswa.find(function (y) { return y.nis === nis; }), ks = st('kscan' + Router.q.u); if (!x) return;
  s.nis = nis; s.ubah = false; s.cari = ''; if (!ks.v) ks.p = x.kelas; if (!s.ketik) { muatManual(); isiManual(); } panelSiswa(); skorScan();
}
/* Selisih digit antara NIS terbaca dan NIS siswa; '_' = digit yang tidak terbaca */
function jarakNis(a, b) {
  if (!/\d/.test(a)) return 9; var p = [], i, j; for (j = 0; j <= b.length; j++) p[j] = j;
  for (i = 1; i <= a.length; i++) { var q = [i]; for (j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : a[i - 1] === '_' ? 0.3 : 1)); p = q; }
  return p[b.length] - (a.indexOf(b) === 0 || b.indexOf(a) === 0 ? 0.5 : 0);
}
function skorScan() { var s = st('scan'), d = dataScan(), r = CC.rekap(d.soal, s.jwb, s.man), kr = d.soal.filter(function (x) { return CC.perluSkor(x) && s.man[x.nomor] === undefined; }).length, b = $('#bsimpan'); if (b) b.textContent = kr ? 'Simpan, ' + kr + ' skor menyusul' : 'Simpan dan lanjut'; $('#skor').innerHTML = '<b>' + nf(r.total, 2) + '</b><small>dari ' + nf(r.maks, 2) + '</small>'; }
function gambarLurus() {
  var s = st('scan'), d = dataScan(), cv = $('#cvlurus'), g = s.kLurus && s.kLurus.o === s.lurus ? s.kLurus.cv : (s.kLurus = { o: s.lurus, cv: OMR.keKanvas(s.lurus) }).cv; cv.width = OMR.LW; cv.height = OMR.LH; var c = cv.getContext('2d'); c.drawImage(g, 0, 0); c.lineWidth = 4; var kn = {}; d.soal.forEach(function (x) { kn[x.nomor] = x; });
  s.hasil.bulatan.forEach(function (b) { var r = 14, silang = false; if (b.no === undefined) { if (!b.pilih) return; c.strokeStyle = '#5b3fd9'; } else { if (!kn[b.no]) return; var x = kn[b.no], j = s.jwb[b.no] || '', on = x.tipe === 'PGK' ? j[b.sub] === b.v : j.indexOf(b.v) > -1, k = x.tipe === 'PGK' ? x.kunci[b.sub] === b.v : x.kunci.indexOf(b.v) > -1; if (!on && (!k || x.anulir)) return; var w = x.anulir || !x.kunci ? '107,114,128' : on && k ? '22,163,74' : on ? '220,38,38' : '245,158,11'; c.strokeStyle = 'rgb(' + w + ')'; if (!on) r = 12; else { c.beginPath(); c.arc(b.px, b.py, r, 0, 7); c.fillStyle = 'rgba(' + w + ',.72)'; c.fill(); if (!k && x.kunci && !x.anulir) silang = true; } }
    c.beginPath(); c.arc(b.px, b.py, r, 0, 7); c.stroke();
    if (silang) { c.save(); c.strokeStyle = '#fff'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(b.px - 5, b.py - 5); c.lineTo(b.px + 5, b.py + 5); c.moveTo(b.px + 5, b.py - 5); c.lineTo(b.px - 5, b.py + 5); c.stroke(); c.restore(); } });
}
function simpanScan(oto) {
  var s = st('scan'), d = dataScan(), id = Router.q.u, nis = s.nis; if (!nis) return; var er = $('#penuh .nilai-manual input.salah'); if (er) { toast('Skor ' + er.dataset.nm + ' harus 0 sampai ' + nf(er.dataset.maks, 2) + '.', 'galat'); er.focus(); return; } var x = d.siswa.find(function (y) { return y.nis === nis; });
  var mn = {}; d.soal.filter(CC.perluSkor).forEach(function (q) { mn[q.nomor] = s.man[q.nomor] === undefined ? '' : s.man[q.nomor]; });
  Antre.taruh(id, { nis: nis, jawaban: s.jwb, manual: Object.keys(mn).length ? mn : undefined, sumber: 'scan' }); var lr = s.lurus;
  setTimeout(function () { try { var k = OMR.keKanvas(lr), c = document.createElement('canvas'); c.width = 840; c.height = Math.round(840 * OMR.LH / OMR.LW); c.getContext('2d').drawImage(k, 0, 0, c.width, c.height); Antre.foto(id, nis, c.toDataURL('image/jpeg', 0.6).split(',')[1]); } catch (e) { console.error(e); } }, 30);
  var r = CC.rekap(d.soal, s.jwb, s.man); toast(x.nama + ': ' + nf(r.total, 2) + ' dari ' + nf(r.maks, 2) + (r.status === 'lengkap' ? ', nilai ' + nf(r.nilai) : ', skor manual belum lengkap') + (oto === true ? ' (otomatis)' : ''), 'ok');
  if (s.dari === 'kamera') { tungguGanti(); } else lanjutScan();
}
/* Setelah menyimpan, kamera menunggu lembar diganti agar lembar yang sama tidak terjepret dua kali */
function tungguGanti() { bukaKamera(true); var n = 0, cek = function () { var v = $('#penuh video'); if (!v) return; if (!v.videoWidth) return setTimeout(cek, 100); var k = OMR.ambil(v, v.videoWidth, v.videoHeight, 800, Kamera.cv); if (!OMR.cariTitik(k.g, k.w, k.h) || ++n > 40) { Kamera.sibuk = false; Kamera.stabil = 0; } else { $('.kam-atas p').textContent = 'Tersimpan. Ganti ke lembar berikutnya'; setTimeout(cek, 200); } }; setTimeout(cek, 400); }

/* ---------- Atur 4 titik dengan jari ---------- */
function aturTitik(pesan) {
  var s = st('scan'), f = s.foto; penuh('<div class="kam"><canvas class="lapis atur" tabindex="0" aria-label="Foto lembar dengan 4 titik yang bisa digeser"></canvas><canvas class="lup" width="220" height="220" hidden></canvas><div class="kam-atas"><button class="bulat" data-aksi="tutup" aria-label="Tutup">' + ikon('tutup') + '</button><p role="status">' + (pesan || 'Geser titik ke tengah tiap kotak hitam') + '</p><span class="bulat polos"></span></div><div class="kam-bawah"><button class="tbl" data-aksi="ulangFoto">' + (s.dari === 'galeri' ? 'Lewati' : 'Foto ulang') + '</button><button class="tbl" data-putar>Putar titik</button><button class="tbl utama" data-aksi="bacaTitik">Baca lembar</button></div></div>', 'gelap');
  var cv = $('.atur'), lup = $('.lup'), W, H, r, ox, oy, pil = -1;
  var gbr = function () { var dp = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dp; cv.height = H * dp; var c = cv.getContext('2d'); c.scale(dp, dp); r = Math.min((W - 40) / f.w, (H - 180) / f.h); ox = (W - f.w * r) / 2; oy = 70 + (H - 180 - f.h * r) / 2; c.drawImage(f.cv, ox, oy, f.w * r, f.h * r); var p = s.titik.map(function (t) { return [ox + t[0] * r, oy + t[1] * r]; }); c.strokeStyle = '#4ade80'; c.lineWidth = 2; c.beginPath(); p.forEach(function (q, i) { c[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); c.closePath(); c.stroke(); p.forEach(function (q, i) { c.beginPath(); c.arc(q[0], q[1], 16, 0, 7); c.fillStyle = 'rgba(74,222,128,.35)'; c.fill(); c.stroke(); c.fillStyle = '#052e16'; c.font = '700 13px system-ui'; c.textAlign = 'center'; c.fillText(i + 1, q[0], q[1] + 4.5); }); };
  var pos = function (e) { var b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  cv.onpointerdown = function (e) { var p = pos(e), m = 1e9; s.titik.forEach(function (t, i) { var j = Math.hypot(ox + t[0] * r - p[0], oy + t[1] * r - p[1]); if (j < m) { m = j; pil = i; } }); if (m > 60) pil = -1; else { cv.setPointerCapture(e.pointerId); cv.onpointermove(e); } };
  cv.onpointermove = function (e) { if (pil < 0) return; var p = pos(e), t = [Math.min(f.w - 1, Math.max(0, (p[0] - ox) / r)), Math.min(f.h - 1, Math.max(0, (p[1] - oy) / r))]; s.titik[pil] = t; gbr(); lup.hidden = false; lup.className = 'lup' + (p[0] < W / 2 ? ' kanan' : ''); var c = lup.getContext('2d'), n = f.w * 0.06; c.fillStyle = '#000'; c.fillRect(0, 0, 220, 220); c.drawImage(f.cv, t[0] - n, t[1] - n, n * 2, n * 2, 0, 0, 220, 220); c.strokeStyle = '#4ade80'; c.lineWidth = 2; c.beginPath(); c.moveTo(110, 70); c.lineTo(110, 150); c.moveTo(70, 110); c.lineTo(150, 110); c.stroke(); };
  cv.onpointerup = cv.onpointercancel = function () { pil = -1; lup.hidden = true; }; $('[data-putar]').onclick = function () { s.titik.push(s.titik.shift()); gbr(); }; gbr(); window.onresize = function () { if ($('.atur') === cv) gbr(); };
}
