/* omr.js — pembaca lembar: mencari 4 titik pojok, meluruskan lembar, lalu menilai kehitaman tiap bulatan. Semua berjalan di perangkat guru. */
(function () {
  'use strict';
  var T = LJK.T, PX = 5, LW = T.W * PX, LH = T.H * PX;           // lembar lurus: 5 piksel per mm

  function abu(img) { var d = img.data, n = d.length >> 2, g = new Uint8Array(n); for (var i = 0, j = 0; i < n; i++, j += 4) g[i] = d[j] * 77 + d[j + 1] * 150 + d[j + 2] * 29 >> 8; return g; }

  /* Cari kotak hitam lalu pilih 4 yang membentuk lembar. Hasil: 4 titik [x,y] urut kiri-atas, kanan-atas, kanan-bawah, kiri-bawah, atau null */
  function cariTitik(g, w, h) {
    var n = w * h, s = new Uint32Array((w + 1) * (h + 1)), x, y, i, W1 = w + 1;
    for (y = 0; y < h; y++) { var a = 0; for (x = 0; x < w; x++) { a += g[y * w + x]; s[(y + 1) * W1 + x + 1] = s[y * W1 + x + 1] + a; } }
    var r = Math.max(12, Math.round(Math.max(w, h) / 14)), hit = new Uint8Array(n);
    for (y = 0; y < h; y++) {
      var y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
      for (x = 0; x < w; x++) { var x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1), m = (s[y1 * W1 + x1] - s[y0 * W1 + x1] - s[y1 * W1 + x0] + s[y0 * W1 + x0]) / ((x1 - x0) * (y1 - y0)); if (g[y * w + x] < m * 0.68) hit[y * w + x] = 1; }
    }
    var tump = new Int32Array(n), kand = [], minL = Math.pow(Math.min(w, h) * 0.008, 2), maxL = Math.pow(Math.min(w, h) * 0.075, 2);
    for (i = 0; i < n; i++) {
      if (hit[i] !== 1) continue;
      var t = 0, l = 0, sx = 0, sy = 0, a0 = w, a1 = 0, b0 = h, b1 = 0, sxx = 0, syy = 0, sxy = 0; tump[t++] = i; hit[i] = 2;
      while (t) {
        var p = tump[--t], px = p % w, py = (p - px) / w; l++; sx += px; sy += py; sxx += px * px; syy += py * py; sxy += px * py;
        if (px < a0) a0 = px; if (px > a1) a1 = px; if (py < b0) b0 = py; if (py > b1) b1 = py;
        if (px && hit[p - 1] === 1) { hit[p - 1] = 2; tump[t++] = p - 1; } if (px < w - 1 && hit[p + 1] === 1) { hit[p + 1] = 2; tump[t++] = p + 1; }
        if (py && hit[p - w] === 1) { hit[p - w] = 2; tump[t++] = p - w; } if (py < h - 1 && hit[p + w] === 1) { hit[p + w] = 2; tump[t++] = p + w; }
      }
      if (l < minL || l > maxL) continue;
      var bw = a1 - a0 + 1, bh = b1 - b0 + 1, cx = sx / l, cy = sy / l;
      if (bw / bh > 2 || bh / bw > 2 || l / (bw * bh) < 0.55) continue;
      /* kepadatan: persegi penuh ≈ 1, bulatan ≈ 1,05 tetapi jauh lebih kecil; garis & huruf jauh di bawah */
      var vx = sxx / l - cx * cx, vy = syy / l - cy * cy, vc = sxy / l - cx * cy, det = Math.sqrt(Math.max(0.01, vx * vy - vc * vc)), padat = l / (12 * det);
      if (padat < 0.86 || padat > 1.15) continue;
      kand.push({ x: cx, y: cy, l: l, s: Math.sqrt(l) });
    }
    if (kand.length < 4) return null;
    kand.sort(function (a, b) { return b.l - a.l; }); kand = kand.slice(0, 16);
    var best = null, bs = 0, K = kand.length;
    for (var A = 0; A < K; A++) for (var B = A + 1; B < K; B++) for (var C = B + 1; C < K; C++) for (var D = C + 1; D < K; D++) {
      var q = [kand[A], kand[B], kand[C], kand[D]], smax = q[0].s, smin = q[3].s; if (smin / smax < 0.5) continue;
      var mx = (q[0].x + q[1].x + q[2].x + q[3].x) / 4, my = (q[0].y + q[1].y + q[2].y + q[3].y) / 4;
      q = q.slice().sort(function (a, b) { return Math.atan2(a.y - my, a.x - mx) - Math.atan2(b.y - my, b.x - mx); });
      var e = [0, 1, 2, 3].map(function (i) { var c = q[(i + 1) % 4]; return Math.hypot(c.x - q[i].x, c.y - q[i].y); });
      var r1 = Math.min(e[0], e[2]) / Math.max(e[0], e[2]), r2 = Math.min(e[1], e[3]) / Math.max(e[1], e[3]); if (r1 < 0.6 || r2 < 0.6) continue;
      var u = (e[0] + e[2]) / 2, v = (e[1] + e[3]) / 2, pendek = Math.min(u, v), panjang = Math.max(u, v), asp = pendek / panjang; if (asp < 0.42 || asp > 0.95) continue;
      var luas = 0, cemb = true; for (i = 0; i < 4; i++) { var o1 = q[i], o2 = q[(i + 1) % 4], o3 = q[(i + 2) % 4]; luas += o1.x * o2.y - o2.x * o1.y; if ((o2.x - o1.x) * (o3.y - o2.y) - (o2.y - o1.y) * (o3.x - o2.x) <= 0) cemb = false; } if (!cemb) continue;
      luas /= 2; var uk = (smax + smin) / 2 / Math.sqrt(luas), ideal = T.sisi / Math.sqrt(186 * 273); if (uk < ideal * 0.6 || uk > ideal * 1.5) continue;
      if (luas < n * 0.08) continue;
      var nilai = Math.sqrt(luas) * r1 * r2 * (1 - Math.min(0.5, Math.abs(asp - 0.681)));
      if (nilai <= bs) continue;
      var ar = arah(g, w, h, q); if (ar) { bs = nilai; best = ar; }
    }
    return best;
  }
  /* Tentukan pojok kiri-atas lewat balok penanda arah di sampingnya */
  function arah(g, w, h, q) {
    var hasil = null, sk = [];
    for (var r = 0; r < 4; r++) {
      var t = [0, 1, 2, 3].map(function (i) { return [q[(i + r) % 4].x, q[(i + r) % 4].y]; }), M = homografi(T.titik, t), am = function (x, y) { var p = peta(M, x, y); return g[Math.min(h - 1, Math.max(0, Math.round(p[1]))) * w + Math.min(w - 1, Math.max(0, Math.round(p[0])))]; };
      var gelap = (am(24.5, 12) + am(28, 12) + am(31.5, 12)) / 3, terang = Math.max(am(28, 7.6), am(38, 12), am(28, 16.6)); sk.push(gelap / (terang + 1)); if (sk[r] < 0.62) hasil = hasil && sk[r] >= hasil.s ? hasil : { t: t, s: sk[r] };
    }
    return hasil && hasil.t;
  }

  /* Homografi 4 titik: dari src ke dst */
  function homografi(src, dst) {
    var a = [], i, j, k;
    for (i = 0; i < 4; i++) { var x = src[i][0], y = src[i][1], u = dst[i][0], v = dst[i][1]; a.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]); }
    for (i = 0; i < 8; i++) { var p = i; for (j = i + 1; j < 8; j++) if (Math.abs(a[j][i]) > Math.abs(a[p][i])) p = j; var t = a[i]; a[i] = a[p]; a[p] = t; for (j = 0; j < 8; j++) { if (j === i) continue; var f = a[j][i] / a[i][i]; for (k = i; k < 9; k++) a[j][k] -= f * a[i][k]; } }
    return a.map(function (r, i) { return r[8] / r[i]; });
  }
  function peta(m, x, y) { var d = m[6] * x + m[7] * y + 1; return [(m[0] * x + m[1] * y + m[2]) / d, (m[3] * x + m[4] * y + m[5]) / d]; }

  /* Luruskan lembar menjadi gambar abu-abu LW × LH */
  function luruskan(g, w, h, titik) {
    var m = homografi(T.titik.map(function (p) { return [p[0] * PX, p[1] * PX]; }), titik), o = new Uint8Array(LW * LH), i = 0;
    for (var y = 0; y < LH; y++) for (var x = 0; x < LW; x++, i++) {
      var d = m[6] * x + m[7] * y + 1, u = (m[0] * x + m[1] * y + m[2]) / d, v = (m[3] * x + m[4] * y + m[5]) / d, a = u | 0, b = v | 0;
      if (u < 0 || v < 0 || a >= w - 1 || b >= h - 1) { o[i] = 255; continue; }
      var fx = u - a, fy = v - b, p = b * w + a; o[i] = (g[p] * (1 - fx) + g[p + 1] * fx) * (1 - fy) + (g[p + w] * (1 - fx) + g[p + w + 1] * fx) * fy;
    }
    return o;
  }
  /* Potong satu bagian lembar (mm) langsung dari foto asli, lebih tajam daripada lembar lurus. Dipakai untuk membaca tulisan siswa */
  function potong(f, titik, x, y, w, h, ppm) {
    var m = homografi(T.titik, titik), W = Math.round(w * ppm), H = Math.round(h * ppm), cv = document.createElement('canvas'); cv.width = W; cv.height = H; var c = cv.getContext('2d'), d = c.createImageData(W, H), o = d.data, i = 0, his = new Uint32Array(256), g = new Uint8Array(W * H);
    for (var b = 0; b < H; b++) for (var a = 0; a < W; a++, i++) { var p = peta(m, x + a / ppm, y + b / ppm), u = p[0] | 0, v = p[1] | 0; if (u < 0 || v < 0 || u >= f.w - 1 || v >= f.h - 1) { g[i] = 255; continue; } var fx = p[0] - u, fy = p[1] - v, q = v * f.w + u; g[i] = (f.g[q] * (1 - fx) + f.g[q + 1] * fx) * (1 - fy) + (f.g[q + f.w] * (1 - fx) + f.g[q + f.w + 1] * fx) * fy; his[g[i]]++; }
    var n = 0, t = 255; while (t > 60 && (n += his[t]) < g.length * 0.4) t--;                     // kertas dijadikan putih agar tulisan jelas
    for (i = 0; i < g.length; i++) { o[i * 4] = o[i * 4 + 1] = o[i * 4 + 2] = Math.min(255, g[i] * 250 / t); o[i * 4 + 3] = 255; }
    c.putImageData(d, 0, 0); return cv;
  }
  /* Ratakan cahaya: kertas = 1, hitam = 0. Terang kertas ditaksir per petak lalu diperhalus */
  function ratakan(o) {
    var B = 35, bw = Math.ceil(LW / B), bh = Math.ceil(LH / B), t = new Float32Array(bw * bh), x, y;
    for (y = 0; y < bh; y++) for (x = 0; x < bw; x++) { var his = new Uint32Array(256), n = 0; for (var b = y * B; b < Math.min(LH, y * B + B); b += 2) for (var a = x * B; a < Math.min(LW, x * B + B); a += 2) { his[o[b * LW + a]]++; n++; } var c = 0, v = 255; while (v > 0 && (c += his[v]) < n * 0.25) v--; t[y * bw + x] = Math.max(v, 30); }
    var h = new Float32Array(LW * LH), i = 0;
    for (y = 0; y < LH; y++) for (x = 0; x < LW; x++, i++) {
      var fx = Math.min(bw - 1.001, Math.max(0, x / B - 0.5)), fy = Math.min(bh - 1.001, Math.max(0, y / B - 0.5)), a0 = fx | 0, b0 = fy | 0, p = b0 * bw + a0; fx -= a0; fy -= b0;
      h[i] = Math.min(1, o[i] / ((t[p] * (1 - fx) + t[p + 1] * fx) * (1 - fy) + (t[p + bw] * (1 - fx) + t[p + bw + 1] * fx) * fy));
    }
    return h;
  }

  function rerata(h, cx, cy, r) { var s = 0, n = 0, r2 = r * r, x0 = Math.max(0, Math.ceil(cx - r)), x1 = Math.min(LW - 1, Math.floor(cx + r)), y1 = Math.min(LH - 1, Math.floor(cy + r)); for (var y = Math.max(0, Math.ceil(cy - r)); y <= y1; y++) for (var x = x0; x <= x1; x++) { var a = x - cx, b = y - cy; if (a * a + b * b <= r2) { s += 1 - h[y * LW + x]; n++; } } return n ? s / n : 0; }
  /* Kertas melengkung menggeser bulatan sedikit: cari geseran yang paling pas dengan garis lingkarannya */
  var CS = []; for (var q = 0; q < 24; q++) CS.push([Math.cos(q * Math.PI / 12), Math.sin(q * Math.PI / 12)]);
  function pas(h, b, r) {
    var best = -1, o = [0, 0];
    for (var dy = -6; dy <= 6; dy++) for (var dx = -6; dx <= 6; dx++) {
      var s = 0; for (var i = 0; i < b.length; i++) for (var k = 0; k < 24; k++) { var x = Math.round(b[i].x * PX + dx + CS[k][0] * r), y = Math.round(b[i].y * PX + dy + CS[k][1] * r); if (x >= 0 && y >= 0 && x < LW && y < LH) s += 1 - h[y * LW + x]; if (k & 1) continue; x = Math.round(b[i].x * PX + dx + CS[k][0] * (r + 3.5)); y = Math.round(b[i].y * PX + dy + CS[k][1] * (r + 3.5)); if (x >= 0 && y >= 0 && x < LW && y < LH) s -= 1 - h[y * LW + x]; }     // sekeliling bulatan harus terang, jadi pita judul tidak menarik
      s /= b.length * 24; s -= (dx * dx + dy * dy) * 0.0006; if (s > best) { best = s; o = [dx, dy]; }
    }
    return o;
  }

  /* Baca seluruh lembar. Hasil: { nis, nisRagu, jawaban, ragu[], ganda[], kode, bulatan } */
  function baca(o, tata, opsi) {
    var h = ratakan(o), semua = [], kol = [], i;
    var ukur = function (grup, r) { var g = pas(h, grup, r * PX); grup.forEach(function (b) { b.px = b.x * PX + g[0]; b.py = b.y * PX + g[1]; b.s = rerata(h, b.px, b.py, r * PX * 0.72); semua.push(b); }); };
    for (i = 0; i < tata.digit; i++) { var k = tata.nis.filter(function (b) { return b.k === i; }); ukur(k, T.rNis); kol.push(k.slice().sort(function (a, b) { return b.s - a.s; })); }
    var km = [0, 1].map(function (i) { var k = tata.mapel.filter(function (b) { return b.m === i; }); if (k.length) ukur(k, T.rNis); return k.slice().sort(function (a, b) { return b.s - a.s; }); });
    var baris = []; tata.grup.forEach(function (g) { g.baris.forEach(function (b) { ukur(b.titik, T.r); baris.push({ s: g.s, b: b.titik }); }); });
    /* ambang mengikuti lembar: dasar = bulatan kosong, puncak = bulatan paling hitam */
    var urut = semua.map(function (b) { return b.s; }).sort(function (a, b) { return a - b; }), dasar = urut[Math.floor(urut.length * 0.4)], puncak = urut[Math.floor(urut.length * 0.99)];
    var amb = dasar + Math.min(0.2, Math.max(0.12, (puncak - dasar) * 0.28)), pita = 0.045;
    var nis = '', nisRagu = false, putus = false;
    var akhir = -1; kol.forEach(function (k, i) { if (k[0].s >= amb) akhir = i; });
    kol.forEach(function (k, i) {
      if (i < akhir && k[0].s < amb && k[0].s - dasar > 0.06 && k[0].s - k[1].s > 0.05) nisRagu = true;            // tipis tetapi jelas paling hitam: dipakai, minta guru memeriksa
      else if (k[0].s < amb) { putus = true; nis += ' '; return; }
      if (putus && nis.trim()) nisRagu = true; nis += k[0].v; k[0].pilih = true; if (k[1].s > amb || k[0].s - k[1].s < pita) nisRagu = true;
    });
    nis = nis.replace(/\s+$/, ''); if (/\s/.test(nis) || !nis) nisRagu = true;
    /* kode mapel: '' = tidak diisi, '?' = tidak jelas */
    var mapel = km.map(function (k) { if (!k.length || k[0].s < amb) return ''; if (k[1].s > amb) return '?'; k[0].pilih = true; return String(k[0].v); }).join(''); if (mapel && !/^\d\d$/.test(mapel)) mapel = '?';
    var jwb = {}, ragu = {}, ganda = [];
    baris.forEach(function (r) {
      var no = r.s.nomor, isi = r.b.filter(function (b) { return b.s >= amb; });
      if (r.b.some(function (b) { return Math.abs(b.s - amb) < pita; })) ragu[no] = 1;
      if (r.s.tipe !== 'PGK_MCMA' && isi.length > 1) {              // bekas hapusan: ambil yang jelas paling hitam
        var z = isi.slice().sort(function (a, b) { return b.s - a.s; });
        if (z[1].s - dasar < (z[0].s - dasar) * 0.55) { isi = [z[0]]; ragu[no] = 1; }
      }
      isi.forEach(function (b) { b.pilih = true; });
      if (r.s.tipe === 'PG') { if (isi.length === 1) jwb[no] = isi[0].v; else if (isi.length > 1) { jwb[no] = '*'; ganda.push(no); } }
      else if (r.s.tipe === 'PGK_MCMA') { if (isi.length) jwb[no] = isi.map(function (b) { return b.v; }).join(''); }
      else { jwb[no] = (jwb[no] || '') + (isi.length === 1 ? isi[0].v : '-'); if (isi.length > 1 && ganda.indexOf(no) < 0) ganda.push(no); }
    });
    var bit = []; for (i = 0; i < T.kode.n; i++) bit.push(rerata(h, (T.kode.x + (i + 0.5) * T.kode.w) * PX, T.kode.y * PX, 5) > 0.45 ? 1 : 0);
    return { nis: nis.replace(/\s/g, '_'), nisRagu: nisRagu, mapel: mapel, jawaban: jwb, ragu: Object.keys(ragu).map(Number), ganda: ganda, kode: LJK.bacaKode(bit), kosong: puncak - dasar < 0.12, bulatan: semua };
  }

  /* Gambar apa pun (video/img/canvas) → { g, w, h, cv } dengan sisi terpanjang maks */
  function ambil(src, sw, sh, maks, cv) { var s = Math.min(1, maks / Math.max(sw, sh)), w = Math.round(sw * s), h = Math.round(sh * s); cv = cv || document.createElement('canvas'); if (cv.width !== w) cv.width = w; if (cv.height !== h) cv.height = h; var c = cv.getContext('2d', { willReadFrequently: true }); c.drawImage(src, 0, 0, w, h); return { g: abu(c.getImageData(0, 0, w, h)), w: w, h: h, cv: cv }; }
  /* Cari di ukuran kecil dulu (cepat), lalu ukuran sedang bila belum ketemu */
  function titikFoto(f) { for (var m = 900; m <= 1500; m += 600) { var k = ambil(f.cv, f.w, f.h, m), t = cariTitik(k.g, k.w, k.h); if (t) return t.map(function (p) { return [(p[0] + 0.5) * f.w / k.w, (p[1] + 0.5) * f.h / k.h]; }); } return null; }
  function keKanvas(o) { var cv = document.createElement('canvas'); cv.width = LW; cv.height = LH; var c = cv.getContext('2d'), d = c.createImageData(LW, LH), u = new Uint32Array(d.data.buffer); for (var i = 0; i < o.length; i++) u[i] = 0xff000000 | o[i] << 16 | o[i] << 8 | o[i]; c.putImageData(d, 0, 0); return cv; }
  window.OMR = { PX: PX, LW: LW, LH: LH, ambil: ambil, cariTitik: cariTitik, titikFoto: titikFoto, luruskan: luruskan, potong: potong, baca: baca, keKanvas: keKanvas };
})();
