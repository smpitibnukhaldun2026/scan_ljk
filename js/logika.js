/* Logika.gs — aturan bisnis murni: penilaian, hak akses, ujian, nilai, siswa, guru.
   Berkas ini sama persis dengan frontend/js/logika.js (dipakai juga oleh mode demo). */
var CC = { A: {}, env: null };

(function () {
  'use strict';
  var A = CC.A;
  var TIPE = { PG: 1, PGK: 1, PGK_MCMA: 1, ISIAN: 1, URAIAN: 1 };
  var LABEL = { BS: ['B', 'S'], YT: ['Y', 'T'] };        // pasangan pilihan PGK kategori
  CC.LABEL = LABEL;

  function galat(code, message, fields) { var e = new Error(message); e.code = code; e.fields = fields || null; return e; }
  CC.galat = galat;
  function str(v, n) { return String(v === null || v === undefined ? '' : v).replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, n || 200); }
  function angka(v, def) { if (v === '' || v === null || v === undefined) return def; var n = Number(String(v).replace(',', '.')); return isFinite(n) ? n : def; }
  function bulat2(n) { return Math.round((n + 1e-9) * 100) / 100; }
  function urai(s, def) { try { return s ? JSON.parse(s) : def; } catch (e) { return def; } }
  function unik(a) { var o = {}; return a.filter(function (x) { if (!x || o[x]) return false; o[x] = 1; return true; }); }
  function urutAlami(a, b) { return String(a).localeCompare(String(b), 'id', { numeric: true }); }
  function db() { return CC.env.db; }

  /* ================= PENILAIAN ================= */
  CC.manual = function (s) { return s.tipe === 'ISIAN' || s.tipe === 'URAIAN'; };

  CC.aktif = function (s) { return Number(s.bobot) > 0; };             // poin 0 = nomor di LJK yang tidak dipakai ujian ini

  /* Soal dianulir: 'bonus' = semua siswa mendapat poin penuh, 'hapus' = tidak dihitung. Jawaban dan skor asli tetap tersimpan. */
  CC.perluSkor = function (s) { return CC.manual(s) && !s.anulir; };
  CC.totalPoin = function (soal) { return bulat2(soal.reduce(function (a, s) { return a + (s.anulir === 'hapus' ? 0 : Number(s.bobot) || 0); }, 0)); };

  /* Skor satu soal objektif. Jawaban: PG "A" · PGK "BSB" (kosong = "-") · MCMA "ACD" */
  CC.skorSoal = function (s, jwb) {
    var k = String(s.kunci || ''), j = String(jwb || ''), b = Number(s.bobot) || 0, i, benar = 0, salah = 0;
    if (!k || !j) return 0;
    if (s.tipe === 'PG') return j === k ? b : 0;
    if (s.tipe === 'PGK') {
      for (i = 0; i < k.length; i++) if (j[i] === k[i]) benar++;
      return bulat2(b * benar / k.length);
    }
    if (s.tipe === 'PGK_MCMA') {
      for (i = 0; i < j.length; i++) if (k.indexOf(j[i]) > -1) benar++; else salah++;
      if (s.aturan !== 'parsial') return benar === k.length && !salah ? b : 0;
      return bulat2(b * Math.max(0, benar - salah) / k.length);   // pilihan keliru mengurangi, agar "hitamkan semua" tidak menang
    }
    return 0;
  };

  /* Rekap satu siswa. status: 'lengkap' bila semua skor isian/uraian sudah diisi */
  CC.rekap = function (soal, jawaban, manual) {
    var objektif = 0, man = 0, maks = 0, kurang = 0, rinci = {};
    soal.forEach(function (s) {
      if (!CC.aktif(s) || s.anulir === 'hapus') return;
      maks += Number(s.bobot) || 0;
      if (s.anulir) { rinci[s.nomor] = Number(s.bobot); if (CC.manual(s)) man += Number(s.bobot); else objektif += Number(s.bobot); return; }
      if (CC.manual(s)) {
        var v = manual ? manual[s.nomor] : undefined;
        if (v === undefined || v === null || v === '') { kurang++; rinci[s.nomor] = null; }
        else { v = Math.min(Number(s.bobot), Math.max(0, Number(v) || 0)); man += v; rinci[s.nomor] = v; }
      } else { var n = CC.skorSoal(s, jawaban && jawaban[s.nomor]); objektif += n; rinci[s.nomor] = n; }
    });
    var total = bulat2(objektif + man);
    return { objektif: bulat2(objektif), manual: bulat2(man), total: total, nilai: maks ? bulat2(total / maks * 100) : 0, maks: bulat2(maks), status: kurang ? 'belum' : 'lengkap', rinci: rinci };
  };

  /* Bersihkan jawaban sesuai jenis soal */
  CC.rapikanJawaban = function (soal, jwb, opsi) {
    var out = {}, huruf = 'ABCDE'.slice(0, opsi || 5);
    soal.forEach(function (s) {
      var v = String((jwb && jwb[s.nomor]) || '').toUpperCase();
      if (CC.manual(s) || !v || !CC.aktif(s)) return;
      if (s.tipe === 'PG') { if (v.length === 1 && huruf.indexOf(v) > -1) out[s.nomor] = v; else if (v === '*') out[s.nomor] = '*'; }   // * = jawaban ganda
      else if (s.tipe === 'PGK_MCMA') { v = huruf.split('').filter(function (h) { return v.indexOf(h) > -1; }).join(''); if (v) out[s.nomor] = v; }
      else {
        var L = LABEL[s.aturan] || LABEL.BS, t = '';
        for (var i = 0; i < s.jml; i++) t += L.indexOf(v[i]) > -1 ? v[i] : '-';
        if (/[^-]/.test(t)) out[s.nomor] = t;
      }
    });
    return out;
  };

  CC.stat = function (baris, kkm, kelasNis) {
    var st = { n: baris.length, lengkap: 0, rata: 0, tuntas: 0, tinggi: 0, rendah: 0, bin: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], kelas: {} }, jml = 0;
    baris.forEach(function (r, i) {
      var v = Number(r.nilai_akhir) || 0; jml += v;
      if (r.status === 'lengkap') st.lengkap++;
      if (v >= kkm) st.tuntas++;
      st.bin[Math.min(9, Math.floor(v / 10))]++;
      st.tinggi = i ? Math.max(st.tinggi, v) : v; st.rendah = i ? Math.min(st.rendah, v) : v;
      var k = (kelasNis && kelasNis[r.nis]) || '-', o = st.kelas[k] = st.kelas[k] || { n: 0, j: 0 }; o.n++; o.j = bulat2(o.j + v);
    });
    st.rata = baris.length ? bulat2(jml / baris.length) : 0;
    return st;
  };

  /* ================= PENGGUNA & PINTU MASUK ================= */
  function mapelSemua() {
    return unik(db().all('Mapel').map(function (r) { return r.nama; }).concat(db().all('Guru_Mapel').map(function (r) { return r.mapel; }), db().all('Ujian').map(function (r) { return r.mapel; }))).sort(urutAlami);
  }
  function kodeMapel() { var o = {}; db().all('Mapel').forEach(function (r) { o[r.nama] = r.kode; }); return o; }
  /* Beri kode 01–99 untuk mapel yang belum punya */
  CC.sinkronMapel = function () {
    var ada = kodeMapel(), pakai = {}, baru = [], n = 1; db().all('Mapel').forEach(function (r) { pakai[r.kode] = 1; });
    mapelSemua().forEach(function (m) { if (ada[m]) return; while (pakai[('0' + n).slice(-2)]) n++; if (n > 99) return; var k = ('0' + n).slice(-2); pakai[k] = 1; baru.push({ kode: k, nama: m }); });
    if (baru.length) db().insert('Mapel', baru);
  };
  CC.pengguna = function (s) {
    if (s.id === 'darurat') return { id: 'darurat', nama: 'Admin', email: '', peran: 'admin', mapel: mapelSemua() };
    var g = db().get('Guru', s.id);
    if (!g || g.status !== 'aktif') return null;
    var m = g.peran === 'admin' ? mapelSemua() : db().all('Guru_Mapel').filter(function (r) { return r.id_guru === g.id; }).map(function (r) { return r.mapel; }).sort(urutAlami);
    return { id: g.id, nama: g.nama, email: g.email, peran: g.peran === 'admin' ? 'admin' : 'guru', mapel: m };
  };

  CC.handle = function (req) {
    var a = Object.prototype.hasOwnProperty.call(A, req.action) ? A[req.action] : null, p = req.payload || {}, ctx = {};
    if (!a) return { ok: false, error: { code: 'NOT_FOUND', message: 'Aksi tidak dikenal.' } };
    try {
      if (!a.publik) {
        var s = CC.env.cekToken(req.token, ctx);
        ctx.me = s && CC.pengguna(s);
        if (!ctx.me) throw galat('AUTH_REQUIRED', s ? 'Akun Anda tidak aktif. Hubungi admin.' : 'Sesi berakhir. Silakan masuk lagi.');
        if (a.admin && ctx.me.peran !== 'admin') throw galat('FORBIDDEN', 'Hanya admin yang boleh melakukan ini.');
      }
      var data = a.tulis ? CC.env.lock(function () { return a.fn(ctx, p); }) : a.fn(ctx, p);
      var res = { ok: true, data: data === undefined ? null : data };
      if (ctx.tokenBaru) res.tokenBaru = ctx.tokenBaru;
      return res;
    } catch (e) {
      if (!e.code || typeof e.code !== 'string') { CC.env.catat(req.action, e); return { ok: false, error: { code: 'SERVER', message: 'Terjadi kesalahan di server. Coba lagi.' } }; }
      return { ok: false, error: { code: e.code, message: e.message, fields: e.fields } };
    }
  };

  function cekMapel(ctx, m) {
    if (!m) throw galat('VALIDATION', 'Pilih mata pelajaran dulu.');
    if (ctx.me.peran !== 'admin' && ctx.me.mapel.indexOf(m) < 0) throw galat('FORBIDDEN', 'Anda tidak mengampu mapel ' + m + '.');
    return m;
  }
  function ujianMilik(ctx, id) {
    var u = db().get('Ujian', String(id || ''));
    if (!u) throw galat('NOT_FOUND', 'Ujian tidak ditemukan.');
    cekMapel(ctx, u.mapel); return u;
  }

  /* ================= AUTH ================= */
  A['auth.config'] = { publik: true, fn: function () { return { clientId: CC.env.prop('GOOGLE_CLIENT_ID'), sekolah: CC.env.prop('SEKOLAH'), sso: alamatSso() }; } };
  function sesiBaru(id) { var me = CC.pengguna({ id: id }); return { token: CC.env.buatToken(id), me: me }; }
  A['auth.google'] = { publik: true, khusus: true, fn: function (ctx, p) {
    return masukEmail(CC.env.google(p.credential));
  } };
  /* Login bersama: kode sekali pakai dari Master Data ditukar di server, lalu dicocokkan dengan Data Guru */
  A['auth.sso'] = { publik: true, khusus: true, fn: function (ctx, p) {
    if (!alamatSso()) throw galat('SETUP', 'Login akun sekolah belum diaktifkan admin.');
    if (!/^\w{20,100}$/.test(String(p.kode || ''))) throw galat('VALIDATION', 'Kode login tidak valid. Silakan masuk lagi.');
    return masukEmail(CC.env.masterTukar(String(p.kode)).email);
  } };
  function masukEmail(e) {
    var email = String(e || '').toLowerCase().trim(); if (!email) throw galat('FORBIDDEN', 'Email akun tidak ditemukan.');
    var g = db().all('Guru').filter(function (r) { return String(r.email).toLowerCase() === email; })[0];
    if (!g) throw galat('FORBIDDEN', 'Email ' + email + ' belum terdaftar. Minta admin menambahkannya di menu Data Guru.');
    if (g.status !== 'aktif') throw galat('FORBIDDEN', 'Akun Anda dinonaktifkan. Hubungi admin.');
    return sesiBaru(g.id);
  }
  A['auth.darurat'] = { publik: true, khusus: true, fn: function (ctx, p) { CC.env.darurat(str(p.user, 60), String(p.pass || '').slice(0, 200)); return sesiBaru('darurat'); } };
  A['auth.demo'] = { publik: true, khusus: true, fn: function (ctx, p) { if (!CC.env.demo) throw galat('FORBIDDEN', 'Tidak tersedia.'); return sesiBaru(p.id); } };

  A['auth.boot'] = { fn: function (ctx) {
    var sis = db().all('Siswa'), m = ctx.me.mapel[0];
    return {
      me: ctx.me, sekolah: CC.env.prop('SEKOLAH'), kelas: unik(sis.map(function (r) { return r.kelas; })).sort(urutAlami), jmlSiswa: sis.length, kodeMapel: kodeMapel(),
      awal: m ? { mapel: m, ujian: A['ujian.list'].fn(ctx, { mapel: m }) } : null
    };
  } };

  /* ================= UJIAN & SOAL ================= */
  /* lb = nomor di dalam bagiannya (PG 1, PGK 1, …) bila template memakai penomoran per bagian */
  function beriLabel(soal, b) { if (b && b.v >= 2 && !b.urut) { var h = {}; soal.forEach(function (s) { s.lb = h[s.tipe] = (h[s.tipe] || 0) + 1; }); } return soal; }
  function bentukSoal(r) { return { nomor: r.nomor, tipe: r.tipe, kunci: r.kunci, bobot: r.bobot, aturan: r.aturan, jml: r.jml, anulir: r.anulir || '' }; }
  function soalUjian(id) {
    var u = db().get('Ujian', id), tp = u && u.id_template && db().get('Template', u.id_template);
    return beriLabel(db().all(tbSoal(u)).filter(function (r) { return r.id_ujian === id; }).sort(function (a, b) { return a.nomor - b.nomor; })
      .map(bentukSoal), tp && urai(tp.bagian, {}));
  }
  /* Tab tempat nilai dan soal sebuah ujian disimpan */
  var ISI_WADAH = 3000;
  function tbNilai(u) { return u && u.wadah ? 'Nilai_' + u.wadah : 'Jawaban_Siswa'; }
  function tbSoal(u) { return u && u.wadah ? 'Soal_' + u.wadah : 'Soal'; }
  function pilihWadah(n) {
    var isi = {}, h = hitungKelas(), w = 1;
    db().all('Ujian').forEach(function (u) { if (!u.wadah) return; var x = 0; kelasArr(u).forEach(function (k) { x += h[k] || 0; }); isi[u.wadah] = (isi[u.wadah] || 0) + Math.max(x, (urai(u.stat, null) || {}).n || 0); });
    while (isi[w] && isi[w] + n > ISI_WADAH) w++; return String(w);
  }
  function hapusIsi(l) {                                             // nilai dan soal dari beberapa ujian sekaligus
    var per = {}, id = {}; l.forEach(function (u) { id[u.id] = 1; per[tbNilai(u)] = per[tbSoal(u)] = 1; });
    Object.keys(per).forEach(function (t) { var h = db().all(t).filter(function (r) { return id[r.id_ujian]; }).map(function (r) { return r.id; }); if (h.length) db().hapus(t, h); });
  }
  function kelasArr(u) { return String(u.kelas || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean); }
  function ringkas(u, hitung) {
    var k = kelasArr(u), n = 0; k.forEach(function (x) { n += hitung[x] || 0; });
    var tp = u.id_template && db().get('Template', u.id_template);
    return { id: u.id, kode: u.kode, template: u.id_template || '', kode_ljk: tp ? tp.kode : u.kode, nama_template: tp ? tp.nama : '', warna: tp ? urai(tp.bagian, {}).warna || 'magenta' : 'magenta', nama: u.nama, mapel: u.mapel, opsi_ljk: tp ? tp.opsi : u.opsi || 5, tata: tp ? urai(tp.bagian, {}).v || 1 : 1, kelas: k, tanggal: u.tanggal, jam: u.jam, ruang: u.ruang, opsi: u.opsi || 5, kkm: u.kkm, nis_digit: u.nis_digit || 10,
      status: u.status, pemilik: u.pemilik, jml_soal: u.jml_soal || 0, jml_manual: u.jml_manual || 0, tanpa_kunci: u.tanpa_kunci || 0, total_bobot: u.total_bobot || 0, jml_siswa: n, stat: urai(u.stat, null) };
  }
  function hitungKelas() { var o = {}; db().all('Siswa').forEach(function (s) { o[s.kelas] = (o[s.kelas] || 0) + 1; }); return o; }
  function digitNis() { var m = 0; db().all('Siswa').forEach(function (s) { m = Math.max(m, String(s.nis).length); }); return Math.min(16, Math.max(4, m || 10)); }

  A['ujian.list'] = { fn: function (ctx, p) {
    var m = cekMapel(ctx, p.mapel), h = hitungKelas();
    return db().all('Ujian').filter(function (u) { return u.mapel === m; }).map(function (u) { return ringkas(u, h); })
      .sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : a.tanggal > b.tanggal ? -1 : b.kode - a.kode; });
  } };
  /* Siswa yang sudah naik kelas atau lulus tetap tampil di ujian yang pernah diikutinya, dengan kelas saat ujian */
  function pesertaUjian(u) {
    var k = kelasArr(u), ada = {}, l = db().all('Siswa').filter(function (s) { return k.indexOf(s.kelas) > -1; }).map(function (s) { ada[s.nis] = 1; return { nis: s.nis, nama: s.nama, kelas: s.kelas }; });
    nilaiBaris(u.id).forEach(function (r) { if (!ada[r.nis] && k.indexOf(r.kelas) > -1) l.push({ nis: r.nis, nama: r.nama, kelas: r.kelas }); });
    return l;
  }
  A['ujian.detail'] = { fn: function (ctx, p) {
    var u = ujianMilik(ctx, p.id);
    return {
      ujian: ringkas(u, hitungKelas()), soal: soalUjian(u.id),
      siswa: pesertaUjian(u)
        .sort(function (a, b) { return urutAlami(a.kelas, b.kelas) || urutAlami(a.nama, b.nama); })
    };
  } };
  A['ujian.simpan'] = { tulis: true, fn: function (ctx, p) {
    var x = p.ujian || {}, f = {}, id = str(x.id, 60);
    if (!/^[\w-]{8,60}$/.test(id)) throw galat('VALIDATION', 'ID ujian tidak valid.');
    var lama = db().get('Ujian', id); if (lama) ujianMilik(ctx, id);
    var d = { nama: str(x.nama, 120), mapel: lama ? lama.mapel : cekMapel(ctx, str(x.mapel, 80)), kelas: unik((x.kelas || []).map(function (k) { return str(k, 40).replace(/,/g, ' '); })).join(','),
      tanggal: str(x.tanggal, 10), jam: str(x.jam, 20), ruang: str(x.ruang, 60), opsi: Number(x.opsi) === 4 ? 4 : 5, kkm: Math.min(100, Math.max(0, angka(x.kkm, 75))) };
    if (!d.nama) f.nama = 'Nama ujian wajib diisi.';
    if (!d.kelas) f.kelas = 'Pilih minimal satu kelas.';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.tanggal)) f.tanggal = 'Tanggal wajib diisi.';
    var tp = null; if (!lama) { tp = db().get('Template', str(x.template, 60)); if (!tp) f.template = 'Pilih template LJK yang dibagikan ke siswa.'; }
    if (Object.keys(f).length) throw galat('VALIDATION', 'Periksa isian yang ditandai.', f);
    if (lama && lama.id_template) d.opsi = lama.opsi;
    var adaNilai = lama && nilaiBaris(id).length;
    if (adaNilai && d.opsi !== (lama.opsi || 5)) throw galat('LOCKED', 'Jumlah pilihan tidak bisa diubah karena sudah ada lembar yang dinilai.');
    d.diubah = CC.env.now(); var nmLama = lama ? lama.nama : '';
    if (lama) {
      if (!adaNilai && !lama.id_template) d.nis_digit = digitNis();
      if (d.opsi === 4 && soalUjian(id).some(function (s) { return (s.tipe === 'PG' || s.tipe === 'PGK_MCMA') && s.kunci.indexOf('E') > -1; })) throw galat('VALIDATION', 'Masih ada kunci jawaban E. Ubah kuncinya dulu.', { opsi: 'Ada kunci E' });
      db().update('Ujian', id, d); segarkanStat(id); if (adaNilai && d.nama !== nmLama) CC.lengkapiNama(id);
    } else {
      if (CC.env.siapkan) CC.env.siapkan();
      var jml = 0, hk = hitungKelas(); kelasArr(d).forEach(function (k) { jml += hk[k] || 0; }); d.wadah = pilihWadah(jml);
      var maks = 0; db().all('Ujian').forEach(function (u) { maks = Math.max(maks, Number(u.kode) || 0); });
      d.id = id; d.kode = maks % 4095 + 1; d.id_guru = ctx.me.id; d.pemilik = ctx.me.nama; d.status = 'aktif'; d.id_template = tp.id; d.opsi = tp.opsi; d.nis_digit = tp.nis_digit; d.dibuat = CC.env.now();
      db().insert('Ujian', [d]);
      var asal = p.salinDari ? ujianMilik(ctx, p.salinDari) : null;
      if (asal && asal.id_template !== tp.id) throw galat('VALIDATION', 'Kunci hanya bisa disalin dari ujian dengan template LJK yang sama.');
      tulisSoal(id, asal ? soalUjian(asal.id).map(function (s) { s.anulir = ''; return s; }) : CC.soalTemplate(tp).map(function (s) { s.bobot = 0; return s; }));      // mulai kosong, guru menambahkan soalnya sendiri
    }
    return { id: id };
  } };
  A['ujian.hapus'] = { tulis: true, fn: function (ctx, p) {
    var u = ujianMilik(ctx, p.id);
    hapusIsi([u]);
    if (db().get('Kop_Lembar', 'ujian:' + u.id)) db().hapus('Kop_Lembar', ['ujian:' + u.id]);
    db().hapus('Ujian', [u.id]); return true;
  } };

  function tulisSoal(id, soal) {
    var ts = tbSoal(db().get('Ujian', id)); db().hapus(ts, db().all(ts).filter(function (r) { return r.id_ujian === id; }).map(function (r) { return r.id; }));
    db().insert(ts, soal.map(function (s) { return { id: id + '#' + s.nomor, id_ujian: id, nomor: s.nomor, tipe: s.tipe, kunci: s.kunci, bobot: s.bobot, aturan: s.aturan, jml: s.jml, anulir: s.anulir || '' }; }));
    soal = soal.filter(CC.aktif); var man = soal.filter(CC.perluSkor).length;
    db().update('Ujian', id, { jml_soal: soal.length, jml_manual: man, tanpa_kunci: soal.filter(function (s) { return CC.kunciKurang(s); }).length, total_bobot: CC.totalPoin(soal), diubah: CC.env.now() });
  }
  CC.kunciKurang = function (s) { return CC.aktif(s) && !s.anulir && !CC.manual(s) && (!s.kunci || s.kunci.indexOf('-') > -1); };
  /* Susunan lembar bergantung pada nomor, tipe, dan jumlah pernyataan */
  function bentuk(soal) { return soal.map(function (s) { return s.nomor + s.tipe + (s.tipe === 'PGK' ? s.jml + s.aturan : ''); }).join('|'); }

  A['soal.simpan'] = { tulis: true, fn: function (ctx, p) {
    var u = ujianMilik(ctx, p.ujian), lamaOpsi = u.opsi || 5, tpl = u.id_template && db().get('Template', u.id_template), opsi = p.opsi === undefined ? lamaOpsi : Number(p.opsi) === 4 || (tpl && tpl.opsi === 4) ? 4 : 5, huruf = 'ABCDE'.slice(0, opsi), masuk = p.soal || [];
    if (masuk.length > 120) throw galat('VALIDATION', 'Maksimal 120 soal per ujian.');
    var soal = masuk.map(function (x, i) {
      var s = { nomor: i + 1, tipe: x.tipe, kunci: String(x.kunci || '').toUpperCase(), bobot: bulat2(angka(x.bobot, 0)), aturan: '', jml: 0, anulir: x.anulir === 'bonus' || x.anulir === 'hapus' ? x.anulir : '' };
      if (!s.bobot) s.anulir = '';
      if (!TIPE[s.tipe]) throw galat('VALIDATION', 'Tipe soal nomor ' + (i + 1) + ' tidak dikenal.');
      if (!(s.bobot > 0 && s.bobot <= 100) && !(u.id_template && s.bobot === 0)) throw galat('VALIDATION', 'Poin soal nomor ' + (i + 1) + ' harus antara 0,01 dan 100.');
      if (CC.manual(s)) s.kunci = '';
      else if (s.tipe === 'PGK') {
        s.aturan = LABEL[x.aturan] ? x.aturan : 'BS'; s.jml = Math.min(8, Math.max(2, Math.round(angka(x.jml, 3))));
        var t = ''; for (var j = 0; j < s.jml; j++) t += LABEL[s.aturan].indexOf(s.kunci[j]) > -1 ? s.kunci[j] : '-';
        s.kunci = /[^-]/.test(t) ? t : '';
      } else {
        s.kunci = huruf.split('').filter(function (h) { return s.kunci.indexOf(h) > -1; }).join('');
        if (s.tipe === 'PG') s.kunci = s.kunci.slice(0, 1); else s.aturan = x.aturan === 'parsial' ? 'parsial' : 'semua';
      }
      return s;
    });
    var baris = nilaiBaris(u.id);
    if (u.id_template && bentuk(soal) !== bentuk(soalUjian(u.id))) throw galat('LOCKED', 'Jumlah dan tipe soal mengikuti template LJK dari admin.');
    if (u.id_template && !soal.some(CC.aktif)) throw galat('VALIDATION', 'Tambahkan minimal satu soal.');
    if (soal.length && !CC.totalPoin(soal)) throw galat('VALIDATION', 'Semua soal dianulir tanpa dihitung. Sisakan minimal satu soal yang dihitung.');
    if (baris.length && bentuk(soal) !== bentuk(soalUjian(u.id))) throw galat('LOCKED', 'Sudah ada ' + baris.length + ' lembar yang dinilai, jadi jumlah dan tipe soal dikunci. Kunci jawaban dan poin tetap bisa diubah.');
    if (baris.length && opsi !== lamaOpsi) throw galat('LOCKED', 'Pilihan jawaban tidak bisa diubah karena sudah ada lembar yang dinilai.');
    if (opsi !== lamaOpsi) db().update('Ujian', u.id, { opsi: opsi });
    tulisSoal(u.id, soal);
    baris.forEach(function (r) { hitungUlang(tbNilai(u), r, soal); });
    segarkanStat(u.id);
    return { jml: soal.length };
  } };

  /* ================= KOP LEMBAR ================= */
  var GB = ['g1', 'g2', 'g3', 'g4'], SEL = 48000;                      // gambar kop dibagi ke 4 sel karena batas 50.000 karakter per sel
  var KOP = ['baris1', 'sekolah', 'alamat', 'judul', 'keterangan', 'logo', 'logo2'];
  /* u: baris ujian, atau { id_template } */
  function kopEfektif(u) {
    var b = (u.id_template ? db().get('Kop_Lembar', 'template:' + u.id_template) : u.id && (db().get('Kop_Lembar', 'ujian:' + u.id) || db().get('Kop_Lembar', 'mapel:' + u.mapel))) || db().get('Kop_Lembar', 'umum') || { id: '', sekolah: CC.env.prop('SEKOLAH'), judul: 'LEMBAR JAWABAN' };
    var o = { asal: String(b.id || '').split(':')[0] }; KOP.forEach(function (k) { o[k] = b[k] || ''; });
    o.mode = b.mode === 'gambar' ? 'gambar' : 'teks'; o.gambar = GB.map(function (k) { return b[k] || ''; }).join(''); return o;
  }
  A['kop.data'] = { fn: function (ctx, p) { return kopEfektif(p.ujian ? ujianMilik(ctx, p.ujian) : { id_template: str(p.template, 60) }); } };
  A['kop.simpan'] = { admin: true, tulis: true, fn: function (ctx, p) {
    var id = 'umum';
    if (p.template) id = 'template:' + ambilTemplate(p.template).id;
    if (p.hapus) { if (id !== 'umum' && db().get('Kop_Lembar', id)) db().hapus('Kop_Lembar', [id]); return true; }
    var k = p.kop || {}, r = { id: id, diubah: CC.env.now() };
    KOP.forEach(function (f) {
      if (f.indexOf('logo') === 0) {
        var v = String(k[f] || '');
        if (v && !/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(v)) throw galat('VALIDATION', 'Format logo tidak valid.');
        if (v.length > 48000) throw galat('VALIDATION', 'Logo terlalu besar.');
        r[f] = v;
      } else r[f] = str(k[f], f === 'alamat' || f === 'keterangan' ? 240 : 120);
    });
    var g = String(k.gambar || ''); r.mode = k.mode === 'gambar' ? 'gambar' : 'teks';
    if (g && !/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(g)) throw galat('VALIDATION', 'Format gambar kop tidak valid.');
    if (g.length > SEL * GB.length) throw galat('VALIDATION', 'Gambar kop terlalu besar.');
    if (r.mode === 'gambar' && !g) throw galat('VALIDATION', 'Unggah gambar kop dulu.');
    if (r.mode === 'teks' && !r.sekolah) throw galat('VALIDATION', 'Nama sekolah wajib diisi.', { sekolah: 'Wajib diisi' });
    GB.forEach(function (f, i) { r[f] = g.slice(i * SEL, (i + 1) * SEL); });
    if (db().get('Kop_Lembar', id)) db().update('Kop_Lembar', id, r); else db().insert('Kop_Lembar', [r]);
    return true;
  } };

  /* ================= TEMPLATE LJK (admin menulis, guru memakai) ================= */
  var URUT = ['PG', 'PGK', 'PGK_MCMA', 'ISIAN', 'URAIAN'];
  function ambilTemplate(id) { var t = db().get('Template', String(id || '')); if (!t) throw galat('NOT_FOUND', 'Template tidak ditemukan.'); return t; }
  /* Daftar nomor soal dari susunan template */
  CC.soalTemplate = function (t) {
    var b = typeof t.bagian === 'string' ? urai(t.bagian, {}) : t.bagian, out = [];
    URUT.forEach(function (k) { for (var i = 0; i < (b[k] || 0); i++) out.push({ nomor: out.length + 1, tipe: k, kunci: '', bobot: 1, aturan: k === 'PGK' ? b.label || 'BS' : k === 'PGK_MCMA' ? 'semua' : '', jml: k === 'PGK' ? b.jml || 3 : 0 }); });
    return beriLabel(out, b);
  };
  A['template.list'] = { fn: function () {
    var n = {}; db().all('Ujian').forEach(function (u) { if (u.id_template) n[u.id_template] = (n[u.id_template] || 0) + 1; });
    return db().all('Template').map(function (t) { return { id: t.id, kode: t.kode, nama: t.nama, judul: t.judul, opsi: t.opsi, nis_digit: t.nis_digit, bagian: urai(t.bagian, {}), dipakai: n[t.id] || 0 }; }).sort(function (a, b) { return b.kode - a.kode; });
  } };
  A['template.simpan'] = { admin: true, tulis: true, fn: function (ctx, p) {
    var x = p.template || {}, id = str(x.id, 60), f = {}, b = {}, jml = 0, g = x.bagian || {};
    if (!/^[\w-]{8,60}$/.test(id)) throw galat('VALIDATION', 'ID template tidak valid.');
    URUT.forEach(function (k) { b[k] = Math.min(120, Math.max(0, Math.round(angka(g[k], 0)))); jml += b[k]; });
    b.jml = Math.min(8, Math.max(2, Math.round(angka(g.jml, 3)))); b.label = LABEL[g.label] ? g.label : 'BS'; b.warna = /^(magenta|biru|hijau|hitam)$/.test(g.warna) ? g.warna : 'magenta'; if (g.urut) b.urut = 1;
    var lama = db().get('Template', id), v = lama ? urai(lama.bagian, {}).v : 2; if (v) b.v = v;       // tata letak lembar yang mungkin sudah dicetak tidak berubah
    var d = { nama: str(x.nama, 80), judul: str(x.judul, 100), opsi: Number(x.opsi) === 4 ? 4 : 5, nis_digit: Math.min(16, Math.max(4, Math.round(angka(x.nis_digit, 0)) || digitNis())), bagian: JSON.stringify(b), diubah: CC.env.now() };
    if (!d.nama) f.nama = 'Nama template wajib diisi.';
    if (!jml || jml > 120) f.PG = 'Jumlah semua soal harus 1 sampai 120.';
    if (Object.keys(f).length) throw galat('VALIDATION', 'Periksa isian yang ditandai.', f);
    if (lama) {
      var susun = function (x) { x = urai(x, {}); return URUT.concat(['jml', 'label', 'urut']).map(function (k) { return x[k]; }).join('|'); };      // warna boleh diganti kapan saja
      if ((susun(lama.bagian) !== susun(d.bagian) || lama.opsi !== d.opsi || lama.nis_digit !== d.nis_digit) && db().all('Ujian').some(function (u) { return u.id_template === id; })) throw galat('LOCKED', 'Template sudah dipakai ujian, jadi susunannya dikunci. Buat salinannya untuk susunan baru.');
      db().update('Template', id, d);
    } else { var m = 3000; db().all('Template').forEach(function (t) { m = Math.max(m, t.kode); }); d.id = id; d.kode = m + 1; d.dibuat = CC.env.now(); if (d.kode > 4095) throw galat('VALIDATION', 'Jumlah template sudah maksimal.'); db().insert('Template', [d]); }
    return { id: id };
  } };
  A['template.hapus'] = { admin: true, tulis: true, fn: function (ctx, p) {
    var t = ambilTemplate(p.id); if (db().all('Ujian').some(function (u) { return u.id_template === t.id; })) throw galat('LOCKED', 'Template masih dipakai ujian.');
    if (db().get('Kop_Lembar', 'template:' + t.id)) db().hapus('Kop_Lembar', ['template:' + t.id]); db().hapus('Template', [t.id]); return true;
  } };

  /* ================= MAPEL & KODENYA (admin) ================= */
  A['mapel.list'] = { admin: true, fn: function () {
    var g = {}, u = {}; db().all('Guru_Mapel').forEach(function (r) { g[r.mapel] = (g[r.mapel] || 0) + 1; }); db().all('Ujian').forEach(function (r) { u[r.mapel] = (u[r.mapel] || 0) + 1; });
    return db().all('Mapel').map(function (m) { return { kode: m.kode, nama: m.nama, guru: g[m.nama] || 0, ujian: u[m.nama] || 0 }; }).sort(function (a, b) { return urutAlami(a.kode, b.kode); });
  } };
  A['mapel.simpan'] = { admin: true, tulis: true, fn: function (ctx, p) {
    var k = str(p.kode, 4), n = str(p.nama, 80).replace(/,/g, ' '), f = {}, l = p.lama ? db().get('Mapel', str(p.lama, 4)) : null; if (/^\d$/.test(k)) k = '0' + k;
    if (!/^\d\d$/.test(k) || k === '00') f.kode = 'Kode 2 angka, 01 sampai 99.'; else if (db().get('Mapel', k) && (!l || l.kode !== k)) f.kode = 'Kode sudah dipakai ' + db().get('Mapel', k).nama + '.';
    if (!n) f.nama = 'Nama mapel wajib diisi.'; else if (db().all('Mapel').some(function (m) { return m.nama.toLowerCase() === n.toLowerCase() && (!l || m.kode !== l.kode); })) f.nama = 'Mapel sudah ada.';
    if (Object.keys(f).length) throw galat('VALIDATION', 'Periksa isian yang ditandai.', f);
    if (l) {
      var dari = l.nama;
      if (dari !== n) {                                             // ganti nama ikut memperbarui guru dan ujian
        var gm = db().all('Guru_Mapel').filter(function (r) { return r.mapel === dari; }); db().hapus('Guru_Mapel', gm.map(function (r) { return r.id; }));
        db().insert('Guru_Mapel', gm.map(function (r) { return { id: r.id_guru + '#' + n, id_guru: r.id_guru, mapel: n }; }));
        db().all('Ujian').forEach(function (u) { if (u.mapel === dari) db().update('Ujian', u.id, { mapel: n }); });
      }
      db().hapus('Mapel', [l.kode]);
    }
    db().insert('Mapel', [{ kode: k, nama: n }]); return true;
  } };
  A['mapel.hapus'] = { admin: true, tulis: true, fn: function (ctx, p) {
    var m = db().get('Mapel', str(p.kode, 4)); if (!m) return true;
    if (db().all('Guru_Mapel').concat(db().all('Ujian')).some(function (r) { return r.mapel === m.nama; })) throw galat('LOCKED', m.nama + ' masih dipakai guru atau ujian.');
    db().hapus('Mapel', [m.kode]); return true;
  } };

  /* ================= NILAI ================= */
  function nilaiBaris(id) { return db().all(tbNilai(db().get('Ujian', id))).filter(function (r) { return r.id_ujian === id; }); }
  /* Nama siswa, kelas, dan nama ujian ikut ditulis di tab nilai agar mudah dibaca langsung di Google Sheets */
  CC.lengkapiNama = function (idUjian) {
    var t = { Jawaban_Siswa: 1 }; if (idUjian) { t = {}; t[tbNilai(db().get('Ujian', idUjian))] = 1; } else db().all('Ujian').forEach(function (u) { t[tbNilai(u)] = 1; });
    Object.keys(t).forEach(function (n) { rapikanNama(n); if (CC.env.lepas) CC.env.lepas(n); });
  };
  function rapikanNama(tb) {
    db().all(tb).forEach(function (r) {
      var s = db().get('Siswa', r.nis), u = db().get('Ujian', r.id_ujian), d = {};
      if (s) { d.nama = s.nama; if (!r.kelas || !u || kelasArr(u).indexOf(s.kelas) > -1) d.kelas = s.kelas; } if (u) d.ujian = u.nama;
      db().update(tb, r.id, d);
    });
  }
  function kolomSkor(k) { return { objektif: k.objektif, total: k.total, nilai_akhir: k.nilai, status: k.status }; }
  function hitungUlang(tb, r, soal) { db().update(tb, r.id, kolomSkor(CC.rekap(soal, urai(r.jawaban, {}), urai(r.manual, {})))); }
  function segarkanStat(id) {
    var u = db().get('Ujian', id), k = {}; pesertaUjian(u).forEach(function (s) { k[s.nis] = s.kelas; });
    db().update('Ujian', id, { stat: JSON.stringify(CC.stat(nilaiBaris(id), Number(u.kkm) || 0, k)) });
  }
  function bentukNilai(r) { return { nis: r.nis, jawaban: urai(r.jawaban, {}), manual: urai(r.manual, {}), objektif: r.objektif, total: r.total, nilai: r.nilai_akhir, status: r.status, sumber: r.sumber }; }
  A['nilai.data'] = { fn: function (ctx, p) {
    var u = ujianMilik(ctx, p.ujian);
    return nilaiBaris(u.id).map(bentukNilai);
  } };
  /* Simpan banyak siswa sekaligus. Aman diulang: kuncinya ujian + NIS. */
  A['nilai.simpan'] = { tulis: true, fn: function (ctx, p) {
    var u = ujianMilik(ctx, p.ujian), tb = tbNilai(u), soal = soalUjian(u.id), rows = (p.rows || []).slice(0, 60), baru = [], tolak = [], peta = {};
    soal.forEach(function (s) { peta[s.nomor] = s; });
    rows.forEach(function (x) {
      var nis = str(x.nis, 20);
      var id = u.id + '_' + nis, lama = db().get(tb, id), sw = db().get('Siswa', nis) || lama;      // siswa yang sudah lulus: nilai lamanya tetap bisa dikoreksi
      if (!sw) { tolak.push(nis); return; }
      var jwb = x.jawaban ? CC.rapikanJawaban(soal, x.jawaban, u.opsi) : lama ? urai(lama.jawaban, {}) : {};
      var man = lama ? urai(lama.manual, {}) : {};
      Object.keys(x.manual || {}).forEach(function (no) {
        var s = peta[no], v = x.manual[no]; if (!s || !CC.manual(s) || !CC.aktif(s)) return;
        if (v === '' || v === null) { delete man[no]; return; }
        v = angka(v, NaN);
        if (!(v >= 0 && v <= s.bobot)) throw galat('VALIDATION', 'Skor nomor ' + no + ' harus 0 sampai ' + s.bobot + '.');
        man[no] = bulat2(v);
      });
      var d = kolomSkor(CC.rekap(soal, jwb, man)), ku = kelasArr(u); d.nama = sw.nama; d.kelas = lama && lama.kelas && ku.indexOf(sw.kelas) < 0 ? lama.kelas : sw.kelas; d.ujian = u.nama;
      d.jawaban = JSON.stringify(jwb); d.manual = JSON.stringify(man); d.diubah = CC.env.now(); d.oleh = ctx.me.id;
      if (x.jawaban) d.sumber = x.sumber === 'scan' ? 'scan' : 'manual';
      if (lama) db().update(tb, id, d);
      else { d.id = id; d.id_ujian = u.id; d.nis = nis; d.sumber = d.sumber || 'manual'; baru.push(d); db().insert(tb, [d]); }
    });
    segarkanStat(u.id);
    return { simpan: rows.length - tolak.length, tolak: tolak };
  } };
  A['nilai.hapus'] = { tulis: true, fn: function (ctx, p) { var u = ujianMilik(ctx, p.ujian), id = u.id + '_' + str(p.nis, 20), tb = tbNilai(u); if (db().get(tb, id)) db().hapus(tb, [id]); segarkanStat(u.id); return true; } };
  A['scan.arsip'] = { khusus: true, fn: function (ctx, p) {
    var u = ujianMilik(ctx, p.ujian), s = db().get('Siswa', str(p.nis, 20));
    if (!s) throw galat('NOT_FOUND', 'Siswa tidak ditemukan.');
    var b = String(p.jpg || ''); if (!b || b.length > 1500000 || !/^[A-Za-z0-9+\/=]+$/.test(b)) throw galat('VALIDATION', 'Gambar tidak valid.');
    CC.env.arsip(u, s, b); return true;
  } };

  /* ================= SISWA (admin menulis, guru membaca) ================= */
  A['siswa.list'] = { fn: function () { return db().all('Siswa').map(function (s) { return [s.nis, s.nama, s.kelas]; }).sort(function (a, b) { return urutAlami(a[2], b[2]) || urutAlami(a[1], b[1]); }); } };
  /* Periksa daftar siswa sebelum disimpan. Baris bermasalah dilaporkan beserta nomor barisnya. */
  CC.periksaSiswa = function (rows) {
    var ok = [], salah = [], lihat = {};
    rows.forEach(function (r, i) {
      var nis = str(r[0], 40).replace(/[\s.'-]/g, ''), nama = str(r[1], 120), kelas = str(r[2], 40).replace(/,/g, ' ').toUpperCase(), n = r[3] || i + 1, sb = '';
      if (!nis && !nama && !kelas) return;
      if (!/^\d+$/.test(nis)) sb = 'NIS harus berupa angka'; else if (nis.length > 16) sb = 'NIS lebih dari 16 angka';
      else if (!nama) sb = 'Nama kosong'; else if (!kelas) sb = 'Kelas kosong';
      else if (lihat[nis]) sb = 'NIS ganda dengan baris ' + lihat[nis];
      if (sb) salah.push({ baris: n, nis: nis, nama: nama, sebab: sb }); else { lihat[nis] = n; ok.push([nis, nama, kelas]); }
    });
    return { ok: ok, salah: salah };
  };
  A['siswa.impor'] = { admin: true, tulis: true, fn: function (ctx, p) {
    var c = CC.periksaSiswa((p.rows || []).slice(0, 5000)), t = [], ubah = 0, lewat = 0, ada = {};
    c.ok.forEach(function (r) {
      ada[r[0]] = 1; var l = db().get('Siswa', r[0]);
      if (!l) t.push({ nis: r[0], nama: r[1], kelas: r[2] });
      else if (l.nama !== r[1] || l.kelas !== r[2]) { db().update('Siswa', r[0], { nama: r[1], kelas: r[2] }); ubah++; } else lewat++;
    });
    var buang = p.ganti && c.ok.length ? db().all('Siswa').filter(function (s) { return !ada[s.nis]; }).map(function (s) { return s.nis; }) : [];
    if (buang.length) db().hapus('Siswa', buang);
    if (t.length) db().insert('Siswa', t);
    if (ubah) CC.lengkapiNama();
    return { tambah: t.length, ubah: ubah, tetap: lewat, hapus: buang.length, salah: c.salah };
  } };
  A['siswa.simpan'] = { admin: true, tulis: true, fn: function (ctx, p) {
    var c = CC.periksaSiswa([[p.nis, p.nama, p.kelas]]); if (!c.ok.length) throw galat('VALIDATION', c.salah.length ? c.salah[0].sebab + '.' : 'Isi NIS, nama, dan kelas.');
    var r = c.ok[0];
    if (db().get('Siswa', r[0])) { if (p.baru) throw galat('VALIDATION', 'NIS ' + r[0] + ' sudah dipakai ' + db().get('Siswa', r[0]).nama + '.'); db().update('Siswa', r[0], { nama: r[1], kelas: r[2] }); CC.lengkapiNama(); }
    else db().insert('Siswa', [{ nis: r[0], nama: r[1], kelas: r[2] }]);
    return true;
  } };
  A['siswa.hapus'] = { admin: true, tulis: true, fn: function (ctx, p) { var n = str(p.nis, 20); if (db().get('Siswa', n)) db().hapus('Siswa', [n]); return true; } };

  /* ================= GURU (admin) ================= */
  A['guru.list'] = { admin: true, fn: function () {
    var m = {}; db().all('Guru_Mapel').forEach(function (r) { (m[r.id_guru] = m[r.id_guru] || []).push(r.mapel); });
    return db().all('Guru').map(function (g) { return { id: g.id, nama: g.nama, email: g.email, peran: g.peran, status: g.status, mapel: (m[g.id] || []).sort(urutAlami) }; }).sort(function (a, b) { return urutAlami(a.nama, b.nama); });
  } };
  A['guru.simpan'] = { admin: true, tulis: true, fn: function (ctx, p) {
    var g = p.guru || {}, f = {}, d = { nama: str(g.nama, 120), email: str(g.email, 160).toLowerCase(), peran: g.peran === 'admin' ? 'admin' : 'guru', status: g.status === 'nonaktif' ? 'nonaktif' : 'aktif' };
    var mapel = unik((g.mapel || []).map(function (m) { return str(m, 80); })), id = str(g.id, 60), lama = id && db().get('Guru', id);
    if (!d.nama) f.nama = 'Nama wajib diisi.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) f.email = 'Email tidak valid.';
    else if (db().all('Guru').some(function (r) { return r.email.toLowerCase() === d.email && r.id !== id; })) f.email = 'Email sudah terdaftar.';
    if (d.peran === 'guru' && !mapel.length) f.mapel = 'Isi minimal satu mapel.';
    if (Object.keys(f).length) throw galat('VALIDATION', 'Periksa isian yang ditandai.', f);
    if (id === ctx.me.id && (d.peran !== 'admin' || d.status !== 'aktif')) throw galat('VALIDATION', 'Anda tidak bisa mencabut akses admin milik sendiri.');
    if (lama) db().update('Guru', id, d); else { id = CC.env.uuid(); d.id = id; d.dibuat = CC.env.now(); db().insert('Guru', [d]); }
    db().hapus('Guru_Mapel', db().all('Guru_Mapel').filter(function (r) { return r.id_guru === id; }).map(function (r) { return r.id; }));
    db().insert('Guru_Mapel', mapel.map(function (m) { return { id: id + '#' + m, id_guru: id, mapel: m }; }));
    CC.sinkronMapel();
    return { id: id };
  } };

  /* ================= MASTER DATA (sumber daftar siswa dan guru) ================= */
  function lewatiKelas() { return urai(CC.env.prop('MASTER_LEWATI'), []); }
  function appMaster() { return (/^mds_(APP-\d+)_\w+$/.exec(CC.env.prop('MASTER_KUNCI')) || [])[1] || ''; }
  function alamatSso() { var s = CC.env.prop('MASTER_SITUS'), a = appMaster(); return s && a ? s + '#/sso/' + a + '/' : ''; }
  function wajibKolom(rows, kolom, tabel) {
    var k = rows[0] ? kolom.filter(function (x) { return rows[0][x] === undefined; }) : [];
    if (k.length) throw galat('MASTER', 'Kolom ' + tabel + ' belum diizinkan: ' + k.join(', ') + '. Centang di Master Data → Aplikasi Konsumen → tombol Kolom.');
  }
  /* Mapel guru hanya DITAMBAH, tidak pernah dicabut, karena ujian yang sudah ada terikat pada nama mapel.
     Beda huruf besar atau spasi dianggap mapel yang sama. null = Master Data belum mengirim tugas mengajar. */
  function rencanaMapel(rows, g, asal) {
    if (!rows || (asal[0] && (asal[0].Email_Guru === undefined || asal[0].Nama_Mapel === undefined))) return null;
    var sama = function (m) { return String(m).toLowerCase().replace(/\s+/g, ' ').trim(); }, nama = {}, orang = {}, h = { tambah: [], baru: [], kosong: [] };
    mapelSemua().forEach(function (m) { nama[sama(m)] = m; });
    db().all('Guru').forEach(function (x) { if (x.status === 'aktif' && x.peran !== 'admin') orang[x.email.toLowerCase()] = { id: x.id, nama: x.nama, punya: {}, n: 0 }; });
    var perId = {}; Object.keys(orang).forEach(function (e) { perId[orang[e].id] = orang[e]; });
    db().all('Guru_Mapel').forEach(function (r) { var o = perId[r.id_guru]; if (o) { o.punya[sama(r.mapel)] = 1; o.n++; } });
    g.nonaktif.forEach(function (x) { Object.keys(orang).forEach(function (e) { if (orang[e].id === x.id) delete orang[e]; }); });
    g.tambah.forEach(function (x) { orang[x.email] = { nama: x.nama, punya: {}, n: 0 }; });
    rows.forEach(function (r) {
      var o = orang[String(r.Email_Guru || '').toLowerCase().trim()], m = str(r.Nama_Mapel, 80).replace(/\s+/g, ' '), k = sama(m); if (!o || !k) return;
      if (!nama[k]) { nama[k] = m; h.baru.push(m); } if (o.punya[k]) return;
      o.punya[k] = 1; o.n++; h.tambah.push({ email: String(r.Email_Guru).toLowerCase().trim(), nama: o.nama, mapel: nama[k] });
    });
    Object.keys(orang).forEach(function (e) { if (!orang[e].n) h.kosong.push({ nama: orang[e].nama }); });
    return h;
  }
  /* Menghitung semua perubahan tanpa menulis apa pun. Dipakai untuk pratinjau dan untuk sinkronisasi. */
  CC.rencanaMaster = function (src, o) {
    var kol = o.nomor === 'NISN' ? 'NISN' : 'NIS', lain = kol === 'NIS' ? 'NISN' : 'NIS', lewat = {}, kls = {}, masuk = [], aktif = {}, kenal = {}, punya = {}, cocok = 0, cocokLain = 0, bersih = function (v) { return String(v || '').replace(/[\s.'-]/g, ''); };
    (o.lewati || []).forEach(function (k) { lewat[k] = 1; });
    if (!src.siswa.length) throw galat('MASTER', 'Master Data belum berisi siswa. Tidak ada yang diubah.');
    wajibKolom(src.siswa, ['Nama_Lengkap', 'Kelas', 'Status_Aktif', kol], 'siswa');
    var salah = [], h = { tambah: [], ubah: [], tetap: 0, keluar: [], asing: [], lain: [], guru: null }, lama = db().all('Siswa');
    lama.forEach(function (s) { punya[s.nis] = 1; });
    src.siswa.forEach(function (r) {
      var n = bersih(r[kol]), k = str(r.Kelas, 40).replace(/,/g, ' ').toUpperCase(); if (n) kenal[n] = 1;
      if (r.Status_Aktif !== 'Aktif') return;
      if (n) aktif[n] = 1; if (punya[n]) cocok++; if (punya[bersih(r[lain])]) cocokLain++;
      if (k) { kls[k] = kls[k] || { kelas: k, unit: str(r.Unit, 60), n: 0, tambah: 0, ubah: 0, pakai: !lewat[k] }; kls[k].n++; if (lewat[k]) { if (punya[n]) h.lain.push({ nis: n, nama: str(r.Nama_Lengkap, 120), kelas: k }); return; } }
      if (!n) { salah.push({ nama: str(r.Nama_Lengkap, 120), kelas: k, sebab: kol + ' belum diisi' }); return; }
      masuk.push([n, r.Nama_Lengkap, k, str(r.Nama_Lengkap, 120)]);
    });
    if (!Object.keys(kls).length) throw galat('MASTER', 'Tidak ada siswa aktif yang punya kelas di Master Data. Tidak ada yang diubah.');
    var c = CC.periksaSiswa(masuk);
    c.salah.forEach(function (s) { salah.push({ nama: s.nama, kelas: '', sebab: s.sebab.replace('dengan baris', 'dengan').replace(/^NIS/, kol) }); });
    c.ok.forEach(function (r) {
      var l = db().get('Siswa', r[0]), k = kls[r[2]];
      if (!l) { h.tambah.push(r); k.tambah++; }
      else if (l.nama !== r[1] || l.kelas !== r[2]) { h.ubah.push({ nis: r[0], nama: r[1], kelas: r[2], dari: l.nama + ' · ' + l.kelas }); k.ubah++; }
      else h.tetap++;
    });
    lama.forEach(function (s) { if (aktif[s.nis]) return; h[kenal[s.nis] ? 'keluar' : 'asing'].push({ nis: s.nis, nama: s.nama, kelas: s.kelas }); });
    h.salah = salah; h.nomor = kol; h.cocok = cocok; h.cocokLain = cocokLain; h.jmlLama = lama.length;
    h.kelas = Object.keys(kls).sort(urutAlami).map(function (k) { return kls[k]; });
    var dg = 0; db().all('Template').forEach(function (t) { if (t.nis_digit) dg = dg ? Math.min(dg, t.nis_digit) : t.nis_digit; });
    h.panjang = dg ? c.ok.filter(function (r) { return r[0].length > dg; }).length : 0; h.digit = dg;
    if (src.pegawai) {
      wajibKolom(src.pegawai, ['Nama_Lengkap', 'Email', 'Jabatan', 'Status_Kerja'], 'pegawai');
      var g = h.guru = { tambah: [], nama: [], nonaktif: [], tanpaEmail: 0, lain: 0, mapel: null, unitLain: 0, pindah: [] }, per = {}, hidup = {}, isGuru = function (r) { return /guru|pengajar|ustad/i.test(r.Jabatan); };
      /* Bila tidak semua kelas diambil (misalnya Scan SMP), hanya guru yang mengajar kelas itu yang ikut.
         Guru tanpa tugas mengajar dilihat dari unit kerjanya. Yang unitnya tidak jelas tetap ikut. */
      var pisah = h.kelas.some(function (k) { return !k.pakai; }), kl = function (v) { return str(v, 40).replace(/,/g, ' ').toUpperCase(); }, ajar = {}, uP = {}, uL = {};
      var ikut = function (k) { return !!(kls[k] && kls[k].pakai); };
      h.kelas.forEach(function (k) { if (k.unit) (k.pakai ? uP : uL)[k.unit] = 1; });
      (src.mengajar || []).forEach(function (r) { var e = String(r.Email_Guru || '').toLowerCase().trim(); if (e && r.Kelas) ajar[e] = ajar[e] || ikut(kl(r.Kelas)); });
      var milik = function (e, r) { return !pisah || (ajar[e] !== undefined ? ajar[e] : !uL[r.Unit_Kerja] || !!uP[r.Unit_Kerja]); };
      db().all('Guru').forEach(function (x) { per[x.email.toLowerCase()] = x; });
      src.pegawai.forEach(function (r) { if (r.Status_Kerja === 'Aktif') hidup[String(r.Email).toLowerCase().trim()] = 1; });
      src.pegawai.forEach(function (r) {
        var e = String(r.Email || '').toLowerCase().trim(), n = str(r.Nama_Lengkap, 120), x = per[e], a = r.Status_Kerja === 'Aktif';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) { if (a && isGuru(r)) g.tanpaEmail++; return; }
        if (!a) { if (x && x.id && !hidup[e] && x.status === 'aktif' && x.peran !== 'admin') { g.nonaktif.push({ id: x.id, nama: x.nama }); per[e] = {}; } return; }
        if (x) { if (x.id && x.status === 'aktif' && x.peran !== 'admin' && isGuru(r) && !milik(e, r)) g.pindah.push({ id: x.id, nama: x.nama, email: e }); if (x.id && n && x.nama !== n) g.nama.push({ id: x.id, nama: n, dari: x.nama }); per[e] = {}; return; }
        if (!isGuru(r)) { g.lain++; return; }
        if (!milik(e, r)) { g.unitLain++; return; }
        g.tambah.push({ nama: n, email: e }); per[e] = {};
      });
      g.mapel = rencanaMapel(src.mengajar && pisah ? src.mengajar.filter(function (r) { return !r.Kelas || ikut(kl(r.Kelas)); }) : src.mengajar, g, src.mengajar);
    }
    return h;
  };
  function ambilMaster(o) { return CC.env.masterAmbil(o.guru ? ['siswa', 'pegawai'] : ['siswa'], o.guru ? ['mengajar'] : []); }
  function opsiMaster(p) { return { nomor: CC.env.prop('MASTER_NOMOR') || 'NIS', guru: CC.env.prop('MASTER_GURU') !== '0', lewati: Array.isArray(p.lewati) ? p.lewati.slice(0, 200).map(function (k) { return str(k, 40); }) : lewatiKelas() }; }
  CC.sinkronMaster = function (p) {
    var o = opsiMaster(p || {}), src = ambilMaster(o);                  // diambil dulu, di luar kunci penulisan
    return CC.env.lock(function () {
      var h = CC.rencanaMaster(src, o), buang = h.keluar.concat(p.hapus ? h.asing : [], p.guruLain ? h.lain : []);
      if (buang.length) db().hapus('Siswa', buang.map(function (s) { return s.nis; }));
      h.ubah.forEach(function (r) { db().update('Siswa', r.nis, { nama: r.nama, kelas: r.kelas }); });
      if (h.tambah.length) db().insert('Siswa', h.tambah.map(function (r) { return { nis: r[0], nama: r[1], kelas: r[2] }; }));
      if (h.ubah.length) CC.lengkapiNama();
      var g = h.guru;
      if (g) {
        g.nama.forEach(function (x) { db().update('Guru', x.id, { nama: x.nama }); });
        if (p.guruLain) g.nonaktif = g.nonaktif.concat(g.pindah);
        g.nonaktif.forEach(function (x) { db().update('Guru', x.id, { status: 'nonaktif' }); });
        if (g.tambah.length) db().insert('Guru', g.tambah.map(function (x) { return { id: CC.env.uuid(), nama: x.nama, email: x.email, peran: 'guru', status: 'aktif', dibuat: CC.env.now() }; }));
        if (g.mapel && g.mapel.tambah.length) {
          var ide = {}; db().all('Guru').forEach(function (x) { ide[x.email.toLowerCase()] = x.id; });
          db().insert('Guru_Mapel', g.mapel.tambah.map(function (x) { return { id: ide[x.email] + '#' + x.mapel, id_guru: ide[x.email], mapel: x.mapel }; })); CC.sinkronMapel();
        }
      }
      var r = { waktu: CC.env.now(), oto: !!p.oto, tambah: h.tambah.length, ubah: h.ubah.length, tetap: h.tetap, hapus: buang.length, salah: h.salah.length, guru: g ? { tambah: g.tambah.length, nama: g.nama.length, nonaktif: g.nonaktif.length, mapel: g.mapel ? g.mapel.tambah.length : null } : null };
      CC.env.setProp('MASTER_LEWATI', JSON.stringify(o.lewati)); CC.env.setProp('MASTER_HASIL', JSON.stringify(r)); CC.env.setProp('MASTER_GALAT', '');
      return r;
    });
  };
  A['master.data'] = { admin: true, fn: function () {
    var k = CC.env.prop('MASTER_KUNCI'), g = String(CC.env.prop('MASTER_GALAT') || '').split('|');
    return { url: CC.env.prop('MASTER_URL'), situs: CC.env.prop('MASTER_SITUS'), app: appMaster(), kunci: k ? k.slice(0, 11) + '••••••' + k.slice(-3) : '', nomor: CC.env.prop('MASTER_NOMOR') || 'NIS', guru: CC.env.prop('MASTER_GURU') !== '0', oto: CC.env.prop('MASTER_OTO') === '1',
      hasil: urai(CC.env.prop('MASTER_HASIL'), null), galat: g[1] ? { waktu: g[0], pesan: g[1] } : null };
  } };
  A['master.simpan'] = { admin: true, tulis: true, fn: function (ctx, p) {
    var P = CC.env.setProp, f = {}, u = str(p.url, 300), k = str(p.kunci, 120), s = str(p.situs, 300).replace(/#.*$/, '').replace(/index\.html$/, '');
    if (p.putus) { ['MASTER_URL', 'MASTER_KUNCI', 'MASTER_SITUS', 'MASTER_OTO', 'MASTER_GALAT', 'MASTER_HASIL'].forEach(function (x) { P(x, ''); }); CC.env.masterJadwal(false); CC.env.segarkan(); return true; }
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u)) f.url = 'Harus diawali https://script.google.com/macros/s/ dan berakhiran /exec.';
    if (k ? !/^mds_APP-\d+_\w{20,}$/.test(k) : !CC.env.prop('MASTER_KUNCI')) f.kunci = 'Kunci diawali mds_APP-. Salin utuh dari Master Data.';
    if (!f.url && !k && CC.env.prop('MASTER_KUNCI') && u !== CC.env.prop('MASTER_URL')) f.kunci = 'Alamat diganti. Tempel ulang kuncinya, supaya kunci lama tidak terkirim ke alamat lain.';
    if (s && !/^https:\/\/[\w.-]+(\/[\w.~\/-]*)?$/.test(s)) f.situs = 'Harus diawali https://, contoh https://nama.workers.dev/';
    if (Object.keys(f).length) throw galat('VALIDATION', 'Periksa isian yang ditandai.', f);
    P('MASTER_URL', u); if (k) P('MASTER_KUNCI', k); P('MASTER_SITUS', s && s.slice(-1) !== '/' ? s + '/' : s);
    P('MASTER_NOMOR', p.nomor === 'NISN' ? 'NISN' : 'NIS'); P('MASTER_GURU', p.guru ? '1' : '0'); P('MASTER_OTO', p.oto ? '1' : ''); P('MASTER_GALAT', '');
    CC.env.masterJadwal(!!p.oto); CC.env.segarkan(); return true;
  } };
  A['master.pindai'] = { admin: true, khusus: true, fn: function (ctx, p) {
    var o = opsiMaster({ lewati: p.lewati }), h = CC.rencanaMaster(ambilMaster(o), o), n = function (a) { return { n: a.length, contoh: a.slice(0, 30) }; }, g = h.guru;
    return { nomor: h.nomor, cocok: h.cocok, cocokLain: h.cocokLain, jmlLama: h.jmlLama, kelas: h.kelas, tetap: h.tetap, ubah: n(h.ubah), keluar: n(h.keluar), asing: n(h.asing), lain: n(h.lain), salah: n(h.salah), panjang: h.panjang, digit: h.digit, guru: g && { tambah: n(g.tambah), nama: n(g.nama), nonaktif: n(g.nonaktif), tanpaEmail: g.tanpaEmail, lain: g.lain, unitLain: g.unitLain, pindah: n(g.pindah), mapel: g.mapel && { tambah: n(g.mapel.tambah), baru: g.mapel.baru, kosong: n(g.mapel.kosong) } } };
  } };
  A['master.sinkron'] = { admin: true, khusus: true, fn: function (ctx, p) { return CC.sinkronMaster({ lewati: p.lewati, hapus: !!p.hapus, guruLain: !!p.guruLain }); } };

  /* ================= ARSIP SEMESTER ================= */
  function sekolahKu() { var k = db().get('Kop_Lembar', 'umum'); return (k && k.sekolah) || CC.env.prop('SEKOLAH') || ''; }
  function arsipAktif(id) { var a = db().get('Arsip', String(id || '')); if (!a || a.status !== 'aktif') throw galat('NOT_FOUND', 'Arsip tidak ditemukan.'); return a; }
  A['arsip.list'] = { fn: function (ctx) {
    var ad = ctx.me.peran === 'admin';
    return { sekolah: sekolahKu(), lembar: db().all('Ujian').reduce(function (n, u) { return n + ((urai(u.stat, null) || {}).n || 0); }, 0), daftar: db().all('Arsip').filter(function (a) { return a.status === 'aktif'; }).map(function (a) {
      return { id: a.id, nama: a.nama, sekolah: a.sekolah, tahun: a.tahun, semester: a.semester, dari: a.dari, sampai: a.sampai, ujian: a.jml_ujian, lembar: a.jml_lembar, siswa: a.jml_siswa, mapel: urai(a.mapel, []), dibuat: a.dibuat, oleh: a.oleh, url: ad ? a.url : '' };
    }).sort(function (a, b) { return a.sampai < b.sampai ? 1 : a.sampai > b.sampai ? -1 : a.dibuat < b.dibuat ? 1 : -1; }) };
  } };
  /* Ujian dalam rentang tanggal yang sudah punya nilai. Ujian tanpa nilai tetap di aplikasi. */
  function calonArsip(p) {
    var f = {}, T = /^\d{4}-\d{2}-\d{2}$/; if (!T.test(p.dari)) f.dari = 'Tanggal wajib diisi.'; if (!T.test(p.sampai)) f.sampai = 'Tanggal wajib diisi.'; else if (p.dari > p.sampai) f.sampai = 'Harus setelah tanggal mulai.';
    if (Object.keys(f).length) throw galat('VALIDATION', 'Periksa isian yang ditandai.', f);
    var per = {}, tb = {}, u = db().all('Ujian').filter(function (x) { return x.tanggal >= p.dari && x.tanggal <= p.sampai; }); u.forEach(function (x) { tb[tbNilai(x)] = 1; });
    Object.keys(tb).forEach(function (t) { db().all(t).forEach(function (r) { (per[r.id_ujian] = per[r.id_ujian] || []).push(r); }); });
    return { per: per, kosong: u.filter(function (x) { return !per[x.id]; }), ujian: u.filter(function (x) { return per[x.id]; }).sort(function (a, b) { return urutAlami(a.mapel, b.mapel) || (a.tanggal < b.tanggal ? -1 : a.tanggal > b.tanggal ? 1 : 0) || urutAlami(a.nama, b.nama); }) };
  }
  A['arsip.hitung'] = { admin: true, fn: function (ctx, p) {
    var c = calonArsip(p), sis = {}, lembar = 0, batas = String(CC.env.now()).slice(0, 10), belum = [], baru = [], mp = {};
    c.ujian.forEach(function (u) {
      var r = c.per[u.id], n = r.filter(function (x) { return x.status !== 'lengkap'; }).length; lembar += r.length; r.forEach(function (x) { sis[x.nis] = 1; });
      mp[u.mapel] = (mp[u.mapel] || 0) + 1; if (n) belum.push({ nama: u.nama, mapel: u.mapel, n: n }); if (r.some(function (x) { return String(x.diubah).slice(0, 10) >= batas; })) baru.push({ nama: u.nama, mapel: u.mapel });
    });
    return { ujian: c.ujian.length, lembar: lembar, siswa: Object.keys(sis).length, kosong: c.kosong.length, belum: belum, baru: baru, mapel: Object.keys(mp).sort(urutAlami).map(function (k) { return [k, mp[k]]; }) };
  } };
  function hapusTerarsip(daftar) {                                   // hanya baris yang salinannya sudah dicocokkan
    var id = {}; daftar.forEach(function (x) { id[x] = 1; });
    hapusIsi(db().all('Ujian').filter(function (u) { return id[u.id]; }));
    var kp = daftar.filter(function (x) { return db().get('Kop_Lembar', 'ujian:' + x); }).map(function (x) { return 'ujian:' + x; }); if (kp.length) db().hapus('Kop_Lembar', kp);
    var u = daftar.filter(function (x) { return db().get('Ujian', x); }); if (u.length) db().hapus('Ujian', u);
  }
  A['arsip.buat'] = { admin: true, khusus: true, fn: function (ctx, p) {
    var f = {}, sek = str(p.sekolah, 120), th = str(p.tahun, 9), sm = p.semester === 'Genap' ? 'Genap' : 'Ganjil', kunci = str(p.kunci, 60);
    if (!sek) f.sekolah = 'Nama sekolah wajib diisi.'; if (!/^\d{4}\/\d{4}$/.test(th) || +th.slice(5) !== +th.slice(0, 4) + 1) f.tahun = 'Tulis seperti 2026/2027.';
    if (Object.keys(f).length) throw galat('VALIDATION', 'Periksa isian yang ditandai.', f);
    if (!/^[\w-]{8,60}$/.test(kunci)) throw galat('VALIDATION', 'Permintaan tidak lengkap. Ulangi dari awal.');
    return CC.env.lock(function () {
      var ada = db().all('Arsip').filter(function (a) { return a.kunci === kunci; })[0];
      if (ada) { if (ada.status === 'aktif') hapusTerarsip(CC.env.arsipBaca(ada.file_id, 'Ujian').map(function (u) { return u.id; })); return { id: ada.id, nama: ada.nama, url: ada.url, ujian: ada.jml_ujian, lembar: ada.jml_lembar }; }   // permintaan yang sama dikirim ulang
      var c = calonArsip(p); if (!c.ujian.length) throw galat('VALIDATION', 'Tidak ada ujian yang sudah dinilai pada rentang tanggal itu.');
      var dasar = 'SJ-' + th.slice(2, 4) + th.slice(7, 9) + '-' + sm.toUpperCase(), kode = dasar, no = 1; while (db().get('Arsip', kode)) kode = dasar + '-' + (++no);
      var isi = { Ujian: [], Soal: [], Jawaban_Siswa: [], Template: [], Kop_Lembar: [] }, sis = {}, mp = {}, tpl = {}, rekap = [['Mapel', 'Ujian', 'Tanggal', 'Kelas', 'NIS', 'Nama', 'Nilai', 'Total poin', 'Batas tuntas', 'Keterangan', 'Guru']], dU = [['Ujian', 'Mapel', 'Tanggal', 'Kelas', 'Siswa dinilai']], soal = {};
      var ts = {}; c.ujian.forEach(function (u) { ts[tbSoal(u)] = 1; }); Object.keys(ts).forEach(function (t) { db().all(t).forEach(function (s) { (soal[s.id_ujian] = soal[s.id_ujian] || []).push(s); }); });
      c.ujian.forEach(function (u) {
        var r = c.per[u.id], s = (soal[u.id] || []).sort(function (a, b) { return a.nomor - b.nomor; }), nl = {}, o = mp[u.mapel] = mp[u.mapel] || { u: 0, n: 0, j: 0 };
        isi.Ujian.push(Object.assign({}, u, { s0: isi.Soal.length, sn: s.length, b0: isi.Jawaban_Siswa.length, bn: r.length })); isi.Soal = isi.Soal.concat(s); isi.Jawaban_Siswa = isi.Jawaban_Siswa.concat(r);
        if (u.id_template && !tpl[u.id_template]) { tpl[u.id_template] = 1; var tp = db().get('Template', u.id_template); if (tp) isi.Template.push(tp); }
        var kp = db().get('Kop_Lembar', 'ujian:' + u.id); if (kp) isi.Kop_Lembar.push(kp);
        r.forEach(function (x) { nl[x.nis] = x; sis[x.nis] = 1; o.n++; o.j += Number(x.nilai_akhir) || 0; }); o.u++;
        var ps = pesertaUjian(u), kn = {}; ps.forEach(function (x) { kn[x.nis] = 1; }); r.forEach(function (x) { if (!kn[x.nis]) ps.push(x); });
        ps.sort(function (a, b) { return urutAlami(a.kelas, b.kelas) || urutAlami(a.nama, b.nama); }).forEach(function (x) { var n = nl[x.nis]; rekap.push([u.mapel, u.nama, u.tanggal, x.kelas, x.nis, x.nama, n ? Number(n.nilai_akhir) || 0 : '', n ? Number(n.total) || 0 : '', Number(u.kkm) || 0, !n ? 'Belum dinilai' : n.status !== 'lengkap' ? 'Sementara' : n.nilai_akhir >= u.kkm ? 'Tuntas' : 'Belum tuntas', u.pemilik || '']); });
        dU.push([u.nama, u.mapel, u.tanggal, kelasArr(u).join(', '), r.length]);
      });
      var nm = Object.keys(mp).sort(urutAlami), nama = 'Arsip Scan Jawaban - ' + sek + ' - ' + th.replace('/', '-') + ' ' + sm + (no > 1 ? ' (' + no + ')' : ''), kini = CC.env.now(), nS = Object.keys(sis).length;
      var b = CC.env.arsipTulis({ nama: nama, kode: kode, sekolah: sek, tahun: th, semester: sm, rekap: rekap, ujian: dU,
        mapel: [['Mapel', 'Jumlah ujian', 'Lembar dinilai', 'Rata-rata nilai']].concat(nm.map(function (k) { return [k, mp[k].u, mp[k].n, bulat2(mp[k].j / mp[k].n)]; })),
        identitas: [['Nama arsip', nama], ['Kode arsip', kode], ['Nama sekolah', sek], ['Tahun ajaran', th], ['Semester', sm], ['Rentang ujian', p.dari + ' sampai ' + p.sampai], ['Jumlah ujian', c.ujian.length], ['Lembar dinilai', isi.Jawaban_Siswa.length], ['Jumlah siswa', nS], ['Dibuat pada', kini], ['Dibuat oleh', ctx.me.nama]] }, isi);
      db().insert('Arsip', [{ id: kode, nama: nama, sekolah: sek, tahun: th, semester: sm, dari: p.dari, sampai: p.sampai, file_id: b.id, url: b.url, jml_ujian: c.ujian.length, jml_lembar: isi.Jawaban_Siswa.length, jml_siswa: nS, mapel: JSON.stringify(nm.map(function (k) { return [k, mp[k].u]; })), status: 'aktif', dibuat: kini, oleh: ctx.me.nama, kunci: kunci }]);
      CC.env.tetapkan();                                             // arsip tercatat dulu, baru data lama dihapus
      hapusTerarsip(c.ujian.map(function (u) { return u.id; }));
      return { id: kode, nama: nama, url: b.url, ujian: c.ujian.length, lembar: isi.Jawaban_Siswa.length };
    });
  } };
  A['arsip.ujian'] = { fn: function (ctx, p) {
    var a = arsipAktif(p.arsip); return CC.env.arsipBaca(a.file_id, 'Ujian').filter(function (u) { return ctx.me.peran === 'admin' || ctx.me.mapel.indexOf(u.mapel) > -1; }).map(function (u) {
      var st = urai(u.stat, null) || {}; return { id: u.id, nama: u.nama, mapel: u.mapel, kelas: kelasArr(u), tanggal: u.tanggal, n: u.bn, rata: st.rata || 0 }; });
  } };
  A['arsip.detail'] = { fn: function (ctx, p) {
    var a = arsipAktif(p.arsip), u = CC.env.arsipBaca(a.file_id, 'Ujian').filter(function (x) { return x.id === p.ujian; })[0]; if (!u) throw galat('NOT_FOUND', 'Ujian tidak ada di arsip ini.');
    cekMapel(ctx, u.mapel);
    var tp = u.id_template && CC.env.arsipBaca(a.file_id, 'Template').filter(function (x) { return x.id === u.id_template; })[0], r = CC.env.arsipBaca(a.file_id, 'Jawaban_Siswa', u.b0, u.bn), o = ringkas(u, {}); o.jml_siswa = r.length;
    return { ujian: o, soal: beriLabel((u.sn ? CC.env.arsipBaca(a.file_id, 'Soal', u.s0, u.sn) : []).map(bentukSoal), tp && urai(tp.bagian, {})),
      siswa: r.map(function (x) { return { nis: x.nis, nama: x.nama, kelas: x.kelas }; }).sort(function (x, y) { return urutAlami(x.kelas, y.kelas) || urutAlami(x.nama, y.nama); }), nilai: r.map(bentukNilai) };
  } };
  /* Mengembalikan isi arsip ke aplikasi. Baris yang masih ada tidak ditimpa. */
  A['arsip.kembali'] = { admin: true, khusus: true, fn: function (ctx, p) {
    return CC.env.lock(function () {
      var a = arsipAktif(p.id), n = 0; ['Template', 'Ujian', 'Soal', 'Jawaban_Siswa', 'Kop_Lembar'].forEach(function (t) {
        var ke = function (r) { return t === 'Jawaban_Siswa' ? tbNilai(db().get('Ujian', r.id_ujian)) : t === 'Soal' ? tbSoal(db().get('Ujian', r.id_ujian)) : t; }, per = {};
        var b = CC.env.arsipBaca(a.file_id, t).filter(function (r) { return r.id && !db().get(ke(r), r.id); }).map(function (r) { var o = Object.assign({}, r); ['s0', 'sn', 'b0', 'bn'].forEach(function (k) { delete o[k]; }); return o; });
        b.forEach(function (r) { (per[ke(r)] = per[ke(r)] || []).push(r); }); Object.keys(per).forEach(function (x) { db().insert(x, per[x]); }); if (t === 'Ujian') n = b.length;
      });
      db().update('Arsip', a.id, { status: 'dikembalikan' }); return { ujian: n };
    });
  } };

  /* ================= PENGATURAN (admin) ================= */
  A['setelan.data'] = { admin: true, fn: function () { return { sekolah: CC.env.prop('SEKOLAH'), clientId: CC.env.prop('GOOGLE_CLIENT_ID'), database: CC.env.prop('SPREADSHEET_ID') ? 'https://docs.google.com/spreadsheets/d/' + CC.env.prop('SPREADSHEET_ID') : '', folder: CC.env.prop('ROOT_FOLDER_ID') ? 'https://drive.google.com/drive/folders/' + CC.env.prop('ROOT_FOLDER_ID') : '', cadangan: urai(CC.env.prop('CADANGAN'), []), cadanganGalat: CC.env.prop('CADANGAN_GALAT') }; } };
  A['setelan.simpan'] = { admin: true, tulis: true, fn: function (ctx, p) {      // hanya dua kunci ini yang boleh diubah dari browser
    var c = str(p.clientId, 200), s = str(p.sekolah, 120);
    if (c && !/^[\w-]+\.apps\.googleusercontent\.com$/.test(c)) throw galat('VALIDATION', 'Client ID harus berakhiran .apps.googleusercontent.com.', { clientId: 'Format salah' });
    CC.env.setProp('GOOGLE_CLIENT_ID', c); CC.env.setProp('SEKOLAH', s); CC.env.segarkan(); return true;
  } };
  A['setelan.sandi'] = { admin: true, khusus: true, fn: function (ctx, p) {
    var s = String(p.sandi || ''); if (s.length < 10 || !/\d/.test(s) || !/[A-Za-z]/.test(s)) throw galat('VALIDATION', 'Sandi minimal 10 karakter dan memuat huruf serta angka.');
    CC.env.gantiSandi(s); if (ctx.me.id === 'darurat') ctx.tokenBaru = CC.env.buatToken('darurat'); return true;      // yang mengganti sandi tetap masuk, sesi lain berakhir
  } };
  A['sistem.keamanan'] = { admin: true, khusus: true, fn: function () { return CC.env.periksa(); } };
  A['cadangan.buat'] = { admin: true, khusus: true, fn: function () { CC.env.cadangkan('Manual'); return true; } };
  /* Data guru dan hak aksesnya tidak ikut mundur, supaya akses yang sudah dicabut tidak hidup lagi */
  A['cadangan.pulihkan'] = { admin: true, khusus: true, fn: function (ctx, p) {
    var T = ['Siswa', 'Mapel', 'Ujian', 'Soal', 'Jawaban_Siswa', 'Kop_Lembar', 'Template', 'Arsip'], isi = CC.env.cadanganBaca(str(p.id, 100), T), tambahan = function (l) { var o = {}; l.forEach(function (u) { if (u.wadah) o[tbNilai(u)] = o[tbSoal(u)] = 1; }); return Object.keys(o); }, W = tambahan(isi.Ujian);
    if (W.length) { var isiW = CC.env.cadanganBaca(str(p.id, 100), W); W.forEach(function (t) { isi[t] = isiW[t]; }); }
    CC.env.cadangkan('Sebelum pemulihan', str(p.id, 100));
    return CC.env.lock(function () {
      if (CC.env.siapkan) CC.env.siapkan();
      T.concat(tambahan(db().all('Ujian')).concat(W).filter(function (x, i, a) { return a.indexOf(x) === i; })).forEach(function (t) { isi[t] = isi[t] || []; var k = { Siswa: 'nis', Mapel: 'kode' }[t] || 'id'; db().hapus(t, db().all(t).map(function (r) { return r[k]; })); if (isi[t].length) db().insert(t, isi[t]); });
      return { siswa: isi.Siswa.length, ujian: isi.Ujian.length, lembar: Object.keys(isi).reduce(function (n, t) { return n + (/^(Nilai_|Jawaban_)/.test(t) ? isi[t].length : 0); }, 0) };
    });
  } };
  A['sistem.segarkan'] = { admin: true, tulis: true, fn: function () { CC.env.segarkan(); return true; } };
  A['migrasi.pindai'] = { admin: true, khusus: true, fn: function (ctx, p) { return CC.env.migrasi(str(p.sumber, 300), true); } };
  A['migrasi.jalankan'] = { admin: true, khusus: true, fn: function (ctx, p) { return CC.env.migrasi(str(p.sumber, 300), false); } };
})();
