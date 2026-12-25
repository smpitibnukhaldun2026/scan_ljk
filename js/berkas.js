/* berkas.js — membaca dan membuat Excel (.xlsx) serta CSV langsung di peramban, tanpa pustaka luar. */
(function () {
  'use strict';
  var enc = new TextEncoder(), dec = new TextDecoder();
  var CRC = (function () { var t = [], c; for (var n = 0; n < 256; n++) { c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ c >>> 1 : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc(u) { var c = 0xffffffff; for (var i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ c >>> 8; return (c ^ 0xffffffff) >>> 0; }
  function zip(files) {
    var out = [], pusat = [], off = 0;
    Object.keys(files).forEach(function (n) {
      var nm = enc.encode(n), d = enc.encode(files[n]), h = new DataView(new ArrayBuffer(30)), c = crc(d);
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(12, 33, true); h.setUint32(14, c, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, nm.length, true);
      var p = new DataView(new ArrayBuffer(46)); p.setUint32(0, 0x02014b50, true); p.setUint16(4, 20, true); p.setUint16(6, 20, true); p.setUint16(14, 33, true); p.setUint32(16, c, true); p.setUint32(20, d.length, true); p.setUint32(24, d.length, true); p.setUint16(28, nm.length, true); p.setUint32(42, off, true);
      out.push(h.buffer, nm, d); pusat.push(p.buffer, nm); off += 30 + nm.length + d.length;
    });
    var up = pusat.reduce(function (a, b) { return a + b.byteLength; }, 0), e = new DataView(new ArrayBuffer(22)), k = Object.keys(files).length;
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, k, true); e.setUint16(10, k, true); e.setUint32(12, up, true); e.setUint32(16, off, true);
    return new Blob(out.concat(pusat, [e.buffer]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  function x(s) { return String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function kol(i) { var s = ''; i++; while (i) { s = String.fromCharCode(65 + (i - 1) % 26) + s; i = (i - 1) / 26 | 0; } return s; }
  /* Sel boleh { v, s } dengan gaya s: 4 hijau, 5 merah, 6 kuning, 7 ungu muda, 8 abu-abu.
     sheets: [{ nama, baris:[[…]], kepala: indeks baris kepala, lebar:[…] }]. Angka tetap angka, teks (NIS) tetap teks */
  function buatXlsx(sheets) {
    var f = {}, ns = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"', H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    f['[Content_Types].xml'] = H + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + sheets.map(function (_, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + '</Types>';
    f['_rels/.rels'] = H + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + R + '/officeDocument" Target="xl/workbook.xml"/></Relationships>';
    f['xl/workbook.xml'] = H + '<workbook ' + ns + ' xmlns:r="' + R + '"><sheets>' + sheets.map(function (s, i) { return '<sheet name="' + x(s.nama.replace(/[\\\/?*\[\]:]/g, ' ').slice(0, 31)) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>';
    f['xl/_rels/workbook.xml.rels'] = H + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + sheets.map(function (_, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="' + R + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') + '<Relationship Id="rId99" Type="' + R + '/styles" Target="styles.xml"/></Relationships>';
    f['xl/styles.xml'] = H + '<styleSheet ' + ns + '><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="13"/><name val="Calibri"/></font></fonts><fills count="8"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF5B3FD9"/></patternFill></fill>' + ['FFDCFCE7', 'FFFEE2E2', 'FFFEF3C7', 'FFEDE9FE', 'FFE5E7EB'].map(function (w) { return '<fill><patternFill patternType="solid"><fgColor rgb="' + w + '"/></patternFill></fill>'; }).join('') + '</fills><borders count="2"><border/><border><left style="thin"><color rgb="FFD1D5DB"/></left><right style="thin"><color rgb="FFD1D5DB"/></right><top style="thin"><color rgb="FFD1D5DB"/></top><bottom style="thin"><color rgb="FFD1D5DB"/></bottom></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="9"><xf xfId="0"/><xf xfId="0" fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf xfId="0" borderId="1" applyBorder="1"/><xf xfId="0" fontId="2" applyFont="1"/>' + [3, 4, 5, 6, 7].map(function (f) { return '<xf xfId="0" fillId="' + f + '" borderId="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center"/></xf>'; }).join('') + '</cellXfs></styleSheet>';
    sheets.forEach(function (s, i) {
      var k = s.kepala === undefined ? 0 : s.kepala;
      f['xl/worksheets/sheet' + (i + 1) + '.xml'] = H + '<worksheet ' + ns + '><sheetViews><sheetView workbookViewId="0"><pane ySplit="' + (k + 1) + '" topLeftCell="A' + (k + 2) + '" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' + (s.lebar || []).map(function (w, c) { return '<col min="' + (c + 1) + '" max="' + (c + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols><sheetData>' + s.baris.map(function (r, n) {
        var st0 = n === k ? 1 : n > k ? 2 : n === 0 ? 3 : 0;
        return '<row r="' + (n + 1) + '">' + r.map(function (v, c) { var a = kol(c) + (n + 1), st = st0; if (v && typeof v === 'object') { st = v.s; v = v.v; } return v === '' || v === null || v === undefined ? (st >= 2 && st !== 3 ? '<c r="' + a + '" s="' + st + '"/>' : '') : typeof v === 'number' ? '<c r="' + a + '" s="' + st + '"><v>' + v + '</v></c>' : '<c r="' + a + '" s="' + st + '" t="inlineStr"><is><t xml:space="preserve">' + x(v) + '</t></is></c>'; }).join('') + '</row>';
      }).join('') + '</sheetData></worksheet>';
    });
    if (!(sheets[0].lebar || []).length) Object.keys(f).forEach(function (n) { f[n] = f[n].replace('<cols></cols>', ''); });
    return zip(f);
  }
  function inflate(u) { return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer().then(function (b) { return dec.decode(b); }); }
  /* Sheet pertama → [[teks]] */
  function bacaXlsx(buf) {
    var v = new DataView(buf), u = new Uint8Array(buf), e = buf.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) return Promise.reject(new Error('Berkas Excel rusak atau bukan .xlsx.'));
    var n = v.getUint16(e + 10, true), p = v.getUint32(e + 16, true), isi = {};
    for (var i = 0; i < n; i++) { var m = v.getUint16(p + 10, true), cs = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), kl = v.getUint16(p + 32, true), lo = v.getUint32(p + 42, true), nm = dec.decode(u.subarray(p + 46, p + 46 + nl)), d = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true); isi[nm] = { m: m, d: u.subarray(d, d + cs) }; p += 46 + nl + xl + kl; }
    var ambil = function (nm) { var f = isi[nm]; return !f ? Promise.resolve('') : f.m ? inflate(f.d) : Promise.resolve(dec.decode(f.d)); };
    var sh = Object.keys(isi).filter(function (k) { return /^xl\/worksheets\/[^\/]+\.xml$/.test(k); }).sort(function (a, b) { return a.localeCompare(b, 'en', { numeric: true }); })[0];
    return Promise.all([ambil('xl/sharedStrings.xml'), ambil(sh)]).then(function (r) {
      var px = function (s) { return new DOMParser().parseFromString(s, 'application/xml'); }, tx = function (el) { return Array.prototype.map.call(el.getElementsByTagNameNS('*', 't'), function (t) { return t.textContent; }).join(''); };
      var ss = r[0] ? Array.prototype.map.call(px(r[0]).getElementsByTagNameNS('*', 'si'), tx) : [], out = [];
      Array.prototype.forEach.call(px(r[1]).getElementsByTagNameNS('*', 'row'), function (row) {
        var b = []; Array.prototype.forEach.call(row.getElementsByTagNameNS('*', 'c'), function (c) {
          var a = (c.getAttribute('r') || '').replace(/\d/g, ''), k = 0; for (var i = 0; i < a.length; i++) k = k * 26 + a.charCodeAt(i) - 64; k = a ? k - 1 : b.length;
          var t = c.getAttribute('t'), vv = c.getElementsByTagNameNS('*', 'v')[0], z = vv ? vv.textContent : ''; if (t === 's') z = ss[+z] || ''; else if (t === 'inlineStr') z = tx(c); else if (/e\+?\d+$/i.test(z)) z = String(BigInt(Math.round(Number(z)))); b[k] = z;
        });
        out[(+row.getAttribute('r') || out.length + 1) - 1] = Array.from(b, function (z) { return z || ''; });
      });
      return Array.from(out, function (r) { return r || []; });
    });
  }
  function bacaCSV(t) {
    t = t.replace(/^\ufeff/, ''); var b1 = t.split('\n')[0], pis = ['\t', ';', ','].sort(function (a, b) { return b1.split(b).length - b1.split(a).length; })[0], out = [], r = [], s = '', q = false;
    for (var i = 0; i < t.length; i++) { var c = t[i]; if (q) { if (c === '"') { if (t[i + 1] === '"') { s += '"'; i++; } else q = false; } else s += c; } else if (c === '"' && !s) q = true; else if (c === pis) { r.push(s); s = ''; } else if (c === '\n') { r.push(s.replace(/\r$/, '')); out.push(r); r = []; s = ''; } else s += c; }
    if (s || r.length) { r.push(s.replace(/\r$/, '')); out.push(r); } return out;
  }
  /* Tabel mentah → [[nis, nama, kelas, nomorBaris]]. Kolom dikenali dari judulnya; tanpa judul dianggap berurutan NIS, Nama, Kelas */
  function tabelSiswa(rows) {
    var k = -1, p = [0, 1, 2]; rows.slice(0, 15).some(function (r, i) { var l = r.map(function (z) { return String(z).toLowerCase().trim(); }), n = l.findIndex(function (z) { return /^(nis|no\.? ?induk|nomor induk( siswa)?)$/.test(z); }); if (n < 0) n = l.findIndex(function (z) { return /^nis/.test(z); }); var m = l.findIndex(function (z) { return /^nama/.test(z); }), c = l.findIndex(function (z) { return /^(kelas|rombel)/.test(z); }); if (n > -1 && m > -1 && c > -1) { k = i; p = [n, m, c]; return true; } });
    return rows.map(function (r, i) { return [r[p[0]] || '', r[p[1]] || '', r[p[2]] || '', i + 1]; }).slice(k + 1);
  }
  window.Berkas = {
    buatXlsx: buatXlsx, bacaXlsx: bacaXlsx, bacaCSV: bacaCSV, tabelSiswa: tabelSiswa,
    baca: function (f) { return f.arrayBuffer().then(function (b) { var u = new Uint8Array(b); return u[0] === 0x50 && u[1] === 0x4b ? bacaXlsx(b) : /\.xls$/i.test(f.name) ? Promise.reject(new Error('Format .xls lama tidak didukung. Simpan ulang sebagai .xlsx atau CSV.')) : bacaCSV(dec.decode(b)); }); },
    unduh: function (blob, nama) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama.replace(/[\\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim(); document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 30000); }
  };
})();
