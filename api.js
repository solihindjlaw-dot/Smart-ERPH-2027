/* SMART eRPH — lapisan API: mod live (Apps Script + Supabase) & mod demo (localStorage) */
(function () {
  'use strict';
  var cfg = window.ERPH_CONFIG || {};
  var ERPH = window.ERPH = window.ERPH || {};
  ERPH.pages = ERPH.pages || {};
  ERPH.isDemo = cfg.MODE !== 'live';
  var C = ERPH_CORE, CU = C.util;

  // =====================================================================
  //  DEMO — pangkalan data dalam localStorage
  // =====================================================================
  var DB_KEY = 'erph_demo_db_v1', USER_KEY = 'erph_demo_user_v1';
  var DEMO_USERS = [
    { emel: 'admin@demo.erph', nama: 'CIKGU PENTADBIR (DEMO)', jawatan: 'Guru Besar', peranan: 'admin', label: 'Pentadbir (Guru Besar)' },
    { emel: 'penyelia@demo.erph', nama: 'PN. AMINAH BINTI KARIM (DEMO)', jawatan: 'GPK1', peranan: 'penyelia', label: 'Penyelia (GPK1)' },
    { emel: 'guru1@demo.erph', nama: 'NUR AISYAH BINTI AHMAD (DEMO)', jawatan: 'Guru Biasa', peranan: 'guru', label: 'Guru — Nur Aisyah' },
    { emel: 'guru2@demo.erph', nama: 'MOHD RAZAK BIN OSMAN (DEMO)', jawatan: 'Guru Agama', peranan: 'guru', label: 'Guru Agama — Mohd Razak' }
  ];
  ERPH.demoUsers = DEMO_USERS;

  var memDb = null, memUser = null;
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) { /* abaikan */ } }

  function demoToday() {
    var q = new URLSearchParams(location.search).get('hari');
    return q && /^\d{4}-\d{2}-\d{2}$/.test(q) ? q : UI.todayLocal();
  }
  function weekNo(iso) {
    var y = iso.slice(0, 4), j1 = y + '-01-01';
    return Math.max(1, Math.floor((CU.dn(iso) - CU.dn(j1) + CU.weekday(j1) - 1) / 7));
  }

  function seed() {
    var today = demoToday(), mon = CU.addDays(today, -(CU.weekday(today) - 1)), i;
    var db = {};
    Object.keys(C.SCHEMA).forEach(function (t) { db[t] = []; });
    // Minggu
    for (i = 7; i >= 0; i--) {
      var mula = CU.addDays(mon, -7 * i);
      db.Minggu.push({ id: 'w' + i, no: weekNo(mula), mula: mula, tamat: CU.addDays(mula, 4), status: i >= 2 ? 'Tutup' : 'Buka' });
    }
    var wNow = 'w0', wPrev = 'w1', tNow = mon, tPrev = CU.addDays(mon, -7), tOld = CU.addDays(mon, -14);
    var joined = tOld + 'T08:00:00';
    // Guru
    DEMO_USERS.forEach(function (d) {
      db.Guru.push({ emel: d.emel, nama: d.nama, telefon: '', jawatan: d.jawatan, peranan: d.peranan,
        penyelia: d.peranan === 'guru' ? 'penyelia@demo.erph' : '', subjek_diajar: '', kelas_diajar: '', gambar_url: '', aktif: 'ya', dicipta: joined });
    });
    db.Guru.push({ emel: 'guru3@demo.erph', nama: 'SITI HAJAR BINTI ALI (DEMO)', telefon: '012-3456789', jawatan: 'Guru Biasa', peranan: 'guru', penyelia: '',
      subjek_diajar: 'Matematik, Sains', kelas_diajar: '2 Cekal', gambar_url: '', aktif: 'ya', dicipta: joined });
    db.Guru.forEach(function (g) {
      if (g.emel === 'guru1@demo.erph') { g.subjek_diajar = 'Bahasa Melayu, Pendidikan Moral'; g.kelas_diajar = '1 Alamanda, 1 Bestari'; g.telefon = '011-2233445'; }
      if (g.emel === 'guru2@demo.erph') { g.subjek_diajar = 'Pendidikan Islam, Bahasa Arab'; g.kelas_diajar = '2 Cekal'; }
      if (g.emel === 'admin@demo.erph') { g.subjek_diajar = 'Pendidikan Moral'; g.kelas_diajar = '1 Alamanda'; }
    });
    // Murid
    // Dua murid setiap kelas beragama bukan Islam (mengikuti Pendidikan Moral); selebihnya Islam (Pendidikan Islam)
    var nama = ['Ahmad Danish', 'Aina Sofea', 'Haziq Iskandar', 'Tan Mei Ling', 'Muhammad Firdaus', 'Siti Nurin', 'Kumar a/l Raju', 'Alisha Qistina'];
    var bukanIslam = { 3: 1, 6: 1 };
    [['1 Alamanda', 'A'], ['1 Bestari', 'B'], ['2 Cekal', 'C']].forEach(function (k, ki) {
      nama.forEach(function (n, j) {
        var bi = !!bukanIslam[j];
        db.Murid.push({ id: k[1] + (100 + j), nama: bi ? n : n + ' ' + (ki === 0 ? 'bin Ali' : ki === 1 ? 'bin Hassan' : 'bin Yusof'), kelas: k[0], aktif: 'ya', agama: bi ? 'Bukan Islam' : 'Islam' });
      });
    });
    // Pustaka (petikan kecil daripada Sheet DSKP — DSKP penuh diimport daripada Google Sheet dalam mod live)
    function pus(s, t, bahasa, tajuk, sk, sp) { db.Pustaka.push({ id: 'p' + db.Pustaka.length, subjek: s, tahun: t, bahasa: bahasa, standard_kandungan: sk, standard_pembelajaran: sp, bidang: '', tema: '', kemahiran: '', tajuk: tajuk }); }
    pus('BAHASA MELAYU', '1', 'BM', '1. Keluargaku Sayang', '1.1 Mendengar dan memberikan respons', '1.1.1 Mengajuk, dan menyebut perkataan, frasa dan ayat yang mengandungi pelbagai bunyi; i) Vokal');
    pus('BAHASA MELAYU', '1', 'BM', '1. Keluargaku Sayang', '1.1 Mendengar dan memberikan respons', '1.1.1 Mengajuk, dan menyebut perkataan, frasa dan ayat yang mengandungi pelbagai bunyi; ii) Konsonan');
    pus('BAHASA MELAYU', '1', 'BM', '1. Keluargaku Sayang', '1.2 Mendengar, mengecam dan memahami maklumat', '1.2.1 Mendengar dan mengecam perkataan dan frasa yang disebut.');
    pus('PENDIDIKAN MORAL', '1', 'BM', 'Pegangan Hidup Saya', '1. Agama atau Kepercayaan Saya', '1.1 Menyatakan agama atau kepercayaan diri.');
    pus('PENDIDIKAN MORAL', '1', 'BM', 'Pegangan Hidup Saya', '1. Agama atau Kepercayaan Saya', '1.2 Menghuraikan kepentingan mempunyai agama atau kepercayaan.');
    pus('MATEMATIK', '1', 'BM', '1.0 NOMBOR BULAT HINGGA 100', '1.1 Kuantiti secara intuitif.', '1.1.1 Menyatakan kuantiti melalui perbandingan.');
    pus('MATEMATIK', '1', 'BM', '1.0 NOMBOR BULAT HINGGA 100', '1.2 Nilai Nombor.', '1.2.1 Menamakan nombor hingga 100 : (i) Membilang objek dalam kumpulan.');
    pus('ENGLISH', '1', 'BI', 'Phonics', '1.1 Recognise and reproduce target language sounds', '1.1.1 Recognise and reproduce with support a limited range of high frequency target language phonemes');
    pus('ENGLISH', '1', 'BI', 'Friends', '1.2 Understand meaning in a variety of familiar contexts', '1.2.1 Understand with support the main idea of very simple phrases and sentences');
    pus('\u06a4\u0646\u062f\u064a\u062f\u064a\u0642\u0646 \u0627\u0633\u0644\u0627\u0645', '2', 'JAWI', '\u0633\u0648\u0631\u0647 \u0627\u0644\u0641\u0627\u062a\u062d\u0629  7 - 1', '\u0645\u0645\u0628\u0627\u0686 \u0633\u0648\u0631\u0647 \u062f\u06a0\u0646 \u0628\u062a\u0648\u0644 \u062f\u0627\u0646 \u0641\u0635\u064a\u062d', '\u0645\u0645\u0628\u0627\u0686 \u0633\u0648\u0631\u0647 \u062f\u06a0\u0646 \u0628\u062a\u0648\u0644 \u062f\u0627\u0646 \u0628\u0631\u062a\u062c\u0648\u064a\u062f');
    pus('\u0627\u0644\u0644\u063a\u0629 \u0627\u0644\u0639\u0631\u0628\u064a\u0629', '2', 'BA', '\u0645\u0647\u0627\u0631\u0629 \u0627\u0644\u0627\u0633\u062a\u0645\u0627\u0639 \u0648\u0627\u0644\u0643\u0644\u0627\u0645', '1.1  \u0627\u0644\u0627\u0633\u062a\u0645\u0627\u0639 \u0625\u0644\u0649 \u0623\u0635\u0648\u0627\u062a \u0627\u0644\u062d\u0631\u0648\u0641 \u0627\u0644\u0647\u062c\u0627\u0626\u064a\u0629', '1.1.1  \u0627\u0644\u0642\u062f\u0631\u0629 \u0639\u0644\u0649 \u0645\u062d\u0627\u0643\u0627\u0629  \u0623\u0635\u0648\u0627\u062a \u0627\u0644\u062d\u0631\u0648\u0641 \u0627\u0644\u0645\u0633\u0645\u0648\u0639\u0629 \u0648\u062a\u0631\u062f\u064a\u062f\u0647\u0627 \u0648\u0646\u0637\u0642\u0647\u0627');    // Jadual
    function slot(g, hari, a, b, sub, kelas) { db.Jadual.push({ id: 'j' + db.Jadual.length, guru: g, hari: String(hari), masa_mula: a, masa_tamat: b, subjek: sub, tahun: CU.tahunDariKelas(kelas), kelas: kelas, catatan: '' }); }
    slot('admin@demo.erph', 1, '07:30', '08:30', 'Pendidikan Moral', '1 Alamanda'); slot('admin@demo.erph', 3, '09:00', '10:00', 'Pendidikan Moral', '1 Alamanda');
    slot('guru1@demo.erph', 1, '07:30', '08:30', 'Bahasa Melayu', '1 Alamanda'); slot('guru1@demo.erph', 1, '09:00', '10:00', 'Bahasa Melayu', '1 Bestari');
    slot('guru1@demo.erph', 2, '07:30', '08:30', 'Pendidikan Moral', '1 Bestari'); slot('guru1@demo.erph', 3, '08:30', '09:30', 'Bahasa Melayu', '1 Alamanda');
    slot('guru1@demo.erph', 4, '10:30', '11:30', 'Bahasa Melayu', '1 Bestari'); slot('guru1@demo.erph', 5, '07:30', '08:30', 'Bahasa Melayu', '1 Alamanda');
    slot('guru2@demo.erph', 1, '08:30', '09:30', 'Pendidikan Islam', '2 Cekal'); slot('guru2@demo.erph', 2, '09:30', '10:30', 'Bahasa Arab', '2 Cekal');
    slot('guru2@demo.erph', 4, '08:30', '09:30', 'Pendidikan Islam', '2 Cekal');
    // RPH
    function rph(g, w, tarikh, a, b, sub, kelas, status, ulasan, isi) {
      var t = CU.teka_templat(sub);
      db.RPH.push({
        id: 'r' + db.RPH.length, minggu_id: w, guru: g, tarikh: tarikh, masa_mula: a, masa_tamat: b, subjek: sub, tahun: CU.tahunDariKelas(kelas), kelas: kelas,
        tulisan: t === 'ARAB' ? 'Arab' : t === 'JAWI' ? 'Jawi' : 'Rumi', templat: t,
        tajuk: isi && isi.tj ? isi.tj : '', aktiviti_pengembangan: '',
        standard_kandungan: isi ? isi.sk : '', standard_pembelajaran: isi ? isi.sp : '', objektif: isi ? isi.ob : '', kriteria: isi ? isi.kr : '', aktiviti: isi ? isi.ak : '',
        refleksi: isi && isi.rf ? isi.rf : '', status: status, ulasan: ulasan || '', disemak_oleh: ulasan ? 'PN. AMINAH BINTI KARIM (DEMO)' : '',
        tarikh_semak: ulasan ? tarikh + 'T15:00:00' : '', pdf_url: '', dicipta: tarikh + 'T07:00:00', dikemaskini: tarikh + 'T07:00:00'
      });
    }
    var pm = {
      tj: 'Pegangan Hidup Saya',
      sk: '1. Agama atau Kepercayaan Saya', sp: '1.1 Menyatakan agama atau kepercayaan diri.\n1.2 Menghuraikan kepentingan mempunyai agama atau kepercayaan.',
      ob: 'Pada akhir pembelajaran, murid dapat:\n1. Menyatakan 3 ciri murid yang rajin.\n2. Menceritakan satu kebaikan bersikap rajin.',
      kr: 'Murid dapat menyatakan sekurang-kurangnya 3 ciri bersikap rajin.',
      ak: '1. Set induksi: Menonton video pendek tentang semut yang rajin.\n2. Murid berbincang dalam kumpulan dan menyenaraikan ciri murid rajin.\n3. Setiap kumpulan membentangkan hasil.\n4. Penutup: Nyanyian lagu "Rajin Itu Indah".'
    };
    var bm = {
      tj: '1. Keluargaku Sayang',
      sk: '1.1 Mendengar dan memberikan respons', sp: '1.1.1 Mengajuk, dan menyebut perkataan, frasa dan ayat yang mengandungi pelbagai bunyi; i) Vokal',
      ob: 'Murid dapat mengujarkan bunyi vokal dengan betul.', kr: 'Murid dapat menyebut 5 vokal dengan sebutan yang betul.',
      ak: '1. Guru menyebut vokal a, e, i, o, u.\n2. Murid mengulang sebutan secara berkumpulan dan individu.\n3. Permainan kad bunyi.', rf: 'Sebahagian murid masih keliru bunyi e dan o. Ulang pada sesi akan datang.'
    };
    rph('admin@demo.erph', wNow, tNow, '07:30', '08:30', 'Pendidikan Moral', '1 Alamanda', 'Draf', '', { sk: pm.sk, sp: pm.sp, ob: '', kr: '', ak: '' });
    rph('guru1@demo.erph', wNow, tNow, '07:30', '08:30', 'Bahasa Melayu', '1 Alamanda', 'Dihantar', '', bm);
    rph('guru1@demo.erph', wNow, CU.addDays(tNow, 1), '07:30', '08:30', 'Pendidikan Moral', '1 Bestari', 'Dihantar', '', pm);
    rph('guru1@demo.erph', wNow, CU.addDays(tNow, 2), '08:30', '09:30', 'Bahasa Melayu', '1 Alamanda', 'Draf', '', { sk: bm.sk, sp: bm.sp, ob: '', kr: '', ak: '' });
    rph('guru2@demo.erph', wNow, tNow, '08:30', '09:30', 'Pendidikan Islam', '2 Cekal', 'Dihantar', '', { sk: '[Contoh] 1.1 Al-Quran', sp: '[Contoh] 1.1.1 Membaca surah pilihan.', ob: 'Murid dapat membaca Surah Al-Fatihah dengan tajwid.', kr: 'Membaca 7 ayat dengan betul.', ak: '1. Talaqqi.\n2. Murid membaca berpasangan.\n3. Tasmik individu.' });
    rph('guru1@demo.erph', wPrev, tPrev, '07:30', '08:30', 'Bahasa Melayu', '1 Alamanda', 'Disahkan', 'RPH lengkap dan jelas. Teruskan.', bm);
    rph('guru1@demo.erph', wPrev, CU.addDays(tPrev, 1), '07:30', '08:30', 'Pendidikan Moral', '1 Bestari', 'Perlu Pembetulan', 'Sila lengkapkan Kriteria Kejayaan yang boleh diukur.', pm);
    rph('guru2@demo.erph', wPrev, tPrev, '08:30', '09:30', 'Pendidikan Islam', '2 Cekal', 'Disahkan', 'Baik.', { sk: '[Contoh] 1.1 Al-Quran', sp: '[Contoh] 1.1.1', ob: 'Membaca surah pendek.', kr: 'Bacaan betul.', ak: 'Talaqqi dan tasmik.' });
    // Minggu lama (ditutup): admin, guru1 & guru2 siap; penyelia tidak → contoh "tertunggak" (merah)
    rph('admin@demo.erph', 'w2', tOld, '07:30', '08:30', 'Pendidikan Moral', '1 Alamanda', 'Disahkan', 'Baik.', pm);
    rph('guru1@demo.erph', 'w2', tOld, '07:30', '08:30', 'Bahasa Melayu', '1 Alamanda', 'Disahkan', 'Baik.', bm);
    rph('guru2@demo.erph', 'w2', tOld, '08:30', '09:30', 'Pendidikan Islam', '2 Cekal', 'Disahkan', 'Baik.', { sk: '[Contoh] 1.1', sp: '[Contoh] 1.1.1', ob: 'Membaca surah pendek.', kr: 'Bacaan betul.', ak: 'Talaqqi dan tasmik.' });
    db.Pengumuman.push({ id: 'a1', tajuk: 'Penghantaran RPH Minggu Ini', kandungan: 'Sila hantar RPH sebelum jam 3.00 petang setiap Jumaat untuk semakan pentadbir.', sasaran: 'Semua', tarikh: today + 'T08:00:00', oleh: 'CIKGU PENTADBIR (DEMO)', aktif: 'ya' });
    db.Tetapan.push({ kunci: 'nama_sekolah', nilai: 'SK Taman Anggerik' });
    return db;
  }

  function loadDb() {
    if (memDb) return memDb;
    var s = lsGet(DB_KEY);
    if (s) { try { memDb = JSON.parse(s); return memDb; } catch (e) { /* jana semula */ } }
    memDb = seed(); saveDb(); return memDb;
  }
  function saveDb() { if (!lsSet(DB_KEY, JSON.stringify(memDb))) { /* storan penuh: kekal dalam memori */ } }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function DemoStore(db) { this.db = db; }
  DemoStore.prototype.all = function (t) { return (this.db[t] || []).map(clone); };
  DemoStore.prototype.add = function (t, o) { this.db[t].push(clone(o)); };
  DemoStore.prototype.addMany = function (t, l) { var d = this.db[t]; l.forEach(function (o) { d.push(clone(o)); }); };
  DemoStore.prototype.put = function (t, key, o) {
    var d = this.db[t], i;
    for (i = 0; i < d.length; i++) { if (d[i][key] === o[key]) { d[i] = clone(o); return; } }
    d.push(clone(o));
  };
  DemoStore.prototype.del = function (t, key, val) { this.db[t] = this.db[t].filter(function (r) { return r[key] !== val; }); };
  DemoStore.prototype.delWhere = function (t, fn) { this.db[t] = this.db[t].filter(function (r) { return !fn(r); }); };

  function demoIdentity() {
    var e = memUser || lsGet(USER_KEY);
    var u = DEMO_USERS.filter(function (d) { return d.emel === e; })[0];
    return u ? { email: u.emel, name: u.nama, avatar: '' } : null;
  }

  function demoCall(action, payload) {
    var id = demoIdentity();
    if (!id) { var e = new Error('Sila log masuk.'); e.code = 'AUTH'; throw e; }
    var db = loadDb(), store = new DemoStore(db);
    var ctx = { email: id.email, nama: id.name, gambar: id.avatar, today: demoToday(), nowIso: UI.nowLocalIso(), adminEmails: ['admin@demo.erph'] };
    var out;
    if (action === 'rph.simpanDrive') {
      C.handle(store, ctx, 'rph.pdfInfo', { id: payload.id });
      out = { url: '', nama: 'demo.pdf', folder: '', demo: true };
    } else if (action === 'sistem.segerak') {
      out = { sheet_url: '', folder_url: '', folder_guru: db.Guru.length, kiraan: C.handle(store, ctx, 'sistem.kiraan', {}), demo: true };
    } else if (action === 'pustaka.importDskp') {
      throw Object.assign(new Error('Import DSKP daripada Google Sheet tersedia dalam mod live. Dalam demo, gunakan tampal pukal.'), { code: 'DEMO' });
    } else {
      out = C.handle(store, ctx, action, payload || {});
    }
    if (C.isWrite(action)) saveDb();
    return JSON.parse(JSON.stringify(out === undefined ? null : out));
  }

  ERPH.demoSwitch = function (emel) { memUser = emel; lsSet(USER_KEY, emel); };
  ERPH.demoReset = function () { memDb = null; lsDel(DB_KEY); loadDb(); };

  // =====================================================================
  //  LIVE — Supabase Auth + Apps Script
  // =====================================================================
  var sb = null;
  function initSupabase() {
    if (sb) return Promise.resolve(sb);
    if (!cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY || !cfg.API_URL) {
      return Promise.reject(new Error('Konfigurasi belum lengkap. Isi SUPABASE_URL, SUPABASE_ANON_KEY dan API_URL dalam js/config.js.'));
    }
    return UI.loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js').then(function () {
      sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, {
        auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
      });
      return sb;
    });
  }
  function sessIdentity(s) {
    if (!s || !s.user) return null;
    var m = s.user.user_metadata || {};
    return { email: String(s.user.email || '').toLowerCase(), name: m.full_name || m.name || '', avatar: m.avatar_url || m.picture || '', uid: s.user.id };
  }

  ERPH.auth = {
    identity: null,
    init: async function () {
      if (ERPH.isDemo) { ERPH.auth.identity = demoIdentity(); return ERPH.auth.identity; }
      var c = await initSupabase(), r = await c.auth.getSession();
      ERPH.auth.identity = sessIdentity(r.data.session);
      return ERPH.auth.identity;
    },
    loginGoogle: async function () {
      var c = await initSupabase();
      var back = location.origin + location.pathname;
      var qp = { prompt: 'select_account' }; if (cfg.DOMAIN_GOOGLE) qp.hd = cfg.DOMAIN_GOOGLE;
      var r = await c.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: back, queryParams: qp } });
      if (r.error) throw r.error;
    },
    loginEmail: async function (email) {
      var c = await initSupabase();
      var r = await c.auth.signInWithOtp({ email: email, options: { emailRedirectTo: location.origin + location.pathname } });
      if (r.error) throw r.error;
    },
    demoLogin: function (emel) { ERPH.demoSwitch(emel); ERPH.auth.identity = demoIdentity(); return ERPH.auth.identity; },
    logout: async function () {
      if (ERPH.isDemo) { memUser = null; lsDel(USER_KEY); }
      else { var c = await initSupabase(); await c.auth.signOut(); }
      ERPH.auth.identity = null;
    },
    token: async function () {
      var c = await initSupabase(), r = await c.auth.getSession();
      return r.data.session ? r.data.session.access_token : '';
    },
    uid: async function () {
      if (ERPH.isDemo) return 'demo';
      var c = await initSupabase(), r = await c.auth.getSession();
      return r.data.session ? r.data.session.user.id : '';
    }
  };

  var pending = 0;
  function bar(on) {
    var el = document.getElementById('topbar-load');
    if (on && !el) { el = document.createElement('div'); el.id = 'topbar-load'; el.className = 'topbar-load'; document.body.appendChild(el); }
    if (!on && el) el.remove();
  }

  /** Panggil aksi API. Pulangkan data atau lontar Error (dengan .code). */
  ERPH.api = async function (action, payload, opt) {
    opt = opt || {};
    if (!opt.quiet) { pending++; bar(true); }
    try {
      if (ERPH.isDemo) {
        await new Promise(function (r) { setTimeout(r, 25); });
        return demoCall(action, payload);
      }
      var token = await ERPH.auth.token();
      var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, 70000), res, j;
      try {
        res = await fetch(cfg.API_URL, {
          method: 'POST', redirect: 'follow', signal: ctl.signal,
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: action, payload: payload || {}, token: token })
        });
        j = await res.json();
      } catch (e) {
        throw Object.assign(new Error(e.name === 'AbortError' ? 'Pelayan lambat bertindak. Cuba lagi.' : 'Tidak dapat menghubungi pelayan. Semak sambungan internet dan URL API.'), { code: 'RANGKAIAN' });
      } finally { clearTimeout(t); }
      if (!j.ok && j.code === 'SIBUK' && (opt._try || 0) < 3) {
        // Pelayan sibuk (ramai guru menyimpan serentak) dan aksi BELUM dijalankan: cuba semula secara automatik dengan jeda
        await new Promise(function (r) { setTimeout(r, 1500 * ((opt._try || 0) + 1) + Math.round(Math.random() * 800)); });
        return ERPH.api(action, payload, Object.assign({}, opt, { _try: (opt._try || 0) + 1 }));
      }
      if (!j.ok) {
        var err = Object.assign(new Error(j.message || 'Ralat'), { code: j.code });
        if ((j.code === 'AUTH' || j.code === 'DOMAIN') && ERPH.onAuthError) ERPH.onAuthError(err);
        throw err;
      }
      return j.data;
    } finally {
      if (!opt.quiet) { pending--; if (!pending) bar(false); }
    }
  };

  // =====================================================================
  //  MEDIA — gambar profil (awam) & evidens (peribadi) melalui Supabase Storage
  // =====================================================================
  var signed = {};
  function toBlobCompressed(file, max, q) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var s = Math.min(1, max / Math.max(img.width, img.height)), w = Math.round(img.width * s), h = Math.round(img.height * s);
        var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, h); cx.drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        cv.toBlob(function (b) { b ? resolve(b) : reject(new Error('Gagal memampatkan gambar.')); }, 'image/jpeg', q);
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('Fail bukan gambar yang sah.')); };
      img.src = url;
    });
  }
  function blobToDataUrl(b) { return new Promise(function (r) { var f = new FileReader(); f.onload = function () { r(f.result); }; f.readAsDataURL(b); }); }

  ERPH.media = {
    /** kind: 'profil' | 'evidens' → pulangkan rujukan yang disimpan dalam Sheets */
    upload: async function (kind, file) {
      if (!file) throw new Error('Tiada fail.');
      if (!/^image\//.test(file.type)) throw new Error('Sila pilih fail gambar.');
      if (ERPH.isDemo) return blobToDataUrl(await toBlobCompressed(file, kind === 'profil' ? 256 : 560, 0.6));
      var blob = await toBlobCompressed(file, kind === 'profil' ? 512 : 1280, 0.78);
      var c = await initSupabase(), uid = await ERPH.auth.uid();
      var bucket = kind === 'profil' ? cfg.BUCKET_PROFIL : cfg.BUCKET_EVIDENS;
      var path = uid + '/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + '.jpg';
      var r = await c.storage.from(bucket).upload(path, blob, { contentType: 'image/jpeg', upsert: false });
      if (r.error) throw new Error('Gagal memuat naik gambar: ' + r.error.message);
      if (kind === 'profil') return c.storage.from(bucket).getPublicUrl(path).data.publicUrl;
      return 'ev:' + path;
    },
    resolve: async function (ref) {
      if (!ref) return '';
      if (ref.indexOf('ev:') !== 0) return ref;
      var hit = signed[ref];
      if (hit && hit.exp > Date.now()) return hit.url;
      var c = await initSupabase(), r = await c.storage.from(cfg.BUCKET_EVIDENS).createSignedUrl(ref.slice(3), 3600);
      if (r.error || !r.data) return '';
      signed[ref] = { url: r.data.signedUrl, exp: Date.now() + 3300 * 1000 };
      return r.data.signedUrl;
    }
  };
  /** Isi src bagi <img data-ref="..."> (menyokong URL peribadi bertanda tangan). */
  ERPH.hydrateMedia = function (root) {
    UI.$$('img[data-ref]:not([data-ok])', root || document).forEach(function (img) {
      img.setAttribute('data-ok', '1');
      ERPH.media.resolve(img.getAttribute('data-ref')).then(function (u) { if (u) img.src = u; }).catch(function () { /* abaikan */ });
    });
  };
})();
