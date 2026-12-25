/* pdf.js — pembuat PDF vektor kecil tanpa pustaka luar. Satuan milimeter, titik nol di kiri atas. */
(function () {
  'use strict';
  var L = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
  var B = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];
  var K = 72 / 25.4;
  function bersih(s) { return String(s === null || s === undefined ? '' : s).replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014]/g, '-').replace(/[^\x20-\x7e\xa0-\xff]/g, function (c) { var d = c.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); return /^[\x20-\x7e]+$/.test(d) ? d : '?'; }); }
  function lebar(s, pt, tebal) { var w = 0, T = tebal ? B : L; s = bersih(s); for (var i = 0; i < s.length; i++) w += T[s.charCodeAt(i) - 32] || 556; return w * pt / 1000 / K; }
  function muat(s, pt, tebal, maks) { s = bersih(s); if (lebar(s, pt, tebal) <= maks) return s; while (s && lebar(s + '...', pt, tebal) > maks) s = s.slice(0, -1); return s + '...'; }
  function bungkus(s, pt, tebal, maks) { var out = [], b = ''; bersih(s).split(/\s+/).forEach(function (k) { if (b && lebar(b + ' ' + k, pt, tebal) > maks) { out.push(b); b = k; } else b = b ? b + ' ' + k : k; }); if (b) out.push(b); return out; }
  window.Teks = { lebar: lebar, muat: muat, bungkus: bungkus };

  function f(n) { return (Math.round(n * 1000) / 1000).toString(); }
  function abu(g, op) { return typeof g === 'string' ? [1, 3, 5].map(function (i) { return f(parseInt(g.substr(i, 2), 16) / 255); }).join(' ') + (op ? ' RG' : ' rg') : f(g || 0) + (op ? ' G' : ' g'); }

  /* Pena PDF: warna = 0..1 (abu-abu) atau '#rrggbb' */
  window.PenaPDF = function (w, h) {
    var hal = [], isi, gambar = [], W = w, H = h, ox = 0, oy = 0, s = 1;
    var X = function (x) { return f((ox + x * s) * K); }, Y = function (y) { return f((H - oy - y * s) * K); }, U = function (n) { return f(n * s * K); };
    this.halaman = function () { isi = []; hal.push(isi); ox = oy = 0; s = 1; };
    this.geser = function (x, y, skala) { ox = x; oy = y; s = skala || 1; };
    this.kotak = function (x, y, w, h, isiW, garis, tebal) { isi.push((isiW !== null && isiW !== undefined ? abu(isiW) + ' ' : '') + (garis !== null && garis !== undefined ? abu(garis, 1) + ' ' + U(tebal || 0.2) + ' w ' : '') + X(x) + ' ' + Y(y + h) + ' ' + U(w) + ' ' + U(h) + ' re ' + (isiW != null ? (garis != null ? 'B' : 'f') : 'S')); };
    this.garis = function (x1, y1, x2, y2, g, tebal, putus) { isi.push(abu(g, 1) + ' ' + U(tebal || 0.2) + ' w ' + (putus ? '[' + U(putus) + '] 0 d ' : '') + X(x1) + ' ' + Y(y1) + ' m ' + X(x2) + ' ' + Y(y2) + ' l S' + (putus ? ' [] 0 d' : '')); };
    this.bulat = function (x, y, r, isiW, garis, tebal) {
      var c = r * 0.5523, p = function (a, b) { return X(x + a) + ' ' + Y(y + b); };
      isi.push((isiW != null ? abu(isiW) + ' ' : '') + (garis != null ? abu(garis, 1) + ' ' + U(tebal || 0.25) + ' w ' : '') + p(r, 0) + ' m ' + p(r, c) + ' ' + p(c, r) + ' ' + p(0, r) + ' c ' + p(-c, r) + ' ' + p(-r, c) + ' ' + p(-r, 0) + ' c ' + p(-r, -c) + ' ' + p(-c, -r) + ' ' + p(0, -r) + ' c ' + p(c, -r) + ' ' + p(r, -c) + ' ' + p(r, 0) + ' c ' + (isiW != null ? (garis != null ? 'B' : 'f') : 'S'));
    };
    this.teks = function (t, x, y, pt, o) {
      o = o || {}; t = bersih(t); if (o.maks) t = muat(t, pt, o.tebal, o.maks);
      var l = o.rata ? lebar(t, pt, o.tebal) : 0; if (o.rata === 'tengah') x -= l / 2; else if (o.rata === 'kanan') x -= l;
      isi.push('BT /F' + (o.tebal ? 2 : 1) + ' ' + f(pt * s) + ' Tf ' + abu(o.warna) + ' ' + X(x) + ' ' + Y(y) + ' Td (' + t.replace(/([\\()])/g, '\\$1') + ') Tj ET');
    };
    /* img: { b64, w, h } JPEG */
    this.gambar = function (img, x, y, w, h) { var i = gambar.indexOf(img); if (i < 0) i = gambar.push(img) - 1; isi.push('q ' + U(w) + ' 0 0 ' + U(h) + ' ' + X(x) + ' ' + Y(y + h) + ' cm /I' + i + ' Do Q'); };
    this.selesai = function (judul) {
      var o = [], n = hal.length, awalG = 5, awalH = awalG + gambar.length;
      o[1] = '<</Type/Catalog/Pages 2 0 R>>';
      o[2] = '<</Type/Pages/Count ' + n + '/Kids[' + hal.map(function (_, i) { return (awalH + i * 2) + ' 0 R'; }).join(' ') + ']>>';
      o[3] = '<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>'; o[4] = '<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>';
      gambar.forEach(function (g, i) { var b = atob(g.b64); o[awalG + i] = '<</Type/XObject/Subtype/Image/Width ' + g.w + '/Height ' + g.h + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ' + b.length + '>>stream\n' + b + '\nendstream'; });
      hal.forEach(function (c, i) {
        var d = c.join('\n'), id = awalH + i * 2;
        o[id] = '<</Type/Page/Parent 2 0 R/MediaBox[0 0 ' + f(W * K) + ' ' + f(H * K) + ']/Resources<</Font<</F1 3 0 R/F2 4 0 R>>/XObject<<' + gambar.map(function (_, j) { return '/I' + j + ' ' + (awalG + j) + ' 0 R'; }).join('') + '>>>>/Contents ' + (id + 1) + ' 0 R>>';
        o[id + 1] = '<</Length ' + d.length + '>>stream\n' + d + '\nendstream';
      });
      o.push('<</Title(' + bersih(judul).replace(/([\\()])/g, '\\$1') + ')/Producer(Scan Jawaban)>>');
      var s = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n', pos = []; for (var i = 1; i < o.length; i++) { pos[i] = s.length; s += i + ' 0 obj\n' + o[i] + '\nendobj\n'; }
      var x = s.length; s += 'xref\n0 ' + o.length + '\n0000000000 65535 f \n'; for (i = 1; i < o.length; i++) s += ('0000000000' + pos[i]).slice(-10) + ' 00000 n \n';
      s += 'trailer<</Size ' + o.length + '/Root 1 0 R/Info ' + (o.length - 1) + ' 0 R>>\nstartxref\n' + x + '\n%%EOF';
      var u = new Uint8Array(s.length); for (i = 0; i < s.length; i++) u[i] = s.charCodeAt(i) & 255;
      return new Blob([u], { type: 'application/pdf' });
    };
  };

  /* Pena kanvas: perintah sama, dipakai untuk pratinjau */
  window.PenaKanvas = function (cv, pxmm) {
    var c = cv.getContext('2d'), W = function (g) { if (typeof g === 'string') return g; var n = Math.round((g || 0) * 255); return 'rgb(' + n + ',' + n + ',' + n + ')'; };
    this.halaman = function () { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); this.geser(0, 0, 1); };
    this.geser = function (x, y, s) { s = (s || 1) * pxmm; c.setTransform(s, 0, 0, s, x * pxmm, y * pxmm); };
    this.kotak = function (x, y, w, h, i, g, t) { if (i != null) { c.fillStyle = W(i); c.fillRect(x, y, w, h); } if (g != null) { c.strokeStyle = W(g); c.lineWidth = t || 0.2; c.strokeRect(x, y, w, h); } };
    this.garis = function (a, b, d, e, g, t, p) { c.strokeStyle = W(g); c.lineWidth = t || 0.2; c.setLineDash(p ? [p] : []); c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); c.setLineDash([]); };
    this.bulat = function (x, y, r, i, g, t) { c.beginPath(); c.arc(x, y, r, 0, 6.2832); if (i != null) { c.fillStyle = W(i); c.fill(); } if (g != null) { c.strokeStyle = W(g); c.lineWidth = t || 0.25; c.stroke(); } };
    this.teks = function (t, x, y, pt, o) { o = o || {}; if (o.maks) t = muat(t, pt, o.tebal, o.maks); c.fillStyle = W(o.warna); c.font = (o.tebal ? '700 ' : '400 ') + (pt / K) + 'px Helvetica, Arial, sans-serif'; c.textAlign = o.rata === 'tengah' ? 'center' : o.rata === 'kanan' ? 'right' : 'left'; c.fillText(t, x, y); };
    this.gambar = function (img, x, y, w, h) { if (img.el) c.drawImage(img.el, x, y, w, h); };
  };
  /* data:image/jpeg → { b64, w, h, el } */
  window.muatGambar = function (url) { return new Promise(function (ok) { if (!url) return ok(null); var i = new Image(); i.onload = function () { ok({ b64: url.split(',')[1], w: i.naturalWidth, h: i.naturalHeight, el: i }); }; i.onerror = function () { ok(null); }; i.src = url; }); };
})();
