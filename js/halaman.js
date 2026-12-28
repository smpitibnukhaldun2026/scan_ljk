/* halaman.js — halaman umum: masuk, pilih mapel, beranda, kalender, pesan, siswa, guru, kop, pengaturan. */
'use strict';
var TIPE = { PG: 'Pilihan ganda', PGK: 'PGK kategori', PGK_MCMA: 'PGK MCMA', ISIAN: 'Isian', URAIAN: 'Uraian' };
var MENU = [
  ['ujian', 'soal', 'Bank Soal', 'Soal dan kunci', 'ungu'], ['kop', 'kop', 'Kop Lembar', 'Atur kop sekolah', 'oranye', 1], ['template', 'cetak', 'Template LJK', 'Lembar jawaban', 'biru'],
  ['scan', 'scan', 'Koreksi Scan', 'Foto lembar', 'hijau'], ['nilai', 'pena', 'Input Nilai', 'Isian dan uraian', 'merah'], ['rekap', 'grafik', 'Rekap & Ekspor', 'Excel dan PDF', 'kuning'],
  ['arsip', 'jam', 'Arsip Semester', 'Nilai semester lalu', 'ungu'], ['siswa', 'siswa', 'Data Siswa', 'NIS dan nama', 'toska'], ['guru', 'guru', 'Data Guru', 'Akun dan mapel', 'ungu', 1], ['kodemapel', 'buku', 'Data Mapel', 'Kode untuk LJK', 'oranye', 1], ['master', 'segar', 'Master Data', 'Sinkron siswa, guru', 'hijau', 1], ['atur', 'atur', 'Pengaturan', 'Mapel dan akun', 'biru']
];
function menuKu() { return MENU.filter(function (m) { return !m[5] || Sesi.admin(); }); }
function kepala(judul, sub, kanan) { return '<header class="kepala"><button class="bulat" data-aksi="kembali" aria-label="Kembali">' + ikon('kiri') + '</button><div><h1>' + esc(judul) + '</h1>' + (sub ? '<p>' + esc(sub) + '</p>' : '') + '</div>' + (kanan || '') + '</header>'; }
function kosong(ik, judul, isi, tombol) { return '<div class="kosong">' + ikon(ik) + '<h3>' + judul + '</h3><p>' + isi + '</p>' + (tombol || '') + '</div>'; }
function pil(t, w) { return '<span class="pil ' + (w || '') + '">' + t + '</span>'; }
function opsi(a, v) { return a.map(function (x) { x = Array.isArray(x) ? x : [x, x]; return '<option value="' + esc(x[0]) + '"' + (String(x[0]) === String(v) ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join(''); }
function isian(nama, label, v, o) { o = o || {}; return '<label class="isian" data-isian="' + nama + '"><span>' + label + '</span><input name="' + nama + '" value="' + esc(v) + '" type="' + (o.tipe || 'text') + '"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + (o.x || '') + '>' + (o.ket ? '<small>' + o.ket + '</small>' : '') + '</label>'; }
function aksiDlg(t) { return '<div class="aksi-dlg"><button type="button" class="tbl" data-aksi="tutupDialog">Batal</button><button type="submit" class="tbl utama">' + (t || 'Simpan') + '</button></div>'; }
function inisial(n) { return String(n || '?').split(/\s+/).slice(0, 2).map(function (x) { return x[0]; }).join('').toUpperCase(); }
function gambarNav() {
  var b = [['beranda', 'rumah', 'Beranda'], ['kalender', 'kalender', 'Kalender'], ['pesan', 'pesan', 'Pesan'], ['lainnya', 'lain', 'Lainnya']], li = function (x, k) { return '<a href="#/' + x[0] + '" data-id="' + x[0] + '"' + (k ? ' class="' + k + '"' : '') + '>' + ikon(x[1]) + '<span>' + x[2] + '</span></a>'; };
  $('#nav').innerHTML = !Sesi.boot ? '' : '<div class="merek">' + ikon('scan') + 'Scan Jawaban</div>' + b.slice(0, 3).map(function (x) { return li(x); }).join('') + menuKu().map(function (m) { return li(m, 'lebar'); }).join('') + li(b[3], 'hp');
}
/* Pemberitahuan dihitung dari daftar ujian, tanpa panggilan tambahan */
function pesanUjian(l) {
  var kini = isoTgl(new Date()), p = [];
  l.forEach(function (u) {
    var n = u.stat ? u.stat.n : 0, sisa = Math.max(0, u.jml_siswa - n), be = u.stat ? n - u.stat.lengkap : 0;
    if (!u.jml_soal) p.push([u, 'soal', 'Belum ada soal', 'Isi soal dan kuncinya.', '#/soal?u=' + u.id]);
    else if (u.tanpa_kunci) p.push([u, 'kunci', u.tanpa_kunci + ' soal belum punya kunci', 'Soal tanpa kunci mendapat skor 0.', '#/soal?u=' + u.id]);
    if (u.jml_soal && u.tanggal <= kini && sisa) p.push([u, 'scan', sisa + ' lembar belum dinilai', n + ' dari ' + u.jml_siswa + ' siswa sudah masuk.', '#/scan?u=' + u.id]);
    if (be) p.push([u, 'pena', be + ' siswa menunggu nilai manual', 'Skor isian atau uraian belum lengkap.', '#/nilai?u=' + u.id]);
  }); return p;
}
function kartuUjian(u, ke) {
  var d = tgl(u.tanggal), kini = isoTgl(new Date()), n = u.stat ? u.stat.n : 0, t = u.tanggal > kini ? ['Akan datang', 'ungu'] : u.tanggal === kini ? ['Hari ini', 'hijau'] : n && n >= u.jml_siswa ? u.stat.lengkap < n ? ['Nilai manual', 'oranye'] : ['Selesai', 'hijau'] : ['Perlu koreksi', 'oranye'];
  return '<a class="ujian" href="' + (ke || '#/soal?u=') + u.id + '"><span class="tgl ' + t[1] + '"><b>' + BLN[d.getMonth()].slice(0, 3) + '</b><strong>' + d.getDate() + '</strong><i>' + HARI[d.getDay()] + '</i></span><span class="info"><b>' + esc(u.nama) + '</b><small><em>' + ikon('siswa') + esc(u.kelas.join(', ')) + '</em>' + (u.jam ? '<em>' + ikon('jam') + esc(u.jam) + '</em>' : '') + (u.ruang ? '<em>' + ikon('lokasi') + esc(u.ruang) + '</em>' : '') + '</small><small><em>' + ikon('soal') + u.jml_soal + ' soal</em>' + (n ? n + '/' + u.jml_siswa + ' dinilai' : '') + '</small></span>' + pil(t[0], t[1]) + '</a>';
}
/* Filter kelas bersama: sekali dipilih, berlaku di Beranda, Bank Soal, Kalender, Pesan, dan pemilih ujian */
function pilihKelas(label) { return '<label class="' + (label ? 'isian' : 'pilih-kelas') + '">' + (label ? '<span>Kelas</span>' : '') + '<select data-kelas aria-label="Filter kelas">' + opsi([['', 'Semua kelas']].concat(Sesi.boot.kelas), Sesi.kelas) + '</select></label>'; }
function saringKelas(l) { return Sesi.kelas ? l.filter(function (u) { return u.kelas.indexOf(Sesi.kelas) > -1; }) : l; }
function kelasAwal(u) { return Sesi.kelas && u.kelas.indexOf(Sesi.kelas) > -1 ? Sesi.kelas : ''; }
function kosongKelas(ap) { return '<div class="kosong">' + ikon('cari') + '<h3>Tidak ada ' + ap + ' untuk kelas ' + esc(Sesi.kelas) + '</h3><p>Pilih kelas lain di atas.</p></div>'; }
document.addEventListener('change', function (e) { if (!e.target.matches || !e.target.matches('[data-kelas]')) return; Sesi.kelas = e.target.value; e.target.blur(); Router.tampil(true); });
function daftarUjian() { return Q('ujian.list', { mapel: Sesi.mapel }); }
/* Halaman yang membutuhkan ujian menampilkan pemilih bila belum ada yang dipilih */
function pilihUjian(judul, ket, id, saring) {
  return daftarUjian().then(function (l) { l = saring ? l.filter(saring) : l; var ada = l.length; l = saringKelas(l); return kepala(judul, Sesi.mapel) + '<div class="badan"><div class="bar-saring">' + pilihMapelBar() + pilihKelas(1) + '</div><p class="ket">' + ket + '</p>' + (l.length ? '<div class="daftar">' + l.map(function (u) { return kartuUjian(u, '#/' + id + '?u='); }).join('') + '</div>' : ada ? kosongKelas('ujian') : kosong('soal', 'Belum ada ujian yang siap', 'Buat ujian dan isi soalnya di Bank Soal.', '<a class="tbl utama" href="#/ujian">Buka Bank Soal</a>')) + '</div>'; });
}
/* Pemilih mapel: guru hanya melihat mapel yang diampunya */
function pilihMapelBar() { var m = Sesi.boot.me.mapel, k = Sesi.boot.kodeMapel || {}; if (m.length < 2 && !Sesi.admin()) return ''; return '<label class="isian bar-mapel"><span>Mapel</span><select id="pmapel">' + opsi(m.map(function (x) { return [x, x + (k[x] ? ' (kode ' + k[x] + ')' : '')]; }), Sesi.mapel) + '</select></label>'; }
document.addEventListener('change', function (e) { if (e.target.id !== 'pmapel') return; Sesi.pilihMapel(e.target.value); e.target.blur(); Router.tampil(true); });
/* Bar kelas dan ujian di halaman yang membuka satu ujian (Rekap, Input Nilai). Pilihan mapel hanya untuk admin. */
function layakBuka(hal, u) { return hal === 'rekap' ? !!(u.stat && u.stat.n) : u.jml_soal > 0; }
function barUjian(hal, d, kelas) {
  var m = Sesi.boot.me.mapel, l = d.daftar.filter(function (u) { return u.id === d.u.id || (layakBuka(hal, u) && (!kelas || u.kelas.indexOf(kelas) > -1)); }); if (!l.some(function (u) { return u.id === d.u.id; })) l = [d.u].concat(l);
  return '<div class="bar-ujian' + (Sesi.admin() ? '' : ' guru') + '">' + (Sesi.admin() ? '<label class="isian"><span>Mapel</span><select data-bar="mapel">' + opsi(m.indexOf(d.u.mapel) < 0 ? [d.u.mapel].concat(m) : m, d.u.mapel) + '</select></label>' : '') + '<label class="isian"><span>Kelas</span><select data-bar="kelas">' + opsi([['', 'Semua kelas']].concat(Sesi.boot.kelas), kelas) + '</select></label><label class="isian lebar-bar"><span>Ujian</span><select data-bar="ujian">' + opsi(l.map(function (u) { return [u.id, u.nama]; }), d.u.id) + '</select></label></div>';
}
/* Buka ujian terbaru yang sesuai mapel dan kelas; bila tidak ada, tampilkan daftar ujiannya */
function bukaUjianCocok(hal, l) {
  var u = saringKelas(l).filter(function (x) { return layakBuka(hal, x); })[0]; if (!u) { toast('Belum ada ujian yang sesuai' + (Sesi.kelas ? ' untuk kelas ' + Sesi.kelas : '') + '.'); return Router.ke('#/' + hal); }
  delete HST[hal + u.id]; Router.ke('#/' + hal + '?u=' + u.id);
}
document.addEventListener('change', function (e) {
  var t = e.target, j = t.dataset && t.dataset.bar, hal = Router.id, id = Router.q.u, a, v; if (!j) return; v = t.value; t.blur(); a = Data.lihat('ujian.detail', { id: id });
  if (j === 'ujian') { delete HST[hal + v]; return Router.ke('#/' + hal + '?u=' + v); }
  if (j === 'mapel') { Sesi.pilihMapel(v); return Q('ujian.list', { mapel: v }).then(function (l) { if (Router.id === hal && Router.q.u === id && Sesi.mapel === v) bukaUjianCocok(hal, l); }).catch(gagal); }
  Sesi.kelas = v; if (!v || (a && a.ujian.kelas.indexOf(v) > -1)) { st(hal + id).kelas = v; return Router.tampil(true); }
  bukaUjianCocok(hal, Data.lihat('ujian.list', { mapel: Sesi.mapel }) || []);
});
function muatD(q) { return q.u ? muatU(q).concat([['ujian.list', { mapel: Sesi.mapel }]]) : muatU(q); }
/* Data ujian beserta daftar ujian semapel, dalam satu perjalanan */
function ambilD(q) {
  return Promise.all([ambilU(q), Q('ujian.list', { mapel: Sesi.mapel })]).then(function (h) {
    var d = h[0]; d.daftar = h[1]; if (d.u.mapel === Sesi.mapel || Sesi.boot.me.mapel.indexOf(d.u.mapel) < 0) return d;
    Sesi.mapel = d.u.mapel; Simpan.tulis('mapel', d.u.mapel); return Q('ujian.list', { mapel: d.u.mapel }).then(function (l) { d.daftar = l; return d; });      // ujian dibuka lewat tautan mapel lain
  });
}
function muatU(q) { return q.u ? [['ujian.detail', { id: q.u }], ['nilai.data', { ujian: q.u }]] : [['ujian.list', { mapel: Sesi.mapel }]]; }
function ambilU(q) { return Promise.all(muatU(q).map(function (x) { return Q(x[0], x[1]); })).then(function (h) { return { u: h[0].ujian, semua: h[0].soal, soal: h[0].soal.filter(CC.aktif), siswa: h[0].siswa, nilai: h[1] }; }); }
function batang(bin, label, satuan) {
  var m = Math.max.apply(null, bin.concat(1)), w = 100 / bin.length;
  return '<div class="batang" role="img" aria-label="' + esc(label.map(function (l, i) { return l + ': ' + bin[i]; }).join(', ')) + '">' + bin.map(function (n, i) { return '<div style="width:' + w + '%" title="' + esc(label[i]) + ': ' + nf(n) + ' ' + satuan + '"><b>' + (n ? nf(n) : '') + '</b><i style="height:' + (n ? Math.max(3, n / m * 122) : 0) + 'px"></i><span>' + esc(label[i]) + '</span></div>'; }).join('') + '</div>';
}
var LBL = ['0-9', '10-19', '20-29', '30-39', '40-49', '50-59', '60-69', '70-79', '80-89', '90-100'];

/* ================= MASUK ================= */
Halaman.masuk = {
  judul: 'Masuk', bebas: true,
  render: function () {
    var isi = DEMO ? '<p>Mode demo memakai data contoh. Pilih peran untuk mencoba.</p><button class="tbl utama besar" data-aksi="demo" data-v="g-1">Masuk sebagai guru</button><button class="tbl besar" data-aksi="demo" data-v="g-admin">Masuk sebagai admin</button><p class="kecil">Isi URL backend di js/config.js untuk memakai data asli.</p>'
      : '<p>Masuk dengan akun Google yang sudah didaftarkan admin sekolah.</p><div id="gbtn"><div class="rangka-btn"></div></div><details' + (location.hash.indexOf('admin') > -1 ? ' open' : '') + '><summary>Masuk sebagai admin dengan sandi</summary><form id="fdarurat">' + isian('user', 'Nama pengguna', 'admin', { x: ' autocomplete="username"' }) + isian('pass', 'Kata sandi', '', { tipe: 'password', x: ' autocomplete="current-password"' }) + '<button class="tbl utama besar">Masuk</button></form></details>';
    return '<div class="login"><div class="login-atas"><div class="logo">' + ikon('scan') + '</div><h1>Scan Jawaban</h1><p>Koreksi lembar jawaban dengan kamera ponsel.</p></div><div class="login-isi">' + isi + Pasang.tombol() + '</div></div>';
  },
  pasang: function () {
    if (DEMO) return; API.hangatkan();
    $('#fdarurat').onsubmit = function (e) { e.preventDefault(); var b = $('button', this), f = new FormData(this); b.disabled = true; Sesi.masuk('auth.darurat', { user: f.get('user'), pass: f.get('pass') }).catch(function (er) { b.disabled = false; gagal(er); }); };
    var kotak = $('#gbtn');
    Q('auth.config', {}).then(function (c) {
      if (c.sso) { kotak.insertAdjacentHTML('beforebegin', '<button type="button" class="tbl utama besar" id="bsso">' + ikon('guru') + 'Login dengan SSO</button>'); $('#bsso').onclick = function () { this.disabled = true; Sso.mulai(c.sso); }; if (!c.clientId) { kotak.innerHTML = ''; return; } }
      if (!c.clientId) { kotak.innerHTML = '<p class="catatan">Login Google belum diatur. Admin dapat masuk dengan sandi di bawah.</p>'; $('.login details').open = true; return; }
      var gbr = function () { google.accounts.id.initialize({ client_id: c.clientId, callback: function (r) { kotak.classList.add('sibuk'); Sesi.masuk('auth.google', { credential: r.credential }).catch(function (e) { kotak.classList.remove('sibuk'); gagal(e); }); } }); kotak.innerHTML = ''; google.accounts.id.renderButton(kotak, { theme: 'filled_blue', size: 'large', shape: 'pill', text: 'signin_with', locale: 'id', width: 280 }); };
      if (window.google && google.accounts) return gbr(); var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = gbr; s.onerror = function () { kotak.innerHTML = '<p class="catatan">Tombol Google tidak dapat dimuat. Periksa koneksi internet.</p>'; }; document.head.appendChild(s);
    }).catch(function (e) { kotak.innerHTML = '<p class="catatan">' + esc(e.message) + '</p><button class="tbl" data-aksi="ulang">Coba lagi</button>'; });
  },
  aksi: { demo: function (b) { b.disabled = true; Sesi.masuk('auth.demo', { id: b.dataset.v }).catch(function (e) { b.disabled = false; gagal(e); }); } }
};
Halaman.mapel = {
  judul: 'Pilih mapel', bebas: true,
  render: function () { return '<div class="login"><div class="login-atas"><h1>Halo, ' + esc(Sesi.boot.me.nama) + '</h1><p>Pilih mata pelajaran yang ingin dibuka.</p></div><div class="login-isi pilih-mapel">' + Sesi.boot.me.mapel.map(function (m) { return '<button class="mapel' + (m === Sesi.mapel ? ' aktif' : '') + '" data-aksi="pilih" data-v="' + esc(m) + '">' + ikon('buku') + '<span>' + esc(m) + '</span>' + ikon('kanan') + '</button>'; }).join('') + '<p class="kecil">Bisa diganti kapan saja lewat nama mapel di beranda.</p></div></div>'; },
  aksi: { pilih: function (b) { Sesi.pilihMapel(b.dataset.v); Router.ke('#/beranda'); Router.hangat(); } }
};

/* ================= BERANDA ================= */
Halaman.beranda = {
  bebas: true, muat: function () { return Sesi.mapel ? [['ujian.list', { mapel: Sesi.mapel }]] : []; },
  render: function () {
    return (Sesi.mapel ? daftarUjian() : Promise.resolve([])).then(function (l) {
      var kini = isoTgl(new Date()), dt = saringKelas(l).filter(function (u) { return u.tanggal >= kini; }).reverse().slice(0, 4), ps = pesanUjian(l).length, t = l.filter(function (u) { return u.stat && u.stat.n; })[0], j = new Date().getHours();
      var h = '<header class="atas"><div class="baris"><div><h1>Scan Jawaban</h1><p class="halo">Halo, ' + esc(Sesi.boot.me.nama.split(' ')[0]) + '</p><p>Selamat ' + (j < 11 ? 'pagi' : j < 15 ? 'siang' : j < 18 ? 'sore' : 'malam') + '!</p></div><a class="bel" href="#/pesan" aria-label="' + ps + ' pemberitahuan">' + ikon('bel') + (ps ? '<b>' + ps + '</b>' : '') + '</a><a class="avatar" href="#/atur" aria-label="Profil dan pengaturan">' + esc(inisial(Sesi.boot.me.nama)) + '</a></div>' + (Sesi.mapel ? '<a class="ganti" href="#/mapel">' + ikon('buku') + esc(Sesi.mapel) + (Sesi.boot.me.mapel.length > 1 ? '<em>Ganti</em>' : '') + '</a>' : '') + '<div class="cari">' + ikon('cari') + '<input id="cari" type="search" placeholder="Cari ujian, NIS, atau nama siswa" aria-label="Cari" data-input="cari" autocomplete="off"></div></header><div id="hasil" hidden></div><div id="utama">';
      h += '<section><div class="sj"><h2>Akses Cepat</h2></div><div class="grid">' + menuKu().concat([['kalender', 'kalender', 'Kalender', 'Jadwal ujian', 'ungu'], ['pesan', 'pesan', 'Pesan', 'Perlu tindakan', 'oranye']]).map(function (m) { return kartuMenu(m); }).join('') + '</div></section>';
      if (Sesi.admin() && (!Sesi.boot.jmlSiswa || !Sesi.boot.me.mapel.length)) h += '<section><div class="langkah"><h2>Mulai dari sini</h2><a href="#/siswa">' + ikon(Sesi.boot.jmlSiswa ? 'cek' : 'siswa') + 'Unggah daftar siswa (NIS, nama, kelas)</a><a href="#/guru">' + ikon(Sesi.boot.me.mapel.length ? 'cek' : 'guru') + 'Daftarkan guru dan mapel yang diampu</a><a href="#/template">' + ikon('cetak') + 'Buat template LJK</a></div></section>';
      h += '<div class="dua"><section><div class="sj"><h2>Ujian Mendatang</h2>' + pilihKelas() + '<a href="#/kalender">Kalender</a></div>' + (dt.length ? '<div class="daftar">' + dt.map(function (u) { return kartuUjian(u); }).join('') + '</div>' : '<div class="kartu tipis"><p>Belum ada ujian terjadwal' + (Sesi.kelas ? ' untuk kelas ' + esc(Sesi.kelas) : '') + '.</p>' + (Sesi.mapel ? '<a class="tbl" href="#/ujian?baru=1">' + ikon('tambah') + 'Buat ujian</a>' : '') + '</div>') + '</section>';
      if (t) h += '<section><div class="sj"><h2>Sebaran Nilai</h2><a href="#/rekap?u=' + t.id + '">Lihat rekap</a></div><div class="kartu"><p class="ket">' + esc(t.nama) + ' · rata-rata ' + nf(t.stat.rata) + '</p>' + batang(t.stat.bin, LBL, 'siswa') + '</div></section>';
      return h + '</div></div>';
    });
  },
  tahan: function () { var c = $('#cari'); return c && c.value; },
  aksi: { cari: debounce(function (i) {
    var k = i.value.trim().toLowerCase(), hs = $('#hasil'), ut = $('#utama'); if (!hs) return; hs.hidden = !k; ut.hidden = !!k; if (!k) return;
    Promise.all([Sesi.mapel ? daftarUjian() : [], Q('siswa.list', {})]).then(function (r) {
      var u = r[0].filter(function (x) { return x.nama.toLowerCase().indexOf(k) > -1; }).slice(0, 6), s = r[1].filter(function (x) { return x[0].indexOf(k) === 0 || x[1].toLowerCase().indexOf(k) > -1; }).slice(0, 12);
      hs.innerHTML = '<section>' + (u.length ? '<div class="sj"><h2>Ujian</h2></div><div class="daftar">' + u.map(function (x) { return kartuUjian(x); }).join('') + '</div>' : '') + (s.length ? '<div class="sj"><h2>Siswa</h2></div><div class="kartu rapat">' + s.map(function (x) { return '<a class="orang" href="#/siswa?cari=' + x[0] + '"><b>' + esc(x[1]) + '</b><small>' + x[0] + ' · ' + esc(x[2]) + '</small></a>'; }).join('') + '</div>' : '') + (!u.length && !s.length ? '<p class="ket">Tidak ada yang cocok dengan "' + esc(i.value) + '".</p>' : '') + '</section>';
    }).catch(gagal);
  }, 120) }
};
function kartuMenu(m) { return '<a class="menu ' + m[4] + '" href="#/' + m[0] + '"><span>' + ikon(m[1]) + '</span><b>' + m[2] + '</b><small>' + m[3] + '</small>' + ikon('kanan') + '</a>'; }
Halaman.lainnya = { judul: 'Lainnya', bebas: true, render: function () { return kepala('Lainnya', Sesi.boot.me.nama) + '<div class="badan"><div class="grid">' + menuKu().map(kartuMenu).join('') + '</div><button class="tbl besar" data-aksi="keluar">' + ikon('keluar') + 'Keluar</button></div>'; } };
Halaman.pesan = { judul: 'Pesan', muat: muatU, render: function () { return daftarUjian().then(function (l) { var p = pesanUjian(saringKelas(l)); return kepala('Pesan', Sesi.mapel) + '<div class="badan">' + pilihKelas() + (p.length ? '<div class="kartu rapat">' + p.map(function (x) { return '<a class="orang pesan" href="' + x[4] + '">' + ikon(x[1]) + '<span><b>' + esc(x[2]) + '</b><small>' + esc(x[0].nama) + ' · ' + x[3] + '</small></span>' + ikon('kanan') + '</a>'; }).join('') + '</div>' : kosong('cek', 'Semua beres', 'Tidak ada ujian' + (Sesi.kelas ? ' kelas ' + esc(Sesi.kelas) : '') + ' yang menunggu tindakan.')) + '</div>'; }); } };
Halaman.kalender = {
  judul: 'Kalender', muat: muatU,
  render: function () {
    var s = st('kalender', { b: isoTgl(new Date()).slice(0, 7) });
    return daftarUjian().then(function (l) {
      l = saringKelas(l); var a = tgl(s.b + '-01'), n = new Date(a.getFullYear(), a.getMonth() + 1, 0).getDate(), kini = isoTgl(new Date()), h = '', ada = {}; l.forEach(function (u) { (ada[u.tanggal] = ada[u.tanggal] || []).push(u); });
      for (var i = 0; i < a.getDay(); i++) h += '<span></span>'; for (i = 1; i <= n; i++) { var t = s.b + '-' + ('0' + i).slice(-2); h += '<button data-aksi="hari" data-v="' + t + '" class="' + (t === kini ? 'kini ' : '') + (ada[t] ? 'ada ' : '') + (s.h === t ? 'pilih' : '') + '" aria-label="' + i + ' ' + BLN[a.getMonth()] + (ada[t] ? ', ' + ada[t].length + ' ujian' : '') + '">' + i + '</button>'; }
      var d = l.filter(function (u) { return s.h ? u.tanggal === s.h : u.tanggal.slice(0, 7) === s.b; }).reverse();
      return kepala('Kalender', Sesi.mapel) + '<div class="badan dua"><div class="kartu"><div class="bulan"><button class="bulat" data-aksi="geser" data-v="-1" aria-label="Bulan sebelumnya">' + ikon('kiri') + '</button><h2>' + BLN[a.getMonth()] + ' ' + a.getFullYear() + '</h2><button class="bulat" data-aksi="geser" data-v="1" aria-label="Bulan berikutnya">' + ikon('kanan') + '</button></div><div class="kal">' + HARI.map(function (x) { return '<b>' + x + '</b>'; }).join('') + h + '</div></div><div><div class="sj"><h2>' + (s.h ? tglIndo(s.h) : 'Bulan ini') + '</h2>' + pilihKelas() + '</div>' + (d.length ? '<div class="daftar">' + d.map(function (u) { return kartuUjian(u); }).join('') + '</div>' : '<p class="ket">Tidak ada ujian.</p>') + '</div></div>';
    });
  },
  aksi: { geser: function (b) { var s = st('kalender'), a = tgl(s.b + '-01'); a.setMonth(a.getMonth() + +b.dataset.v); s.b = isoTgl(a).slice(0, 7); s.h = ''; Router.tampil(true); }, hari: function (b) { var s = st('kalender'); s.h = s.h === b.dataset.v ? '' : b.dataset.v; Router.tampil(true); } }
};

/* ================= SISWA ================= */
Halaman.siswa = {
  judul: 'Data Siswa', bebas: true, muat: function () { return [['siswa.list', {}]]; },
  render: function (ctx) { var s = st('siswa', { cari: '', kelas: '' }); if (ctx.q.cari) s.cari = ctx.q.cari; return Q('siswa.list', {}).then(function (l) { var ad = Sesi.admin();
    return kepala('Data Siswa', l.length + ' siswa', ad ? '<button class="tbl terang" data-aksi="impor">' + ikon('unggah') + 'Unggah</button>' : '') + '<div class="badan">' + (l.length ? '<div class="saring"><div class="cari">' + ikon('cari') + '<input type="search" value="' + esc(s.cari) + '" placeholder="Cari NIS atau nama" aria-label="Cari siswa" data-input="cari"></div><select aria-label="Kelas" data-change="kelas">' + opsi([['', 'Semua kelas']].concat(Sesi.boot.kelas), s.kelas) + '</select>' + (ad ? '<button class="tbl" data-aksi="ubah">' + ikon('tambah') + 'Tambah</button>' : '') + '</div><div id="tsiswa">' + Halaman.siswa.tabel(l) + '</div>' : kosong('siswa', 'Belum ada data siswa', ad ? 'Unggah berkas Excel atau CSV berisi kolom NIS, Nama, dan Kelas.' : 'Admin belum mengunggah daftar siswa.', ad ? '<button class="tbl utama" data-aksi="impor">Unggah daftar siswa</button>' : '')) + '</div>'; }); },
  tabel: function (l) { var s = st('siswa'), k = s.cari.toLowerCase(), f = l.filter(function (x) { return (!s.kelas || x[2] === s.kelas) && (!k || x[0].indexOf(k) > -1 || x[1].toLowerCase().indexOf(k) > -1); }), n = s.n || 100, ad = Sesi.admin();
    return '<div class="kartu rapat">' + f.slice(0, n).map(function (x) { var i = '<b>' + esc(x[1]) + '</b><small>' + x[0] + ' · ' + esc(x[2]) + '</small>'; return ad ? '<button class="orang" data-aksi="ubah" data-v="' + x[0] + '">' + i + '</button>' : '<div class="orang">' + i + '</div>'; }).join('') + (f.length ? '' : '<p class="ket">Tidak ada siswa yang cocok.</p>') + '</div>' + (f.length > n ? '<button class="tbl besar" data-aksi="lagi">Tampilkan ' + Math.min(200, f.length - n) + ' lagi</button>' : ''); },
  aksi: {
    cari: function (i) { var s = st('siswa'); s.cari = i.value.trim(); s.n = 100; Halaman.siswa.ulang(); }, kelas: function (i) { st('siswa').kelas = i.value; Halaman.siswa.ulang(); }, lagi: function () { var s = st('siswa'); s.n = (s.n || 100) + 200; Halaman.siswa.ulang(); },
    ubah: function (b) {
      var l = Data.lihat('siswa.list', {}) || [], x = l.find(function (r) { return r[0] === b.dataset.v; }) || ['', '', ''], baru = !x[0];
      Dialog.buka('<h2>' + (baru ? 'Tambah siswa' : 'Ubah siswa') + '</h2>' + isian('nis', 'NIS', x[0], { x: ' inputmode="numeric"' + (baru ? '' : ' readonly') }) + isian('nama', 'Nama', x[1]) + isian('kelas', 'Kelas', x[2], { x: ' list="dkelas"' }) + '<datalist id="dkelas">' + opsi(Sesi.boot.kelas) + '</datalist>' + (baru ? '' : '<button type="button" class="tbl bahaya" data-aksi="buang" data-v="' + x[0] + '">' + ikon('hapus') + 'Hapus siswa</button>') + aksiDlg(), function (f) { return T('siswa.simpan', { nis: f.get('nis'), nama: f.get('nama'), kelas: f.get('kelas'), baru: baru }, { sesudah: [['siswa.list', {}]] }).then(function () { Dialog.tutup(); toast('Siswa disimpan', 'ok'); Router.tampil(true); Sesi.segarkan(); }); });
    },
    buang: function (b) { Dialog.tanya('Hapus siswa?', 'Siswa dihapus dari daftar. Nilai yang sudah ada tetap tersimpan di database.', 'Hapus', true).then(function (y) { if (y) T('siswa.hapus', { nis: b.dataset.v }, { sesudah: [['siswa.list', {}]] }).then(function () { toast('Siswa dihapus', 'ok'); Router.tampil(true); Sesi.segarkan(); }, gagal); }); },
    impor: function () { imporSiswa(); }
  },
  ulang: function () { $('#tsiswa').innerHTML = this.tabel(Data.lihat('siswa.list', {}) || []); }
};
function imporSiswa() {
  var hasil = null, f = Dialog.buka('<h2>Unggah daftar siswa</h2><p>Berkas Excel (.xlsx) atau CSV dengan kolom <b>NIS</b>, <b>Nama</b>, dan <b>Kelas</b>. Baris yang NIS-nya sudah ada akan diperbarui.</p><label class="jatuh">' + ikon('unggah') + '<b>Pilih berkas</b><input type="file" accept=".xlsx,.csv,.txt"></label><label class="isian"><span>Atau tempel dari Excel</span><textarea rows="3" placeholder="NIS, nama, kelas"></textarea></label><div class="periksa" aria-live="polite"></div><label class="centang"><input type="checkbox" name="ganti"> Hapus siswa lama yang tidak ada di daftar ini</label><button type="button" class="taut" data-contoh>Unduh contoh berkas</button>' + aksiDlg('Simpan daftar'), function (d) {
    if (!hasil || !hasil.ok.length) return Promise.reject(new ApiError('X', 'Belum ada data yang bisa disimpan.'));
    return T('siswa.impor', { rows: hasil.ok, ganti: !!d.get('ganti') }, { sesudah: [['siswa.list', {}]] }).then(function (r) { Dialog.tutup(); toast(r.tambah + ' ditambah, ' + r.ubah + ' diperbarui' + (r.hapus ? ', ' + r.hapus + ' dihapus' : ''), 'ok'); Router.tampil(true); Sesi.segarkan(); });
  });
  var cek = function (rows) { hasil = CC.periksaSiswa(Berkas.tabelSiswa(rows)); var k = {}; hasil.ok.forEach(function (r) { k[r[2]] = (k[r[2]] || 0) + 1; }); $('.periksa', f).innerHTML = '<p class="' + (hasil.ok.length ? 'baik' : 'salah') + '">' + hasil.ok.length + ' siswa siap disimpan' + (hasil.ok.length ? ' (' + Object.keys(k).slice(0, 8).map(function (x) { return esc(x) + ': ' + k[x]; }).join(', ') + ')' : '') + '</p>' + (hasil.salah.length ? '<details open><summary>' + hasil.salah.length + ' baris bermasalah, tidak ikut disimpan</summary><ul>' + hasil.salah.slice(0, 50).map(function (s) { return '<li>Baris ' + s.baris + ': ' + esc(s.sebab) + (s.nama ? ' (' + esc(s.nama) + ')' : '') + '</li>'; }).join('') + '</ul></details>' : ''); };
  $('input[type=file]', f).onchange = function () { if (this.files[0]) Berkas.baca(this.files[0]).then(cek).catch(gagal); };
  $('textarea', f).oninput = debounce(function () { cek(Berkas.bacaCSV(this.value)); }, 200);
  $('[data-contoh]', f).onclick = function () { Berkas.unduh(Berkas.buatXlsx([{ nama: 'Siswa', lebar: [14, 32, 10], baris: [['NIS', 'Nama', 'Kelas'], ['240101', 'Contoh Siswa Satu', '7A'], ['240102', 'Contoh Siswa Dua', '7A']] }]), 'Contoh Daftar Siswa.xlsx'); };
}

/* ================= GURU ================= */
Halaman.guru = {
  judul: 'Data Guru', bebas: true, admin: true, muat: function () { return [['guru.list', {}]]; },
  render: function () { return Q('guru.list', {}).then(function (l) { return kepala('Data Guru', l.length + ' akun', '<button class="tbl terang" data-aksi="ubah">' + ikon('tambah') + 'Tambah</button>') + '<div class="badan"><p class="ket">Guru masuk dengan akun Google sesuai email di sini, dan hanya melihat mapel yang diampunya.</p><div class="kartu rapat">' + l.map(function (g) { return '<button class="orang" data-aksi="ubah" data-v="' + g.id + '"><span><b>' + esc(g.nama) + '</b><small>' + esc(g.email) + '</small><small>' + (g.peran === 'admin' ? pil('Admin', 'ungu') : '') + g.mapel.map(function (m) { return pil(esc(m)); }).join('') + (g.status !== 'aktif' ? pil('Nonaktif', 'oranye') : '') + '</small></span>' + ikon('kanan') + '</button>'; }).join('') + '</div></div>'; }); },
  aksi: { ubah: function (b) {
    var g = (Data.lihat('guru.list', {}) || []).find(function (x) { return x.id === b.dataset.v; }) || { mapel: [], peran: 'guru', status: 'aktif' };
    Dialog.buka('<h2>' + (g.id ? 'Ubah guru' : 'Tambah guru') + '</h2>' + isian('nama', 'Nama', g.nama) + isian('email', 'Email Google', g.email, { tipe: 'email' }) + isian('mapel', 'Mapel yang diampu', g.mapel.join(', '), { ph: 'Matematika, Informatika', ket: 'Pisahkan dengan koma bila lebih dari satu.' }) + (Sesi.boot.me.mapel.length ? '<div class="saran">' + Sesi.boot.me.mapel.map(function (m) { return '<button type="button" class="pil" data-m="' + esc(m) + '">+ ' + esc(m) + '</button>'; }).join('') + '</div>' : '') + '<label class="isian"><span>Peran</span><select name="peran">' + opsi([['guru', 'Guru mapel'], ['admin', 'Admin']], g.peran) + '</select></label><label class="isian"><span>Status</span><select name="status">' + opsi([['aktif', 'Aktif'], ['nonaktif', 'Nonaktif']], g.status) + '</select></label>' + aksiDlg(), function (f) {
      var ada = Sesi.boot.me.mapel, m = f.get('mapel').split(',').map(function (x) { x = x.trim(); return ada.find(function (y) { return y.toLowerCase() === x.toLowerCase(); }) || x; }).filter(Boolean);
      return T('guru.simpan', { guru: { id: g.id, nama: f.get('nama'), email: f.get('email'), mapel: m, peran: f.get('peran'), status: f.get('status') } }, { sesudah: [['guru.list', {}]] }).then(function () { Dialog.tutup(); toast('Data guru disimpan', 'ok'); Router.tampil(true); Sesi.segarkan(); });
    }).addEventListener('click', function (e) { var m = e.target.dataset && e.target.dataset.m; if (!m) return; var i = $('[name=mapel]', this), a = i.value.split(',').map(function (x) { return x.trim(); }).filter(Boolean); if (a.indexOf(m) < 0) a.push(m); i.value = a.join(', '); });
  } }
};

/* ================= KODE MAPEL ================= */
Halaman.kodemapel = {
  judul: 'Data Mapel', bebas: true, admin: true, muat: function () { return [['mapel.list', {}]]; },
  render: function () { return Q('mapel.list', {}).then(function (l) { return kepala('Data Mapel', l.length + ' mapel', '<button class="tbl terang" data-aksi="ubah">' + ikon('tambah') + 'Tambah</button>') + '<div class="badan"><p class="ket">Siswa menghitamkan kode 2 angka ini di LJK. Saat dipindai, aplikasi mencocokkannya dengan mapel yang dibuka guru.</p>' + (l.length ? '<button class="tbl" data-aksi="cetak">' + ikon('unduh') + 'Unduh daftar kode untuk ditempel (PDF)</button><div class="kartu rapat">' + l.map(function (m) { return '<button class="orang" data-aksi="ubah" data-v="' + m.kode + '"><strong class="kode">' + m.kode + '</strong><span><b>' + esc(m.nama) + '</b><small>' + m.guru + ' guru · ' + m.ujian + ' ujian</small></span>' + ikon('kanan') + '</button>'; }).join('') + '</div>' : kosong('buku', 'Belum ada mapel', 'Mapel juga otomatis ditambahkan saat Anda mendaftarkan guru.')) + '</div>'; }); },
  aksi: {
    ubah: function (b) {
      var l = Data.lihat('mapel.list', {}) || [], m = l.find(function (x) { return x.kode === b.dataset.v; }), n = 1, ses = { sesudah: [['mapel.list', {}]] }; while (l.some(function (x) { return +x.kode === n; })) n++;
      var beres = function (t) { return function () { Dialog.tutup(); toast(t, 'ok'); return Sesi.segarkan().then(function () { Router.tampil(true); }); }; };
      Dialog.buka('<h2>' + (m ? 'Ubah mapel' : 'Tambah mapel') + '</h2>' + isian('nama', 'Nama mapel', m && m.nama) + isian('kode', 'Kode 2 angka', m ? m.kode : ('0' + n).slice(-2), { x: ' inputmode="numeric" maxlength="2"', ket: m ? 'Jangan mengubah kode bila LJK sudah diisi siswa.' : '' }) + (m && !m.guru && !m.ujian ? '<button type="button" class="tbl bahaya" data-aksi="buang" data-v="' + m.kode + '">' + ikon('hapus') + 'Hapus mapel</button>' : '') + aksiDlg(), function (f) { return T('mapel.simpan', { lama: m ? m.kode : '', kode: f.get('kode'), nama: f.get('nama') }, ses).then(beres('Mapel disimpan')); });
    },
    buang: function (b) { T('mapel.hapus', { kode: b.dataset.v }, { sesudah: [['mapel.list', {}]] }).then(function () { Dialog.tutup(); toast('Mapel dihapus', 'ok'); Router.tampil(true); Sesi.segarkan(); }, gagal); },
    cetak: function () { var p = new PenaPDF(210, 297), l = Data.lihat('mapel.list', {}) || [], y = 0; l.forEach(function (m, i) { if (i % 22 === 0) { p.halaman(); p.teks('KODE MAPEL', 105, 25, 24, { tebal: 1, rata: 'tengah' }); p.teks('Hitamkan 2 angka ini di kolom KODE MAPEL pada LJK', 105, 33, 12, { rata: 'tengah' }); y = 48; } p.teks(m.kode, 35, y, 20, { tebal: 1 }); p.teks(m.nama, 58, y, 18, { maks: 125 }); p.garis(30, y + 3.5, 180, y + 3.5, 0.7, 0.2); y += 10.6; }); Berkas.unduh(p.selesai('Kode Mapel'), 'Kode Mapel.pdf'); toast('PDF siap', 'ok'); }
  }
};

/* ================= KOP ================= */
Halaman.kop = {
  judul: 'Kop Lembar', bebas: true, admin: true, muat: function () { return [['kop.data', {}], ['template.list', {}]]; },
  tahan: function () { return st('kop').ubah; }, kotor: function () { return st('kop').ubah; }, keluar: function () { delete HST.kop; },
  par: function () { var s = st('kop'); return s.u ? { template: s.u } : {}; },
  render: function (ctx) {
    var s = st('kop', { u: ctx.q.t || '' });
    return Promise.all([Q('kop.data', this.par()), Q('template.list', {})]).then(function (r) {
      s.k = s.ubah ? s.k : Object.assign({}, r[0]); var k = s.k, ling = [['', 'Semua template (bawaan sekolah)']].concat(r[1].map(function (t) { return [t.id, 'Hanya: ' + t.nama]; }));
      var asal = { template: 'khusus template ini', umum: 'bawaan sekolah' }[k.asal] || 'belum diatur', lg = function (n, t) { return '<div class="logo-isi"><span>' + t + '</span>' + (k[n] ? '<img src="' + k[n] + '" alt="' + t + '"><button type="button" class="taut" data-aksi="buangLogo" data-v="' + n + '">Hapus</button>' : '<label class="jatuh kecil">' + ikon('gambar') + 'Pilih gambar<input type="file" accept="image/*" data-change="logo" data-v="' + n + '"></label>') + '</div>'; };
      return kepala('Kop Lembar', k.asal ? 'Sekarang memakai kop ' + asal : 'Kop belum diatur') + '<div class="badan dua"><div class="kartu form"><label class="isian"><span>Kop ini berlaku untuk</span><select data-change="lingkup">' + opsi(ling, s.u) + '</select></label><div class="dua-opsi" role="group" aria-label="Cara membuat kop">' + [['gambar', 'Unggah gambar'], ['teks', 'Tulis sendiri']].map(function (x) { return '<button type="button" data-aksi="mode" data-v="' + x[0] + '" aria-pressed="' + (k.mode === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' + (k.mode === 'gambar' ? (k.gambar ? '<div class="kop-gbr"><img src="' + k.gambar + '" alt="Kop yang dipakai"></div>' : '') + '<label class="jatuh">' + ikon('unggah') + '<b>' + (k.gambar ? 'Ganti gambar kop' : 'Pilih gambar kop') + '</b><small>Foto, hasil scan, atau tangkapan layar kop surat sekolah. Setelah itu Anda bisa memotong bagiannya.</small><input type="file" accept="image/*" data-change="gambarKop"></label>' : '') + [['baris1', 'Baris atas (yayasan atau dinas)'], ['sekolah', 'Nama sekolah'], ['alamat', 'Alamat'], ['judul', 'Judul lembar'], ['keterangan', 'Keterangan tambahan']].filter(function (x) { return k.mode !== 'gambar' || x[0] === 'judul'; }).map(function (x) { return isian(x[0], x[1], k[x[0]], { x: ' data-input="isi" maxlength="' + (x[0] === 'alamat' || x[0] === 'keterangan' ? 240 : 120) + '"' }); }).join('') + (k.mode === 'gambar' ? '' : '<div class="logo2">' + lg('logo', 'Logo kiri') + lg('logo2', 'Logo kanan') + '</div>') + '<div class="aksi-dlg">' + (s.u && k.asal === 'template' ? '<button class="tbl" data-aksi="bawaan">Kembali ke bawaan</button>' : '') + '<button class="tbl utama" data-aksi="simpan">Simpan kop</button></div></div><div class="lekat"><div class="sj"><h2>Pratinjau</h2></div><div class="kertas potong"><canvas id="cvkop" width="900"></canvas></div></div></div>';
    });
  },
  pasang: function () { this.gambar(); },
  gambar: debounce(function () { var cv = $('#cvkop'), s = st('kop'); if (!cv) return; var l = Data.lihat('template.list', {}) || [], t = l.find(function (x) { return x.id === s.u; }) || l[0] || { id: 'x', kode: 3001, judul: 'Nama Ujian', opsi: 5, nis_digit: 8, bagian: { PG: 20, v: 2 } }; LJK.pratinjau(cv, { ujian: ljkUmum(t), kop: s.k, soal: CC.soalTemplate(t) }); }, 60),
  aksi: {
    mode: function (b) { var s = st('kop'); if (s.k.mode === b.dataset.v) return; s.k.mode = b.dataset.v; s.ubah = true; Router.tampil(true); },
    gambarKop: function (i) { var f = i.files[0]; i.value = ''; if (!f) return; potongKop(f).then(function (d) { if (!d) return; var s = st('kop'); s.k.gambar = d; s.ubah = true; Router.tampil(true); }).catch(function () { toast('Gambar tidak bisa dibaca. Pakai JPG atau PNG.', 'galat'); }); },
    isi: function (i) { var s = st('kop'); s.k[i.name] = i.value; s.ubah = true; Halaman.kop.gambar(); },
    lingkup: function (i) { var s = st('kop'); s.ubah = false; s.u = i.value; i.blur(); Router.tampil(true); },
    logo: function (i) { var f = i.files[0], n = i.dataset.v; if (!f) return; kecilkanLogo(f).then(function (d) { var s = st('kop'); s.k[n] = d; s.ubah = true; Router.tampil(true); }).catch(function () { toast('Gambar tidak bisa dibaca.', 'galat'); }); },
    buangLogo: function (b) { var s = st('kop'); s.k[b.dataset.v] = ''; s.ubah = true; Router.tampil(true); },
    simpan: function (b) { var s = st('kop'); b.disabled = true; T('kop.simpan', { template: s.u, kop: s.k }, { sesudah: [['kop.data', Halaman.kop.par()]] }).then(function () { s.ubah = false; toast('Kop disimpan', 'ok'); Router.tampil(true); }, function (e) { b.disabled = false; gagal(e); }); },
    bawaan: function () { var s = st('kop'); T('kop.simpan', { template: s.u, hapus: true }, { sesudah: [['kop.data', Halaman.kop.par()]] }).then(function () { s.ubah = false; toast('Kembali memakai kop bawaan', 'ok'); Router.tampil(true); }, gagal); }
  }
};
/* Potong bagian kop dari foto atau scan kertas surat. Hasil: data URL JPEG, atau null bila batal */
function potongKop(f) {
  return new Promise(function (ok, no) {
    var im = new Image(); im.onerror = no; im.onload = function () {
      var W = im.naturalWidth, H = im.naturalHeight, r = tebakKop(im), sel = null, selesai = false;
      var fm = Dialog.buka('<h2>Potong bagian kop</h2><p>Geser garis ungu sampai hanya kop yang tersisa. Tidak perlu menyertakan isi surat.</p><canvas class="potong-kop" tabindex="0" aria-label="Geser tepi kotak untuk memotong kop"></canvas>' + aksiDlg('Pakai gambar ini'), function () {
        var x = r[0] * W, y = r[1] * H, w = (r[2] - r[0]) * W, h = (r[3] - r[1]) * H, m = 1800, q = 0.9, d; if (w < 60 || h < 15) return toast('Bagian yang dipilih terlalu kecil.', 'galat');
        do { var c = document.createElement('canvas'), s = Math.min(1, m / w); c.width = Math.round(w * s); c.height = Math.max(1, Math.round(h * s)); var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(im, x, y, w, h, 0, 0, c.width, c.height); d = c.toDataURL('image/jpeg', q); if (q > 0.78) q -= 0.04; else m *= 0.85; } while (d.length > 185000);
        selesai = true; Dialog.tutup(); ok(d);
      }, 'lebar');
      $('#dialog').addEventListener('close', function () { URL.revokeObjectURL(im.src); if (!selesai) ok(null); }, { once: true });
      var cv = $('canvas', fm), cw = cv.clientWidth || 320, sk = Math.min(cw / W, innerHeight * 0.5 / H), dp = Math.min(2, devicePixelRatio || 1), vw = W * sk, vh = H * sk, pd = 14; cv.style.height = vh + pd * 2 + 'px'; cv.width = cw * dp; cv.height = (vh + pd * 2) * dp; var ox = (cw - vw) / 2; if (ox < pd) { sk = (cw - pd * 2) / W; vw = W * sk; vh = H * sk; ox = pd; }
      var gbr = function () { var c = cv.getContext('2d'); c.setTransform(dp, 0, 0, dp, 0, 0); c.clearRect(0, 0, cw, vh + pd * 2); c.drawImage(im, ox, pd, vw, vh); var x = ox + r[0] * vw, y = pd + r[1] * vh, w = (r[2] - r[0]) * vw, h = (r[3] - r[1]) * vh; c.fillStyle = 'rgba(24,20,60,.55)'; c.fillRect(ox, pd, vw, y - pd); c.fillRect(ox, y + h, vw, pd + vh - y - h); c.fillRect(ox, y, x - ox, h); c.fillRect(x + w, y, ox + vw - x - w, h); c.strokeStyle = '#6d4aff'; c.lineWidth = 2.5; c.strokeRect(x, y, w, h); c.fillStyle = '#6d4aff'; [[x, y + h / 2], [x + w, y + h / 2], [x + w / 2, y], [x + w / 2, y + h]].forEach(function (p) { c.beginPath(); c.arc(p[0], p[1], 9, 0, 7); c.fill(); }); };
      var pos = function (e) { var b = cv.getBoundingClientRect(); return [(e.clientX - b.left - ox) / vw, (e.clientY - b.top - pd) / vh]; };
      cv.onpointerdown = function (e) { var p = pos(e), dx = 26 / vw, dy = 26 / vh; sel = { x: Math.abs(p[0] - r[0]) < dx ? 0 : Math.abs(p[0] - r[2]) < dx ? 2 : -1, y: Math.abs(p[1] - r[1]) < Math.min(dy, (r[3] - r[1]) / 2.5) ? 1 : Math.abs(p[1] - r[3]) < dy ? 3 : -1, p: p, r: r.slice() }; var dlm = p[0] > r[0] - dx && p[0] < r[2] + dx && p[1] > r[1] - dy && p[1] < r[3] + dy; if (!dlm) { sel = null; return; } cv.setPointerCapture(e.pointerId); };
      cv.onpointermove = function (e) { if (!sel) return; var p = pos(e), a = sel.p, b = sel.r, j = function (v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }, dx = p[0] - a[0], dy = p[1] - a[1]; if (sel.x < 0 && sel.y < 0) { dx = j(dx, -b[0], 1 - b[2]); dy = j(dy, -b[1], 1 - b[3]); r = [b[0] + dx, b[1] + dy, b[2] + dx, b[3] + dy]; } else { if (sel.x === 0) r[0] = j(b[0] + dx, 0, r[2] - 0.05); if (sel.x === 2) r[2] = j(b[2] + dx, r[0] + 0.05, 1); if (sel.y === 1) r[1] = j(b[1] + dy, 0, r[3] - 0.02); if (sel.y === 3) r[3] = j(b[3] + dy, r[1] + 0.02, 1); } gbr(); };
      cv.onpointerup = cv.onpointercancel = function () { sel = null; }; gbr();
    }; im.src = URL.createObjectURL(f);
  });
}
/* Tebakan awal: buang tepi putih; pada kertas penuh, kop berakhir di garis mendatar pertama */
function tebakKop(im) {
  var w = 300, h = Math.max(1, Math.round(300 * im.naturalHeight / im.naturalWidth)), c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(im, 0, 0, w, h);
  var d = g.getImageData(0, 0, w, h).data, br = [], kl = new Array(w).fill(0), x, y, atas = -1, bawah = h - 1; for (y = 0; y < h; y++) { var n = 0; for (x = 0; x < w; x++) { var i = (y * w + x) * 4; if (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11 < 170) n++; } br.push(n); }
  for (y = 0; y < h; y++) if (br[y] > 1) { atas = y; break; } if (atas < 0) return [0, 0, 1, 1];
  for (y = h - 1; y > atas; y--) if (br[y] > 1) { bawah = y; break; }
  if (h > w * 0.5) { var gr = -1; for (y = atas + 8; y < Math.min(h, atas + w * 0.45); y++) if (br[y] > w * 0.55) { gr = y; while (y < h - 1 && (br[y + 1] > w * 0.55 || br[y + 2] > w * 0.55 || br[y + 3] > w * 0.55)) gr = ++y; break; } bawah = gr > 0 ? gr : Math.min(bawah, Math.round(atas + w * 0.2)); }
  for (y = atas; y <= bawah; y++) for (x = 0; x < w; x++) { var k = (y * w + x) * 4; if (d[k] * 0.3 + d[k + 1] * 0.59 + d[k + 2] * 0.11 < 170) kl[x]++; }
  var l = kl.findIndex(function (n) { return n > 0; }), rr = w - 1; while (rr > l && !kl[rr]) rr--; return [Math.max(0, (l - 3) / w), Math.max(0, (atas - 2) / h), Math.min(1, (rr + 4) / w), Math.min(1, (bawah + 3) / h)];
}
function kecilkanLogo(f) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { var m = 320, d; do { var r = Math.min(1, m / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.naturalWidth * r)); c.height = Math.max(1, Math.round(i.naturalHeight * r)); var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); d = c.toDataURL('image/jpeg', 0.86); m *= 0.8; } while (d.length > 45000); URL.revokeObjectURL(i.src); ok(d); }; i.onerror = no; i.src = URL.createObjectURL(f); }); }

/* ================= MASTER DATA ================= */
var KOLOM_MASTER = ['Siswa: NIS, NISN, Nama Lengkap, Kelas, Status Aktif, Unit', 'Pegawai: Nama Lengkap, Jabatan, Unit Kerja, Status Kerja, Email', 'Mengajar: Email Guru, Nama Mapel, Kelas'];
function waktuIndo(w) { return tglIndo(w) + ' pukul ' + String(w).slice(11, 16).replace(':', '.'); }
Halaman.master = {
  judul: 'Master Data', bebas: true, admin: true, induk: 'master', muat: function () { return [['master.data', {}]]; },
  render: function () { var s = st('master'); return Q('master.data', {}).then(function (m) {
    Halaman.master.m = m; var ada = !!m.kunci, r = m.hasil, h = kepala('Master Data', ada ? 'Terhubung sebagai ' + m.app : 'Belum terhubung') + '<div class="badan dua"><div>';
    if (ada) {
      h += '<div class="kartu form"><h2>Sinkronisasi</h2>' + (m.galat ? '<p class="catatan bahaya">Sinkron otomatis ' + waktuIndo(m.galat.waktu) + ' gagal. ' + esc(m.galat.pesan) + '</p>' : '') + (r ? '<p class="ket">Terakhir ' + waktuIndo(r.waktu) + (r.oto ? ' (otomatis)' : '') + '. Siswa: ' + r.tambah + ' baru, ' + r.ubah + ' berubah, ' + r.hapus + ' keluar.' + (r.guru ? ' Guru: ' + r.guru.tambah + ' baru, ' + r.guru.nonaktif + ' dinonaktifkan' + (r.guru.mapel ? ', ' + r.guru.mapel + ' mapel ditambahkan' : '') + '.' : '') + (r.salah ? ' ' + r.salah + ' siswa dilewati.' : '') + '</p>' : '<p class="ket">Belum pernah disinkronkan. Periksa dulu, belum ada yang ditulis pada tahap ini.</p>') + '<button class="tbl utama" data-aksi="periksa">' + ikon('segar') + 'Periksa perubahan</button></div><div id="hmaster">' + (s.h ? this.hasil(s.h) : '') + '</div>';
    } else h += '<div class="kartu form"><h2>Siapkan di Master Data</h2><ol class="cara-pasang"><li>Buka <b>Aplikasi Konsumen</b>, lalu tambahkan aplikasi bernama <b>Scan Jawaban</b>.</li><li>Centang kolom ini:<br>' + KOLOM_MASTER.join('<br>') + '</li><li>Salin <b>kunci API</b>. Kunci hanya tampil sekali.</li><li>Isi formulir di halaman ini, lalu simpan.</li></ol></div>';
    h += '</div><div><form class="kartu form" id="fmaster" novalidate><h2>Sambungan</h2>' + isian('url', 'URL backend Master Data', m.url, { ph: 'https://script.google.com/macros/s/…/exec', ket: 'Sama dengan isi js/config.js di Master Data.' }) + isian('kunci', 'Kunci API', '', { tipe: 'password', ph: m.kunci || 'mds_APP-…', ket: ada ? 'Kosongkan bila tidak diganti.' : 'Disimpan di server, tidak tampil lagi di browser.', x: ' autocomplete="off"' }) + isian('situs', 'Alamat situs Master Data (untuk login bersama)', m.situs, { ph: 'https://nama.workers.dev/', ket: 'Boleh dikosongkan. Bila diisi, halaman masuk menampilkan tombol "Login dengan SSO".' })
      + '<label class="isian"><span>Nomor siswa di LJK</span><select name="nomor">' + opsi([['NIS', 'NIS'], ['NISN', 'NISN']], m.nomor) + '</select></label><label class="centang"><input type="checkbox" name="guru"' + (m.guru ? ' checked' : '') + '> Ambil juga data guru</label><label class="centang"><input type="checkbox" name="oto"' + (m.oto ? ' checked' : '') + '> Sinkronkan otomatis setiap hari sekitar pukul 03.00</label><button class="tbl' + (ada ? '' : ' utama') + '">Simpan sambungan</button>' + (ada ? '<button type="button" class="tbl bahaya" data-aksi="putus">Putuskan sambungan</button>' : '') + '</form>'
      + (m.situs && m.app ? '<div class="kartu form"><h2>Alamat kembali</h2><p class="ket">Daftarkan alamat ini di Master Data → Aplikasi Konsumen → tombol SSO.</p><code class="alamat">' + esc(location.origin + location.pathname) + '</code></div>' : '') + '</div></div>';
    return h;
  }.bind(this), function (e) { if (e.code === 'NOT_FOUND' || e.code === 'VALIDATION') throw new ApiError('X', 'Server Scan Jawaban belum versi 1.13.0. Perbarui berkas di Apps Script, lalu Deploy sebagai Versi baru.'); throw e; }); },
  pasang: function () {
    $('#fmaster').onsubmit = function (e) { e.preventDefault(); var f = this, d = new FormData(f), b = $('button:not([type=button])', f); b.disabled = true;
      T('master.simpan', { url: d.get('url').trim(), kunci: d.get('kunci').trim(), situs: d.get('situs').trim(), nomor: d.get('nomor'), guru: !!d.get('guru'), oto: !!d.get('oto') }, { sesudah: [['master.data', {}]] }).then(function () { st('master').h = null; toast('Sambungan disimpan, sekarang memeriksa data', 'ok'); return Promise.resolve(Router.tampil(true)).then(function () { var x = $('#hmaster') && $('[data-aksi=periksa]'); if (x) x.click(); }); }, function (er) { b.disabled = false; Dialog.galat(f, er); }); };
    this.jumlah();
  },
  tahan: function () { return !!st('master').h; },
  orang: function (judul, x, tulis) { return x.n ? '<details><summary>' + x.n + ' ' + judul + '</summary><ul>' + x.contoh.map(function (o) { return '<li>' + tulis(o) + '</li>'; }).join('') + (x.n > x.contoh.length ? '<li>dan ' + (x.n - x.contoh.length) + ' lainnya</li>' : '') + '</ul></details>' : ''; },
  hasil: function (h) {
    var g = h.guru, siswa = function (o) { return esc(o.nama) + ' · ' + esc(o.nis) + ' · ' + esc(o.kelas); }, L = h.nomor === 'NIS' ? 'NISN' : 'NIS';
    var salahNomor = h.jmlLama && h.cocokLain > h.cocok, t = '<div class="kartu form periksa"><h2>Hasil pemeriksaan</h2>';
    if (salahNomor) t += '<p class="catatan bahaya">Data di sini tampaknya memakai <b>' + L + '</b>, bukan ' + h.nomor + ' (' + h.cocokLain + ' cocok, dibanding ' + h.cocok + '). Ganti "Nomor siswa di LJK" ke ' + L + ' lalu simpan, supaya siswa tidak tercatat dua kali.</p>';
    if (h.panjang) t += '<p class="catatan">' + h.panjang + ' siswa punya ' + h.nomor + ' lebih panjang dari ' + h.digit + ' kolom di LJK. Buat template LJK baru dengan jumlah kolom yang cukup.</p>';
    t += '<p id="jmaster" class="baik"></p><fieldset class="kls"><legend>Kelas yang diambil</legend><div class="kls-aksi"><button type="button" class="taut" data-aksi="semua" data-v="1">Pilih semua</button><button type="button" class="taut" data-aksi="semua" data-v="">Kosongkan</button>' + this.unit(h).map(function (u) { return '<button type="button" class="taut" data-aksi="unit" data-v="' + esc(u) + '">Hanya ' + esc(u) + '</button>'; }).join('') + '</div><div class="kls-isi">' + h.kelas.map(function (k) { return '<label class="centang"><input type="checkbox" data-change="kelas" value="' + esc(k.kelas) + '"' + (k.pakai ? ' checked' : '') + '> ' + esc(k.kelas) + ' <small>' + k.n + '</small></label>'; }).join('') + '</div></fieldset>';
    t += this.orang('siswa berubah nama atau kelas', h.ubah, function (o) { return esc(o.dari) + ' → ' + esc(o.nama + ' · ' + o.kelas); }) + this.orang('siswa nonaktif atau lulus, dikeluarkan dari daftar (nilainya tetap ada)', h.keluar, siswa) + this.orang('siswa dilewati, perlu dilengkapi di Master Data', h.salah, function (o) { return esc(o.nama) + (o.kelas ? ' · ' + esc(o.kelas) : '') + ': ' + esc(o.sebab); });
    if (h.asing.n) t += this.orang('siswa di sini tidak ditemukan di Master Data', h.asing, siswa) + '<label class="centang"><input type="checkbox" id="basing"' + (st('master').asing ? ' checked' : '') + ' data-change="asing"> Hapus juga yang tidak ditemukan</label>';
    if (g) t += '<p class="catatan" id="hgmaster" hidden>Pilihan kelas berubah, jadi daftar guru di bawah belum sesuai. <button type="button" class="taut" data-aksi="ulang">Hitung ulang</button></p><p><b>Guru:</b> ' + g.tambah.n + ' akun baru, ' + g.nama.n + ' ganti nama, ' + g.nonaktif.n + ' dinonaktifkan.</p>' + this.orang(g.mapel ? 'guru baru' : 'guru baru, mapelnya diisi di Data Guru', g.tambah, function (o) { return esc(o.nama) + ' · ' + esc(o.email); }) + this.orang('guru dinonaktifkan', g.nonaktif, function (o) { return esc(o.nama); }) + this.mapel(g.mapel) + (g.tanpaEmail ? '<p class="ket">' + g.tanpaEmail + ' guru dilewati karena emailnya kosong di Master Data.</p>' : '') + (g.unitLain ? '<p class="ket">' + g.unitLain + ' guru unit lain tidak diambil, karena tidak mengajar di kelas yang dipilih.</p>' : '') + (g.pindah && g.pindah.n ? this.orang('guru di sini mengajar di unit lain', g.pindah, function (o) { return esc(o.nama) + ' · ' + esc(o.email); }) : '') + (g.lain ? '<p class="ket">' + g.lain + ' pegawai dengan jabatan selain guru tidak diambil.</p>' : '');
    if (h.lain && (h.lain.n || g && g.pindah && g.pindah.n)) t += this.orang('siswa di sini berasal dari kelas yang tidak dipilih', h.lain, siswa) + '<label class="centang"><input type="checkbox" data-change="guruLain"' + (st('master').guruLain ? ' checked' : '') + '> Keluarkan siswa dan nonaktifkan guru di luar kelas yang dipilih. Nilai yang sudah ada tetap tersimpan.</label>';
    return t + '<button class="tbl utama besar" data-aksi="sinkron"' + (salahNomor ? ' data-ragu="1"' : '') + '>Sinkronkan sekarang</button></div>';
  },
  unit: function (h) { var u = h.kelas.map(function (k) { return k.unit; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; }); return u.length > 1 ? u : []; },
  mapel: function (m) {
    if (!m) return '<p class="catatan">Mapel guru belum ikut diambil. Di Master Data (versi 1.11.0 atau lebih baru) buka Aplikasi Konsumen → Kolom, lalu centang <b>Mengajar: Email_Guru dan Nama_Mapel</b>.</p>';
    return (m.tambah.n ? this.orang('mapel ditambahkan ke guru', m.tambah, function (o) { return esc(o.nama) + ' · ' + esc(o.mapel); }) : '<p class="ket">Mapel guru sudah sesuai.</p>') + (m.baru.length ? '<p class="catatan">Mapel yang belum ada di sini akan dibuat: <b>' + esc(m.baru.join(', ')) + '</b>.</p>' : '') + this.orang('guru belum punya mapel, isi di Master Data → Mapel & Jadwal', m.kosong, function (o) { return esc(o.nama); });
  },
  jumlah: function () { var h = st('master').h, e = $('#jmaster'); if (!h || !e) return; var a = 0, u = 0, n = 0; h.kelas.forEach(function (k) { if (k.pakai) { a += k.tambah; u += k.ubah; n += k.n; } }); e.textContent = n + ' siswa aktif dipilih: ' + a + ' baru, ' + u + ' berubah.'; $('#hmaster [data-aksi=sinkron]').disabled = !n; var q = $('#hgmaster'), s = this.lewat(); if (h.lewat === undefined) h.lewat = s; if (q) q.hidden = h.lewat === s; },
  lewat: function () { return JSON.stringify(st('master').h.kelas.filter(function (k) { return !k.pakai; }).map(function (k) { return k.kelas; })); },
  aksi: {
    periksa: function (b) { b.disabled = true; var ht = $('#hmaster'); ht.innerHTML = '<div class="kartu"><p class="ket" role="status">Mengambil data dari Master Data. Biasanya 5 sampai 20 detik…</p></div>'; T('master.pindai', b.dataset.lewati ? { lewati: JSON.parse(b.dataset.lewati) } : {}).then(function (h) { st('master').h = h; if (Router.id === 'master') Router.tampil(true); }, function (e) { b.disabled = false; ht.innerHTML = '<div class="kartu"><p class="catatan bahaya">' + esc(e.message) + '</p></div>'; }); },
    kelas: function (i) { st('master').h.kelas.forEach(function (k) { if (k.kelas === i.value) k.pakai = i.checked; }); Halaman.master.jumlah(); },
    semua: function (b) { st('master').h.kelas.forEach(function (k) { k.pakai = !!b.dataset.v; }); $$('.kls input').forEach(function (i) { i.checked = !!b.dataset.v; }); Halaman.master.jumlah(); },
    unit: function (b) { st('master').h.kelas.forEach(function (k) { k.pakai = k.unit === b.dataset.v; }); $$('.kls input').forEach(function (i) { i.checked = st('master').h.kelas.some(function (k) { return k.kelas === i.value && k.pakai; }); }); Halaman.master.jumlah(); },
    guruLain: function (i) { st('master').guruLain = i.checked; },
    ulang: function () { var b = $('[data-aksi=periksa]'); b.dataset.lewati = Halaman.master.lewat(); b.click(); },
    asing: function (i) { st('master').asing = i.checked; },
    sinkron: function (b) {
      var s = st('master'), jalan = function () { b.disabled = true; b.textContent = 'Menyinkronkan…'; T('master.sinkron', { lewati: s.h.kelas.filter(function (k) { return !k.pakai; }).map(function (k) { return k.kelas; }), hapus: !!s.asing, guruLain: !!s.guruLain }, { sesudah: [['master.data', {}], ['siswa.list', {}], ['guru.list', {}]] }).then(function (r) { s.h = null; s.asing = s.guruLain = false; toast('Selesai: ' + r.tambah + ' siswa baru, ' + r.ubah + ' berubah', 'ok'); if (Router.id === 'master') Router.tampil(true); Sesi.segarkan(); }, function (e) { b.disabled = false; b.textContent = 'Sinkronkan sekarang'; gagal(e); }); };
      if (b.dataset.ragu) Dialog.tanya('Nomor siswa berbeda', 'Siswa bisa tercatat dua kali. Sebaiknya ganti pilihan nomor dulu.', 'Tetap sinkronkan', true).then(function (y) { if (y) jalan(); });
      else if (s.asing && s.h.asing.n) Dialog.tanya('Hapus ' + s.h.asing.n + ' siswa?', 'Siswa yang tidak ada di Master Data dihapus dari daftar. Nilai yang sudah ada tetap tersimpan.', 'Hapus dan sinkronkan', true).then(function (y) { if (y) jalan(); });
      else jalan();
    },
    putus: function () { Dialog.tanya('Putuskan sambungan?', 'Daftar siswa, guru, dan nilai tetap ada. Kunci API dan sinkron otomatis dihapus.', 'Putuskan', true).then(function (y) { if (y) T('master.simpan', { putus: true }, { sesudah: [['master.data', {}]] }).then(function () { st('master').h = null; toast('Sambungan diputus', 'ok'); Router.tampil(true); }, gagal); }); }
  }
};

/* ================= PENGATURAN ================= */
Halaman.atur = {
  judul: 'Pengaturan', bebas: true, muat: function () { return Sesi.admin() ? [['setelan.data', {}]] : []; },
  render: function () { var me = Sesi.boot.me; return (Sesi.admin() ? Q('setelan.data', {}) : Promise.resolve(null)).then(function (s) {
    var h = kepala('Pengaturan') + '<div class="badan dua"><div><div class="kartu profil"><span class="avatar">' + esc(inisial(me.nama)) + '</span><div><h2>' + esc(me.nama) + '</h2><p>' + esc(me.email || 'Akses admin') + '</p>' + pil(me.peran === 'admin' ? 'Admin' : 'Guru mapel', 'ungu') + '</div></div><div class="sj"><h2>Mapel yang diampu</h2></div><div class="kartu rapat">' + (me.mapel.map(function (m) { return '<button class="orang" data-aksi="mapel" data-v="' + esc(m) + '"><b>' + esc(m) + '</b>' + (m === Sesi.mapel ? pil('Dibuka', 'hijau') : ikon('kanan')) + '</button>'; }).join('') || '<p class="ket">Belum ada mapel. Tambahkan lewat Data Guru.</p>') + '</div><button class="tbl besar" data-aksi="keluar">' + ikon('keluar') + 'Keluar</button></div>';
    if (s) h += '<div><form class="kartu form" id="fset"><h2>Sekolah dan login</h2>' + isian('sekolah', 'Nama sekolah', s.sekolah) + isian('clientId', 'Client ID Google', s.clientId, { ph: '….apps.googleusercontent.com', ket: 'Diperlukan agar guru bisa masuk dengan akun Google.' }) + '<button class="tbl utama">Simpan</button></form><form class="kartu form" id="fsandi"><h2>Sandi admin</h2>' + isian('sandi', 'Sandi baru', '', { tipe: 'password', ket: 'Minimal 10 karakter, memuat huruf dan angka.', x: ' autocomplete="new-password"' }) + '<button class="tbl">Ganti sandi</button></form><div class="kartu form"><h2>Database</h2><p class="ket">Setelah mengedit data langsung di Google Sheets, tekan Segarkan data agar perubahan terlihat.</p><div class="aksi-dlg kiri">' + (s.database ? '<a class="tbl" target="_blank" rel="noopener" href="' + esc(s.database) + '">Buka spreadsheet</a><a class="tbl" target="_blank" rel="noopener" href="' + esc(s.folder) + '">Buka folder</a>' : '') + '<button class="tbl" data-aksi="segarkan">' + ikon('segar') + 'Segarkan data</button></div></div>' + Halaman.atur.jaga(s) + '<form class="kartu form" id="fmig"><h2>Impor dari spreadsheet lama</h2><p class="ket">Spreadsheet lama hanya dibaca. Tab yang dikenali: Siswa, Guru, Guru_Mapel, Ujian, Soal, Kop_Lembar, Jawaban_Siswa.</p>' + isian('sumber', 'Tautan spreadsheet lama', '', { ph: 'https://docs.google.com/spreadsheets/d/…' }) + '<div id="hmig"></div><button class="tbl">Periksa dulu</button></form></div>';
    return h + '</div>'; }); },
  pasang: function () {
    var kirim = function (id, fn) { var f = $(id); if (f) f.onsubmit = function (e) { e.preventDefault(); var b = $('button:not([type=button])', f); b.disabled = true; fn(new FormData(f), f).catch(gagal).then(function () { b.disabled = false; }); }; };
    kirim('#fset', function (d) { return T('setelan.simpan', { sekolah: d.get('sekolah'), clientId: d.get('clientId').trim() }, { sesudah: [['setelan.data', {}]] }).then(function () { toast('Pengaturan disimpan', 'ok'); }); });
    kirim('#fsandi', function (d, f) { return T('setelan.sandi', { sandi: d.get('sandi') }).then(function () { f.reset(); toast('Sandi admin diganti', 'ok'); }); });
    kirim('#fmig', function (d, f) { var src = d.get('sumber'); return T('migrasi.pindai', { sumber: src }).then(function (r) { $('#hmig').innerHTML = '<p><b>' + esc(r.nama) + '</b></p><table class="tabel"><tr><th>Tab</th><th>Baru</th><th>Berubah</th><th>Dilewati</th></tr>' + r.hasil.map(function (x) { return '<tr><td>' + x.tabel + '</td><td>' + x.tambah + '</td><td>' + x.ubah + '</td><td>' + x.lewat + '</td></tr>'; }).join('') + '</table><button type="button" class="tbl utama">Impor sekarang</button>'; $('#hmig button').onclick = function () { this.disabled = true; T('migrasi.jalankan', { sumber: src }).then(function () { f.reset(); $('#hmig').innerHTML = '<p class="baik">Impor selesai.</p>'; Sesi.segarkan(); }, gagal); }; }); });
  },
  /* Cadangan dan pemeriksaan keamanan */
  jaga: function (s) {
    var c = s.cadangan, h = st('atur').aman, W = { ok: ['hijau', 'Aman'], info: ['kuning', 'Periksa'], awas: ['merah', 'Perbaiki'] };
    if (!c) return '';                                               // server masih versi lama
    return '<div class="kartu form"><h2>Cadangan</h2>' + (s.cadanganGalat ? '<p class="catatan bahaya">Cadangan otomatis terakhir gagal. Periksa sisa ruang Google Drive.</p>' : '') + '<p class="ket">Database disalin otomatis setiap hari sekitar pukul 01.00 bila ada perubahan. Yang disimpan ' + 14 + ' salinan terakhir. Foto lembar tidak ikut disalin.</p>' + (c.length ? '<details><summary>' + c.length + ' cadangan, terakhir ' + waktuIndo(c[0].w) + '</summary><ul class="cad">' + c.map(function (x) { return '<li><span>' + waktuIndo(x.w) + ' <small>' + esc(x.j) + '</small></span><button type="button" class="taut" data-aksi="pulih" data-id="' + esc(x.id) + '" data-w="' + esc(waktuIndo(x.w)) + '">Pulihkan</button></li>'; }).join('') + '</ul></details>' : '<p>Belum ada cadangan.</p>') + '<button type="button" class="tbl" data-aksi="cadang">Cadangkan sekarang</button></div>'
      + '<div class="kartu form"><h2>Pemeriksaan keamanan</h2><p class="ket">Memeriksa siapa yang bisa membuka data di Google Drive, cadangan, dan admin. Tidak mengubah apa pun.</p>' + (h ? '<ul class="cad aman">' + h.map(function (x) { return '<li>' + pil(W[x[0]][1], W[x[0]][0]) + '<span><b>' + esc(x[1]) + '</b>' + (x[2] ? '<small>' + esc(x[2]) + '</small>' : '') + '</span></li>'; }).join('') + '</ul>' : '') + '<button type="button" class="tbl" data-aksi="aman">Periksa sekarang</button></div>';
  },
  aksi: {
    aman: function (b) { b.disabled = true; b.textContent = 'Memeriksa…'; T('sistem.keamanan', {}).then(function (h) { st('atur').aman = h; if (Router.id === 'atur') Router.tampil(true); }, function (e) { b.disabled = false; b.textContent = 'Periksa sekarang'; gagal(e); }); },
    cadang: function (b) { b.disabled = true; b.textContent = 'Menyalin…'; T('cadangan.buat', {}, { sesudah: [['setelan.data', {}]] }).then(function () { toast('Cadangan dibuat', 'ok'); if (Router.id === 'atur') Router.tampil(true); }, function (e) { b.disabled = false; b.textContent = 'Cadangkan sekarang'; gagal(e); }); },
    pulih: function (b) { Dialog.tanya('Pulihkan data ' + b.dataset.w + '?', 'Siswa, ujian, soal, dan nilai kembali seperti saat itu. Yang dibuat atau diubah sesudahnya hilang dari aplikasi. Data sekarang dicadangkan dulu, jadi bisa dibatalkan. Data guru tidak berubah.', 'Pulihkan', true).then(function (y) { if (!y) return; b.disabled = true; b.textContent = 'Memulihkan…'; T('cadangan.pulihkan', { id: b.dataset.id }).then(function (r) { Data.segarkanSemua(); toast('Dipulihkan: ' + r.siswa + ' siswa, ' + r.ujian + ' ujian, ' + r.lembar + ' lembar', 'ok'); Sesi.segarkan(); if (Router.id === 'atur') Router.tampil(true); }, function (e) { b.disabled = false; b.textContent = 'Pulihkan'; gagal(e); }); }); },
    mapel: function (b) { Sesi.pilihMapel(b.dataset.v); Router.ke('#/beranda'); Router.hangat(); }, segarkan: function (b) { b.disabled = true; T('sistem.segarkan', {}).then(function () { Data.segarkanSemua(); return Sesi.segarkan(); }).then(function () { toast('Data disegarkan', 'ok'); Router.tampil(true); Router.hangat(); }, function (e) { b.disabled = false; gagal(e); }); } }
};
