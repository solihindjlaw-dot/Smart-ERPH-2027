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
    '.rd.rtl-doc .sub{font-weight:700;font-size:13px}';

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

  /** HTML dokumen RPH tunggal. r = RPH (ada guru_nama, minggu_no). opt = {ulasan: true} papar ulasan pentadbir di bawah jadual. */
  T.rphHtml = function (r, opt) {
    ensureCss();
    opt = opt || {};
    var rtl = T.isRtlTemplate(r.templat);
    var wd = ERPH_CORE.util.weekday(r.tarikh);
    var head = '<div class="hd"><img src="' + esc(jataUrl()) + '" alt=""><div class="k">KEMENTERIAN PENDIDIKAN MALAYSIA</div>' +
      '<div class="t">RANCANGAN PENGAJARAN HARIAN (Minggu ' + esc(r.minggu_no || '') + ')</div></div>';
    var note = opt.ulasan && r.ulasan ? '<div class="nb"><b>Ulasan' + (r.disemak_oleh ? ' (' + esc(r.disemak_oleh) + ')' : '') + ':</b> ' + esc(r.ulasan) + '</div>' : '';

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
        '<tr>' + lbl(L.aktiviti) + val(r.aktiviti, 3) + '</tr>' +
        '<tr>' + lbl(L.refleksi) + val(r.refleksi, 3) + '</tr>';
      return '<div class="rd rd-ms" dir="ltr">' + head +
        '<table><colgroup><col style="width:21.5%"><col style="width:39.1%"><col style="width:15.5%"><col style="width:23.9%"></colgroup>' + rows + '</table>' + note + '</div>';
    }

    // ---------------- JAWI / ARAB (kanan-ke-kiri, 4 lajur: 1881 / 1896 / 1713 / 2953 twip)
    var J = L_JAWI;
    var masa = '<bdi>' + esc(r.masa_mula) + '</bdi> – <bdi>' + esc(r.masa_tamat) + '</bdi>';
    var akt = '';
    if (r.aktiviti) akt += '<div class="sub">' + esc(J.pendahuluan) + ':</div><div dir="' + dirOf(r.aktiviti) + '">' + esc(r.aktiviti) + '</div>';
    if (r.aktiviti_pengembangan) akt += '<div class="sub">' + esc(J.pengembangan) + ':</div><div dir="' + dirOf(r.aktiviti_pengembangan) + '">' + esc(r.aktiviti_pengembangan) + '</div>';
    var rowsJ =
      '<tr>' + lbl(J.nama) + val(r.guru_nama, 3) + '</tr>' +
      '<tr>' + lbl(J.tarikh) + val(fmtTarikhNum(r.tarikh)) + lbl(J.hari) + val(wd ? HARI_JAWI[wd] : '') + '</tr>' +
      '<tr>' + lbl(J.masa) + val(masa, 0, true) + lbl(J.subjek) + val(r.subjek) + '</tr>' +
      '<tr>' + lbl(J.kelas) + val(tahunKelas(r), 3) + '</tr>' +
      '<tr>' + lbl(J.tajuk) + val(r.tajuk, 3) + '</tr>' +
      '<tr>' + lbl(J.sk) + val(r.standard_kandungan, 3) + '</tr>' +
      '<tr>' + lbl(J.sp) + val(r.standard_pembelajaran, 3) + '</tr>' +
      '<tr>' + lbl(J.objektif) + val(r.objektif, 3) + '</tr>' +
      '<tr>' + lbl(J.aktiviti) + val(akt, 3, true) + '</tr>' +
      '<tr>' + lbl(J.refleksi) + val(r.refleksi, 3) + '</tr>';
    return '<div class="rd rd-jawi rtl-doc" dir="rtl">' + head +
      '<table><colgroup><col style="width:22.3%"><col style="width:22.5%"><col style="width:20.3%"><col style="width:34.9%"></colgroup>' + rowsJ + '</table>' + note + '</div>';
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

  /** Bina jsPDF A4 daripada kanvas (berbilang halaman). orient: 'p' | 'l' */
  T.canvasToPdf = async function (canvas, orient) {
    await UI.loadScript(URL_PDF);
    var J = window.jspdf.jsPDF, pdf = new J({ unit: 'mm', format: 'a4', orientation: orient || 'p' });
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
