/* demo.js — server tiruan di peramban untuk mode demo. Aturannya memakai logika.js yang sama dengan server asli. Semua nama hanya contoh. */
(function () {
  if (!DEMO) return;
  var KEY = { Siswa: 'nis', Mapel: 'kode' }, D = {}, simpanan = Simpan.baca('demo15', sessionStorage), props = { SEKOLAH: 'SMP Contoh Nusantara' };
  var kunci = function (t) { return KEY[t] || 'id'; };
  var DBx = {
    all: function (t) { return D[t] = D[t] || []; }, get: function (t, id) { return this.all(t).find(function (r) { return r[kunci(t)] === id; }) || null; },
    insert: function (t, r) { D[t] = this.all(t).concat(r); }, update: function (t, id, p) { Object.assign(this.get(t, id), p); }, hapus: function (t, ids) { D[t] = this.all(t).filter(function (r) { return ids.indexOf(r[kunci(t)]) < 0; }); }
  };
  var simpanD = debounce(function () { Simpan.tulis('demo15', { D: D, p: props }, sessionStorage); }, 300);
  CC.env = {
    db: DBx, demo: true, prop: function (k) { return props[k] || ''; }, setProp: function (k, v) { props[k] = v; }, uuid: uid, now: function () { return new Date().toISOString().slice(0, 19).replace('T', ' '); },
    lock: function (fn) { var r = fn(); simpanD(); return r; }, buatToken: function (id) { return 'demo.' + id; }, cekToken: function (t) { return /^demo\./.test(t || '') ? { id: t.slice(5) } : null; },
    google: function () { throw CC.galat('SETUP', 'Mode demo.'); }, darurat: function () { throw CC.galat('SETUP', 'Mode demo.'); }, gantiSandi: function () { }, arsip: function () { }, segarkan: function () { },
    arsipTulis: function (m, isi) { var id = uid(); D.IsiArsip = [{ id: id, isi: JSON.parse(JSON.stringify(isi)) }].concat(D.IsiArsip || []); return { id: id, url: '' }; }, tetapkan: function () { },
    arsipBaca: function (id, t, a, n) { var l = D.IsiArsip.find(function (x) { return x.id === id; }).isi[t]; return a === undefined ? l : l.slice(a, a + n); },
    periksa: function () { return [['ok', 'Spreadsheet database hanya bisa dibuka pemilik', ''], ['info', 'Folder foto lembar jawaban dibagikan ke 1 akun', 'rina@contoh.sch.id. Hapus yang tidak perlu.'], ['ok', 'Cadangan otomatis berjalan', '']]; },
    cadangkan: function (j, l) { var c = JSON.parse(props.CADANGAN || '[]'), id = uid(); D.IsiCadangan = D.IsiCadangan || {}; var x = {}; Object.keys(D).forEach(function (t) { if (Array.isArray(D[t])) x[t] = D[t]; }); D.IsiCadangan[id] = JSON.parse(JSON.stringify(x)); props.CADANGAN = JSON.stringify([{ id: id, w: CC.env.now(), j: j }].concat(c).slice(0, 5)); simpanD(); },
    cadanganBaca: function (id, T) { var o = {}; T.forEach(function (t) { o[t] = (D.IsiCadangan[id] || {})[t] || []; }); return JSON.parse(JSON.stringify(o)); },
    masterJadwal: function () { }, masterTukar: function () { throw CC.galat('SETUP', 'Mode demo.'); },
    masterAmbil: function () {                                         // contoh: satu siswa naik kelas, satu lulus, satu kelas baru
      var l = DBx.all('Siswa').map(function (s, i) { return { NIS: s.nis, NISN: '00' + s.nis + '11', Nama_Lengkap: s.nama, Kelas: i === 0 ? '8B' : s.kelas, Status_Aktif: i === 41 ? 'Nonaktif' : 'Aktif', Unit: 'SMPIT Kampus 1' }; });
      ['Alya Contoh', 'Bima Contoh', 'Citra Contoh'].forEach(function (n, i) { l.push({ NIS: String(250101 + i), NISN: '', Nama_Lengkap: n, Kelas: '7A', Status_Aktif: 'Aktif', Unit: 'SMPIT Kampus 2' }); }); l.push({ NIS: '', NISN: '', Nama_Lengkap: 'Dewi Contoh', Kelas: '7A', Status_Aktif: 'Aktif' });
      return { siswa: l, pegawai: [['Rina Wulandari, S.Pd.', 'rina@contoh.sch.id', 'Guru Matematika'], ['Bagas Pratama', 'bagas@contoh.sch.id', 'Guru IPA'], ['Sari Contoh', 'sari@contoh.sch.id', 'Guru Bahasa Indonesia'], ['Joko Contoh', 'joko@contoh.sch.id', 'Staf TU']].map(function (x) { return { Nama_Lengkap: x[0], Email: x[1], Jabatan: x[2], Status_Kerja: 'Aktif' }; }),
        mengajar: [['bagas@contoh.sch.id', 'IPA'], ['sari@contoh.sch.id', 'Bahasa Indonesia'], ['sari@contoh.sch.id', 'Prakarya']].map(function (x) { return { Email_Guru: x[0], Nama_Mapel: x[1] }; }) };
    },
    migrasi: function () { throw CC.galat('SETUP', 'Impor dari spreadsheet lama tersedia setelah backend dipasang.'); }, catat: function (a, e) { console.error(a, e); }
  };
  var satu = function (a, t, p) { return JSON.parse(JSON.stringify(CC.handle({ action: a, token: t, payload: p }))); };
  window.Demo = {
    kirim: function (req) {
      return jeda(60).then(function () {
        if (req.action === 'batch') return { ok: true, data: req.payload.calls.map(function (c) { return satu(c.action, req.token, c.payload); }) };
        var s = req.payload._sesudah, p = Object.assign({}, req.payload); delete p._sesudah; var r = satu(req.action, req.token, p);
        if (r.ok && s) { var t = r.data && r.data.token || req.token; r.sesudah = s.map(function (c) { return satu(c[0], t, c[1]); }); } return r;
      });
    }
  };
  if (simpanan) { D = simpanan.D; props = simpanan.p; return; }
  var bibit = 7, acak = function () { bibit = (bibit * 16807) % 2147483647; return bibit / 2147483647; }, pilih = function (a) { return a[Math.floor(acak() * a.length)]; };
  var hari = function (n) { var d = new Date(); d.setDate(d.getDate() + n); return isoTgl(d); };
  D.Guru = [{ id: 'g-admin', nama: 'Admin Kurikulum', email: 'admin@contoh.sch.id', peran: 'admin', status: 'aktif' }, { id: 'g-1', nama: 'Rina Wulandari', email: 'rina@contoh.sch.id', peran: 'guru', status: 'aktif' }, { id: 'g-2', nama: 'Bagas Pratama', email: 'bagas@contoh.sch.id', peran: 'guru', status: 'aktif' }];
  D.Guru_Mapel = [['g-1', 'Matematika'], ['g-1', 'Informatika'], ['g-2', 'IPA']].map(function (x) { return { id: x[0] + '#' + x[1], id_guru: x[0], mapel: x[1] }; });
  var dp = 'Adit Bella Cahya Dimas Elsa Fajar Gita Hana Irfan Jihan Kevin Laras Maya Nanda Oki Putri Raka Salsa Tio Vina'.split(' '), bl = 'Saputra Lestari Ramadhan Permata Wijaya Anggraini Hidayat Maharani Nugroho Kusuma'.split(' '), no = 1;
  D.Siswa = []; ['8A', '8B', '9A'].forEach(function (k) { for (var i = 0; i < 14; i++) D.Siswa.push({ nis: String(240100 + no), nama: dp[(no * 7) % 20] + ' ' + bl[(no * 3 + i) % 10], kelas: k }), no++; });
  D.Mapel = [['01', 'Informatika'], ['02', 'IPA'], ['03', 'Matematika']].map(function (x) { return { kode: x[0], nama: x[1] }; });
  var T0 = 'demo.g-admin', K = function (a, p) { var r = satu(a, T0, p); if (!r.ok) console.error(a, r.error); };
  K('kop.simpan', { kop: { baris1: 'Dinas Pendidikan Kota Contoh', sekolah: 'SMP Contoh Nusantara', alamat: 'Jl. Pendidikan No. 10, Kota Contoh', judul: 'Lembar Jawaban' } });
  K('template.simpan', { template: { id: 'tpl-demo-01', nama: 'LJK Sumatif', judul: 'Sumatif Akhir Semester', opsi: 5, nis_digit: 6, bagian: { PG: 25, PGK: 4, PGK_MCMA: 3, ISIAN: 4, URAIAN: 2, jml: 3, label: 'BS' } } });
  K('template.simpan', { template: { id: 'tpl-demo-02', nama: 'LJK Kuis 20 PG', judul: '', opsi: 4, nis_digit: 6, bagian: { PG: 20, jml: 3, label: 'BS' } } });
  /* n: jumlah nomor yang dipakai per tipe */
  var P = { PG: 2, PGK: 3, PGK_MCMA: 4, ISIAN: 4, URAIAN: 10 }, isiSoal = function (id, n) { var h = {}; return satu('ujian.detail', T0, { id: id }).data.soal.map(function (s) { h[s.tipe] = (h[s.tipe] || 0) + 1; s.kunci = s.tipe === 'PG' ? pilih(['A', 'B', 'C', 'D']) : s.tipe === 'PGK' ? pilih(['BSB', 'SBB', 'BBS']) : s.tipe === 'PGK_MCMA' ? pilih(['AC', 'BDE', 'AB', 'CE']) : ''; s.aturan = s.tipe === 'PGK_MCMA' ? 'parsial' : s.aturan; s.bobot = h[s.tipe] <= n[s.tipe] ? P[s.tipe] : 0; return s; }); };
  [['uj-demo-01', 'Sumatif Akhir Semester', 'Matematika', ['8A', '8B'], -3, { PG: 20, PGK: 4, PGK_MCMA: 3, ISIAN: 4, URAIAN: 2 }, 1, 1], ['uj-demo-02', 'Kuis Persamaan Garis Lurus', 'Matematika', ['8A'], -10, { PG: 15 }, 1, 2], ['uj-demo-03', 'Asesmen Teorema Pythagoras', 'Matematika', ['8A', '8B'], 4, { PG: 20, PGK: 3, PGK_MCMA: 2, ISIAN: 3, URAIAN: 1 }, 0, 1], ['uj-demo-04', 'Sumatif Berpikir Komputasional', 'Informatika', ['8A', '9A'], 6, { PG: 15, PGK: 2, PGK_MCMA: 2, URAIAN: 1 }, 0, 1], ['uj-demo-05', 'Asesmen Tekanan Zat', 'IPA', ['8B'], 2, { PG: 25, PGK: 3, ISIAN: 2, URAIAN: 1 }, 0, 1]].forEach(function (u) {
    K('ujian.simpan', { ujian: { id: u[0], nama: u[1], mapel: u[2], kelas: u[3], tanggal: hari(u[4]), jam: '08.00 - 09.30', ruang: 'Ruang ' + (200 + u[3].length), template: 'tpl-demo-0' + u[7], kkm: 75 } }); K('soal.simpan', { ujian: u[0], soal: isiSoal(u[0], u[5]) }); if (!u[6]) return;
    var so = satu('ujian.detail', T0, { id: u[0] }).data, rows = [];
    so.siswa.forEach(function (s, i) { if (u[0] === 'uj-demo-01' && i > 19) return; var pandai = 0.55 + acak() * 0.43, j = {}, m = {}; so.soal.filter(CC.aktif).forEach(function (q) { if (CC.manual(q)) { if (u[0] !== 'uj-demo-01' || i < 15) m[q.nomor] = Math.round(q.bobot * Math.min(1, pandai + acak() * 0.2) * 2) / 2; } else j[q.nomor] = acak() < pandai ? q.kunci : q.tipe === 'PG' ? pilih(['A', 'B', 'C', 'D', 'E']) : q.tipe === 'PGK' ? 'BSS' : 'A'; }); rows.push({ nis: s.nis, jawaban: j, manual: m, sumber: 'scan' }); });
    K('nilai.simpan', { ujian: u[0], rows: rows });
  });
  D.Ujian.forEach(function (u) { u.pemilik = u.mapel === 'IPA' ? 'Bagas Pratama' : 'Rina Wulandari'; });
})();
