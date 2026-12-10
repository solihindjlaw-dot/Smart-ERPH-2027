/* SMART eRPH — shell aplikasi: log masuk, navigasi, penghala */
(function () {
  'use strict';
  var ERPH = window.ERPH, $ = UI.$, esc = UI.esc, cfg = window.ERPH_CONFIG;
  ERPH.pages = ERPH.pages || {};
  ERPH.S = null;

  var NAV = [
    { id: 'dashboard', label: 'Dashboard', icon: 'grid' },
    { id: 'jadual', label: 'Jadual Waktu', icon: 'calendar' },
    { id: 'rph', label: 'Pengisian RPH', icon: 'edit' },
    { id: 'pbd', label: 'Rekod Perkembangan Murid', icon: 'clipboard' },
    { id: 'minggu', label: 'RPH Mengikut Minggu', icon: 'table' },
    { id: 'pengesahan', label: 'Pengesahan Pentadbir', icon: 'shield', role: 'reviewer' },
    { id: 'relief', label: 'Pengurusan Guru Relief', labelGuru: 'Tugas Relief Saya', icon: 'users' },
    { id: 'laporan', label: 'Laporan', icon: 'chart', role: 'reviewer' },
    { id: 'profil', label: 'Profil Saya', icon: 'user' },
    { id: 'tetapan', label: 'Tetapan', icon: 'settings', role: 'admin' }
  ];

  ERPH.isAdmin = function () { return ERPH.S && ERPH.S.user.peranan === 'admin'; };
  ERPH.isReviewer = function () { return ERPH.S && (ERPH.S.user.peranan === 'admin' || ERPH.S.user.peranan === 'penyelia'); };
  ERPH.guruNama = function (emel) {
    var g = ERPH.S.guru.filter(function (x) { return x.emel === emel; })[0];
    return g ? g.nama : emel;
  };
  ERPH.mingguById = function (id) { return ERPH.S.minggu.filter(function (m) { return m.id === id; })[0] || null; };
  /** Pilihan <option> bagi minggu (terbaharu dahulu). */
  ERPH.weekOptions = function (sel, opt) {
    opt = opt || {};
    var l = ERPH.S.minggu.slice().reverse(), out = '';
    if (opt.semua) out += '<option value="semua"' + (sel === 'semua' ? ' selected' : '') + '>' + esc(opt.semua) + '</option>';
    return out + l.map(function (m) {
      var t = ERPH.S.tertunggak.indexOf(m.id) >= 0;
      return '<option value="' + esc(m.id) + '"' + (m.id === sel ? ' selected' : '') + '>' + esc(UI.minggu(m)) +
        (m.status === 'Tutup' ? (t ? ' — DITUTUP (belum siap)' : ' — Ditutup') : '') + '</option>';
    }).join('');
  };
  ERPH.go = function (hash) { if (location.hash === hash) route(); else location.hash = hash; };
  ERPH.reload = function () { return route(); };
  ERPH.refreshBoot = async function () { await loadBoot(); renderShell(); };

  // ----------------------------------------------------------- log masuk
  function showLogin(msg) {
    $('#app').hidden = true; $('#login').hidden = false;
    $('#login-live').hidden = ERPH.isDemo; $('#login-demo').hidden = !ERPH.isDemo;
    $('#login-msg').textContent = msg || '';
    $('#login-msg').style.color = msg ? '#a8322a' : '';
    if (ERPH.isDemo) {
      $('#demo-roles').innerHTML = ERPH.demoUsers.map(function (d) {
        return '<button class="btn" type="button" data-demo="' + esc(d.emel) + '" style="justify-content:flex-start">' + UI.avatar({ nama: d.nama }, 'sm') + '<span>' + esc(d.label) + '</span></button>';
      }).join('');
    }
  }
  function wireLogin() {
    UI.on($('#login'), 'click', '[data-demo]', function (e, b) {
      ERPH.auth.demoLogin(b.getAttribute('data-demo')); enter();
    });
    $('#btn-google').addEventListener('click', function () {
      UI.run($('#btn-google'), function () { return ERPH.auth.loginGoogle(); }).catch(function (e) { $('#login-msg').textContent = e.message; });
    });
    $('#form-otp').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var em = $('#otp-email').value.trim();
      UI.run($('#form-otp button'), async function () {
        await ERPH.auth.loginEmail(em);
        $('#login-msg').style.color = '#0b6b4a';
        $('#login-msg').textContent = 'Pautan log masuk telah dihantar ke ' + em + '. Semak emel anda.';
      }).catch(function (e) { $('#login-msg').style.color = '#a8322a'; $('#login-msg').textContent = e.message; });
    });
    ERPH.onAuthError = function (e) { showLogin(e.message); };
  }

  // ----------------------------------------------------------- bootstrap
  async function loadBoot() {
    var b = await ERPH.api('bootstrap', {});
    // ubah objek sedia ada (bukan ganti) supaya rujukan dalam halaman kekal terkini
    ERPH.S = Object.assign(ERPH.S || {}, {
      user: b.user, tetapan: b.tetapan, minggu: b.minggu, mingguSemasa: b.minggu_semasa, guru: b.guru, kelas: b.kelas,
      jawatan: b.jawatan, subjek: b.subjek, tertunggak: b.tertunggak, hariIni: b.hari_ini, versi: b.versi
    });
  }

  function schoolInitials(n) {
    var w = String(n || 'SE').replace(/^(SK|SJK\(?[A-Z]?\)?|SMK|SRK|SK\s)\s+/i, '').split(/\s+/).filter(Boolean);
    return ((w[0] || 'S').charAt(0) + (w[1] || w[0] || 'E').charAt(0)).toUpperCase();
  }

  function renderShell() {
    var S = ERPH.S, t = S.tetapan;
    $('#brand-school').textContent = t.nama_sekolah;
    $('#brand-logo').textContent = schoolInitials(t.nama_sekolah);
    $('#brand-moto').textContent = (t.moto || '').split(',').slice(-1)[0].trim() || t.moto || '';
    $('.semester small').textContent = (t.moto || '').split(',')[0] || 'Moto sekolah';
    $('#top-sub').textContent = t.nama_sekolah + (t.moto ? ' · ' + t.moto : '');
    document.title = 'SMART eRPH · ' + t.nama_sekolah;
    $('#userchip').innerHTML = UI.avatar(S.user, 'sm') + '<span class="n">' + esc(S.user.nama) + '</span>';
    var tg = S.tertunggak.length;
    $('#nav').innerHTML = NAV.filter(function (n) {
      return !n.role || (n.role === 'admin' ? ERPH.isAdmin() : ERPH.isReviewer());
    }).map(function (n) {
      var lab = n.labelGuru && !ERPH.isAdmin() ? n.labelGuru : n.label;
      return '<a href="#/' + n.id + '" data-nav="' + n.id + '">' + UI.icon(n.icon) + '<span>' + esc(lab) + '</span>' +
        (n.id === 'rph' && tg ? '<span class="badge" title="Minggu ditutup — RPH belum lengkap">' + tg + '</span>' : '') + '</a>';
    }).join('');
    UI.hydrateIcons($('.side-foot'));
    if (!$('#btn-kredit')) {
      var kb = document.createElement('button');
      kb.id = 'btn-kredit'; kb.type = 'button'; kb.className = 'kredit-btn'; kb.innerHTML = UI.icon('heart') + 'Kredit pembangun';
      $('.side-foot').appendChild(kb);
      kb.addEventListener('click', bukaKredit);
    }
    if (ERPH.isDemo) {
      $('#demo-bar').hidden = false;
      $('#demo-switch').innerHTML = ERPH.demoUsers.map(function (d) {
        return '<option value="' + esc(d.emel) + '"' + (d.emel === S.user.emel ? ' selected' : '') + '>' + esc(d.label) + '</option>';
      }).join('');
    }
    ERPH.hydrateMedia($('#userchip'));
    markNav();
  }
  // ---- kredit pembangun (butang kecil di bawah sidebar). No. telefon boleh ditetapkan di sini atau melalui ERPH_CONFIG.KREDIT_TELEFON
  var KREDIT = { nama: 'Solihin Fatin', peranan: 'Pembangun sistem', telefon: '013-5102177' };
  function bukaKredit() {
    document.body.classList.remove('nav-open');
    var tel = String((window.ERPH_CONFIG && ERPH_CONFIG.KREDIT_TELEFON) || KREDIT.telefon || '').trim();
    var d = tel.replace(/\D/g, '');
    if (d.indexOf('0') === 0) d = '60' + d.slice(1);
    var hubungi = d ? '<div class="kredit-hubungi"><p>Berminat menggunakan sistem ini di sekolah anda? Hubungi pembangun:</p>' +
      '<div class="kredit-tel">' + esc(tel) + '</div>' +
      '<div class="row" style="justify-content:center;margin-top:10px"><a class="btn primary" href="tel:+' + esc(d) + '">' + UI.icon('user') + 'Telefon</a>' +
      '<a class="btn teal" href="https://wa.me/' + esc(d) + '" target="_blank" rel="noopener noreferrer">' + UI.icon('message') + 'WhatsApp</a></div></div>' : '';
    UI.modal({
      title: 'Kredit',
      body: '<div class="kredit"><div class="logo">eR</div><div class="eyebrow">SMART eRPH</div>' +
        '<div class="small muted">Sistem Pengurusan Rancangan Pengajaran Harian</div>' +
        '<div class="kredit-lbl">Dibangunkan oleh</div><div class="kredit-nama">' + esc(KREDIT.nama) + '</div>' +
        '<div class="small muted">' + esc(KREDIT.peranan) + '</div>' + hubungi + '</div>',
      footer: '<button class="btn primary" data-close type="button">Tutup</button>'
    });
  }
  function markNav() {
    var cur = (location.hash.replace(/^#\/?/, '').split('?')[0].split('/')[0]) || 'dashboard';
    UI.$$('#nav a').forEach(function (a) { a.classList.toggle('active', a.getAttribute('data-nav') === cur); });
  }

  async function enter() {
    $('#login').hidden = true;
    try { await loadBoot(); }
    catch (e) { showLogin(e.message); return; }
    $('#app').hidden = false;
    renderShell();
    route();
  }

  // ----------------------------------------------------------- penghala
  var token = 0;
  async function route() {
    if (!ERPH.S) return;
    var h = location.hash;
    if (/^#(access_token|error|code)/.test(h)) h = '';
    var hs = h.replace(/^#\/?/, ''), qs = hs.split('?')[1] || '';
    var parts = hs.split('?')[0].split('/');
    var id = parts[0] || 'dashboard', page = ERPH.pages[id];
    var meta = NAV.filter(function (n) { return n.id === id; })[0];
    if (!page || (meta && meta.role === 'admin' && !ERPH.isAdmin()) || (meta && meta.role === 'reviewer' && !ERPH.isReviewer())) { id = 'dashboard'; page = ERPH.pages.dashboard; }
    markNav();
    document.body.classList.remove('nav-open');
    var view = $('#view'), host = document.createElement('div'), my = ++token;
    host.innerHTML = '<div class="loading"><span class="spin"></span></div>';
    view.replaceChildren(host);
    var inner = document.createElement('div');
    try {
      await page.render(inner, { args: parts.slice(1), params: new URLSearchParams(qs) });
      if (my !== token) return;
      host.replaceChildren(inner);
      ERPH.hydrateMedia(host);
      window.scrollTo(0, 0);
    } catch (e) {
      if (my !== token || e.code === 'AUTH') return;
      host.innerHTML = '<div class="alert err">' + UI.icon('alert') + '<div class="grow"><b>Tidak dapat memuatkan halaman</b>' + esc(e.message || e) + '</div><button class="btn sm" data-retry type="button">Cuba lagi</button></div>';
      var rb = host.querySelector('[data-retry]'); if (rb) rb.onclick = route;
      if (window.console) console.error(e);
    }
  }

  // ----------------------------------------------------------- permulaan
  async function start() {
    UI.hydrateIcons(document);
    wireLogin();
    window.addEventListener('hashchange', route);
    $('#btn-menu').addEventListener('click', function () { document.body.classList.toggle('nav-open'); });
    $('#scrim').addEventListener('click', function () { document.body.classList.remove('nav-open'); });
    $('#btn-logout').addEventListener('click', async function () {
      await ERPH.auth.logout(); ERPH.S = null; location.hash = ''; showLogin();
      ERPH.S = null;
    });
    $('#demo-switch').addEventListener('change', function (e) { ERPH.auth.demoLogin(e.target.value); location.hash = '#/dashboard'; enter(); });
    $('#demo-reset').addEventListener('click', async function () {
      if (await UI.confirm({ title: 'Set semula demo', message: 'Padam semua perubahan demo dan kembali kepada data contoh?', ok: 'Set semula', danger: true })) {
        ERPH.demoReset(); location.hash = '#/dashboard'; enter(); UI.toast('Data demo disetkan semula.', 'ok');
      }
    });
    var id = null;
    try { id = await ERPH.auth.init(); }
    catch (e) { showLogin(e.message); return; }
    if (id) enter(); else showLogin();
  }
  start();
})();
