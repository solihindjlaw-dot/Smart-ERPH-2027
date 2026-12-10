/**
 * SMART eRPH — TERAS LOGIK (Core.gs)
 * --------------------------------------------------------------------------
 * Fail ini DIKONGSI:
 *   1) Apps Script  → data sebenar disimpan dalam Google Sheets (lihat Code.gs)
 *   2) Pelayar      → mod demo (localStorage), salinan di docs/js/core.js
 *
 * PERHATIAN: Jangan guna API khusus Apps Script (SpreadsheetApp dll.) di sini.
 * Semua akses data melalui objek `store`. Selepas mengubah fail ini jalankan
 * tools/sync-core.ps1 supaya salinan docs/js/core.js dikemas kini.
 */
var ERPH_CORE = (function () {
  'use strict';

  var VERSI = '1.3.0';

  var S = { DRAF: 'Draf', HANTAR: 'Dihantar', SAH: 'Disahkan', BETUL: 'Perlu Pembetulan' };
  var JAWATAN = ['Guru Besar', 'GPK1', 'GPK HEM', 'GPK Kokurikulum', 'Guru Biasa', 'Guru Agama'];
  var PERANAN = ['admin', 'penyelia', 'guru'];
  var TULISAN = ['Rumi', 'Arab', 'Jawi'];
  var TEMPLAT = ['BM', 'BI', 'JAWI', 'ARAB'];
  var HARI = ['', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu', 'Ahad'];

  /** Struktur setiap tab dalam Google Sheets (susunan lajur = susunan tajuk). */
  var SCHEMA = {
    Guru: ['emel', 'nama', 'telefon', 'jawatan', 'peranan', 'penyelia', 'subjek_diajar', 'kelas_diajar', 'gambar_url', 'aktif', 'dicipta', 'tandatangan'],
    Minggu: ['id', 'no', 'mula', 'tamat', 'status'],
    Jadual: ['id', 'guru', 'hari', 'masa_mula', 'masa_tamat', 'subjek', 'tahun', 'kelas', 'catatan'],
    RPH: ['id', 'minggu_id', 'guru', 'tarikh', 'masa_mula', 'masa_tamat', 'subjek', 'tahun', 'kelas', 'tulisan', 'templat',
      'standard_kandungan', 'standard_pembelajaran', 'objektif', 'kriteria', 'aktiviti', 'refleksi',
      'status', 'ulasan', 'disemak_oleh', 'tarikh_semak', 'pdf_url', 'dicipta', 'dikemaskini',
      'tajuk', 'aktiviti_pengembangan', 'disemak_emel'],
    PBD: ['id', 'rph_id', 'murid_id', 'tp', 'evidens_url', 'catatan', 'dikemaskini'],
    Murid: ['id', 'nama', 'kelas', 'aktif', 'agama'],
    // Susunan lajur mengikut Sheet DSKP: UID, SUBJEK, TAHUN, SK, SP, TEMA/BIDANG/TERAS, TEMA, TAJUK/KEMAHIRAN/NILAI TERAS, TAJUK
    // (+ bahasa = BM/BI/JAWI/BA/BC/BT daripada tab TRANSLATE, menentukan templat PDF)
    Pustaka: ['id', 'subjek', 'tahun', 'bahasa', 'standard_kandungan', 'standard_pembelajaran', 'bidang', 'tema', 'kemahiran', 'tajuk'],
    Pengumuman: ['id', 'tajuk', 'kandungan', 'sasaran', 'tarikh', 'oleh', 'aktif'],
    Relief: ['id', 'tarikh', 'guru_asal', 'guru_relief', 'masa_mula', 'masa_tamat', 'subjek', 'kelas', 'catatan', 'dicipta'],
    Tetapan: ['kunci', 'nilai'],
    Log: ['masa', 'pengguna', 'aksi', 'butiran']
  };

  var TETAPAN_ASAL = {
    nama_sekolah: 'SK Taman Anggerik',
    moto: 'Semesta Anggerik, Tetap Unggul',
    auto_drive: 'ya',
    senarai_subjek: [
      'Bahasa Melayu', 'Bahasa Inggeris', 'Matematik', 'Sains', 'Pendidikan Islam', 'Pendidikan Islam (Jawi)',
      'Pendidikan Islam (Quran)', 'Tasmik', 'Pendidikan Moral', 'Bahasa Arab', 'Pendidikan Jasmani',
      'Pendidikan Kesihatan', 'Pendidikan Seni Visual', 'Pendidikan Muzik', 'Reka Bentuk dan Teknologi',
      'Bahasa Cina', 'Bahasa Tamil', 'Pendidikan Khas'
    ].join('\n')
  };

  /** Aksi yang tidak mengubah data (tidak perlu kunci tulis). */
  var BACA = {
    'jadual.senarai': 1, 'pustaka.cari': 1, 'pustaka.ringkas': 1, 'pustaka.tajuk': 1, 'rph.senarai': 1, 'rph.satu': 1,
    'rph.pdfInfo': 1, 'pbd.senarai': 1, 'pbd.muat': 1, 'murid.senarai': 1, 'laporan': 1, 'dashboard': 1,
    'pengumuman.senarai': 1, 'relief.senarai': 1, 'relief.slot': 1, 'guru.senarai': 1, 'sistem.kiraan': 1, 'sistem.adminCek': 1
  };

  // ------------------------------------------------------------------ utiliti
  function str(v) { return v === null || v === undefined ? '' : String(v); }
  function lc(v) { return str(v).toLowerCase().trim(); }
  function clean(v, max) {
    var s = str(v).replace(/\u0000/g, '').replace(/\s+/g, ' ').trim();
    max = max || 300;
    return s.length > max ? s.slice(0, max) : s;
  }
  function text(v, max) {
    var s = str(v).replace(/\u0000/g, '').replace(/\r\n?/g, '\n').trim();
    max = max || 8000;
    return s.length > max ? s.slice(0, max) : s;
  }
  function err(code, msg) { var e = new Error(msg); e.code = code; return e; }
  function uid(p) { return (p || 'x') + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function findBy(arr, k, v) { for (var i = 0; i < arr.length; i++) { if (arr[i][k] === v) return arr[i]; } return null; }
  function indexBy(arr, k) { var o = {}; arr.forEach(function (r) { o[r[k]] = r; }); return o; }
  function copy(o) { var c = {}; for (var k in o) { if (Object.prototype.hasOwnProperty.call(o, k)) c[k] = o[k]; } return c; }
  function uniq(a) { var s = {}, o = []; a.forEach(function (x) { if (!s[x]) { s[x] = 1; o.push(x); } }); return o; }
  function nk(k) { return lc(k).replace(/\s+/g, ' '); }
  function sortBy(arr, fn) { return arr.slice().sort(function (a, b) { var x = fn(a), y = fn(b); return x < y ? -1 : x > y ? 1 : 0; }); }

  // Tarikh dikendali sebagai teks YYYY-MM-DD (UTC) supaya tidak terkesan zon masa.
  function dn(iso) { var p = String(iso).split('-'); return Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000); }
  function fromDn(n) { var d = new Date(n * 86400000); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
  function addDays(iso, k) { return fromDn(dn(iso) + k); }
  function weekday(iso) { var w = new Date(dn(iso) * 86400000).getUTCDay(); return w === 0 ? 7 : w; }
  function isDate(s) { return /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(dn(s)); }

  function normTime(t) {
    var s = lc(t).replace('.', ':');
    if (/^0?\.\d+$/.test(lc(t)) || /^\d?\.\d{4,}$/.test(lc(t))) { // pecahan hari (Excel)
      var mm = Math.round(parseFloat(lc(t)) * 1440);
      return pad(Math.floor(mm / 60) % 24) + ':' + pad(mm % 60);
    }
    var m = /^(\d{1,2})(?::?(\d{2}))?(?::\d{2})?\s*(am|pm|a\.m\.|p\.m\.)?$/.exec(s);
    if (!m) return '';
    var h = +m[1], mi = m[2] ? +m[2] : 0;
    if (m[3]) { var pm = m[3].charAt(0) === 'p'; if (pm && h < 12) h += 12; if (!pm && h === 12) h = 0; }
    if (h > 23 || mi > 59) return '';
    return pad(h) + ':' + pad(mi);
  }
  function toMin(t) { var m = /^(\d{2}):(\d{2})$/.exec(t || ''); return m ? (+m[1]) * 60 + (+m[2]) : NaN; }

  var NAMA_HARI = {
    isnin: 1, isn: 1, monday: 1, mon: 1, selasa: 2, sel: 2, tuesday: 2, tue: 2, rabu: 3, rab: 3, wednesday: 3, wed: 3,
    khamis: 4, kha: 4, thursday: 4, thu: 4, jumaat: 5, jum: 5, friday: 5, fri: 5, sabtu: 6, sab: 6, saturday: 6, sat: 6,
    ahad: 7, aha: 7, sunday: 7, sun: 7
  };
  function parseHari(v) {
    var s = lc(v);
    if (/^[1-7]$/.test(s)) return +s;
    return NAMA_HARI[s] || NAMA_HARI[s.slice(0, 3)] || 0;
  }
  function tahunDariKelas(k) {
    var m = /^\s*(\d)/.exec(str(k));
    if (m) return m[1];
    if (/^\s*pra/i.test(str(k))) return 'Prasekolah';
    return '';
  }
  function teka_templat(subjek) {
    var s = lc(subjek);
    if (s.indexOf('inggeris') >= 0 || s.indexOf('english') >= 0) return 'BI';
    if (s.indexOf('arab') >= 0 || s.indexOf('اللغة العربية') >= 0) return 'ARAB';
    if (s.indexOf('jawi') >= 0 || s.indexOf('quran') >= 0 || s.indexOf('tasmik') >= 0 || s.indexOf('islam') >= 0) return 'JAWI';
    if (/[؀-ۿ]/.test(s)) return 'JAWI'; // nama subjek bertulisan Jawi (cth: ڤنديديقن اسلام, تسميع)
    return 'BM';
  }
  /**
   * Prompt untuk AI percuma pilihan guru (ChatGPT / Gemini / Claude) bagi menulis "Aktiviti PdPc".
   * Hanya subjek, tahun, tajuk dan standard dihantar — tiada nama murid atau maklumat peribadi.
   * r = medan RPH; o = { pendekatan, catatan } (pilihan).
   */
  function promptAktiviti(r, o) {
    r = r || {}; o = o || {};
    var mula = toMin(r.masa_mula), tamat = toMin(r.masa_tamat);
    var minit = (mula === mula && tamat === tamat && tamat > mula) ? tamat - mula : 0;
    var templat = r.templat || teka_templat(r.subjek);
    var bahasa = r.tulisan === 'Arab' ? 'Bahasa Arab (tulisan Arab)'
      : r.tulisan === 'Jawi' ? 'Bahasa Melayu bertulisan Jawi'
      : templat === 'BI' ? 'Bahasa Inggeris (English)' : 'Bahasa Melayu';
    var tahun = str(r.tahun).trim();
    var tahunTeks = !tahun ? '' : (/^\d$/.test(tahun) ? 'Tahun ' + tahun : tahun);
    var L = [];
    function ringkas(v, n) { return str(v).trim().replace(/\s*\n\s*/g, '; ').slice(0, n || 600); }
    function add(k, v, n) { var t = ringkas(v, n); if (t) L.push('- ' + k + ': ' + t); }
    L.push('Anda ialah guru berpengalaman dan pakar pedagogi sekolah rendah di Malaysia yang arif dengan DSKP KSSR (Semakan 2017). Bantu saya menulis bahagian "Aktiviti PdPc" bagi Rancangan Pengajaran Harian (RPH).');
    L.push('');
    L.push('MAKLUMAT PENGAJARAN');
    add('Mata pelajaran', r.subjek, 150);
    add('Tahun / Kelas', tahunTeks, 40);
    if (minit) L.push('- Tempoh: ' + minit + ' minit (' + r.masa_mula + ' hingga ' + r.masa_tamat + ')');
    add('Tajuk / Tema', r.tajuk, 300);
    add('Standard Kandungan', r.standard_kandungan);
    add('Standard Pembelajaran', r.standard_pembelajaran);
    add('Objektif Pembelajaran', r.objektif);
    if (templat === 'BM' || templat === 'BI') add('Kriteria Kejayaan', r.kriteria);
    add('Pendekatan / kaedah pilihan guru', o.pendekatan, 150);
    add('Catatan tambahan guru', o.catatan, 400);
    L.push('');
    L.push('ARAHAN');
    var n = 1;
    function arah(t) { L.push((n++) + '. ' + t); }
    arah('Tulis aktiviti PdPc dari awal hingga akhir dalam satu aliran: set induksi, aktiviti utama langkah demi langkah, dan penutup / rumusan.');
    if (minit) arah('Letakkan anggaran minit bagi setiap peringkat; jumlahnya mesti sama dengan tempoh pengajaran (' + minit + ' minit).');
    arah('Aktiviti mesti terus mencapai Standard Pembelajaran dan objektif di atas, dan murid terlibat secara aktif (bukan guru bercakap sepanjang masa).');
    arah('Sesuai untuk murid' + (tahunTeks ? ' ' + tahunTeks : '') + ' dan guna bahan yang mudah didapati di bilik darjah (papan putih, kad, buku teks, lembaran kerja).');
    arah('Bahasa jawapan: ' + bahasa + '.');
    arah('Gunakan teks biasa sahaja dengan penomboran 1., 2., 3. Jangan guna jadual, tanda ** atau #, atau emoji.');
    arah('Ringkas dan padat, tidak melebihi 250 patah perkataan supaya muat dalam ruang RPH.');
    arah('Tulis aktiviti sahaja. Jangan tambah objektif, penilaian, refleksi atau tajuk lain. Jangan reka nama murid atau sekolah.');
    arah('Jika maklumat tidak lengkap, teruskan dengan andaian yang munasabah tanpa bertanya soalan.');
    return L.join('\n');
  }
  /** Bersihkan jawapan AI daripada tanda markdown supaya kemas dalam RPH/PDF. */
  function bersihkanAI(t) {
    var s = String(t === null || t === undefined ? '' : t).replace(/\r\n?/g, '\n');
    s = s.replace(/```[a-z]*\n?/gi, '');
    s = s.replace(/\*\*(.+?)\*\*/g, '$1').replace(/__(.+?)__/g, '$1');
    s = s.replace(/^[ \t]{0,3}#{1,6}[ \t]*/gm, '');
    s = s.replace(/^[ \t]*[*•▪●][ \t]+/gm, '- ');
    s = s.replace(/^[ \t]*-{3,}[ \t]*$/gm, '');
    s = s.replace(/\*(\S[^*\n]*?)\*/g, '$1');
    s = s.replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim();
    s = s.replace(/^aktiviti( pdpc| pdp)?[ \t]*:?[ \t]*\n+/i, ''); // tajuk "Aktiviti PdPc" yang sering ditulis AI di baris pertama
    return s.trim();
  }
  /** Agama murid: 'Islam' | 'Bukan Islam' | '' (belum ditetapkan). Menerima Muslim/Moral/Kristian/Buddha/Hindu/Sikh/Lain dsb. */
  function normAgama(v) {
    var s = lc(v);
    if (!s) return '';
    if (/^(islam|muslim|muslimah|i)$/.test(s)) return 'Islam';
    if (/^(-|tiada|tidak diketahui|n\/a)$/.test(s)) return '';
    return 'Bukan Islam'; // moral, bukan islam, bukan muslim, kristian, buddha, hindu, sikh, lain-lain
  }
  /**
   * Kumpulan murid yang mengikuti subjek: 'Islam' (Pendidikan Islam, Jawi, Quran, Tasmik, Arab ...),
   * 'Bukan Islam' (Pendidikan Moral) atau '' (semua murid kelas).
   */
  function kumpulanSubjek(subjek) {
    var s = lc(subjek);
    if (!s) return '';
    if (s.indexOf('moral') >= 0) return 'Bukan Islam';
    if (/islam|quran|qur'an|tasmik|tilawah|hafazan|jawi|arab|akidah|ibadah|sirah|\bqaf\b|j-qaf|[؀-ۿ]/.test(s)) return 'Islam';
    return '';
  }
  /** Lajur "bahasa" dalam Sheet DSKP (tab TRANSLATE) -> templat RPH. BC/BT tiada templat -> BM. */
  var BAHASA_TEMPLAT = { BM: 'BM', BI: 'BI', JAWI: 'JAWI', BA: 'ARAB' };
  function templatDariBahasa(b) { return BAHASA_TEMPLAT[str(b).trim().toUpperCase()] || ''; }
  /** Padanan tahun DSKP ("2", "2&3", "PRA SEKOLAH", "") dengan tahun pilihan guru. */
  function tahunPadan(rt, t) {
    t = str(t).trim(); if (!t) return true;
    rt = str(rt).trim(); if (!rt || lc(rt) === 'semua') return true;
    if (lc(t) === 'prasekolah') return /pra/i.test(rt);
    if (rt === t) return true;
    return rt.split(/[&,\/]/).map(function (x) { return x.trim(); }).indexOf(t) >= 0;
  }

  // ------------------------------------------------------------------ data
  function getTetapan(store) {
    var t = copy(TETAPAN_ASAL);
    store.all('Tetapan').forEach(function (r) { t[r.kunci] = r.nilai; });
    return t;
  }
  function setTetapan(store, k, v) {
    var ex = findBy(store.all('Tetapan'), 'kunci', k);
    if (ex) { ex.nilai = v; store.put('Tetapan', 'kunci', ex); } else { store.add('Tetapan', { kunci: k, nilai: v }); }
  }
  function sortedMinggu(store) { return sortBy(store.all('Minggu'), function (m) { return m.mula; }); }
  function getMinggu(store, id) {
    var m = findBy(store.all('Minggu'), 'id', str(id));
    if (!m) throw err('TIADA', 'Minggu persekolahan tidak ditemui.');
    return m;
  }
  function currentMinggu(list, today) {
    var i, best = null;
    for (i = 0; i < list.length; i++) { if (today >= list[i].mula && today <= addDays(list[i].tamat, 2)) return list[i]; }
    for (i = 0; i < list.length; i++) { if (list[i].mula <= today) best = list[i]; }
    return best || list[0] || null;
  }
  function pubGuru(g) {
    return { emel: g.emel, nama: g.nama, jawatan: g.jawatan, peranan: g.peranan, penyelia: g.penyelia, gambar_url: g.gambar_url };
  }
  function fullGuru(g) {
    var o = pubGuru(g);
    o.telefon = g.telefon; o.subjek_diajar = g.subjek_diajar; o.kelas_diajar = g.kelas_diajar; o.aktif = g.aktif;
    o.ada_tandatangan = g.tandatangan ? 'ya' : ''; // imej tandatangan sendiri TIDAK disertakan di sini
    return o;
  }
  function isReviewer(u) { return u.peranan === 'admin' || u.peranan === 'penyelia'; }
  function needAdmin(u) { if (u.peranan !== 'admin') throw err('IZIN', 'Hanya pentadbir (admin) boleh melakukan tindakan ini.'); }
  function needReviewer(u) { if (!isReviewer(u)) throw err('IZIN', 'Hanya pentadbir/penyelia boleh melakukan tindakan ini.'); }

  function scopeEmails(store, u) {
    var gs = store.all('Guru').filter(function (g) { return g.aktif !== 'tidak'; });
    if (u.peranan === 'admin') return gs.map(function (g) { return g.emel; });
    if (u.peranan === 'penyelia') return gs.filter(function (g) { return g.emel === u.emel || g.penyelia === u.emel; }).map(function (g) { return g.emel; });
    return [u.emel];
  }
  function inScope(store, u, email) {
    if (email === u.emel) return true;
    if (u.peranan === 'admin') return true;
    if (u.peranan === 'penyelia') { var g = findBy(store.all('Guru'), 'emel', email); return !!g && g.penyelia === u.emel; }
    return false;
  }

  function dekor(r, gmap, mmap) {
    var o = copy(r), g = gmap[r.guru], m = mmap[r.minggu_id];
    o.guru_nama = g ? g.nama : r.guru;
    o.minggu_no = m ? m.no : '';
    return o;
  }
  function dekorList(store, list) {
    var gmap = indexBy(store.all('Guru'), 'emel'), mmap = indexBy(store.all('Minggu'), 'id');
    return list.map(function (r) { return dekor(r, gmap, mmap); });
  }

  /** Seorang guru "siap" bagi sesuatu minggu jika ada RPH dan semuanya telah dihantar/disahkan. */
  function siapMinggu(rphs, email, mid) {
    var mine = rphs.filter(function (r) { return r.guru === email && r.minggu_id === mid; });
    if (!mine.length) return false;
    return mine.every(function (r) { return r.status === S.HANTAR || r.status === S.SAH; });
  }
  /** Minggu ditutup: hanya guru yang belum siap boleh terus mengisi. Pulangkan sebab jika terkunci. */
  function sebabKunci(store, u, m) {
    if (m.status !== 'Tutup') return '';
    if (siapMinggu(store.all('RPH'), u.emel, m.id)) {
      return 'Minggu ' + m.no + ' telah ditutup. RPH anda sudah lengkap dihantar, jadi hanya boleh dilihat.';
    }
    return '';
  }
  /** Minggu ditutup yang belum disiapkan guru — hanya dikira bagi minggu selepas akaun guru dicipta. */
  function tertunggakUntuk(m, g, rphs) {
    var sejak = str(g && g.dicipta).slice(0, 10);
    return m.status === 'Tutup' && (!sejak || m.tamat >= sejak) && !siapMinggu(rphs, g.emel, m.id);
  }
  function tertunggakMinggu(store, u) {
    var rphs = store.all('RPH');
    return sortedMinggu(store).filter(function (m) { return tertunggakUntuk(m, u, rphs); }).map(function (m) { return m.id; });
  }

  // ------------------------------------------------------------------ pengguna
  function ensureUser(store, ctx) {
    var email = lc(ctx.email);
    if (!email) throw err('AUTH', 'Identiti pengguna tidak sah.');
    var admins = (ctx.adminEmails || []).map(lc);
    var gurus = store.all('Guru');
    var u = findBy(gurus, 'emel', email);
    var listedAdmin = admins.indexOf(email) >= 0;
    if (u) {
      if (listedAdmin && u.peranan !== 'admin') { u.peranan = 'admin'; store.put('Guru', 'emel', u); }
      return u;
    }
    var anyAdmin = gurus.some(function (g) { return g.peranan === 'admin'; });
    var jadiAdmin = listedAdmin || (!admins.length && !anyAdmin);
    u = {
      emel: email,
      nama: clean(ctx.nama, 120) || email.split('@')[0].toUpperCase(),
      telefon: '', jawatan: jadiAdmin ? 'Guru Besar' : 'Guru Biasa',
      peranan: jadiAdmin ? 'admin' : 'guru', penyelia: '', subjek_diajar: '', kelas_diajar: '',
      gambar_url: clean(ctx.gambar, 500), aktif: 'ya', dicipta: ctx.nowIso
    };
    store.add('Guru', u);
    return u;
  }

  // ------------------------------------------------------------------ pengesahan input RPH
  function sanitizeRph(p, m) {
    var o = {};
    o.tarikh = str(p.tarikh).slice(0, 10);
    if (!isDate(o.tarikh)) throw err('SAH', 'Tarikh tidak sah.');
    if (o.tarikh < m.mula || o.tarikh > m.tamat) {
      throw err('SAH', 'Tarikh mesti dalam Minggu ' + m.no + ' (' + m.mula + ' hingga ' + m.tamat + ').');
    }
    o.masa_mula = normTime(p.masa_mula); o.masa_tamat = normTime(p.masa_tamat);
    if (!o.masa_mula || !o.masa_tamat) throw err('SAH', 'Masa mula dan masa tamat diperlukan.');
    if (toMin(o.masa_tamat) <= toMin(o.masa_mula)) throw err('SAH', 'Masa tamat mesti selepas masa mula.');
    o.subjek = clean(p.subjek, 120);
    if (!o.subjek) throw err('SAH', 'Subjek diperlukan.');
    o.kelas = clean(p.kelas, 60);
    if (!o.kelas) throw err('SAH', 'Kelas diperlukan.');
    o.tahun = clean(p.tahun, 20) || tahunDariKelas(o.kelas);
    o.tulisan = TULISAN.indexOf(p.tulisan) >= 0 ? p.tulisan : 'Rumi';
    o.templat = TEMPLAT.indexOf(p.templat) >= 0 ? p.templat : teka_templat(o.subjek);
    o.tajuk = text(p.tajuk, 500);
    o.standard_kandungan = text(p.standard_kandungan);
    o.standard_pembelajaran = text(p.standard_pembelajaran);
    o.objektif = text(p.objektif);
    o.kriteria = text(p.kriteria);
    // BM/BI: satu medan "Aktiviti PdPc". JAWI/ARAB: "Pendahuluan" (aktiviti) + "Pengembangan" (aktiviti_pengembangan)
    o.aktiviti = text(p.aktiviti, 12000);
    o.aktiviti_pengembangan = text(p.aktiviti_pengembangan, 12000);
    o.refleksi = text(p.refleksi);
    return o;
  }
  function kunciRph(r) { return [r.tarikh, r.masa_mula, nk(r.kelas), nk(r.subjek)].join('|'); }

  function getRph(store, id) {
    var r = findBy(store.all('RPH'), 'id', str(id));
    if (!r) throw err('TIADA', 'RPH tidak ditemui.');
    return r;
  }
  function needOwner(u, r) {
    if (r.guru !== u.emel) throw err('IZIN', 'Anda hanya boleh mengurus RPH sendiri.');
  }
  function perluKunci(store, u, r) {
    var m = getMinggu(store, r.minggu_id), s = sebabKunci(store, u, m);
    if (s) throw err('TUTUP', s);
  }

  // ------------------------------------------------------------------ AKSI
  var A = {};

  A['bootstrap'] = function (store, ctx, u) {
    var tet = getTetapan(store), ms = sortedMinggu(store), cur = currentMinggu(ms, ctx.today);
    var gurus = store.all('Guru').filter(function (g) { return g.aktif !== 'tidak'; });
    var kelas = uniq(store.all('Murid').filter(function (m) { return m.aktif !== 'tidak'; }).map(function (m) { return m.kelas; })).sort();
    return {
      versi: VERSI, hari_ini: ctx.today,
      user: fullGuru(u), tetapan: tet, minggu: ms, minggu_semasa: cur ? cur.id : '',
      guru: gurus.map(pubGuru), kelas: kelas, jawatan: JAWATAN,
      subjek: tet.senarai_subjek.split('\n').map(function (x) { return clean(x, 120); }).filter(Boolean),
      tertunggak: tertunggakMinggu(store, u)
    };
  };

  // ---- profil
  A['profil.simpan'] = function (store, ctx, u, p) {
    var nama = clean(p.nama, 120);
    if (!nama) throw err('SAH', 'Nama penuh diperlukan.');
    u.nama = nama;
    u.telefon = clean(p.telefon, 30);
    if (JAWATAN.indexOf(p.jawatan) >= 0) u.jawatan = p.jawatan;
    u.subjek_diajar = clean(p.subjek_diajar, 300);
    u.kelas_diajar = clean(p.kelas_diajar, 300);
    if (p.gambar_url !== undefined) u.gambar_url = clean(p.gambar_url, 600);
    store.put('Guru', 'emel', u);
    return fullGuru(u);
  };

  // ---- tandatangan digital penyelia/pentadbir (imej PNG kecil; dimasukkan ke PDF hanya bagi RPH yang beliau sahkan)
  var TANDATANGAN_MAKS = 45000; // had sel Google Sheets ialah 50,000 aksara
  A['tandatangan.saya'] = function (store, ctx, u) {
    needReviewer(u);
    return { data: u.tandatangan || '' };
  };
  A['tandatangan.simpan'] = function (store, ctx, u, p) {
    needReviewer(u);
    var d = str(p.data).trim();
    if (!/^data:image\/png;base64,[A-Za-z0-9+\/]+=*$/.test(d)) throw err('SAH', 'Tandatangan mestilah imej PNG yang sah.');
    if (d.length > TANDATANGAN_MAKS) throw err('SAH', 'Imej tandatangan terlalu besar. Gunakan imej yang lebih kecil atau ringkas.');
    u.tandatangan = d; store.put('Guru', 'emel', u);
    return fullGuru(u);
  };
  A['tandatangan.buang'] = function (store, ctx, u) {
    needReviewer(u);
    u.tandatangan = ''; store.put('Guru', 'emel', u);
    return fullGuru(u);
  };
  /**
   * Tandatangan hanya untuk RPH berstatus Disahkan, milik penyemak yang mengesahkannya (bukan sesiapa lain).
   * Pulangkan peta { emel_penyemak: {data, nama, jawatan} } dan tetapkan r.disemak_emel (RPH lama: padan melalui nama penyemak).
   */
  function tandatanganPeta(store, list) {
    var gs = store.all('Guru'), peta = {};
    list.forEach(function (r) {
      if (r.status !== S.SAH) return;
      var g = r.disemak_emel ? findBy(gs, 'emel', r.disemak_emel) : null;
      if (!g && r.disemak_oleh) {
        var sama = gs.filter(function (x) { return x.nama === r.disemak_oleh && isReviewer(x); });
        if (sama.length === 1) g = sama[0];
      }
      if (!g || !g.tandatangan || !isReviewer(g)) return;
      r.disemak_emel = g.emel;
      peta[g.emel] = { data: g.tandatangan, nama: g.nama, jawatan: g.jawatan };
    });
    return peta;
  }

  // ---- jadual waktu
  function sanitizeSlot(p) {
    var o = { hari: parseHari(p.hari), masa_mula: normTime(p.masa_mula), masa_tamat: normTime(p.masa_tamat) };
    if (!o.hari) throw err('SAH', 'Hari tidak sah.');
    if (!o.masa_mula || !o.masa_tamat) throw err('SAH', 'Masa mula dan tamat diperlukan.');
    if (toMin(o.masa_tamat) <= toMin(o.masa_mula)) throw err('SAH', 'Masa tamat mesti selepas masa mula.');
    o.subjek = clean(p.subjek, 120);
    if (!o.subjek) throw err('SAH', 'Subjek diperlukan.');
    o.kelas = clean(p.kelas, 60);
    o.tahun = clean(p.tahun, 20) || tahunDariKelas(o.kelas);
    o.catatan = clean(p.catatan, 200);
    return o;
  }
  A['jadual.senarai'] = function (store, ctx, u, p) {
    var g = p.guru ? lc(p.guru) : u.emel;
    if (!inScope(store, u, g)) throw err('IZIN', 'Anda tiada kebenaran melihat jadual guru ini.');
    return sortBy(store.all('Jadual').filter(function (s) { return s.guru === g; }), function (s) { return s.hari + s.masa_mula; });
  };
  A['jadual.simpan'] = function (store, ctx, u, p) {
    var o = sanitizeSlot(p), ex = p.id ? findBy(store.all('Jadual'), 'id', p.id) : null;
    if (p.id && (!ex || ex.guru !== u.emel)) throw err('TIADA', 'Slot jadual tidak ditemui.');
    if (ex) { for (var k in o) ex[k] = o[k]; store.put('Jadual', 'id', ex); return ex; }
    o.id = uid('j'); o.guru = u.emel;
    store.add('Jadual', o);
    return o;
  };
  A['jadual.padam'] = function (store, ctx, u, p) {
    var ex = findBy(store.all('Jadual'), 'id', str(p.id));
    if (!ex || ex.guru !== u.emel) throw err('TIADA', 'Slot jadual tidak ditemui.');
    store.del('Jadual', 'id', ex.id);
    return { id: ex.id };
  };
  A['jadual.padamSemua'] = function (store, ctx, u) {
    var n = 0;
    store.delWhere('Jadual', function (s) { var ok = s.guru === u.emel; if (ok) n++; return ok; });
    return { dipadam: n };
  };
  A['jadual.import'] = function (store, ctx, u, p) {
    var rows = p.rows || [], baru = [], ralat = [], dilangkau = 0, sedia = {};
    if (!rows.length) throw err('SAH', 'Tiada data untuk diimport.');
    if (rows.length > 300) throw err('SAH', 'Maksimum 300 baris sekali import.');
    var ganti = p.mod === 'ganti';
    if (!ganti) store.all('Jadual').filter(function (s) { return s.guru === u.emel; }).forEach(function (s) { sedia[s.hari + '|' + s.masa_mula + '|' + nk(s.kelas) + '|' + nk(s.subjek)] = 1; });
    rows.forEach(function (r, i) {
      try {
        var o = sanitizeSlot(r), key = o.hari + '|' + o.masa_mula + '|' + nk(o.kelas) + '|' + nk(o.subjek);
        if (sedia[key]) { dilangkau++; return; }
        sedia[key] = 1; o.id = uid('j') + i; o.guru = u.emel; baru.push(o);
      } catch (e) { ralat.push({ baris: i + 1, sebab: e.message }); }
    });
    if (ganti && !baru.length) throw err('SAH', 'Tiada baris sah untuk menggantikan jadual sedia ada.');
    if (ganti) store.delWhere('Jadual', function (s) { return s.guru === u.emel; });
    if (baru.length) store.addMany('Jadual', baru);
    return { ditambah: baru.length, dilangkau: dilangkau, ralat: ralat };
  };

  // ---- pustaka standard (DSKP) — susunan lajur mengikut Sheet DSKP sekolah
  function sanitizePustaka(p) {
    var o = {
      subjek: clean(p.subjek, 120), tahun: clean(p.tahun, 20) || 'Semua', bahasa: clean(p.bahasa, 10).toUpperCase(),
      standard_kandungan: text(p.standard_kandungan, 2000), standard_pembelajaran: text(p.standard_pembelajaran, 2000),
      bidang: clean(p.bidang, 300), tema: clean(p.tema, 300), kemahiran: clean(p.kemahiran, 300), tajuk: clean(p.tajuk, 300)
    };
    if (!o.subjek) throw err('SAH', 'Mata pelajaran diperlukan.');
    if (!o.standard_kandungan && !o.standard_pembelajaran) throw err('SAH', 'Isi sekurang-kurangnya satu standard.');
    return o;
  }
  function kunciPustaka(o) { return [nk(o.subjek), o.tahun, nk(o.tajuk), nk(o.standard_kandungan), nk(o.standard_pembelajaran)].join('|'); }
  A['pustaka.ringkas'] = function (store) {
    var m = {}, order = [];
    store.all('Pustaka').forEach(function (r) {
      var k = r.subjek + '||' + r.tahun;
      if (!m[k]) { m[k] = { subjek: r.subjek, tahun: r.tahun, bahasa: r.bahasa, templat: templatDariBahasa(r.bahasa) || teka_templat(r.subjek), bilangan: 0 }; order.push(k); }
      m[k].bilangan++;
    });
    return order.sort().map(function (k) { return m[k]; });
  };
  /** Senarai tajuk (mengikut susunan DSKP) bagi subjek + tahun. */
  A['pustaka.tajuk'] = function (store, ctx, u, p) {
    var s = nk(p.subjek), seen = {}, out = [];
    store.all('Pustaka').forEach(function (r) {
      if (s && nk(r.subjek) !== s) return;
      if (!tahunPadan(r.tahun, p.tahun)) return;
      var k = r.tajuk || '(tanpa tajuk)';
      if (!seen[k]) { seen[k] = { tajuk: k, bilangan: 0 }; out.push(seen[k]); }
      seen[k].bilangan++;
    });
    return out;
  };
  A['pustaka.cari'] = function (store, ctx, u, p) {
    var s = nk(p.subjek), t = clean(p.tahun, 20), q = lc(p.q), tj = str(p.tajuk), out = [];
    var all = store.all('Pustaka');
    for (var i = 0; i < all.length && out.length < 400; i++) {
      var r = all[i];
      if (s && nk(r.subjek) !== s) continue;
      if (!tahunPadan(r.tahun, t)) continue;
      if (tj && (r.tajuk || '(tanpa tajuk)') !== tj) continue;
      if (q && (lc(r.tajuk + ' ' + r.standard_kandungan + ' ' + r.standard_pembelajaran).indexOf(q) < 0)) continue;
      out.push(r);
    }
    return out;
  };
  A['pustaka.tambah'] = function (store, ctx, u, p) {
    needAdmin(u);
    var o = sanitizePustaka(p); o.id = uid('p');
    store.add('Pustaka', o);
    return o;
  };
  A['pustaka.import'] = function (store, ctx, u, p) {
    needAdmin(u);
    var rows = p.rows || [], baru = [], ralat = [], kemaskini = 0;
    if (rows.length > 2000) throw err('SAH', 'Maksimum 2000 baris sekali import. Untuk DSKP penuh gunakan "Import daripada Google Sheet".');
    var sedia = {}, all = store.all('Pustaka');
    all.forEach(function (r) { sedia[kunciPustaka(r)] = r; });
    rows.forEach(function (r, i) {
      try {
        var o = sanitizePustaka(r), key = kunciPustaka(o);
        if (sedia[key] && sedia[key].id) { o.id = sedia[key].id; store.put('Pustaka', 'id', o); kemaskini++; }
        else { o.id = uid('p') + i; sedia[key] = o; baru.push(o); }
      } catch (e) { ralat.push({ baris: i + 1, sebab: e.message }); }
    });
    if (baru.length) store.addMany('Pustaka', baru);
    return { ditambah: baru.length, dikemaskini: kemaskini, ralat: ralat };
  };
  A['pustaka.padam'] = function (store, ctx, u, p) {
    needAdmin(u);
    if (p.id) { store.del('Pustaka', 'id', str(p.id)); return { dipadam: 1 }; }
    if (p.subjek) {
      var s = nk(p.subjek), t = clean(p.tahun, 20), n = 0;
      store.delWhere('Pustaka', function (r) { var ok = nk(r.subjek) === s && (!t || r.tahun === t); if (ok) n++; return ok; });
      return { dipadam: n };
    }
    throw err('SAH', 'Nyatakan standard untuk dipadam.');
  };
  // ---- minggu persekolahan (admin)
  A['minggu.simpan'] = function (store, ctx, u, p) {
    needAdmin(u);
    var no = clean(p.no, 6), mula = str(p.mula), tamat = str(p.tamat);
    if (!/^\d{1,3}$/.test(no)) throw err('SAH', 'Nombor minggu mesti angka.');
    if (!isDate(mula) || !isDate(tamat)) throw err('SAH', 'Tarikh mula dan tamat diperlukan.');
    if (tamat < mula) throw err('SAH', 'Tarikh tamat mesti selepas tarikh mula.');
    var all = store.all('Minggu'), ex = p.id ? findBy(all, 'id', p.id) : null;
    if (p.id && !ex) throw err('TIADA', 'Minggu tidak ditemui.');
    var bertindih = all.filter(function (m) { return (!ex || m.id !== ex.id) && !(tamat < m.mula || mula > m.tamat); })[0];
    if (bertindih) throw err('SAH', 'Tarikh bertindih dengan Minggu ' + bertindih.no + '.');
    if (ex) {
      if (ex.mula !== mula || ex.tamat !== tamat) {
        var luar = store.all('RPH').filter(function (r) { return r.minggu_id === ex.id && (r.tarikh < mula || r.tarikh > tamat); }).length;
        if (luar) throw err('SAH', luar + ' RPH berada di luar julat tarikh baharu. Laraskan RPH tersebut dahulu.');
      }
      ex.no = Number(no); ex.mula = mula; ex.tamat = tamat;
      store.put('Minggu', 'id', ex); return ex;
    }
    var m = { id: uid('w'), no: Number(no), mula: mula, tamat: tamat, status: 'Buka' };
    store.add('Minggu', m);
    return m;
  };
  A['minggu.status'] = function (store, ctx, u, p) {
    needAdmin(u);
    var m = getMinggu(store, p.id);
    if (p.status !== 'Buka' && p.status !== 'Tutup') throw err('SAH', 'Status tidak sah.');
    m.status = p.status; store.put('Minggu', 'id', m);
    return m;
  };
  A['minggu.padam'] = function (store, ctx, u, p) {
    needAdmin(u);
    var m = getMinggu(store, p.id);
    var n = store.all('RPH').filter(function (r) { return r.minggu_id === m.id; }).length;
    if (n) throw err('SAH', 'Minggu ' + m.no + ' mempunyai ' + n + ' RPH. Minggu hanya boleh dipadam jika tiada RPH.');
    store.del('Minggu', 'id', m.id);
    return { id: m.id };
  };

  // ---- RPH
  A['rph.senarai'] = function (store, ctx, u, p) {
    var g = p.guru ? lc(p.guru) : u.emel;
    if (!inScope(store, u, g)) throw err('IZIN', 'Anda tiada kebenaran melihat RPH guru ini.');
    var mid = str(p.minggu_id);
    var list = store.all('RPH').filter(function (r) { return r.guru === g && (!mid || r.minggu_id === mid); });
    list = sortBy(list, function (r) { return r.tarikh + r.masa_mula; });
    var res = { rph: dekorList(store, list), kunci: '', tertunggak: false };
    res.tandatangan = tandatanganPeta(store, res.rph);
    if (mid) {
      var m = getMinggu(store, mid), me = g === u.emel;
      res.kunci = me ? sebabKunci(store, u, m) : '';
      res.tertunggak = tertunggakUntuk(m, findBy(store.all('Guru'), 'emel', g) || { emel: g }, store.all('RPH'));
    }
    return res;
  };
  A['rph.satu'] = function (store, ctx, u, p) {
    var r = getRph(store, p.id);
    if (!inScope(store, u, r.guru)) throw err('IZIN', 'Tiada kebenaran.');
    return dekorList(store, [r])[0];
  };
  A['rph.simpan'] = function (store, ctx, u, p) {
    var ex = p.id ? getRph(store, p.id) : null;
    if (ex) needOwner(u, ex);
    var m = getMinggu(store, ex ? ex.minggu_id : p.minggu_id);
    var o = sanitizeRph(p, m);
    if (ex) {
      if (ex.status !== S.DRAF && ex.status !== S.BETUL) {
        throw err('STATUS', 'RPH berstatus "' + ex.status + '" tidak boleh dikemaskini. Tarik balik terlebih dahulu jika perlu pindaan.');
      }
      for (var k in o) ex[k] = o[k];
      ex.dikemaskini = ctx.nowIso;
      store.put('RPH', 'id', ex);
      return dekorList(store, [ex])[0];
    }
    var s = sebabKunci(store, u, m);
    if (s) throw err('TUTUP', s);
    var r = copy(o);
    r.id = uid('r'); r.minggu_id = m.id; r.guru = u.emel; r.status = S.DRAF;
    r.ulasan = ''; r.disemak_oleh = ''; r.disemak_emel = ''; r.tarikh_semak = ''; r.pdf_url = '';
    r.dicipta = ctx.nowIso; r.dikemaskini = ctx.nowIso;
    store.add('RPH', r);
    return dekorList(store, [r])[0];
  };
  /** Medan wajib yang belum diisi sebelum RPH boleh dihantar. */
  function kekuranganRph(r) {
    var tiada = [];
    if (!r.kelas) tiada.push('Kelas');
    if (!r.standard_kandungan && !r.standard_pembelajaran) tiada.push('Standard Kandungan/Pembelajaran');
    if (!r.objektif) tiada.push('Objektif Pembelajaran');
    if (!r.aktiviti && !r.aktiviti_pengembangan) tiada.push('Aktiviti PdPc');
    return tiada;
  }
  function tanda(r, ctx) { r.status = S.HANTAR; r.tarikh_semak = ''; r.disemak_oleh = ''; r.disemak_emel = ''; r.dikemaskini = ctx.nowIso; }
  A['rph.hantar'] = function (store, ctx, u, p) {
    var r = getRph(store, p.id); needOwner(u, r);
    if (r.status !== S.DRAF && r.status !== S.BETUL) throw err('STATUS', 'RPH ini sudah dihantar.');
    var tiada = kekuranganRph(r);
    if (tiada.length) throw err('SAH', 'Lengkapkan dahulu sebelum menghantar: ' + tiada.join(', ') + '.');
    tanda(r, ctx);
    store.put('RPH', 'id', r);
    return dekorList(store, [r])[0];
  };
  /**
   * Hantar semua RPH guru bagi satu minggu sekali gus (Draf + Perlu Pembetulan). Semuanya atau tiada:
   * jika ada RPH yang belum lengkap, tiada satu pun dihantar dan RPH bermasalah disenaraikan.
   */
  A['rph.hantarMinggu'] = function (store, ctx, u, p) {
    var m = getMinggu(store, p.minggu_id);
    var mine = store.all('RPH').filter(function (r) { return r.guru === u.emel && r.minggu_id === m.id; });
    if (!mine.length) throw err('SAH', 'Tiada RPH untuk Minggu ' + m.no + '. Tambah RPH dahulu.');
    var hantar = sortBy(mine.filter(function (r) { return r.status === S.DRAF || r.status === S.BETUL; }), function (r) { return r.tarikh + r.masa_mula; });
    if (!hantar.length) throw err('STATUS', 'Semua RPH Minggu ' + m.no + ' sudah dihantar.');
    var masalah = [];
    hantar.forEach(function (r) {
      var t = kekuranganRph(r);
      if (t.length) masalah.push(str(r.tarikh).slice(8, 10) + '/' + str(r.tarikh).slice(5, 7) + ' ' + r.subjek + ' ' + r.kelas + ' (' + t.join(', ') + ')');
    });
    if (masalah.length) {
      throw err('SAH', 'Minggu ' + m.no + ' belum boleh dihantar. Lengkapkan dahulu: ' + masalah.slice(0, 6).join('; ') + (masalah.length > 6 ? '; dan ' + (masalah.length - 6) + ' lagi' : '') + '.');
    }
    hantar.forEach(function (r) { tanda(r, ctx); store.put('RPH', 'id', r); });
    return { minggu_id: m.id, minggu_no: m.no, dihantar: hantar.length, jumlah: mine.length, rph: dekorList(store, hantar) };
  };
  /** Minggu dianggap "telah dihantar" jika guru ada RPH dan tiada satu pun yang masih Draf. */
  function mingguDihantar(mine) {
    return mine.length > 0 && mine.every(function (r) { return r.status !== S.DRAF; });
  }
  A['rph.tarik'] = function (store, ctx, u, p) {
    var r = getRph(store, p.id); needOwner(u, r);
    if (r.status !== S.HANTAR) throw err('STATUS', 'Hanya RPH berstatus "Dihantar" boleh ditarik balik.');
    perluKunci(store, u, r);
    r.status = S.DRAF; r.dikemaskini = ctx.nowIso;
    store.put('RPH', 'id', r);
    return dekorList(store, [r])[0];
  };
  A['rph.refleksi'] = function (store, ctx, u, p) {
    var r = getRph(store, p.id); needOwner(u, r);
    r.refleksi = text(p.refleksi); r.dikemaskini = ctx.nowIso;
    store.put('RPH', 'id', r);
    return dekorList(store, [r])[0];
  };
  A['rph.padam'] = function (store, ctx, u, p) {
    var r = getRph(store, p.id);
    if (u.peranan !== 'admin') {
      needOwner(u, r);
      if (r.status !== S.DRAF && r.status !== S.BETUL) throw err('STATUS', 'RPH yang sudah dihantar/disahkan tidak boleh dipadam. Tarik balik dahulu.');
    }
    store.delWhere('PBD', function (x) { return x.rph_id === r.id; });
    store.del('RPH', 'id', r.id);
    return { id: r.id };
  };
  A['rph.salin'] = function (store, ctx, u, p) {
    var ms = sortedMinggu(store), to = getMinggu(store, p.ke), idx = ms.map(function (m) { return m.id; }).indexOf(to.id);
    var from = p.dari ? getMinggu(store, p.dari) : (idx > 0 ? ms[idx - 1] : null);
    if (!from) throw err('TIADA', 'Tiada minggu sebelumnya untuk disalin.');
    if (from.id === to.id) throw err('SAH', 'Minggu sumber dan destinasi sama.');
    var s = sebabKunci(store, u, to); if (s) throw err('TUTUP', s);
    var diff = dn(to.mula) - dn(from.mula), all = store.all('RPH'), ada = {}, baru = [];
    all.filter(function (r) { return r.guru === u.emel && r.minggu_id === to.id; }).forEach(function (r) { ada[kunciRph(r)] = 1; });
    var sumber = all.filter(function (r) { return r.guru === u.emel && r.minggu_id === from.id; });
    sumber.forEach(function (r, i) {
      var t = addDays(r.tarikh, diff);
      if (t < to.mula || t > to.tamat) return;
      var n = copy(r); n.tarikh = t;
      if (ada[kunciRph(n)]) return;
      n.id = uid('r') + i; n.minggu_id = to.id; n.status = S.DRAF; n.refleksi = ''; n.ulasan = ''; n.disemak_oleh = ''; n.disemak_emel = '';
      n.tarikh_semak = ''; n.pdf_url = ''; n.dicipta = ctx.nowIso; n.dikemaskini = ctx.nowIso;
      ada[kunciRph(n)] = 1; baru.push(n);
    });
    if (baru.length) store.addMany('RPH', baru);
    return { disalin: baru.length, dilangkau: sumber.length - baru.length, dari: from.no };
  };
  A['rph.jana'] = function (store, ctx, u, p) {
    var m = getMinggu(store, p.minggu_id), s = sebabKunci(store, u, m);
    if (s) throw err('TUTUP', s);
    var slots = store.all('Jadual').filter(function (j) { return j.guru === u.emel; });
    if (!slots.length) throw err('TIADA', 'Jadual waktu anda masih kosong. Isi Jadual Waktu dahulu.');
    var ada = {}, baru = [];
    store.all('RPH').filter(function (r) { return r.guru === u.emel && r.minggu_id === m.id; }).forEach(function (r) { ada[kunciRph(r)] = 1; });
    slots.forEach(function (j, i) {
      var t = addDays(m.mula, (+j.hari - weekday(m.mula) + 7) % 7);
      if (t < m.mula || t > m.tamat) return;
      var n = {
        id: uid('r') + i, minggu_id: m.id, guru: u.emel, tarikh: t, masa_mula: j.masa_mula, masa_tamat: j.masa_tamat,
        subjek: j.subjek, tahun: j.tahun || tahunDariKelas(j.kelas), kelas: j.kelas, tulisan: 'Rumi', templat: teka_templat(j.subjek),
        tajuk: '', standard_kandungan: '', standard_pembelajaran: '', objektif: '', kriteria: '', aktiviti: '', aktiviti_pengembangan: '', refleksi: '',
        status: S.DRAF, ulasan: '', disemak_oleh: '', disemak_emel: '', tarikh_semak: '', pdf_url: '', dicipta: ctx.nowIso, dikemaskini: ctx.nowIso
      };
      if (ada[kunciRph(n)]) return;
      ada[kunciRph(n)] = 1; baru.push(n);
    });
    if (baru.length) store.addMany('RPH', baru);
    return { dijana: baru.length, dilangkau: slots.length - baru.length };
  };
  A['rph.pdfInfo'] = function (store, ctx, u, p) {
    var r = getRph(store, p.id);
    if (!inScope(store, u, r.guru)) throw err('IZIN', 'Tiada kebenaran.');
    var g = findBy(store.all('Guru'), 'emel', r.guru), m = getMinggu(store, r.minggu_id);
    return { guru_nama: g ? g.nama : r.guru, minggu_no: m.no, tarikh: r.tarikh, subjek: r.subjek, kelas: r.kelas, id: r.id };
  };
  A['rph.setPdf'] = function (store, ctx, u, p) {
    var r = getRph(store, p.id); needOwner(u, r);
    r.pdf_url = clean(p.url, 600); store.put('RPH', 'id', r);
    return { id: r.id, pdf_url: r.pdf_url };
  };

  // ---- pengesahan pentadbir
  A['pengesahan.senarai'] = function (store, ctx, u, p) {
    needReviewer(u);
    var emels = scopeEmails(store, u), mid = str(p.minggu_id), st = str(p.status || S.HANTAR), g = p.guru ? lc(p.guru) : '';
    var list = store.all('RPH').filter(function (r) {
      return emels.indexOf(r.guru) >= 0 && r.guru !== u.emel && (!mid || r.minggu_id === mid) && (!g || r.guru === g) &&
        (st === 'semua' ? r.status !== S.DRAF : r.status === st);
    });
    return dekorList(store, sortBy(list, function (r) { return r.guru + r.tarikh + r.masa_mula; }));
  };
  function semak(store, ctx, u, r, status, ulasan) {
    if (!inScope(store, u, r.guru) || !isReviewer(u)) throw err('IZIN', 'Anda bukan penyelia bagi guru ini.');
    if (r.guru === u.emel) throw err('IZIN', 'Anda tidak boleh mengesahkan RPH sendiri. Minta pentadbir lain menyemaknya.');
    r.status = status; r.ulasan = text(ulasan, 1500); r.disemak_oleh = u.nama; r.disemak_emel = u.emel; r.tarikh_semak = ctx.nowIso; r.dikemaskini = ctx.nowIso;
    store.put('RPH', 'id', r);
  }
  A['rph.sahkan'] = function (store, ctx, u, p) {
    needReviewer(u);
    var r = getRph(store, p.id);
    if (r.status !== S.HANTAR) throw err('STATUS', 'Hanya RPH berstatus "Dihantar" boleh disahkan.');
    semak(store, ctx, u, r, S.SAH, p.ulasan);
    return dekorList(store, [r])[0];
  };
  A['rph.kembalikan'] = function (store, ctx, u, p) {
    needReviewer(u);
    var r = getRph(store, p.id);
    if (r.status !== S.HANTAR && r.status !== S.SAH) throw err('STATUS', 'RPH ini belum dihantar.');
    if (!text(p.ulasan)) throw err('SAH', 'Sila nyatakan ulasan/pembetulan yang diperlukan.');
    semak(store, ctx, u, r, S.BETUL, p.ulasan);
    return dekorList(store, [r])[0];
  };
  A['rph.sahkanBanyak'] = function (store, ctx, u, p) {
    needReviewer(u);
    var ids = (p.ids || []).slice(0, 200), n = 0, ralat = 0;
    ids.forEach(function (id) {
      try {
        var r = getRph(store, id);
        if (r.status !== S.HANTAR) { ralat++; return; }
        semak(store, ctx, u, r, S.SAH, p.ulasan || ''); n++;
      } catch (e) { ralat++; }
    });
    return { disahkan: n, dilangkau: ralat };
  };

  // ---- murid (admin)
  A['murid.senarai'] = function (store, ctx, u, p) {
    needAdmin(u);
    var k = nk(p.kelas), q = lc(p.q);
    var list = store.all('Murid').filter(function (m) { return (!k || nk(m.kelas) === k) && (!q || lc(m.nama + ' ' + m.id).indexOf(q) >= 0); });
    list = sortBy(list, function (m) { return nk(m.kelas) + '|' + lc(m.nama); });
    return { jumlah: list.length, murid: list.slice(0, 600), kelas: uniq(store.all('Murid').map(function (m) { return m.kelas; })).sort() };
  };
  A['murid.import'] = function (store, ctx, u, p) {
    needAdmin(u);
    var rows = p.rows || [], baru = [], ralat = [], kemaskini = 0;
    if (!rows.length) throw err('SAH', 'Tiada data untuk diimport.');
    if (rows.length > 2000) throw err('SAH', 'Maksimum 2000 murid sekali import.');
    var sedia = indexBy(store.all('Murid'), 'id'), dalam = {};
    rows.forEach(function (r, i) {
      var nama = clean(r.nama, 150), kelas = clean(r.kelas, 60), id = clean(r.id, 40);
      if (!nama || !kelas) { ralat.push({ baris: i + 1, sebab: 'Nama dan kelas diperlukan.' }); return; }
      if (!id) id = 'M' + uid('') + i;
      if (dalam[id]) { ralat.push({ baris: i + 1, sebab: 'ID berganda dalam fail: ' + id }); return; }
      dalam[id] = 1;
      // Agama: jika tidak dinyatakan dalam baris, kekalkan nilai sedia ada (import ID/Nama/Kelas tidak memadam agama)
      var agama = r.agama !== undefined && r.agama !== null ? normAgama(r.agama) : (sedia[id] ? str(sedia[id].agama) : '');
      var o = { id: id, nama: nama, kelas: kelas, aktif: 'ya', agama: agama };
      if (sedia[id]) { store.put('Murid', 'id', o); kemaskini++; } else { baru.push(o); }
    });
    if (baru.length) store.addMany('Murid', baru);
    return { ditambah: baru.length, dikemaskini: kemaskini, ralat: ralat };
  };
  A['murid.padam'] = function (store, ctx, u, p) {
    needAdmin(u);
    var n = 0;
    if (p.id) { store.del('Murid', 'id', str(p.id)); n = 1; }
    else if (p.kelas) { var k = nk(p.kelas); store.delWhere('Murid', function (m) { var ok = nk(m.kelas) === k; if (ok) n++; return ok; }); }
    else throw err('SAH', 'Nyatakan murid atau kelas.');
    return { dipadam: n };
  };

  // ---- rekod perkembangan murid (PBD)
  function muridKelas(store, kelas) {
    var k = nk(kelas);
    return sortBy(store.all('Murid').filter(function (m) { return m.aktif !== 'tidak' && nk(m.kelas) === k; }), function (m) { return lc(m.nama); });
  }
  /** Murid dalam kelas yang mengikuti subjek. Murid yang belum ditetapkan agama sentiasa disertakan supaya tiada yang tercicir. */
  function padanKumpulan(senarai, subjek) {
    var kump = kumpulanSubjek(subjek);
    if (!kump) return senarai;
    return senarai.filter(function (m) { var a = normAgama(m.agama); return !a || a === kump; });
  }
  A['pbd.senarai'] = function (store, ctx, u, p) {
    var mid = str(p.minggu_id), kelas = p.kelas && p.kelas !== 'semua' ? nk(p.kelas) : '';
    var semuaMinggu = mid === 'semua';
    var rphs = store.all('RPH').filter(function (r) { return r.guru === u.emel; });
    var murid = store.all('Murid').filter(function (m) { return m.aktif !== 'tidak'; });
    var murid2kelas = {}; murid.forEach(function (m) { var k = nk(m.kelas); (murid2kelas[k] = murid2kelas[k] || []).push(m); });
    var ids = indexBy(rphs, 'id'), nilai = {}; // nilai[rph_id][murid_id] = 1 jika TP sah
    store.all('PBD').forEach(function (b) { if (ids[b.rph_id] && /^[1-6]$/.test(b.tp)) (nilai[b.rph_id] = nilai[b.rph_id] || {})[b.murid_id] = 1; });
    function kira(r) {
      // Hanya murid dalam kumpulan subjek (cth. murid Islam bagi Pendidikan Islam) dikira
      var ahli = padanKumpulan(murid2kelas[nk(r.kelas)] || [], r.subjek), jum = ahli.length, nl = nilai[r.id] || {};
      var d = ahli.filter(function (m) { return nl[m.id]; }).length;
      var o = dekorList(store, [r])[0]; o.jumlah_murid = jum; o.dinilai = d; o.lengkap = jum > 0 && d >= jum;
      return o;
    }
    var semua = rphs.map(kira), tertunggak = semua.filter(function (r) { return r.tarikh <= ctx.today && !r.lengkap && r.jumlah_murid > 0; }).length;
    var list = semua.filter(function (r) {
      if (semuaMinggu) { if (r.lengkap || r.jumlah_murid === 0 || r.tarikh > ctx.today) return false; }
      else if (mid && r.minggu_id !== mid) return false;
      return !kelas || nk(r.kelas) === kelas;
    });
    var dalamMinggu = semua.filter(function (r) { return semuaMinggu || !mid || r.minggu_id === mid; });
    return {
      rph: sortBy(list, function (r) { return r.tarikh + r.masa_mula; }),
      kelas: uniq(dalamMinggu.map(function (r) { return r.kelas; })).sort(),
      ringkas: {
        jumlah: list.length, siap: list.filter(function (r) { return r.lengkap; }).length,
        belum: list.filter(function (r) { return !r.lengkap; }).length
      },
      tertunggak: tertunggak
    };
  };
  A['pbd.muat'] = function (store, ctx, u, p) {
    var r = getRph(store, p.rph_id);
    if (!inScope(store, u, r.guru)) throw err('IZIN', 'Tiada kebenaran.');
    var rek = {}; store.all('PBD').forEach(function (b) { if (b.rph_id === r.id) rek[b.murid_id] = b; });
    var kelas = muridKelas(store, r.kelas), kump = kumpulanSubjek(r.subjek), semua = !!p.semua;
    var ahli = semua ? kelas : padanKumpulan(kelas, r.subjek);
    var murid = ahli.map(function (m) {
      var b = rek[m.id] || {};
      return { id: m.id, nama: m.nama, agama: normAgama(m.agama), tp: b.tp || '', evidens_url: b.evidens_url || '', catatan: b.catatan || '' };
    });
    return {
      rph: dekorList(store, [r])[0], murid: murid, boleh_isi: r.guru === u.emel, tp_huraian: {},
      kumpulan: kump, semua: semua, jumlah_kelas: kelas.length,
      tanpa_agama: kump ? kelas.filter(function (m) { return !normAgama(m.agama); }).length : 0
    };
  };
  A['pbd.simpan'] = function (store, ctx, u, p) {
    var r = getRph(store, p.rph_id); needOwner(u, r);
    var sah = {}; muridKelas(store, r.kelas).forEach(function (m) { sah[m.id] = 1; });
    var ada = {}; store.all('PBD').forEach(function (b) { if (b.rph_id === r.id) ada[b.murid_id] = b; });
    var baru = [], n = 0, padam = 0;
    (p.rekod || []).forEach(function (x) {
      if (!sah[x.murid_id]) return;
      var tp = str(x.tp).trim(); if (!/^[1-6]$/.test(tp)) tp = '';
      var ev = clean(x.evidens_url, 700), cat = clean(x.catatan, 300);
      var id = r.id + '|' + x.murid_id;
      if (!tp && !ev && !cat) { if (ada[x.murid_id]) { store.del('PBD', 'id', id); padam++; } return; }
      var o = { id: id, rph_id: r.id, murid_id: x.murid_id, tp: tp, evidens_url: ev, catatan: cat, dikemaskini: ctx.nowIso };
      if (ada[x.murid_id]) store.put('PBD', 'id', o); else baru.push(o);
      n++;
    });
    if (baru.length) store.addMany('PBD', baru);
    return { disimpan: n, dipadam: padam };
  };

  // ---- pengumuman
  A['pengumuman.senarai'] = function (store, ctx, u, p) {
    var semua = p && p.semua && u.peranan === 'admin';
    var list = store.all('Pengumuman').filter(function (a) {
      if (semua) return true;
      if (a.aktif === 'tidak') return false;
      if (a.sasaran === 'Pentadbir') return isReviewer(u);
      if (a.sasaran === 'Guru') return u.peranan === 'guru';
      return true;
    });
    return sortBy(list, function (a) { return a.tarikh; }).reverse();
  };
  A['pengumuman.simpan'] = function (store, ctx, u, p) {
    needAdmin(u);
    var tajuk = clean(p.tajuk, 150), isi = text(p.kandungan, 3000);
    if (!tajuk) throw err('SAH', 'Tajuk diperlukan.');
    var sasaran = ['Semua', 'Guru', 'Pentadbir'].indexOf(p.sasaran) >= 0 ? p.sasaran : 'Semua';
    var a = { id: uid('a'), tajuk: tajuk, kandungan: isi, sasaran: sasaran, tarikh: ctx.nowIso, oleh: u.nama, aktif: 'ya' };
    store.add('Pengumuman', a);
    return a;
  };
  A['pengumuman.padam'] = function (store, ctx, u, p) {
    needAdmin(u); store.del('Pengumuman', 'id', str(p.id)); return { id: p.id };
  };

  // ---- guru relief
  A['relief.senarai'] = function (store, ctx, u, p) {
    var dari = isDate(str(p.dari)) ? p.dari : addDays(ctx.today, -7), hingga = isDate(str(p.hingga)) ? p.hingga : addDays(ctx.today, 60);
    var gmap = indexBy(store.all('Guru'), 'emel');
    var list = store.all('Relief').filter(function (r) {
      if (r.tarikh < dari || r.tarikh > hingga) return false;
      return u.peranan === 'admin' || r.guru_relief === u.emel || r.guru_asal === u.emel;
    });
    return sortBy(list, function (r) { return r.tarikh + r.masa_mula; }).map(function (r) {
      var o = copy(r); o.asal_nama = gmap[r.guru_asal] ? gmap[r.guru_asal].nama : r.guru_asal;
      o.relief_nama = gmap[r.guru_relief] ? gmap[r.guru_relief].nama : r.guru_relief; return o;
    });
  };
  A['relief.slot'] = function (store, ctx, u, p) {
    needAdmin(u);
    if (!isDate(str(p.tarikh))) throw err('SAH', 'Tarikh tidak sah.');
    var wd = weekday(p.tarikh), g = lc(p.guru);
    return sortBy(store.all('Jadual').filter(function (j) { return j.guru === g && +j.hari === wd; }), function (j) { return j.masa_mula; });
  };
  A['relief.simpan'] = function (store, ctx, u, p) {
    needAdmin(u);
    var tarikh = str(p.tarikh), asal = lc(p.guru_asal), ganti = lc(p.guru_relief);
    if (!isDate(tarikh)) throw err('SAH', 'Tarikh tidak sah.');
    var gmap = indexBy(store.all('Guru'), 'emel');
    if (!gmap[asal] || !gmap[ganti]) throw err('SAH', 'Pilih guru tidak hadir dan guru relief.');
    if (asal === ganti) throw err('SAH', 'Guru relief mesti berbeza daripada guru yang tidak hadir.');
    var mm = normTime(p.masa_mula), mt = normTime(p.masa_tamat);
    if (!mm || !mt || toMin(mt) <= toMin(mm)) throw err('SAH', 'Masa mula/tamat tidak sah.');
    var r = { id: uid('l'), tarikh: tarikh, guru_asal: asal, guru_relief: ganti, masa_mula: mm, masa_tamat: mt,
      subjek: clean(p.subjek, 120), kelas: clean(p.kelas, 60), catatan: clean(p.catatan, 300), dicipta: ctx.nowIso };
    store.add('Relief', r);
    return r;
  };
  A['relief.padam'] = function (store, ctx, u, p) {
    needAdmin(u); store.del('Relief', 'id', str(p.id)); return { id: p.id };
  };

  // ---- pengurusan guru (admin)
  A['guru.senarai'] = function (store, ctx, u) {
    needAdmin(u);
    return sortBy(store.all('Guru'), function (g) { return lc(g.nama); }).map(fullGuru);
  };
  A['guru.kemaskini'] = function (store, ctx, u, p) {
    needAdmin(u);
    var all = store.all('Guru'), g = findBy(all, 'emel', lc(p.emel));
    if (!g) throw err('TIADA', 'Guru tidak ditemui.');
    if (p.peranan !== undefined) {
      if (PERANAN.indexOf(p.peranan) < 0) throw err('SAH', 'Peranan tidak sah.');
      if (g.peranan === 'admin' && p.peranan !== 'admin' && all.filter(function (x) { return x.peranan === 'admin' && x.aktif !== 'tidak'; }).length <= 1) {
        throw err('SAH', 'Mesti ada sekurang-kurangnya seorang admin.');
      }
      g.peranan = p.peranan;
      if (g.peranan === 'guru') all.forEach(function (x) { if (x.penyelia === g.emel) { x.penyelia = ''; store.put('Guru', 'emel', x); } });
    }
    if (p.penyelia !== undefined) {
      var py = lc(p.penyelia), pg = py ? findBy(all, 'emel', py) : null;
      if (py && (!pg || (pg.peranan !== 'admin' && pg.peranan !== 'penyelia'))) throw err('SAH', 'Penyelia mesti berperanan pentadbir/penyelia.');
      if (py === g.emel) throw err('SAH', 'Guru tidak boleh menjadi penyelia kepada diri sendiri.');
      if (pg && pg.penyelia === g.emel) throw err('SAH', pg.nama + ' sudah diselia oleh ' + g.nama + '. Dua penyelia tidak boleh saling menyelia.');
      g.penyelia = py;
    }
    if (p.aktif !== undefined) g.aktif = p.aktif === 'tidak' || p.aktif === false ? 'tidak' : 'ya';
    if (p.nama !== undefined && clean(p.nama, 120)) g.nama = clean(p.nama, 120);
    store.put('Guru', 'emel', g);
    return fullGuru(g);
  };
  /**
   * Tetapkan SENARAI GURU di bawah seorang penyelia sekali gus (admin sahaja).
   * p = { penyelia: emel, emels: [emel guru yang kini di bawah penyelia ini] }.
   * Guru dalam senarai ditetapkan kepada penyelia ini; guru yang sebelum ini di bawahnya tetapi tiada dalam senarai dilepaskan (tanpa penyelia).
   */
  A['guru.tetapSeliaan'] = function (store, ctx, u, p) {
    needAdmin(u);
    var all = store.all('Guru'), py = findBy(all, 'emel', lc(p.penyelia));
    if (!py || py.aktif === 'tidak' || !isReviewer(py)) throw err('SAH', 'Penyelia mesti pentadbir/penyelia yang aktif.');
    var pilih = {}; (p.emels || []).slice(0, 500).forEach(function (e) { pilih[lc(e)] = 1; });
    var ditetapkan = 0, dilepas = 0, dilangkau = [];
    all.forEach(function (g) {
      if (g.emel === py.emel) return;
      var dalam = !!pilih[g.emel];
      if (dalam && g.penyelia !== py.emel) {
        if (py.penyelia === g.emel) { dilangkau.push(g.nama); return; } // elak penyeliaan bulatan
        g.penyelia = py.emel; store.put('Guru', 'emel', g); ditetapkan++;
      } else if (!dalam && g.penyelia === py.emel) {
        g.penyelia = ''; store.put('Guru', 'emel', g); dilepas++;
      }
    });
    return { penyelia: py.emel, ditetapkan: ditetapkan, dilepas: dilepas, dilangkau: dilangkau, bilangan: all.filter(function (g) { return g.penyelia === py.emel; }).length };
  };
  A['guru.tambah'] = function (store, ctx, u, p) {
    needAdmin(u);
    var emel = lc(p.emel), nama = clean(p.nama, 120);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(emel)) throw err('SAH', 'Emel tidak sah.');
    if (findBy(store.all('Guru'), 'emel', emel)) throw err('SAH', 'Guru dengan emel ini sudah wujud.');
    var g = { emel: emel, nama: nama || emel.split('@')[0].toUpperCase(), telefon: '', jawatan: 'Guru Biasa', peranan: 'guru', penyelia: '',
      subjek_diajar: '', kelas_diajar: '', gambar_url: '', aktif: 'ya', dicipta: ctx.nowIso };
    store.add('Guru', g);
    return fullGuru(g);
  };

  // ---- tetapan sekolah
  A['tetapan.simpan'] = function (store, ctx, u, p) {
    needAdmin(u);
    if (p.nama_sekolah !== undefined) setTetapan(store, 'nama_sekolah', clean(p.nama_sekolah, 120) || TETAPAN_ASAL.nama_sekolah);
    if (p.moto !== undefined) setTetapan(store, 'moto', clean(p.moto, 160));
    if (p.auto_drive !== undefined) setTetapan(store, 'auto_drive', p.auto_drive === 'tidak' ? 'tidak' : 'ya');
    if (p.senarai_subjek !== undefined) {
      var s = text(p.senarai_subjek, 4000).split('\n').map(function (x) { return clean(x, 120); }).filter(Boolean);
      setTetapan(store, 'senarai_subjek', uniq(s).join('\n'));
    }
    return getTetapan(store);
  };
  A['sistem.adminCek'] = function (store, ctx, u) { needAdmin(u); return { ok: true }; };
  A['sistem.kiraan'] = function (store, ctx, u) {
    needAdmin(u);
    var o = {}; Object.keys(SCHEMA).forEach(function (t) { o[t] = store.all(t).length; });
    return o;
  };

  // ---- dashboard
  function kiraStatus(list) {
    var o = { jumlah: list.length, draf: 0, menunggu: 0, disahkan: 0, betul: 0 };
    list.forEach(function (r) {
      if (r.status === S.DRAF) o.draf++; else if (r.status === S.HANTAR) o.menunggu++;
      else if (r.status === S.SAH) o.disahkan++; else if (r.status === S.BETUL) o.betul++;
    });
    return o;
  }
  /**
   * Status pengesahan setiap penyelia (GPK1 / GPK HEM / GPK Kokurikulum dll.) bagi satu minggu.
   * GB/admin melihat semua penyelia + baris "Tanpa penyelia"; penyelia hanya melihat baris sendiri.
   * status: belum_sahkan (masih ada RPH Dihantar menunggu) | selesai | tiada_hantaran (belum ada RPH dihantar oleh guru bawahan).
   */
  function statusPenyelia(store, mid, u) {
    if (!mid) return [];
    var gs = store.all('Guru').filter(function (g) { return g.aktif !== 'tidak'; });
    var rph = store.all('RPH').filter(function (r) { return r.minggu_id === mid; });
    var rev = gs.filter(isReviewer), revMap = indexBy(rev, 'emel');
    function baris(emel, nama, jawatan, bawah, tanpa) {
      var em = bawah.map(function (g) { return g.emel; });
      var mine = rph.filter(function (r) { return em.indexOf(r.guru) >= 0; }), per = {}, tertua = '';
      mine.forEach(function (r) {
        (per[r.guru] = per[r.guru] || []).push(r);
        if (r.status === S.HANTAR) { var d = str(r.dikemaskini).slice(0, 10); if (d && (!tertua || d < tertua)) tertua = d; }
      });
      var k = kiraStatus(mine);
      var menunggu = bawah.map(function (g) { return { nama: g.nama, n: (per[g.emel] || []).filter(function (r) { return r.status === S.HANTAR; }).length }; })
        .filter(function (x) { return x.n > 0; });
      var belum = bawah.filter(function (g) { return !mingguDihantar(per[g.emel] || []); }).map(function (g) { return g.nama; });
      return {
        emel: emel, nama: nama, jawatan: jawatan, tanpa_penyelia: !!tanpa, bilangan_guru: bawah.length,
        menunggu: k.menunggu, disahkan: k.disahkan, betul: k.betul, draf: k.draf, jumlah: k.jumlah, tertua: tertua,
        status: k.menunggu > 0 ? 'belum_sahkan' : (k.jumlah - k.draf > 0 ? 'selesai' : 'tiada_hantaran'),
        senarai_menunggu: menunggu.slice(0, 30), guru_belum_hantar: belum.length, guru_belum_hantar_nama: belum.slice(0, 40)
      };
    }
    var rows = [];
    rev.forEach(function (r) {
      var bawah = gs.filter(function (g) { return g.penyelia === r.emel && g.emel !== r.emel; });
      if (bawah.length) rows.push(baris(r.emel, r.nama, r.jawatan, bawah, false));
    });
    if (u.peranan === 'admin') {
      // Pentadbir peringkat atas tidak diselia: dimasukkan hanya jika ada RPH sendiri yang menunggu disahkan pentadbir lain
      var tanpa = gs.filter(function (g) {
        if (g.penyelia && revMap[g.penyelia]) return false;
        return g.peranan !== 'admin' || rph.some(function (r) { return r.guru === g.emel && r.status === S.HANTAR; });
      });
      if (tanpa.length) rows.push(baris('', 'Tanpa penyelia (disemak pentadbir)', '', tanpa, true));
    } else {
      rows = rows.filter(function (x) { return x.emel === u.emel; });
    }
    var urut = { belum_sahkan: 0, tiada_hantaran: 1, selesai: 2 };
    return rows.sort(function (a, b) { return (urut[a.status] - urut[b.status]) || (a.tanpa_penyelia - b.tanpa_penyelia) || (lc(a.nama) < lc(b.nama) ? -1 : 1); });
  }

  A['dashboard'] = function (store, ctx, u) {
    var ms = sortedMinggu(store), m = currentMinggu(ms, ctx.today);
    var gurus = store.all('Guru').filter(function (g) { return g.aktif !== 'tidak'; });
    var rphs = store.all('RPH');
    var out = { hari_ini: ctx.today, minggu: m, skop: u.peranan === 'admin' ? 'sekolah' : u.peranan === 'penyelia' ? 'selia' : 'peribadi' };
    var emels = scopeEmails(store, u);
    var mingguRph = m ? rphs.filter(function (r) { return r.minggu_id === m.id; }) : [];
    var skopRph = mingguRph.filter(function (r) { return emels.indexOf(r.guru) >= 0; });
    out.prestasi = kiraStatus(skopRph);
    // guru dikira "telah menghantar" hanya apabila seluruh RPH minggu itu dihantar (tiada draf)
    var perGuru = {}; skopRph.forEach(function (r) { (perGuru[r.guru] = perGuru[r.guru] || []).push(r); });
    out.prestasi.guru_jumlah = emels.length;
    out.prestasi.guru_hantar = Object.keys(perGuru).filter(function (e) { return mingguDihantar(perGuru[e]); }).length;
    out.prestasi.peratus = emels.length ? Math.round(out.prestasi.guru_hantar / emels.length * 100) : 0;
    out.hari = [];
    if (m) {
      var n = Math.min(7, dn(m.tamat) - dn(m.mula) + 1);
      for (var i = 0; i < n; i++) {
        var t = addDays(m.mula, i), harian = skopRph.filter(function (r) { return r.tarikh === t; });
        var k = kiraStatus(harian); k.tarikh = t; k.hari = weekday(t); out.hari.push(k);
      }
    }
    out.saya = kiraStatus(mingguRph.filter(function (r) { return r.guru === u.emel; }));
    var wd = weekday(ctx.today);
    var rphHari = rphs.filter(function (r) { return r.guru === u.emel && r.tarikh === ctx.today; });
    var jadual = sortBy(store.all('Jadual').filter(function (j) { return j.guru === u.emel && +j.hari === wd; }), function (j) { return j.masa_mula; });
    out.jadual_hari_ini = jadual.map(function (j) {
      var rp = rphHari.filter(function (r) { return r.masa_mula === j.masa_mula && nk(r.kelas) === nk(j.kelas); })[0];
      return { jenis: 'jadual', masa_mula: j.masa_mula, masa_tamat: j.masa_tamat, subjek: j.subjek, kelas: j.kelas, catatan: j.catatan,
        rph_id: rp ? rp.id : '', rph_status: rp ? rp.status : '' };
    });
    var gmap = indexBy(gurus, 'emel');
    var relief = store.all('Relief').filter(function (r) { return r.tarikh === ctx.today && r.guru_relief === u.emel; });
    relief.forEach(function (r) {
      out.jadual_hari_ini.push({ jenis: 'relief', masa_mula: r.masa_mula, masa_tamat: r.masa_tamat, subjek: r.subjek, kelas: r.kelas,
        catatan: 'Relief ganti ' + (gmap[r.guru_asal] ? gmap[r.guru_asal].nama : r.guru_asal) + (r.catatan ? ' · ' + r.catatan : ''), rph_id: '', rph_status: '' });
    });
    out.jadual_hari_ini = sortBy(out.jadual_hari_ini, function (x) { return x.masa_mula; });
    out.relief_hari_ini = relief.length;
    out.hujung_minggu = wd > 5;
    out.pengumuman = A['pengumuman.senarai'](store, ctx, u, {}).slice(0, 5);
    out.tertunggak = tertunggakMinggu(store, u);
    if (isReviewer(u)) out.menunggu_semak = rphs.filter(function (r) { return r.status === S.HANTAR && r.guru !== u.emel && emels.indexOf(r.guru) >= 0; }).length;
    if (isReviewer(u) && m) {
      out.penyelia_status = statusPenyelia(store, m.id, u).map(function (x) {
        return { emel: x.emel, nama: x.nama, jawatan: x.jawatan, tanpa_penyelia: x.tanpa_penyelia, bilangan_guru: x.bilangan_guru, menunggu: x.menunggu, disahkan: x.disahkan, betul: x.betul, jumlah: x.jumlah, tertua: x.tertua, status: x.status, guru_belum_hantar: x.guru_belum_hantar };
      });
    }
    return out;
  };

  // ---- laporan & analitik
  A['laporan'] = function (store, ctx, u, p) {
    needReviewer(u);
    var emels = scopeEmails(store, u), gurus = store.all('Guru'), gmap = indexBy(gurus, 'emel');
    var ms = sortedMinggu(store), mmap = indexBy(ms, 'id');
    var skopGuru = emels.map(function (e) { return gmap[e]; }).filter(Boolean).map(function (x) { return { emel: x.emel, nama: x.nama, penyelia: x.penyelia }; });
    // Hanya GB/admin: tapis mengikut penyelia (emel penyelia, atau '-' = guru tanpa penyelia)
    var py = lc(p.penyelia);
    if (py && u.peranan === 'admin') {
      emels = emels.filter(function (e) {
        var x = gmap[e]; if (!x) return false;
        var sah = x.penyelia && gmap[x.penyelia] && isReviewer(gmap[x.penyelia]) && gmap[x.penyelia].aktif !== 'tidak';
        return py === '-' ? !sah : x.penyelia === py && x.emel !== py;
      });
    }
    var mid = str(p.minggu_id), g = p.guru ? lc(p.guru) : '', sub = lc(p.subjek), st = str(p.status);
    var dari = isDate(str(p.dari)) ? p.dari : '', hingga = isDate(str(p.hingga)) ? p.hingga : '';
    var semua = store.all('RPH').filter(function (r) { return emels.indexOf(r.guru) >= 0; });
    var list = semua.filter(function (r) {
      return (!mid || r.minggu_id === mid) && (!g || r.guru === g) && (!sub || lc(r.subjek).indexOf(sub) >= 0) &&
        (!st || r.status === st) && (!dari || r.tarikh >= dari) && (!hingga || r.tarikh <= hingga);
    });
    var k = kiraStatus(list), gt = {}; list.forEach(function (r) { gt[r.guru] = 1; });
    var kpi = { guru_terlibat: Object.keys(gt).length, rph_dihantar: k.jumlah - k.draf, menunggu: k.menunggu, disahkan: k.disahkan, betul: k.betul, draf: k.draf, jumlah: k.jumlah };
    var siri = ms.filter(function (m) { return !mid || m.id === mid; }).map(function (m) {
      var x = kiraStatus(list.filter(function (r) { return r.minggu_id === m.id; }));
      return { minggu_id: m.id, no: m.no, mula: m.mula, draf: x.draf, menunggu: x.menunggu, disahkan: x.disahkan, betul: x.betul, jumlah: x.jumlah };
    }).filter(function (x) { return x.jumlah > 0 || mid; });
    var rujuk = mid || (currentMinggu(ms, ctx.today) || {}).id || '';
    var belum = [];
    if (rujuk) {
      gurus.filter(function (x) { return x.aktif !== 'tidak' && emels.indexOf(x.emel) >= 0; }).forEach(function (x) {
        var mine = semua.filter(function (r) { return r.guru === x.emel && r.minggu_id === rujuk; });
        if (!mingguDihantar(mine)) {
          var draf = mine.filter(function (r) { return r.status === S.DRAF; }).length;
          var pn = x.penyelia && gmap[x.penyelia] ? gmap[x.penyelia].nama : '';
          belum.push({ emel: x.emel, nama: x.nama, telefon: x.telefon, jawatan: x.jawatan, penyelia_nama: pn, bilangan_draf: draf, bilangan_jumlah: mine.length, bilangan_dihantar: mine.length - draf });
        }
      });
    }
    var gm = indexBy(gurus, 'emel');
    var senarai = sortBy(list, function (r) { return r.tarikh + r.masa_mula; }).reverse().slice(0, 500).map(function (r) { return dekor(r, gm, mmap); });
    return { kpi: kpi, siri: siri, belum_hantar: belum, minggu_rujukan: rujuk, minggu_rujukan_no: rujuk && mmap[rujuk] ? mmap[rujuk].no : '', senarai: senarai, jumlah_senarai: list.length,
      penyelia_status: statusPenyelia(store, rujuk, u), guru_skop: skopGuru };
  };

  // ------------------------------------------------------------------ pintu masuk
  function handle(store, ctx, action, payload) {
    var fn = A[action];
    if (!fn) throw err('TIADA_AKSI', 'Aksi tidak dikenali: ' + action);
    var u = ensureUser(store, ctx);
    if (u.aktif === 'tidak') throw err('DISEKAT', 'Akaun anda telah dinyahaktifkan. Sila hubungi pentadbir.');
    return fn(store, ctx, u, payload || {});
  }
  function isWrite(action) { return !BACA[action]; }

  return {
    VERSI: VERSI, SCHEMA: SCHEMA, S: S, JAWATAN: JAWATAN, HARI: HARI, TETAPAN_ASAL: TETAPAN_ASAL,
    handle: handle, isWrite: isWrite, actions: Object.keys(A),
    util: { addDays: addDays, weekday: weekday, normTime: normTime, parseHari: parseHari, tahunDariKelas: tahunDariKelas, teka_templat: teka_templat, templatDariBahasa: templatDariBahasa, tahunPadan: tahunPadan, normAgama: normAgama, kumpulanSubjek: kumpulanSubjek, promptAktiviti: promptAktiviti, bersihkanAI: bersihkanAI, dn: dn }
  };
})();
