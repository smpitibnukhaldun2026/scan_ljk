/* inti.js — mesin aplikasi: klien API, cache tampil-dulu-segarkan-di-latar, antrean simpan nilai, router instan, dan sesi. */
'use strict';
var CFG = window.CONFIG || {}, DEMO = !/^https:\/\/script\.google\.com\/.+\/exec$/.test(CFG.GAS_URL || '') && !/^http:\/\/localhost/.test(CFG.GAS_URL || '');
var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function uid() { return window.crypto && crypto.randomUUID ? crypto.randomUUID() : 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12); }
var BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'], HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
function tgl(s) { var p = String(s).split('-'); return new Date(+p[0], p[1] - 1, +p[2]); }
function isoTgl(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function tglIndo(s) { if (!/^\d{4}-\d\d-\d\d/.test(s)) return s || ''; var d = tgl(s.slice(0, 10)); return d.getDate() + ' ' + BLN[d.getMonth()] + ' ' + d.getFullYear(); }
function nf(n, d) { return Number(n || 0).toLocaleString('id-ID', { maximumFractionDigits: d === undefined ? 1 : d }); }
var Simpan = {
  baca: function (k, t) { try { return JSON.parse((t || localStorage).getItem('sj_' + k)); } catch (e) { return null; } },
  tulis: function (k, v, t) { try { (t || localStorage).setItem('sj_' + k, JSON.stringify(v)); } catch (e) { } },
  hapus: function (k, t) { try { (t || localStorage).removeItem('sj_' + k); } catch (e) { } }
};

/* ---------- Umpan balik ---------- */
var Muat = { n: 0, mulai: function () { if (!this.n++) document.body.classList.add('memuat'); }, selesai: function () { if (--this.n <= 0) { this.n = 0; document.body.classList.remove('memuat'); } } };
var tToast; function toast(t, jenis) { var e = $('#toast'); e.textContent = t; e.className = 'toast tampil ' + (jenis || ''); clearTimeout(tToast); tToast = setTimeout(function () { e.className = 'toast'; }, jenis === 'galat' ? 5000 : 2600); }
function gagal(e) { if (e && e.code === 'AUTH_REQUIRED') return; toast((e && e.message) || 'Terjadi kesalahan.', 'galat'); }
var Dialog = {
  buka: function (html, kirim, kelas) {
    var d = $('#dialog'); d.className = kelas || ''; d.innerHTML = '<form method="dialog" novalidate>' + html + '</form>'; if (!d.open) d.showModal();
    var f = $('form', d); f.onsubmit = function (e) { e.preventDefault(); if (!kirim) return Dialog.tutup(); var r = kirim(new FormData(f), f); if (r && r.catch) { var b = $('button[type=submit]', f); if (b) b.disabled = true; r.catch(function (er) { if (b) b.disabled = false; Dialog.galat(f, er); }); } }; return f;
  },
  tutup: function () { var d = $('#dialog'); if (d.open) d.close(); d.innerHTML = ''; },
  galat: function (f, er) { $$('.salah', f).forEach(function (x) { x.remove(); }); var ada = false; Object.keys(er.fields || {}).forEach(function (k) { var i = $('[data-isian="' + k + '"]', f); if (i) { ada = true; i.insertAdjacentHTML('beforeend', '<small class="salah">' + esc(er.fields[k]) + '</small>'); } }); if (!ada) gagal(er); },
  tanya: function (judul, isi, tombol, bahaya) { return new Promise(function (ok) { var f = Dialog.buka('<h2>' + esc(judul) + '</h2><p>' + esc(isi) + '</p><div class="aksi-dlg"><button type="button" class="tbl" data-batal>Batal</button><button type="submit" class="tbl ' + (bahaya ? 'bahaya' : 'utama') + '">' + esc(tombol) + '</button></div>', function () { ok(true); Dialog.tutup(); }); $('[data-batal]', f).onclick = function () { ok(false); Dialog.tutup(); }; }); }
};

/* ---------- Pasang aplikasi ke layar utama ---------- */
var Pasang = {
  ajakan: null,                                                        // ajakan resmi dari Chrome/Edge; Safari dan Firefox tidak memilikinya
  terpasang: function () { return navigator.standalone === true || ['standalone', 'fullscreen', 'minimal-ui'].some(function (m) { return matchMedia('(display-mode: ' + m + ')').matches; }); },
  tombol: function () { return this.terpasang() ? '' : '<div class="pasang-app"><button type="button" class="tbl besar" data-aksi="pasang">' + ikon('unduh') + 'Pasang aplikasi</button><p class="kecil">Agar bisa dibuka langsung dari layar utama, tanpa Play Store.</p></div>'; },
  sembunyi: function () { $$('.pasang-app').forEach(function (e) { e.remove(); }); },
  jalankan: function () {
    var a = this.ajakan; if (!a) return this.panduan();
    this.ajakan = null; a.prompt(); a.userChoice.then(function (r) { if (r && r.outcome === 'accepted') Pasang.sembunyi(); }).catch(function () { });      // satu ajakan hanya bisa dipakai sekali
  },
  panduan: function () {
    var u = navigator.userAgent, ios = /iPad|iPhone|iPod/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1), android = /Android/.test(u), dalam = /FBAN|FBAV|Instagram|Line\/|; wv\)/.test(u), b = function (l) { return '<ol class="cara-pasang">' + l.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol>'; };
    var isi = dalam ? b(['Tekan menu <b>⋮</b> atau <b>…</b> di pojok layar.', 'Pilih <b>Buka di ' + (ios ? 'Safari' : 'Chrome') + '</b>.', 'Tekan lagi tombol <b>Pasang aplikasi</b> di sana.'])
      : ios ? b(['Buka alamat ini di <b>Safari</b>.', 'Tekan tombol <b>Bagikan</b> (kotak dengan panah ke atas).', 'Gulir, lalu pilih <b>Tambahkan ke Layar Utama</b>.', 'Tekan <b>Tambah</b>.'])
      : android ? b(['Buka alamat ini di <b>Chrome</b>.', 'Tekan menu <b>⋮</b> di kanan atas.', 'Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.', 'Tekan <b>Instal</b>.'])
      : b(['Buka alamat ini di <b>Chrome</b> atau <b>Edge</b>.', 'Klik ikon <b>Instal</b> di ujung kanan kolom alamat, atau menu <b>⋮</b> lalu cari pilihan <b>Instal</b>.', 'Klik <b>Instal</b>.']);
    Dialog.buka('<h2>Pasang aplikasi</h2><p>' + (dalam ? 'Halaman ini terbuka di dalam aplikasi lain, jadi belum bisa dipasang.' : 'Ikuti langkah ini. Cukup sekali saja.') + '</p>' + isi + (dalam || ios ? '' : '<p class="kecil">Sudah pernah dipasang? Buka lewat ikon Scan Jawaban di layar utama.</p>') + '<div class="aksi-dlg"><button type="submit" class="tbl utama">Mengerti</button></div>');
  }
};
window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); Pasang.ajakan = e; });
window.addEventListener('appinstalled', function () { Pasang.ajakan = null; Pasang.sembunyi(); toast('Aplikasi terpasang. Buka dari layar utama.', 'ok'); });

/* ---------- Klien API ---------- */
var BACA = {}; 'auth.config auth.boot ujian.list ujian.detail nilai.data kop.data siswa.list guru.list mapel.list template.list setelan.data master.data arsip.list arsip.ujian arsip.detail arsip.hitung'.split(' ').forEach(function (a) { BACA[a] = 1; });
var AMAN_ULANG = { 'nilai.simpan': 1, 'scan.arsip': 1 };           // berkunci ujian + NIS, mengulang tidak menggandakan data
function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
ApiError.prototype = Object.create(Error.prototype);
var API = {
  token: '',
  panggil: function (action, payload, o) {
    o = o || {}; var self = this, p = Object.assign({}, payload), req = { action: action, token: this.token, payload: p };
    if (o.sesudah) p._sesudah = o.sesudah;
    if (!o.diam) Muat.mulai();
    return this._kirim(req, o, 0).then(function (res) {
      if (!o.diam) Muat.selesai();
      if (res.tokenBaru) Sesi.simpanToken(res.tokenBaru);
      if (!res.ok) { var er = res.error || {}; if (er.code === 'AUTH_REQUIRED') Sesi.berakhir(er.message); throw new ApiError(er.code, er.message, er.fields); }
      if (!BACA[action] && action !== 'batch' && action !== 'scan.arsip') Data.setelahTulis(action, o.sesudah, res.sesudah);
      return o.lengkap ? res : res.data;
    }, function (e) { if (!o.diam) Muat.selesai(); throw e; });
  },
  _kirim: function (req, o, n) {
    if (DEMO) return Demo.kirim(req);
    var self = this, ctrl = new AbortController(), batas = setTimeout(function () { ctrl.abort(); }, o.batas || 45000), ulang = BACA[req.action] || AMAN_ULANG[req.action] || req.action === 'batch';
    return fetch(CFG.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), redirect: 'follow', signal: ctrl.signal })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (res) { clearTimeout(batas); if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && n < 3) return jeda(700 * (n + 1)).then(function () { return self._kirim(req, o, n + 1); }); return res; },
        function (e) { clearTimeout(batas); if (ulang && n < 2) return jeda(600 * (n + 1)).then(function () { return self._kirim(req, o, n + 1); }); throw new ApiError('JARINGAN', e && e.name === 'AbortError' ? 'Server tidak merespons. Coba lagi.' : 'Tidak dapat terhubung ke server.'); });
  },
  hangatkan: function () { if (DEMO) return; try { fetch(CFG.GAS_URL + '?w=1', { mode: 'no-cors' }).catch(function () { }); } catch (e) { } }
};

/* ---------- Lapisan data ---------- */
function hashData(d) { var s = JSON.stringify(d) || '', h = 5381; for (var i = 0; i < s.length; i++) h = (h << 5) + h + s.charCodeAt(i) | 0; return h; }
/* Baca yang wajib diambil ulang setelah aksi tulis tertentu; sisanya tetap tampil seketika lalu disegarkan di latar */
var DAMPAK = { 'nilai.simpan': /^$/, 'nilai.hapus': /^(nilai\.data|ujian\.list)/, 'soal.simpan': /^(nilai\.data|ujian)/, 'ujian.simpan': /^ujian/, 'ujian.hapus': /^ujian/, 'kop.simpan': /^(kop|ujian\.detail)/, 'template.simpan': /^(template|ujian|kop)/, 'template.hapus': /^template/, 'mapel.simpan': /^/, 'mapel.hapus': /^mapel/, 'siswa.impor': /^(siswa|ujian)/, 'siswa.simpan': /^(siswa|ujian)/, 'siswa.hapus': /^(siswa|ujian)/, 'guru.simpan': /^(guru|mapel)/, 'setelan.simpan': /^setelan/, 'setelan.sandi': /^$/, 'migrasi.pindai': /^$/, 'master.simpan': /^(master|auth\.config)/, 'master.pindai': /^$/, 'master.sinkron': /^(siswa|guru|ujian|master)/, 'arsip.buat': /^/, 'arsip.kembali': /^/ };
var Data = {
  c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
  kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
  ambil: function (a, p) {
    var k = this.kunci(a, p), e = this.c[k]; this.dipakai[k] = 1;
    if (e && !e.tulis) { if (e.basi || Date.now() - e.t > this.SEGAR) this._jaringan(a, p, k, true); return Promise.resolve(e.d); }
    return this._jaringan(a, p, k, false);
  },
  lihat: function (a, p) { var e = this.c[this.kunci(a, p)]; return e && e.d; },
  isi: function (a, p, d) { this.c[this.kunci(a, p)] = { d: d, t: Date.now(), h: hashData(d) }; this.simpanSesi(); },
  _jaringan: function (a, p, k, latar) {
    var self = this, ep = this.epoch; if (this.inflight[k]) return this.inflight[k];
    var pr = this._antre(a, p, latar).then(function (d) {
      if (self.inflight[k] === pr) delete self.inflight[k];
      if (ep !== self.epoch && latar) return d;
      var lama = self.c[k], h = hashData(d); self.c[k] = { d: d, t: Date.now(), h: h, basi: ep !== self.epoch }; self.simpanSesi();
      if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
      return d;
    }, function (er) { if (self.inflight[k] === pr) delete self.inflight[k]; if (latar) return null; throw er; });
    return (this.inflight[k] = pr);
  },
  _antre: function (a, p, diam) { var self = this; return new Promise(function (ok, no) { if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); } self.antre.push({ a: a, p: p, ok: ok, no: no, diam: diam }); }); },
  _kirimAntre: function () {                                         // semua baca pada saat yang sama → 1 perjalanan
    var q = this.antre; this.antre = null;
    while (q && q.length) (function (paket) {
      if (paket.length === 1) return API.panggil(paket[0].a, paket[0].p, { diam: paket[0].diam }).then(paket[0].ok, paket[0].no);
      API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p || {} }; }) }, { diam: paket.every(function (j) { return j.diam; }) }).then(function (h) {
        paket.forEach(function (j, i) { var r = h[i] || {}, e = r.error || {}; if (r.tokenBaru) Sesi.simpanToken(r.tokenBaru); if (r.ok) j.ok(r.data); else { if (e.code === 'AUTH_REQUIRED') Sesi.berakhir(e.message); j.no(new ApiError(e.code, e.message)); } });
      }, function (e) { paket.forEach(function (j) { j.no(e); }); });
    })(q.splice(0, 10));
  },
  setelahTulis: function (aksi, minta, hasil) {
    this.epoch++; this.inflight = {}; var c = this.c, self = this, re = DAMPAK[aksi];
    Object.keys(c).forEach(function (k) { c[k].basi = true; if (!re || re.test(k)) c[k].tulis = true; });
    (hasil || []).forEach(function (r, i) { if (r && r.ok && minta && minta[i]) self.isi(minta[i][0], minta[i][1], r.data); });
  },
  segarkanSemua: function () { this.epoch++; this.inflight = {}; this.c = {}; Simpan.hapus('swr', sessionStorage); },
  prefetch: function (daftar, segera) { var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1], k, true); }); }; if (segera) f(); else (window.requestIdleCallback || function (g) { setTimeout(g, 400); })(f, { timeout: 1500 }); },
  simpanSesi: debounce(function () { var o = {}, c = Data.c; Object.keys(c).sort(function (a, b) { return c[b].t - c[a].t; }).slice(0, 30).forEach(function (k) { if (!c[k].tulis) o[k] = c[k]; }); Simpan.tulis('swr', o, sessionStorage); }, 1000),
  pulihkan: function () { var o = Simpan.baca('swr', sessionStorage) || {}; Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; }); }
};
function Q(a, p) { return Data.ambil(a, p); }
function T(a, p, o) { return API.panggil(a, p, o); }

/* ---------- Antrean nilai: layar berubah seketika, pengiriman digabung di latar, aman bila sinyal putus ---------- */
var Antre = {
  uid: '', tunda: {}, kirimkan: {}, jalan: false, putus: false, t: 0, arsip: [], arsipJalan: false,
  taruh: function (ujian, row) {
    var k = ujian + '|' + row.nis, l = this.tunda[k] || { nis: row.nis }; if (row.jawaban) { l.jawaban = row.jawaban; l.sumber = row.sumber; } if (row.manual) l.manual = Object.assign({}, l.manual, row.manual);
    this.tunda[k] = l; this._lokal(ujian, row); this.simpan(); this.jadwal(700);
  },
  _lokal: function (ujian, row) {                                    // perbarui cache agar semua halaman langsung melihat nilai baru
    var d = Data.lihat('ujian.detail', { id: ujian }), n = Data.lihat('nilai.data', { ujian: ujian }); if (!d || !n) return;
    n = n.slice(); var i = n.findIndex(function (r) { return r.nis === row.nis; }), l = i < 0 ? { nis: row.nis, jawaban: {}, manual: {}, sumber: 'manual' } : Object.assign({}, n[i]);
    if (row.jawaban) { l.jawaban = CC.rapikanJawaban(d.soal, row.jawaban, d.ujian.opsi); l.sumber = row.sumber || 'manual'; }
    if (row.manual) { l.manual = Object.assign({}, l.manual, row.manual); Object.keys(l.manual).forEach(function (k) { if (l.manual[k] === '') delete l.manual[k]; }); }
    var s = CC.rekap(d.soal, l.jawaban, l.manual); l.objektif = s.objektif; l.total = s.total; l.nilai = s.nilai; l.status = s.status;
    if (i < 0) n.push(l); else n[i] = l; Data.isi('nilai.data', { ujian: ujian }, n);
  },
  jumlah: function () { return Object.keys(this.tunda).length + Object.keys(this.kirimkan).length + this.arsip.length; },
  simpan: function () { Simpan.tulis('antre_' + this.uid, Object.assign({}, this.kirimkan, this.tunda)); this.tanda(); },
  pulihkan: function () { this.uid = Sesi.boot.me.id; this.kirimkan = {}; this.tunda = Simpan.baca('antre_' + this.uid) || {}; if (this.jumlah()) this.jadwal(300); this.tanda(); },
  jadwal: function (ms) { clearTimeout(this.t); var s = this; this.t = setTimeout(function () { s.kirim(); }, ms); },
  kirim: function () {
    var s = this, k = Object.keys(this.tunda); if (this.jalan || !k.length || !API.token) return;
    var uj = k[0].split('|')[0], ambil = k.filter(function (x) { return x.indexOf(uj + '|') === 0; }).slice(0, 30); this.kirimkan = {}; ambil.forEach(function (x) { s.kirimkan[x] = s.tunda[x]; delete s.tunda[x]; });
    this.jalan = true; this.tanda();
    var m = Sesi.mapel, ses = [['nilai.data', { ujian: uj }]]; if (m) ses.push(['ujian.list', { mapel: m }]);
    return T('nilai.simpan', { ujian: uj, rows: ambil.map(function (x) { return s.kirimkan[x]; }) }, { diam: true, sesudah: ses }).then(function (h) {
      s.jalan = false; s.putus = false; s.kirimkan = {};
      Object.keys(s.tunda).forEach(function (x) { var p = x.split('|'); s._lokal(p[0], s.tunda[x]); });      // ketikan yang masuk selama pengiriman jangan hilang
      s.simpan(); if (h.tolak.length) toast('NIS tidak terdaftar: ' + h.tolak.join(', '), 'galat'); if (Object.keys(s.tunda).length) s.jadwal(50); else s.kirimArsip();
    }, function (e) {
      s.jalan = false; var sementara = e.code === 'JARINGAN' || e.code === 'SERVER_BUSY' || e.code === 'SERVER' || e.code === 'AUTH_REQUIRED';
      if (sementara) { Object.keys(s.kirimkan).forEach(function (x) { s.tunda[x] = Object.assign({}, s.kirimkan[x], s.tunda[x], { manual: Object.assign({}, s.kirimkan[x].manual, (s.tunda[x] || {}).manual) }); }); s.putus = true; s.jadwal(8000); }
      else gagal(e);
      s.kirimkan = {}; s.simpan();
    });
  },
  foto: function (ujian, nis, jpg) { this.arsip.push({ ujian: ujian, nis: nis, jpg: jpg, n: 0 }); this.tanda(); if (!this.jalan && !Object.keys(this.tunda).length) this.kirimArsip(); },
  kirimArsip: function () { var s = this, a = this.arsip[0]; if (!a || this.arsipJalan) return; this.arsipJalan = true; T('scan.arsip', { ujian: a.ujian, nis: a.nis, jpg: a.jpg }, { diam: true }).then(function () { s.arsip.shift(); }, function () { if (++a.n > 2) { s.arsip.shift(); toast('Foto NIS ' + a.nis + ' gagal diarsipkan. Nilainya tetap tersimpan.', 'galat'); } }).then(function () { s.arsipJalan = false; s.tanda(); if (s.arsip.length) setTimeout(function () { s.kirimArsip(); }, 200); }); },
  tanda: function () { var e = $('#antre'), n = this.jumlah(); if (!e) return; e.hidden = !n; e.className = this.putus ? 'putus' : ''; e.textContent = this.putus ? n + ' belum terkirim, mencoba lagi' : 'Menyimpan ' + n + '…'; }
};
window.addEventListener('online', function () { Antre.jadwal(200); });
window.addEventListener('beforeunload', function (e) { if (Antre.arsip.length || (Halaman[Router.id] && Halaman[Router.id].kotor && Halaman[Router.id].kotor())) { e.preventDefault(); e.returnValue = ''; } });

/* ---------- Sesi ---------- */
var Sesi = {
  boot: null, mapel: '', kelas: '',                                  // kelas = filter kelas untuk semua daftar ujian
  simpanToken: function (t) { API.token = t; Simpan.tulis('token', t); },
  terapkan: function (b) {
    this.boot = b; Simpan.tulis('boot', b); var m = Simpan.baca('mapel');
    this.mapel = b.me.mapel.indexOf(this.mapel) > -1 ? this.mapel : b.me.mapel.indexOf(m) > -1 ? m : b.me.mapel.length === 1 ? b.me.mapel[0] : '';
    if (b.kelas.indexOf(this.kelas) < 0) this.kelas = '';
    if (b.awal) { var k = Data.kunci('ujian.list', { mapel: b.awal.mapel }); if (!Data.c[k] || Data.c[k].tulis) Data.isi('ujian.list', { mapel: b.awal.mapel }, b.awal.ujian); }
  },
  admin: function () { return this.boot && this.boot.me.peran === 'admin'; },
  pilihMapel: function (m) { this.mapel = m; Simpan.tulis('mapel', m); HST = {}; },
  masuk: function (aksi, p) {                                        // login + seluruh kerangka dalam 1 perjalanan
    var s = this; Data.segarkanSemua();
    return T(aksi, p, { lengkap: true, sesudah: [['auth.boot', {}]] }).then(function (r) { Data.segarkanSemua(); s.simpanToken(r.data.token); var b = r.sesudah && r.sesudah[0]; return b && b.ok ? b.data : T('auth.boot', {}); })
      .then(function (b) { s.terapkan(b); Antre.pulihkan(); Router.kerangka(); location.hash = s.mapel || !b.me.mapel.length ? '#/beranda' : '#/mapel'; Router.tampil(); });
  },
  segarkan: function () { var s = this, lama = this.boot, l = hashData(this.boot); return API.panggil('auth.boot', {}, { diam: true }).then(function (b) { if (s.boot && s.boot.me.id === lama.me.id && hashData(b) !== l) { s.terapkan(b); Router.kerangka(); Router.segarkanDiam(); } }).catch(function () { }); },
  berakhir: function (msg) { if (!this.boot && !API.token) return; this.bersih(); toast(msg || 'Sesi berakhir.', 'galat'); location.hash = '#/masuk'; Router.tampil(); },
  bersih: function () { this.boot = null; this.mapel = this.kelas = ''; API.token = ''; HST = {}; Router.kerangka(); ['token', 'boot'].forEach(function (k) { Simpan.hapus(k); }); Data.segarkanSemua(); },
  keluar: function () { var s = this, f = function () { s.bersih(); Simpan.hapus('antre_' + Antre.uid); Antre.tunda = {}; Antre.arsip = []; Antre.tanda(); location.hash = '#/masuk'; Router.tampil(); }; if (Antre.jumlah()) Dialog.tanya('Masih ada nilai yang belum terkirim', 'Bila keluar sekarang, ' + Antre.jumlah() + ' data yang belum terkirim akan hilang.', 'Tetap keluar', true).then(function (y) { if (y) f(); }); else f(); }
};

/* ---------- Login bersama: guru masuk di Master Data, lalu kembali ke sini membawa kode sekali pakai ---------- */
var Sso = {
  mulai: function (alamat) { var s = uid(); Simpan.tulis('sso', { s: s, t: Date.now() }); location.href = alamat + s; },
  kembali: function () {                                             // mengembalikan true bila halaman ini dibuka dari Master Data
    var q = new URLSearchParams(location.search), kode = q.get('sso_kode'), w = Simpan.baca('sso'); if (!kode) return false;
    Simpan.hapus('sso'); history.replaceState(null, '', location.pathname + '#/masuk');      // kode tidak tertinggal di riwayat
    if (!w || w.s !== q.get('sso_state') || Date.now() - w.t > 900000) { Router.tampil(); toast('Login dibatalkan. Silakan masuk lagi.', 'galat'); return true; }
    $('#isi').innerHTML = '<div class="login"><div class="login-atas"><div class="logo">' + ikon('scan') + '</div><h1>Scan Jawaban</h1><p role="status">Memeriksa akun sekolah Anda…</p></div></div>'; document.body.dataset.hal = 'masuk';
    Sesi.masuk('auth.sso', { kode: kode }).catch(function (e) { Router.tampil(); gagal(e); }); return true;
  }
};

/* ---------- Router ---------- */
var Halaman = {}, HST = {};
function st(id, awal) { return HST[id] || (HST[id] = awal || {}); }      // filter & isian per halaman tetap ada saat kembali
var Router = {
  id: '', q: {}, seq: 0,
  urai: function () { var h = location.hash.replace(/^#\/?/, '').split('?'), q = {}; new URLSearchParams(h[1] || '').forEach(function (v, k) { q[k] = v; }); return { id: h[0] || 'beranda', q: q }; },
  ke: function (h) { if (location.hash === h) this.tampil(); else location.hash = h; },
  tampil: function (diam) {
    var r = this.urai(), id = Halaman[r.id] ? r.id : 'beranda', s = this, lama = Halaman[this.id];
    if (!Sesi.boot && id !== 'masuk') { id = 'masuk'; r.q = {}; }
    if (Sesi.boot && id === 'masuk') id = 'beranda';
    var h = Halaman[id]; if (h.admin && !Sesi.admin()) { id = 'beranda'; h = Halaman[id]; }
    if (Sesi.boot && !Sesi.mapel && Sesi.boot.me.mapel.length && !h.bebas) { id = 'mapel'; h = Halaman[id]; }
    if (!diam && lama && lama.keluar) lama.keluar();
    if (!diam) Data.dipakai = {};
    this.id = id; this.q = r.q; var seq = ++this.seq, ctx = { q: r.q, basi: function () { return seq !== s.seq; } }, isi = $('#isi'), sudah = false;
    document.body.dataset.hal = id; if (!diam) this.navAktif(id, h);
    var tk = diam ? 0 : setTimeout(function () { if (!sudah && seq === s.seq) { isi.innerHTML = '<div class="rangka"><i></i><i></i><i></i><i></i></div>'; window.scrollTo(0, 0); } }, 90);
    return Promise.resolve().then(function () { return h.render(ctx); }).then(function (html) {
      if (seq !== s.seq) return; sudah = true; clearTimeout(tk); var y = window.scrollY;
      isi.innerHTML = '<div class="hal' + (diam ? '' : ' masuk') + '">' + html + '</div>'; window.scrollTo(0, diam ? y : 0);
      if (h.pasang) h.pasang(ctx, isi.firstChild); if (!diam) document.title = (h.judul ? h.judul + ' · ' : '') + 'Scan Jawaban';
    }, function (e) { if (seq !== s.seq) return; sudah = true; clearTimeout(tk); if (e.code === 'AUTH_REQUIRED') return; console.error(e); isi.innerHTML = '<div class="hal">' + kepala(h.judul || '') + '<div class="kosong">' + ikon('awas') + '<h3>Data belum bisa dimuat</h3><p>' + esc(e instanceof ApiError ? e.message : 'Terjadi kesalahan di halaman ini.') + '</p><button class="tbl utama" data-aksi="ulang">Coba lagi</button></div></div>'; });
  },
  segarkanDiam: debounce(function () { var a = document.activeElement, h = Halaman[Router.id]; if ($('#dialog').open || (a && a.closest && a.closest('#isi') && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)) || (h && h.tahan && h.tahan())) return; Router.tampil(true); }, 120),
  navAktif: function (id, h) { $$('.nav a').forEach(function (a) { var n = a.dataset.id; if (n === id || n === h.induk) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); },
  kerangka: function () { document.body.classList.toggle('dalam', !!Sesi.boot); if (window.gambarNav) gambarNav(); },
  hangat: function () {                                              // ambil lebih dulu data yang hampir pasti dibuka
    if (!Sesi.boot) return; var m = Sesi.boot.me.mapel, d = m.slice(0, 5).map(function (x) { return ['ujian.list', { mapel: x }]; }); d.push(['siswa.list', {}], ['template.list', {}], ['kop.data', {}]); if (Sesi.admin()) d.push(['guru.list', {}], ['mapel.list', {}], ['setelan.data', {}], ['master.data', {}]);
    Data.prefetch(d); if (Sesi.mapel) Q('ujian.list', { mapel: Sesi.mapel }).then(function (l) { var x = []; l.slice(0, 4).forEach(function (u) { x.push(['ujian.detail', { id: u.id }], ['nilai.data', { ujian: u.id }]); }); Data.prefetch(x); }).catch(function () { });
  }
};
window.addEventListener('hashchange', function () { Dialog.tutup(); Router.tampil(); });
document.addEventListener('click', function (e) {
  var b = e.target.closest('[data-aksi]'); if (!b || b.disabled) return; var n = b.dataset.aksi, h = Halaman[Router.id] || {}, f = (h.aksi && h.aksi[n]) || Umum[n]; if (f) { if (b.tagName === 'A') e.preventDefault(); f(b, e); }
});
['input', 'change'].forEach(function (ev) { document.addEventListener(ev, function (e) { var b = e.target.closest('[data-' + ev + ']'); if (!b) return; var h = Halaman[Router.id] || {}, f = h.aksi && h.aksi[b.dataset[ev]]; if (f) f(b, e); }); });
/* Niat: kursor mendekat atau jari menyentuh tautan → data diambil sebelum klik selesai */
['mouseover', 'touchstart', 'focusin'].forEach(function (ev) { document.addEventListener(ev, function (e) { var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a || !Sesi.boot || !Sesi.mapel) return; var h = a.getAttribute('href').slice(2).split('?'), q = {}; new URLSearchParams(h[1] || '').forEach(function (v, k) { q[k] = v; }); var d = Halaman[h[0]]; if (d && d.muat) Data.prefetch(d.muat(q), true); }, { passive: true }); });
var Umum = { pasang: function () { Pasang.jalankan(); }, ulang: function () { Router.tampil(); }, kembali: function () { if (history.length > 1) history.back(); else Router.ke('#/beranda'); }, tutupDialog: function () { Dialog.tutup(); }, keluar: function () { Sesi.keluar(); } };
