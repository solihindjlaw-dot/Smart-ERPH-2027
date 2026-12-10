/* SMART eRPH — pembantu UI (tanpa kebergantungan) */
(function () {
  'use strict';
  var U = window.UI = {};

  U.$ = function (s, r) { return (r || document).querySelector(s); };
  U.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  U.esc = function (s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var esc = U.esc;
  /** Teks berbilang baris yang selamat (kekalkan baris baharu melalui CSS white-space). */
  U.nl = function (s) { return esc(s); };

  // ---------------------------------------------------------------- ikon
  var P = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    clipboard: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',
    table: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 16V9M12 16V5M17 16v-4"/>',
    user: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="10" r="3"/><path d="M6.2 18.5a7 7 0 0 1 11.6 0"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
    sparkle:'<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
    trash: '<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
    printer: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    menu: '<path d="M3 12h18M3 6h18M3 18h18"/>',
    folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
    refresh: '<path d="M21 12a9 9 0 0 1-15.5 6.2L3 16M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M3 21v-5h5"/>',
    megaphone: '<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M20 17v4H6.5A2.5 2.5 0 0 1 4 19.5"/>',
    message: '<path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.5 8.5 8.5 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8A8.5 8.5 0 0 1 12.5 3 8.4 8.4 0 0 1 21 11.5z"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    undo: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-15-6.7L3 13"/>',
    cloud: '<path d="M18 10h-1.3A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>',
    pdf: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
    wand: '<path d="m15 4 1 2.5L18.5 7.5 16 8.5 15 11l-1-2.5L11.5 7.5 14 6.5zM6 14l.8 2 2 .8-2 .8L6 19.6l-.8-2-2-.8 2-.8z"/>',
    alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>'
  };
  U.icon = function (n, cls) {
    return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[n] || '') + '</svg>';
  };
  /** Gantikan <span data-icon="x"> dengan SVG */
  U.hydrateIcons = function (root) {
    U.$$('[data-icon]', root).forEach(function (el) {
      el.outerHTML = U.icon(el.getAttribute('data-icon'));
    });
  };

  // ---------------------------------------------------------------- tarikh & masa
  var BLN = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];
  var HARI = ['', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu', 'Ahad'];
  var HARI_S = ['', 'Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab', 'Aha'];
  U.HARI = HARI; U.HARI_S = HARI_S;
  function parts(iso) { var p = String(iso || '').slice(0, 10).split('-'); return { y: +p[0], m: +p[1], d: +p[2] }; }
  U.fmtDate = function (iso) { if (!iso) return ''; var p = parts(iso); return p.d + ' ' + BLN[p.m - 1] + ' ' + p.y; };
  U.fmtShort = function (iso) { if (!iso) return ''; var p = parts(iso); return p.d + ' ' + BLN[p.m - 1]; };
  U.fmtDayName = function (iso) { return HARI[ERPH_CORE.util.weekday(iso)]; };
  U.fmtDateLong = function (iso) { return iso ? U.fmtDate(iso) + ', ' + U.fmtDayName(iso) : ''; };
  U.fmtRange = function (a, b) { return U.fmtShort(a) + ' – ' + U.fmtShort(b) + ' ' + parts(b).y; };
  U.fmtStamp = function (s) { return s ? U.fmtDate(s) + ' ' + String(s).slice(11, 16) : ''; };
  U.mins = function (t) { var m = /^(\d{2}):(\d{2})/.exec(t || ''); return m ? (+m[1]) * 60 + (+m[2]) : 0; };
  U.durasi = function (a, b) {
    var d = U.mins(b) - U.mins(a); if (d <= 0) return '';
    var h = Math.floor(d / 60), m = d % 60;
    return (h ? h + ' jam' : '') + (h && m ? ' ' : '') + (m ? m + ' min' : '');
  };
  U.minggu = function (m) { return m ? 'Minggu ' + m.no + ' · ' + U.fmtRange(m.mula, m.tamat) : ''; };

  U.initials = function (name) {
    var w = String(name || '?').replace(/[^A-Za-zÀ-ž\s]/g, ' ').trim().split(/\s+/);
    return ((w[0] || '?').charAt(0) + (w.length > 1 ? w[1].charAt(0) : '')).toUpperCase();
  };
  U.avatar = function (user, size) {
    var u = user || {}, cls = 'avatar' + (size ? ' ' + size : '');
    if (u.gambar_url) return '<span class="' + cls + '"><img alt="" data-ref="' + esc(u.gambar_url) + '"></span>';
    return '<span class="' + cls + '">' + esc(U.initials(u.nama)) + '</span>';
  };
  var ST = { 'Draf': 'st-draf', 'Dihantar': 'st-hantar', 'Disahkan': 'st-sah', 'Perlu Pembetulan': 'st-betul' };
  var ST_LABEL = { 'Dihantar': 'Menunggu Pengesahan' };
  U.statusChip = function (s, longLabel) {
    return '<span class="chip ' + (ST[s] || '') + '">' + esc(longLabel && ST_LABEL[s] ? ST_LABEL[s] : s) + '</span>';
  };
  U.jawatanPeranan = function (p) { return p === 'admin' ? 'Pentadbir' : p === 'penyelia' ? 'Penyelia' : 'Guru'; };

  /**
   * Senarai status pengesahan setiap penyelia (GPK) bagi satu minggu — dikongsi Dashboard & Laporan.
   * rows = statusPenyelia daripada API; opt.detail = papar nama guru yang RPH-nya menunggu / belum dihantar.
   */
  U.penyeliaStatus = function (rows, opt) {
    opt = opt || {};
    if (!rows || !rows.length) return '<div class="empty" style="padding:14px">Belum ada guru ditetapkan di bawah mana-mana penyelia. Tetapkan di <i>Tetapan → Guru &amp; Penyelia</i>.</div>';
    var hari = (window.ERPH && ERPH.S && ERPH.S.hariIni) || U.todayLocal();
    return '<div class="mini-list" style="max-height:none">' + rows.map(function (r) {
      var chip = r.status === 'belum_sahkan' ? '<span class="chip red">Belum sahkan · ' + r.menunggu + ' RPH</span>'
        : r.status === 'selesai' ? '<span class="chip green">Sudah sahkan</span>' : '<span class="chip st-draf">Belum ada hantaran</span>';
      var sejak = r.status === 'belum_sahkan' && r.tertua ? ' · menunggu ' + Math.max(0, ERPH_CORE.util.dn(hari) - ERPH_CORE.util.dn(r.tertua)) + ' hari' : '';
      var sub = r.bilangan_guru + ' guru · ' + r.disahkan + ' disahkan' + (r.betul ? ' · ' + r.betul + ' pembetulan' : '') + (r.guru_belum_hantar ? ' · ' + r.guru_belum_hantar + ' guru belum hantar' : '') + sejak;
      var det = '';
      if (opt.detail) {
        if (r.senarai_menunggu && r.senarai_menunggu.length) det += '<div class="small" style="margin-top:4px;color:var(--red)"><b>Menunggu disahkan:</b> ' + r.senarai_menunggu.map(function (x) { return esc(x.nama) + ' (' + x.n + ')'; }).join('; ') + '</div>';
        if (r.guru_belum_hantar_nama && r.guru_belum_hantar_nama.length) det += '<div class="small muted" style="margin-top:2px"><b>Belum hantar:</b> ' + r.guru_belum_hantar_nama.map(esc).join('; ') + '</div>';
      }
      return '<div class="mini-item" style="align-items:flex-start"><div style="min-width:0"><b>' + esc(r.nama) + '</b>' + (r.jawatan ? ' <span class="chip">' + esc(r.jawatan) + '</span>' : '') + '<small>' + esc(sub) + '</small>' + det + '</div><div style="flex:none">' + chip + '</div></div>';
    }).join('') + '</div>';
  };

  // ---------------------------------------------------------------- DOM
  /** Delegasi acara: UI.on(root,'click','[data-act]',fn) — fn(event, elemen) */
  U.on = function (root, type, sel, fn) {
    root.addEventListener(type, function (e) {
      var t = e.target.closest ? e.target.closest(sel) : null;
      if (t && root.contains(t)) fn(e, t);
    });
  };

  U.toast = function (msg, type) {
    var box = U.$('#toasts'), el = document.createElement('div');
    el.className = 'toast ' + (type || '');
    el.textContent = msg; box.appendChild(el);
    setTimeout(function () { el.style.opacity = '0'; el.style.transition = 'opacity .25s'; setTimeout(function () { el.remove(); }, 260); }, type === 'err' ? 5200 : 2800);
  };

  /** Modal: UI.modal({title, body, footer, wide, onClose}) → {el, close} */
  U.modal = function (o) {
    var root = U.$('#modal-root'), back = document.createElement('div');
    back.className = 'modal-back';
    back.innerHTML = '<div class="modal' + (o.wide ? ' wide' : '') + '" role="dialog" aria-modal="true">' +
      '<div class="modal-h"><h2>' + esc(o.title || '') + '</h2><button class="btn ghost icon" data-close type="button" aria-label="Tutup">' + U.icon('x') + '</button></div>' +
      '<div class="modal-b">' + (o.body || '') + '</div>' +
      (o.footer ? '<div class="modal-f">' + o.footer + '</div>' : '') + '</div>';
    root.appendChild(back);
    var api = { el: back, close: function () { back.remove(); document.removeEventListener('keydown', esc_); if (o.onClose) o.onClose(); } };
    function esc_(e) { if (e.key === 'Escape' && root.lastElementChild === back) api.close(); }
    document.addEventListener('keydown', esc_);
    back.addEventListener('mousedown', function (e) { if (e.target === back && !o.sticky) api.close(); });
    U.on(back, 'click', '[data-close]', function () { api.close(); });
    window.ERPH && ERPH.hydrateMedia && ERPH.hydrateMedia(back);
    var first = back.querySelector('[autofocus]'); if (first) first.focus();
    return api;
  };

  U.confirm = function (o) {
    return new Promise(function (resolve) {
      var done = false;
      var m = U.modal({
        title: o.title || 'Pengesahan',
        body: '<p>' + esc(o.message || '') + '</p>' + (o.note ? '<p class="hint" style="margin-top:8px">' + esc(o.note) + '</p>' : ''),
        footer: '<button class="btn" data-no type="button">' + esc(o.cancel || 'Batal') + '</button><button class="btn ' + (o.danger ? 'danger solid' : 'primary') + '" data-yes type="button" autofocus>' + esc(o.ok || 'Teruskan') + '</button>',
        onClose: function () { if (!done) resolve(false); }
      });
      U.on(m.el, 'click', '[data-yes]', function () { done = true; m.close(); resolve(true); });
      U.on(m.el, 'click', '[data-no]', function () { m.close(); });
    });
  };

  /** Jalankan fungsi async dengan butang "sibuk" + toast ralat. */
  U.run = async function (btn, fn) {
    if (btn) btn.classList.add('busy');
    try { return await fn(); }
    catch (e) { if (e && e.code !== 'AUTH') U.toast(e.message || 'Ralat tidak diketahui', 'err'); throw e; }
    finally { if (btn) btn.classList.remove('busy'); }
  };

  U.lightbox = function (src) {
    var d = document.createElement('div'); d.className = 'lightbox';
    d.innerHTML = '<img alt="">'; d.firstChild.src = src;
    d.onclick = function () { d.remove(); }; document.body.appendChild(d);
  };

  // ---------------------------------------------------------------- fail
  U.loadScript = (function () {
    var cache = {};
    return function (url) {
      if (cache[url]) return cache[url];
      cache[url] = new Promise(function (res, rej) {
        var s = document.createElement('script'); s.src = url; s.async = true;
        s.onload = res; s.onerror = function () { delete cache[url]; rej(new Error('Gagal memuatkan pustaka. Semak sambungan internet.')); };
        document.head.appendChild(s);
      });
      return cache[url];
    };
  })();

  U.download = function (name, data, type) {
    var blob = data instanceof Blob ? data : new Blob([data], { type: type || 'text/plain' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };

  U.toCSV = function (rows) {
    return '﻿' + rows.map(function (r) {
      return r.map(function (c) { var s = String(c === null || c === undefined ? '' : c); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',');
    }).join('\r\n');
  };
  /** Penghurai CSV/TSV ringkas (sokong tanda petik). Auto-kesan pemisah. */
  U.parseDelimited = function (text) {
    text = String(text || '').replace(/^﻿/, '');
    var first = text.split(/\r?\n/)[0] || '';
    var delim = (first.match(/\t/g) || []).length ? '\t' : (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : (first.indexOf('|') >= 0 && first.indexOf(',') < 0 ? '|' : ',');
    var rows = [], row = [], cell = '', q = false, i, c;
    for (i = 0; i < text.length; i++) {
      c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c;
      } else if (c === '"') q = true;
      else if (c === delim) { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (x) { return String(x).trim() !== ''; }); })
      .map(function (r) { return r.map(function (x) { return String(x).trim(); }); });
  };

  U.debounce = function (fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms || 250); }; };
  U.pluralBil = function (n, s) { return n + ' ' + s; };
  U.todayLocal = function () { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
  U.nowLocalIso = function () { var d = new Date(), p = function (n) { return ('0' + n).slice(-2); }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()); };
  /**
   * Pilihan <option> bagi medan Subjek: nama DSKP (Pustaka) dahulu supaya sentiasa sepadan dengan standard,
   * kemudian pilihan "Lain-lain (taip sendiri)". Jika Pustaka belum diimport, guna senarai subjek sekolah.
   * ringkas = hasil 'pustaka.ringkas' (boleh null/kosong), sekolah = senarai subjek Tetapan.
   */
  U.subjekOptions = function (selected, ringkas, sekolah) {
    function nk(s) { return String(s || '').toLowerCase().replace(/\s+/g, ' ').trim(); }
    var pus = [], pn = {};
    (ringkas || []).forEach(function (x) { if (!pn[nk(x.subjek)]) { pn[nk(x.subjek)] = 1; pus.push(x.subjek); } });
    var canon = pus.filter(function (p) { return nk(p) === nk(selected); })[0];
    if (canon) selected = canon;
    var lain = pus.length ? [] : (sekolah || []).filter(function (x) { return !pn[nk(x)]; });
    if (selected && selected !== '__lain' && !canon && lain.map(nk).indexOf(nk(selected)) < 0) lain.unshift(selected);
    var h = '<option value="">— pilih subjek —</option>';
    if (pus.length) h += '<optgroup label="Daripada DSKP">' + U.options(pus, selected) + '</optgroup>';
    if (lain.length) h += '<optgroup label="' + (pus.length ? 'Subjek semasa (tiada dalam DSKP)' : 'Subjek sekolah') + '">' + U.options(lain, selected) + '</optgroup>';
    return h + '<option value="__lain"' + (selected === '__lain' ? ' selected' : '') + '>✎ Lain-lain (taip sendiri)…</option>';
  };

  U.options = function (list, selected, blank) {
    return (blank !== undefined ? '<option value="">' + esc(blank) + '</option>' : '') + list.map(function (o) {
      var v = typeof o === 'object' ? o.v : o, l = typeof o === 'object' ? o.l : o;
      return '<option value="' + esc(v) + '"' + (String(v) === String(selected) ? ' selected' : '') + '>' + esc(l) + '</option>';
    }).join('');
  };
})();
