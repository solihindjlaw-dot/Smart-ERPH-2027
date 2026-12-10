/**
 * SMART eRPH — Templat dokumen RPH + penjana PDF/cetakan.
 *
 * Susun atur mengikut templat rasmi sekolah:
 *   • "RPH BM dan BI.docx"   -> templat BM & BI (satu susun atur, label Bahasa Melayu)
 *   • "RPH JAWI dan ARAB.docx" -> templat JAWI & ARAB (satu susun atur, label Jawi, kanan-ke-kiri, fon Amiri)
 * Logo: Jata Negara (img/jata.png, diambil daripada templat).
 */
(function () {
  'use strict';
  var esc = UI.esc;
  var T = window.Templates = {};

  var BULAN = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];
  var HARI_JAWI = ['', 'اثنين', 'ثلاث', 'رابو', 'خميس', 'جمعة', 'سبتو', 'احد'];

  // Label templat (ikut perkataan dalam dokumen Word sekolah)
  var L_MS = {
    nama: 'NAMA', subjek: 'SUBJEK', kelas: 'TAHUN & KELAS', hari: 'HARI', tarikh: 'TARIKH', masa: 'MASA',
    tajuk: 'TAJUK/TEMA/ BIDANG', sk: 'STANDARD KANDUNGAN', sp: 'STANDARD PEMBELAJARAN', objektif: 'OBJEKTIF PEMBELAJARAN',
    kriteria: 'KRITERIA KEJAYAAN', aktiviti: 'AKTIVITI PDPC', refleksi: 'REFLEKSI'
  };
  var L_JAWI = {
    nama: 'نام ڬورو', tarikh: 'تاريخ', hari: 'هاري', masa: 'ماس',
    subjek: 'سوبجيك', kelas: 'درجه /تيڠکتن', tajuk: 'تاجوق',
    sk: 'ستندرد کاندوڠن', sp: 'ستندرد ڤمبلاجرن',
    objektif: 'اوبجيکتيۏ ڤمبلاجرن',
    aktiviti: 'اکتيۏيتي ڤ.د.ڤ', refleksi: 'ريفليکسي',
    pendahuluan: 'ڤنداهولوان', pengembangan: 'ڤڠمبڠن'
  };
  T.LABEL = { MS: L_MS, JAWI: L_JAWI };
  T.isRtlTemplate = function (t) { return t === 'JAWI' || t === 'ARAB'; };

  var CSS = '' +
    '.rd{font-family:Arial,Helvetica,sans-serif;color:#000;background:#fff;font-size:14px;line-height:1.45}' +
    '.rd .hd{text-align:center;margin-bottom:12px;direction:ltr}' +
    '.rd .hd img{height:68px;display:block;margin:0 auto 4px}' +
    '.rd .hd .k{font-weight:700;font-size:17px;color:#666;line-height:1.7}' +
    '.rd .hd .t{font-weight:700;font-size:17px;line-height:1.5}' +
    '.rd table{border-collapse:collapse;table-layout:fixed;width:100%}' +
    '.rd td{border:1px solid #666;padding:6px 9px;vertical-align:top;word-break:break-word;overflow-wrap:anywhere;white-space:pre-wrap;min-height:26px}' +
    '.rd td.l{background:#d9ead3;text-align:right;font-weight:400}' +
    '.rd td.v{background:#fff}' +
    '.rd .nb{margin-top:10px;font-size:12px;border:1px solid #c0392b;color:#7a1f16;border-radius:6px;padding:6px 9px;white-space:pre-wrap}' +
    /* Jawi / Arab: kanan-ke-kiri, fon Amiri */
    '.rd.rtl-doc{font-family:"Amiri","Noto Naskh Arabic","Traditional Arabic",serif;font-size:15px;line-height:1.85}' +
    '.rd.rtl-doc .hd .k,.rd.rtl-doc .hd .t{font-family:Arial,Helvetica,sans-serif}' +
    '.rd.rtl-doc table{width:92%;margin:0 auto}' +
    '.rd.rtl-doc td{border-color:#999;padding:3px 10px}' +
    '.rd.rtl-doc td.l{text-align:start;font-size:17px}' +
    '.rd.rtl-doc td.v{font-size:15px}' +
    '.rd.rtl-doc td.v,.rd.rtl-doc td.v div{text-align:right}.rd.rtl-doc .sub{direction:rtl}' +
    '.rd.rtl-doc .sub{font-weight:700;font-size:13px}' +
    /* blok pengesahan pentadbir & ringkasan minggu (sentiasa kiri-ke-kanan, label Bahasa Melayu) */
    '.rd .pg{margin-top:12px;direction:ltr;font-family:Arial,Helvetica,sans-serif}.rd .pgh{font-weight:700;font-size:12.5px;letter-spacing:.04em;margin-bottom:4px;text-align:left}' +
    '.rd .pg table,.rd.rtl-doc .pg table{width:100%;margin:0}' +
    '.rd .pg td.l,.rd.rtl-doc .pg td.l{text-align:left;font-size:12px;background:#dde6f7;padding:5px 9px}' +
    '.rd .pg td.v,.rd .pg td.v div,.rd.rtl-doc .pg td.v{text-align:left;font-size:12.5px;line-height:1.45;font-family:Arial,Helvetica,sans-serif;padding:5px 9px}' +
    '.rd td.c{text-align:center}.rd .ls td{font-size:12.5px;padding:5px 7px}.rd .ls td.l{text-align:center;font-weight:700;background:#d9ead3}' +
    '.rd .sig td{height:92px;font-size:12.5px;vertical-align:top;background:#fff}.rd .sig td b{display:block;margin-bottom:46px}';

  var FONT_URL = 'https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&display=swap';

  function ensureCss() {
    if (!document.getElementById('rd-css')) {
      var s = document.createElement('style'); s.id = 'rd-css'; s.textContent = CSS; document.head.appendChild(s);
    }
    if (!document.getElementById('rd-font')) {
      var l = document.createElement('link'); l.id = 'rd-font'; l.rel = 'stylesheet'; l.href = FONT_URL; document.head.appendChild(l);
    }
  }

  /** Arah teks ikut aksara kuat pertama (Arab/Jawi = rtl, selainnya ltr) — html2canvas tidak menyokong unicode-bidi:plaintext. */
  function dirOf(s) {
    var m = /[A-Za-z\u00C0-\u024F\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/.exec(s || '');
    return m && /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/.test(m[0]) ? 'rtl' : 'ltr';
  }
  function jataUrl() { try { return new URL('img/jata.png', location.href).href; } catch (e) { return 'img/jata.png'; } }

  function fmtTarikhMs(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); if (!m) return '';
    return (+m[3]) + ' ' + BULAN[+m[2] - 1] + ' ' + m[1];
  }
  function fmtTarikhNum(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : '';
  }
  function tahunKelas(r) {
    var k = (r.kelas || '').trim(), t = (r.tahun || '').trim();
    if (!t || k.indexOf(t) === 0 || k.toLowerCase().indexOf(t.toLowerCase()) === 0) return k;
    return (t + ' ' + k).trim();
  }

  /** Satu medan "Aktiviti PdPc". RPH lama yang masih menyimpan "pengembangan" digabungkan supaya tiada kandungan hilang. */
  function aktiviti(r) { return [r.aktiviti, r.aktiviti_pengembangan].filter(Boolean).join('\n'); }

  var STATUS_TEKS = { 'Disahkan': 'DISAHKAN', 'Dihantar': 'MENUNGGU PENGESAHAN', 'Perlu Pembetulan': 'PERLU PEMBETULAN', 'Draf': 'DRAF (BELUM DIHANTAR)' };
  var STATUS_WARNA = { 'Disahkan': '#1b6e3c', 'Perlu Pembetulan': '#b3261e' };
  function statusHtml(s) { return '<b' + (STATUS_WARNA[s] ? ' style="color:' + STATUS_WARNA[s] + '"' : '') + '>' + esc(STATUS_TEKS[s] || s || '') + '</b>'; }
  function tarikhSemak(r) { return r.tarikh_semak ? fmtTarikhMs(String(r.tarikh_semak).slice(0, 10)) : ''; }

  /** Blok "Pengesahan Pentadbir" di bawah jadual RPH: status, tarikh, nama penyemak dan ulasan. */
  function sahDataUrl(s) { return /^data:image\/png;base64,[A-Za-z0-9+\/]+=*$/.test(s || '') ? s : ''; }
  /** Imej tandatangan + (nama, jawatan) — hanya imej PNG berformat sah dipaparkan. */
  function tandatanganHtml(t, tinggi) {
    var d = t && sahDataUrl(t.data); if (!d) return '';
    return '<img src="' + d + '" alt="" style="height:' + (tinggi || 46) + 'px;max-width:220px;display:block;margin-bottom:2px">' +
      '<div style="font-size:11.5px">(' + esc(t.nama || '') + ')' + (t.jawatan ? '<br>' + esc(t.jawatan) : '') + '</div>';
  }

  function pengesahanHtml(r, tt) {
    var disemak = r.status === 'Disahkan' || r.status === 'Perlu Pembetulan';
    var sig = r.status === 'Disahkan' ? tandatanganHtml(tt, 46) : '';
    return '<div class="pg" dir="ltr"><div class="pgh">PENGESAHAN PENTADBIR</div>' +
      '<table><colgroup><col style="width:21.5%"><col style="width:39.1%"><col style="width:15.5%"><col style="width:23.9%"></colgroup>' +
      '<tr><td class="l">STATUS</td><td class="v">' + statusHtml(r.status) + '</td><td class="l">TARIKH</td><td class="v">' + esc(disemak ? tarikhSemak(r) : '') + '</td></tr>' +
      '<tr><td class="l">DISEMAK OLEH</td><td class="v" colspan="3">' + esc(disemak ? r.disemak_oleh : '') + '</td></tr>' +
      '<tr><td class="l">ULASAN</td><td class="v" colspan="3">' + esc(r.ulasan || (disemak ? '—' : '')) + '</td></tr>' +
      (sig ? '<tr><td class="l">TANDATANGAN</td><td class="v" colspan="3" style="padding:6px 9px">' + sig + '</td></tr>' : '') + '</table></div>';
  }

  /** HTML dokumen RPH tunggal. r = RPH (ada guru_nama, minggu_no). opt = {ulasan: true} papar ulasan pentadbir di bawah jadual; opt.pengesahan = blok Pengesahan Pentadbir. */
  T.rphHtml = function (r, opt) {
    ensureCss();
    opt = opt || {};
    var rtl = T.isRtlTemplate(r.templat);
    var wd = ERPH_CORE.util.weekday(r.tarikh);
    var head = '<div class="hd"><img src="' + esc(jataUrl()) + '" alt=""><div class="k">KEMENTERIAN PENDIDIKAN MALAYSIA</div>' +
      '<div class="t">RANCANGAN PENGAJARAN HARIAN (Minggu ' + esc(r.minggu_no || '') + ')</div></div>';
    var note = opt.ulasan && r.ulasan ? '<div class="nb"><b>Ulasan' + (r.disemak_oleh ? ' (' + esc(r.disemak_oleh) + ')' : '') + ':</b> ' + esc(r.ulasan) + '</div>' : '';

    if (opt.pengesahan) note = pengesahanHtml(r, opt.tandatangan);

    function lbl(txt, span, cls) { return '<td class="l ' + (cls || '') + '"' + (span ? ' colspan="' + span + '"' : '') + '>' + esc(txt) + '</td>'; }
    function val(txt, span, raw) { return '<td class="v"' + (span ? ' colspan="' + span + '"' : '') + ' dir="' + (raw ? 'rtl' : dirOf(txt)) + '">' + (raw ? txt : esc(txt || '')) + '</td>'; }

    if (!rtl) {
      // ---------------- BM / BI  (jadual 4 lajur: 2084 / 3796 / 1500 / 2296 twip)
      var L = L_MS;
      var rows =
        '<tr>' + lbl(L.nama) + val(r.guru_nama, 3) + '</tr>' +
        '<tr>' + lbl(L.subjek) + val(r.subjek) + lbl(L.kelas) + val(tahunKelas(r)) + '</tr>' +
        '<tr>' + lbl(L.hari) + val(wd ? UI.HARI[wd] : '') + lbl(L.tarikh) + val(fmtTarikhMs(r.tarikh)) + '</tr>' +
        '<tr>' + lbl(L.masa) + val(r.masa_mula) + val(r.masa_tamat, 2) + '</tr>' +
        '<tr>' + lbl(L.tajuk) + val(r.tajuk, 3) + '</tr>' +
        '<tr>' + lbl(L.sk) + val(r.standard_kandungan, 3) + '</tr>' +
        '<tr>' + lbl(L.sp) + val(r.standard_pembelajaran, 3) + '</tr>' +
        '<tr>' + lbl(L.objektif) + val(r.objektif, 3) + '</tr>' +
        '<tr>' + lbl(L.kriteria) + val(r.kriteria, 3) + '</tr>' +
        '<tr>' + lbl(L.aktiviti) + val(aktiviti(r), 3) + '</tr>' +
        '<tr>' + lbl(L.refleksi) + val(r.refleksi, 3) + '</tr>';
      return '<div class="rd rd-ms" dir="ltr">' + head +
        '<table><colgroup><col style="width:21.5%"><col style="width:39.1%"><col style="width:15.5%"><col style="width:23.9%"></colgroup>' + rows + '</table>' + note + '</div>';
    }

    // ---------------- JAWI / ARAB (kanan-ke-kiri, 4 lajur: 1881 / 1896 / 1713 / 2953 twip)
    var J = L_JAWI;
    var masa = '<bdi>' + esc(r.masa_mula) + '</bdi> – <bdi>' + esc(r.masa_tamat) + '</bdi>';
    var rowsJ =
      '<tr>' + lbl(J.nama) + val(r.guru_nama, 3) + '</tr>' +
      '<tr>' + lbl(J.tarikh) + val(fmtTarikhNum(r.tarikh)) + lbl(J.hari) + val(wd ? HARI_JAWI[wd] : '') + '</tr>' +
      '<tr>' + lbl(J.masa) + val(masa, 0, true) + lbl(J.subjek) + val(r.subjek) + '</tr>' +
      '<tr>' + lbl(J.kelas) + val(tahunKelas(r), 3) + '</tr>' +
      '<tr>' + lbl(J.tajuk) + val(r.tajuk, 3) + '</tr>' +
      '<tr>' + lbl(J.sk) + val(r.standard_kandungan, 3) + '</tr>' +
      '<tr>' + lbl(J.sp) + val(r.standard_pembelajaran, 3) + '</tr>' +
      '<tr>' + lbl(J.objektif) + val(r.objektif, 3) + '</tr>' +
      '<tr>' + lbl(J.aktiviti) + val(aktiviti(r), 3) + '</tr>' +
      '<tr>' + lbl(J.refleksi) + val(r.refleksi, 3) + '</tr>';
    return '<div class="rd rd-jawi rtl-doc" dir="rtl">' + head +
      '<table><colgroup><col style="width:22.3%"><col style="width:22.5%"><col style="width:20.3%"><col style="width:34.9%"></colgroup>' + rowsJ + '</table>' + note + '</div>';
  };

  /**
   * Muka ringkasan RPH seminggu (halaman pertama dokumen gabungan): maklumat guru, jadual RPH, status pengesahan dan ruang tandatangan.
   * info = {guru_nama, jawatan, sekolah, minggu_no, mula, tamat}; list = RPH minggu itu (sudah diisih).
   */
  T.ringkasanMingguHtml = function (info, list) {
    ensureCss();
    var cnt = { 'Disahkan': 0, 'Dihantar': 0, 'Perlu Pembetulan': 0, 'Draf': 0 }, penyemak = {};
    list.forEach(function (r) { cnt[r.status] = (cnt[r.status] || 0) + 1; if (r.status === 'Disahkan' && r.disemak_oleh) penyemak[r.disemak_oleh] = 1; });
    var nama = Object.keys(penyemak);
    // tandatangan pada ruang "Disahkan oleh" hanya jika SEMUA RPH disahkan oleh seorang penyemak yang sama dan beliau mempunyai tandatangan
    var emelSah = {}; list.forEach(function (r) { if (r.status === 'Disahkan') emelSah[r.disemak_emel || r.disemak_oleh || ''] = 1; });
    var kunciSah = Object.keys(emelSah), tt = info.tandatangan && kunciSah.length === 1 && cnt['Disahkan'] === list.length ? info.tandatangan[kunciSah[0]] : null;
    var head = '<div class="hd"><img src="' + esc(jataUrl()) + '" alt=""><div class="k">KEMENTERIAN PENDIDIKAN MALAYSIA</div>' +
      '<div class="t">RINGKASAN RANCANGAN PENGAJARAN HARIAN (Minggu ' + esc(info.minggu_no || '') + ')</div></div>';
    function lbl(t) { return '<td class="l">' + esc(t) + '</td>'; }
    function val(t, span) { return '<td class="v"' + (span ? ' colspan="' + span + '"' : '') + '>' + esc(t || '') + '</td>'; }
    var rentang = info.mula && info.tamat ? fmtTarikhMs(info.mula) + ' – ' + fmtTarikhMs(info.tamat) : '';
    var meta = '<table><colgroup><col style="width:26%"><col style="width:74%"></colgroup>' +
      '<tr>' + lbl('NAMA GURU') + val(info.guru_nama) + '</tr>' +
      '<tr>' + lbl('JAWATAN') + val(info.jawatan) + '</tr>' +
      '<tr>' + lbl('SEKOLAH') + val(info.sekolah) + '</tr>' +
      '<tr>' + lbl('MINGGU') + val('Minggu ' + (info.minggu_no || '') + (rentang ? ' (' + rentang + ')' : '')) + '</tr>' +
      '<tr>' + lbl('JUMLAH RPH') + val(String(list.length)) + '</tr>' +
      '<tr>' + lbl('PENGESAHAN') + val(cnt['Disahkan'] + ' disahkan · ' + cnt['Dihantar'] + ' menunggu pengesahan · ' + cnt['Perlu Pembetulan'] + ' perlu pembetulan · ' + cnt['Draf'] + ' draf') + '</tr></table>';
    var rows = list.map(function (r, i) {
      var wd = ERPH_CORE.util.weekday(r.tarikh);
      return '<tr><td class="c">' + (i + 1) + '</td><td>' + esc((wd ? UI.HARI[wd] : '') + ', ' + fmtTarikhNum(r.tarikh)) + '</td><td class="c">' + esc(r.masa_mula) + '–' + esc(r.masa_tamat) + '</td>' +
        '<td dir="' + dirOf(r.subjek) + '">' + esc(r.subjek) + '</td><td>' + esc(tahunKelas(r)) + '</td><td class="c">' + statusHtml(r.status) + '</td></tr>';
    }).join('');
    var tbl = '<table class="ls" style="margin-top:12px"><colgroup><col style="width:6%"><col style="width:23%"><col style="width:15%"><col style="width:26%"><col style="width:14%"><col style="width:16%"></colgroup>' +
      '<tr><td class="l">BIL</td><td class="l">HARI / TARIKH</td><td class="l">MASA</td><td class="l">SUBJEK</td><td class="l">KELAS</td><td class="l">STATUS</td></tr>' + rows + '</table>';
    var sig = '<table class="sig" style="margin-top:16px"><colgroup><col style="width:50%"><col style="width:50%"></colgroup><tr>' +
      '<td><b>DISEDIAKAN OLEH</b>(' + esc(info.guru_nama || '') + ')<br>Guru</td>' +
      (tt && sahDataUrl(tt.data)
        ? '<td><b style="margin-bottom:6px">DISAHKAN OLEH</b>' + tandatanganHtml(tt, 56) + '</td></tr></table>'
        : '<td><b>DISAHKAN OLEH</b>(' + esc(nama.length === 1 ? nama[0] : '') + ')<br>Pentadbir / Penyelia</td></tr></table>');
    return '<div class="rd rd-ms" dir="ltr">' + head + meta + tbl + sig + '</div>';
  };

  // ---------------------------------------------------------------- cetak & PDF
  /** Cetak HTML dalam iframe tersembunyi (guna dialog cetak pelayar — boleh "Save as PDF"). */
  T.print = function (html, title) {
    ensureCss();
    var f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    document.body.appendChild(f);
    var d = f.contentWindow.document;
    d.open();
    d.write('<!doctype html><html><head><meta charset="utf-8"><title>' + esc(title || 'SMART eRPH') + '</title>' +
      '<link rel="stylesheet" href="' + FONT_URL + '">' +
      '<style>' + CSS + '@page{size:A4;margin:14mm}body{margin:0}.pb{page-break-after:always}</style></head><body>' + html + '</body></html>');
    d.close();
    var go = function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { UI.toast('Gagal membuka dialog cetak.', 'err'); } setTimeout(function () { f.remove(); }, 4000); };
    setTimeout(go, 900);
  };

  var URL_H2C = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
  var URL_PDF = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';

  function imagesReady(el) {
    var imgs = Array.prototype.slice.call(el.querySelectorAll('img'));
    return Promise.all(imgs.map(function (im) {
      if (im.complete && im.naturalWidth) return null;
      return new Promise(function (res) { im.onload = im.onerror = function () { res(); }; setTimeout(res, 3000); });
    }));
  }

  /** Render elemen kepada kanvas (guna html2canvas). */
  T.toCanvas = async function (el, scale) {
    await UI.loadScript(URL_H2C);
    if (document.fonts && document.fonts.ready) { try { await document.fonts.ready; } catch (e) { /* abaikan */ } }
    await imagesReady(el);
    return window.html2canvas(el, { scale: scale || 2, backgroundColor: '#ffffff', useCORS: true, logging: false });
  };

  /**
   * Letak satu kanvas pada PDF bermula di halaman baharu (kecuali first). Jika sedikit terlebih tinggi daripada satu halaman,
   * ia dikecilkan (>= 80%) supaya muat; jika lebih tinggi lagi, ia dipotong kepada beberapa halaman.
   */
  function placeCanvas(pdf, canvas, first) {
    var pw = pdf.internal.pageSize.getWidth(), ph = pdf.internal.pageSize.getHeight(), m = 8;
    var iw = pw - 2 * m, availH = ph - 2 * m, fullH = canvas.height * iw / canvas.width;
    if (!first) pdf.addPage();
    if (fullH <= availH) { pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', m, m, iw, fullH); return; }
    if (availH / fullH >= 0.8) {
      var w = iw * availH / fullH;
      pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', m + (iw - w) / 2, m, w, availH); return;
    }
    var pageH = availH * canvas.width / iw, y = 0, n = 0;
    while (y < canvas.height - 1) {
      var h = Math.min(pageH, canvas.height - y), s = document.createElement('canvas');
      s.width = canvas.width; s.height = h;
      s.getContext('2d').drawImage(canvas, 0, y, canvas.width, h, 0, 0, canvas.width, h);
      if (n) pdf.addPage();
      pdf.addImage(s.toDataURL('image/jpeg', 0.92), 'JPEG', m, m, iw, h * iw / canvas.width);
      y += pageH; n++;
    }
  }
  async function newPdf(orient) {
    await UI.loadScript(URL_PDF);
    var J = window.jspdf.jsPDF; return new J({ unit: 'mm', format: 'a4', orientation: orient || 'p' });
  }

  /** Bina jsPDF A4 daripada kanvas (berbilang halaman). orient: 'p' | 'l' */
  T.canvasToPdf = async function (canvas, orient) {
    var pdf = await newPdf(orient);
    var pw = pdf.internal.pageSize.getWidth(), ph = pdf.internal.pageSize.getHeight(), m = 8;
    var iw = pw - 2 * m, pageH = (ph - 2 * m) * canvas.width / iw, y = 0, page = 0;
    while (y < canvas.height - 1) {
      var h = Math.min(pageH, canvas.height - y), s = document.createElement('canvas');
      s.width = canvas.width; s.height = h;
      s.getContext('2d').drawImage(canvas, 0, y, canvas.width, h, 0, 0, canvas.width, h);
      if (page) pdf.addPage();
      pdf.addImage(s.toDataURL('image/jpeg', 0.92), 'JPEG', m, m, iw, h * iw / canvas.width);
      y += pageH; page++;
    }
    return pdf;
  };

  /** Satu PDF daripada senarai HTML: setiap item bermula pada halaman baharu (cth. satu RPH satu halaman). onProgress(i, n) pilihan. */
  T.htmlListToPdf = async function (list, orient, onProgress) {
    ensureCss();
    var pdf = await newPdf(orient), land = orient === 'l';
    for (var i = 0; i < list.length; i++) {
      var host = document.createElement('div');
      host.style.cssText = 'position:fixed;left:-10000px;top:0;background:#fff;padding:28px;width:' + (land ? 1120 : 794) + 'px';
      host.innerHTML = list[i]; document.body.appendChild(host);
      try { placeCanvas(pdf, await T.toCanvas(host, 2), i === 0); }
      finally { host.remove(); }
      if (onProgress) onProgress(i + 1, list.length);
    }
    return pdf;
  };

  /** Bina PDF daripada HTML (dirender luar skrin pada lebar A4). Pulangkan jsPDF. */
  T.htmlToPdf = async function (html, orient) {
    ensureCss();
    var host = document.createElement('div'), land = orient === 'l';
    host.style.cssText = 'position:fixed;left:-10000px;top:0;background:#fff;padding:28px;width:' + (land ? 1120 : 794) + 'px';
    host.innerHTML = html; document.body.appendChild(host);
    try { return await T.canvasToPdf(await T.toCanvas(host, 2), orient); }
    finally { host.remove(); }
  };

  T.pdfBase64 = function (pdf) { return pdf.output('datauristring').split(',')[1]; };

  T.safeName = function (s) { return String(s).replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim().slice(0, 90); };
})();
