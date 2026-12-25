/* ljk.js — tata letak lembar jawaban. Fungsi tata() dipakai bersama oleh pencetak dan pembaca, sehingga posisinya selalu cocok.
   Koordinat dalam mm pada kertas A4 (210 × 297). Lembar kembar = tata yang sama, diperkecil menjadi A5. */
(function () {
  'use strict';
  var T = { W: 210, H: 297, kiri: 18, kanan: 192, titik: [[12, 12], [198, 12], [198, 285], [12, 285]], sisi: 7, arah: [28, 12, 12, 3], kode: { x: 73, y: 285, w: 4, n: 16 }, r: 2.2, rNis: 1.9, yNis: 69.5, pNis: 4.7, ySoal: 119, pSoal: 5.9, batas: 278, kolom: 44 };

  /* g: garis & pita, m: latar muda, h: huruf dalam bulatan */
  var WARNA = { magenta: { g: '#c2268f', m: '#fbe6f3', h: '#db8abd' }, biru: { g: '#1d5fbf', m: '#e5eefb', h: '#86abdf' }, hijau: { g: '#15803d', m: '#e4f5ea', h: '#7dbd94' }, hitam: { g: '#333333', m: '#eeeeee', h: '#999999' } };

  var BAGIAN = { PG: 'PILIHAN GANDA (PG)', PGK: 'PGK KATEGORI', PGK_MCMA: 'PGK MCMA (boleh lebih dari 1)' };

  function kodeBit(k) { var b = [], c = 0, i; for (i = 11; i >= 0; i--) b.push(k >> i & 1); for (i = 0; i < 12; i += 4) c ^= b[i] << 3 | b[i + 1] << 2 | b[i + 2] << 1 | b[i + 3]; c ^= 5; for (i = 3; i >= 0; i--) b.push(c >> i & 1); return b; }
  function bacaKode(b) { var k = 0; for (var i = 0; i < 12; i++) k = k << 1 | b[i]; return kodeBit(k).join('') === b.join('') ? k : 0; }

  function tata(u, soal) {
    var d = u.nis_digit || 10, xn = T.kanan - d * 5 + 2.5, nis = [], mapel = [], grup = [], i, j;
    for (i = 0; i < d; i++) for (j = 0; j < 10; j++) nis.push({ k: i, v: j, x: xn + i * 5, y: T.yNis + j * T.pNis });
    /* LJK umum: 2 kolom kode mapel di kiri kolom NIS, dihitamkan siswa */
    if (u.template) for (i = 0; i < 2; i++) for (j = 0; j < 10; j++) mapel.push({ m: i, v: j, x: xn - 22 + i * 5, y: T.yNis + j * T.pNis });
    soal.forEach(function (s) {
      if (CC.manual(s)) return;
      var g = { s: s, baris: [] };
      if (s.tipe === 'PGK') for (var p = 0; p < s.jml; p++) g.baris.push({ sub: p, pilih: CC.LABEL[s.aturan] || CC.LABEL.BS });
      else g.baris.push({ sub: 0, pilih: 'ABCDE'.slice(0, u.opsi_ljk || u.opsi || 5).split('') });
      grup.push(g);
    });
    /* bagi rata ke 4 kolom, satu soal tidak terpotong antarkolom. Tata 2: tiap bagian dan tiap kolom diawali judul bagian */
    var v2 = u.tata >= 2, yS = v2 ? 115.6 : T.ySoal, judul = [], jml = grup.reduce(function (a, g) { return a + g.baris.length; }, 0), maks = Math.floor((T.batas - yS) / T.pSoal), per = Math.min(maks, Math.max(v2 ? 11 : 10, Math.ceil(jml / 4))), bagi;
    var coba = function (n) {
      var k = 0, b = 0, tp = ''; judul = [];
      return grup.every(function (g) {
        var jd = v2 && (b === 0 || tp !== g.s.tipe) ? 1 : 0; if (b + jd + g.baris.length > n) { k++; b = 0; jd = v2 ? 1 : 0; }
        if (jd) { judul.push({ t: g.s.tipe, k: k, b: b }); b++; } tp = g.s.tipe; g.k = k; g.b = b; b += g.baris.length; return k < 4 && b <= n;
      });
    };
    while (!(bagi = coba(per)) && per < maks) per++;
    var bulatan = [];
    if (bagi) grup.forEach(function (g) { g.baris.forEach(function (b, n) { b.x = T.kiri + g.k * T.kolom; b.y = yS + (g.b + n) * T.pSoal + 2.5; b.titik = b.pilih.map(function (v, i) { var o = { no: g.s.nomor, sub: b.sub, v: v, x: b.x + 12 + i * 5.8, y: b.y }; bulatan.push(o); return o; }); }); });
    /* isian & uraian selalu di lembar yang sama: dari susunan lega sampai rapat, dipakai yang pertama muat */
    var essay = soal.filter(CC.manual), y0 = grup.length ? yS + per * T.pSoal + 3 : yS + (v2 ? 1 : 0), kotak = [], cukup = !essay.length;
    [[2, 11, 1, 38], [2, 10, 1, 30], [2, 9, 1, 24], [2, 8.5, 1, 18], [2, 8.5, 2, 30], [2, 8, 2, 22], [3, 8, 2, 17], [3, 7.5, 2, 13], [4, 7.5, 3, 10]].some(function (c) {
      if (cukup) return true;
      var br = [], jarak = 1.5; essay.forEach(function (s) { var k = s.tipe === 'ISIAN' ? c[0] : c[2], a = br[br.length - 1]; if (a && a.t === s.tipe && a.i.length < k) a.i.push(s); else br.push({ t: s.tipe, k: k, h: s.tipe === 'ISIAN' ? c[1] : c[3], i: [s] }); });
      var pakai = br.reduce(function (a, b) { return a + b.h + jarak; }, -jarak), sisa = T.batas - y0 - pakai; if (sisa < 0) return false;
      var ur = br.filter(function (b) { return b.t === 'URAIAN'; }), y = y0; ur.forEach(function (b) { b.h += Math.min(sisa / ur.length, 60 - b.h); });      // sisa ruang dipakai untuk uraian
      br.forEach(function (b) { var w = (174 - (b.k - 1) * jarak) / b.k; b.i.forEach(function (s, n) { kotak.push({ s: s, x: T.kiri + n * (w + jarak), y: y, w: w, h: b.h }); }); y += b.h + jarak; });
      return (cukup = true);
    });
    return { muat: !!bagi && cukup, nis: nis, mapel: mapel, digit: d, grup: grup, bulatan: bulatan, essay: kotak, bawah: yS + per * T.pSoal + 0.7, judul: judul, v2: v2, yS: yS };
  }

  /* Gambar lembar ke pena mana pun. o: { ujian, kop, logo, logo2, siswa } */
  function gambar(p, t, o) {
    var u = o.ujian, k = o.kop, s = o.siswa, y, i, C = WARNA[u.warna] || WARNA.magenta, ki = T.kiri - 1.5, ka = T.kanan + 1.5;
    var pita = function (x, y, w, h, t, pt) { p.kotak(x, y, w, h, C.g); p.teks(t, x + w / 2, y + h / 2 + pt * 0.125, pt, { tebal: 1, warna: 1, rata: 'tengah', maks: w - 1 }); };
    var panel = function (x, y, w, h) { p.kotak(x, y, w, h, null, C.g, 0.3); };
    T.titik.forEach(function (c) { p.kotak(c[0] - T.sisi / 2, c[1] - T.sisi / 2, T.sisi, T.sisi, 0); });
    p.kotak(T.arah[0] - T.arah[2] / 2, T.arah[1] - T.arah[3] / 2, T.arah[2], T.arah[3], 0);
    kodeBit(u.kode_ljk || u.kode).forEach(function (b, i) { p.kotak(T.kode.x + i * T.kode.w, T.kode.y - 2, T.kode.w, 4, b ? 0 : 1, 0.6, 0.15); });
    /* kop: gambar utuh dari admin, atau teks dengan logo */
    if (o.gambarKop) { var q = o.gambarKop, z = Math.min(174 / q.w, 25 / q.h); p.gambar(q, 105 - q.w * z / 2, 17 + (25 - q.h * z) / 2, q.w * z, q.h * z); }
    else {
      [[o.logo, T.kiri], [o.logo2, T.kanan - 22]].forEach(function (g) { if (!g[0]) return; var r = Math.min(22 / g[0].w, 22 / g[0].h), w = g[0].w * r, hh = g[0].h * r; p.gambar(g[0], g[1] + (22 - w) / 2, 18.5 + (22 - hh) / 2, w, hh); });
      var lb = o.logo || o.logo2 ? 124 : 172, bar = [];
      if (k.baris1) bar.push([k.baris1.toUpperCase(), 10, 0]); if (k.sekolah) bar.push([k.sekolah.toUpperCase(), 16, 1]);
      Teks.bungkus(k.alamat || '', 8, 0, lb).slice(0, 2).forEach(function (x) { bar.push([x, 8, 0]); }); if (k.keterangan) bar.push([k.keterangan, 8, 0]);
      y = 29.5 - bar.reduce(function (a, b) { return a + b[1] * 0.47; }, 0) / 2;
      bar.forEach(function (b) { y += b[1] * 0.47; var pt = b[1]; while (pt > 7 && Teks.lebar(b[0], pt, b[2]) > lb) pt -= 0.5; p.teks(b[0], 105, y - 0.8, pt, { tebal: b[2], rata: 'tengah', maks: lb, warna: b[2] ? C.g : 0 }); });
    }
    pita(ki, 43, ka - ki, 7.2, (k.judul || 'LEMBAR JAWABAN').toUpperCase(), 13);
    if (u.nama) p.teks(u.nama, 105, 54.3, 9.5, { tebal: 1, rata: 'tengah', maks: 172 });
    /* identitas ditulis tangan */
    var xi = t.nis[0].x - 2.5, xm = t.mapel.length ? t.mapel[0].x - 2.5 : 0, kn = (xm ? xm - 4 : xi - 1.5) - 2.5, h0 = 55.8, hb = 114.2;
    pita(ki, h0, kn - ki, 4.4, 'IDENTITAS SISWA', 7.5);
    [['Nama', s && s.nama], ['Kelas', s && s.kelas], ['Mapel', u.template ? '' : u.mapel], ['Tanggal', u.template ? '' : tglIndo(u.tanggal)]].forEach(function (b, n) { y = 60.2 + n * 13.5; p.kotak(ki, y, 16, 13.5, C.m, C.g, 0.2); p.teks(b[0], ki + 2, y + 7.9, 9, { tebal: 1, warna: C.g }); p.kotak(ki + 16, y, kn - ki - 16, 13.5, null, C.g, 0.2); if (b[1]) p.teks(b[1], ki + 19, y + 7.9, 10, { tebal: 1, maks: kn - ki - 21 }); });
    /* kode mapel & NIS */
    if (xm) { pita(xm - 4, h0, 18, 4.4, 'KODE MAPEL', 6.5); panel(xm - 4, h0, 18, hb - h0); for (i = 0; i < 2; i++) p.kotak(xm + i * 5, 60.7, 5, 6, null, C.g, 0.25); t.mapel.forEach(function (b) { bul(p, b, T.rNis, false, C); }); }
    pita(xi - 1.5, h0, ka - xi + 1.5, 4.4, t.digit > 7 ? 'NOMOR INDUK SISWA' : 'NIS', 7.5); panel(xi - 1.5, h0, ka - xi + 1.5, hb - h0);
    for (i = 0; i < t.digit; i++) { p.kotak(xi + i * 5, 60.7, 5, 6, null, C.g, 0.25); if (s && s.nis[i]) p.teks(s.nis[i], xi + i * 5 + 2.5, 65, 10, { tebal: 1, rata: 'tengah' }); }
    t.nis.forEach(function (b) { bul(p, b, T.rNis, s && s.nis[b.k] === String(b.v), C); });
    /* jawaban */
    if (t.grup.length) {
      if (!t.v2) pita(ki, 114.8, ka - ki, 3.8, 'JAWABAN', 7);
      panel(ki, 114.8, ka - ki, t.bawah - 114.8);
      for (i = 1; i < 4; i++) p.garis(T.kiri + i * T.kolom - 2.3, t.v2 ? 114.8 : 118.6, T.kiri + i * T.kolom - 2.3, t.bawah, C.h, 0.15);
      t.judul.forEach(function (d) { pita(T.kiri + d.k * T.kolom - (d.k ? 1.6 : 0.8), t.yS + d.b * T.pSoal + 0.3, d.k === 3 ? 44 : d.k ? 42.6 : 41.8, 4.3, BAGIAN[d.t], 6.8); });
    }
    t.grup.forEach(function (g) { g.baris.forEach(function (b, n) {
      var no = (g.s.lb || g.s.nomor) + (g.s.tipe === 'PGK_MCMA' && !t.v2 ? '*' : ''), ab = 'abcdefgh'[n];
      if (g.s.tipe === 'PGK') { if (!n) p.teks(no, b.x + 5.2, b.y + 1.2, 9, { tebal: 1, rata: 'kanan' }); p.teks(ab, b.x + 6.6, b.y + 1.1, 8); }
      else p.teks(no, b.x + 7.5, b.y + 1.2, 9, { tebal: 1, rata: 'kanan' });
      b.titik.forEach(function (q) { bul(p, q, T.r, false, C); });
    }); });
    p.teks('Pojok hitam jangan terlipat', 20, 286, 6.5, { warna: 0.4 }); p.teks('LJK ' + (u.kode_ljk || u.kode), 189, 286, 6.5, { warna: 0.4, rata: 'kanan' });
    t.essay.forEach(function (e0) {
      var z = (ka - ki) / 174, e = { s: e0.s, x: ki + (e0.x - T.kiri) * z, y: e0.y, w: e0.w * z, h: e0.h };
      var hs = Math.min(e.h, 11); p.kotak(e.x, e.y, e.w, e.h, null, C.g, 0.25); p.kotak(e.x, e.y, 9, hs, C.m, C.g, 0.2); p.teks(String(e.s.lb || e.s.nomor), e.x + 4.5, e.y + Math.min(hs / 2 + 1.2, 6.5), 9, { tebal: 1, rata: 'tengah' });
      p.teks(e.s.tipe === 'ISIAN' ? 'ISIAN' : 'URAIAN', e.x + e.w - 1.5, e.y + 3, 6, { warna: C.g, rata: 'kanan' });
      if (e.h > 11) for (var g = e.y + 18.5; g < e.y + e.h - 1; g += 7.5) p.garis(e.x + 3, g, e.x + e.w - 3, g, C.h, 0.12);
    });
  }
  function bul(p, b, r, penuh, C) { p.bulat(b.x, b.y, r, penuh ? 0 : null, C.g, 0.24); if (!penuh) p.teks(String(b.v), b.x, b.y + 0.85, 6.5, { rata: 'tengah', warna: C.h }); }

  /* o: { ujian, soal, kop, siswa[]|null, kembar } → Promise<Blob PDF> */
  function buatPDF(o) {
    var t = tata(o.ujian, o.soal);
    return Promise.all([muatGambar(o.kop.logo), muatGambar(o.kop.logo2), muatGambar(o.kop.mode === 'gambar' ? o.kop.gambar : '')]).then(function (g) {
      var dt = { ujian: o.ujian, kop: o.kop, logo: g[0], logo2: g[1], gambarKop: g[2] }, p, sis = o.siswa && o.siswa.length ? o.siswa : [null], i;
      if (!o.kembar) { p = new PenaPDF(210, 297); sis.forEach(function (s) { p.halaman(); dt.siswa = s; gambar(p, t, dt); }); }
      else {
        p = new PenaPDF(297, 210);
        for (i = 0; i < sis.length; i += 2) {
          p.halaman();
          [0, 1].forEach(function (n) { var s = sis[0] ? sis[i + n] : null; if (sis[0] && !s) return; p.geser(n * 148.5, 0, 148.5 / 210); dt.siswa = s; gambar(p, t, dt); });
          p.geser(0, 0, 1); p.garis(148.5, 4, 148.5, 206, 0.6, 0.2, 2);
        }
      }
      return p.selesai('LJK ' + o.ujian.nama);
    });
  }
  function pratinjau(cv, o) {
    return Promise.all([muatGambar(o.kop.logo), muatGambar(o.kop.logo2), muatGambar(o.kop.mode === 'gambar' ? o.kop.gambar : '')]).then(function (g) {
      var px = cv.width / 210; cv.height = Math.round(297 * px); var p = new PenaKanvas(cv, px); p.halaman();
      gambar(p, tata(o.ujian, o.soal), { ujian: o.ujian, kop: o.kop, logo: g[0], logo2: g[1], gambarKop: g[2], siswa: o.siswa });
    });
  }
  window.LJK = { T: T, tata: tata, gambar: gambar, buatPDF: buatPDF, pratinjau: pratinjau, bacaKode: bacaKode, kodeBit: kodeBit };
})();
