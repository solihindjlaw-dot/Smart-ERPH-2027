/* Halaman: Jadual Waktu */
(function () {
  'use strict';
  var esc = UI.esc;
  var XLSX_URL = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';

  function groupRows(slots) {
    var keys = {}, rows = [];
    slots.forEach(function (s) { var k = s.masa_mula + '|' + s.masa_tamat; if (!keys[k]) { keys[k] = 1; rows.push(k); } });
    rows.sort();
    return rows.map(function (k) { var a = k.split('|'); return { mula: a[0], tamat: a[1] }; });
  }
  function dayCols(slots) {
    var max = 5; slots.forEach(function (s) { if (+s.hari > max) max = +s.hari; });
    var c = []; for (var i = 1; i <= max; i++) c.push(i); return c;
  }

  /** Jadual statik (untuk cetak/PDF/PNG) */
  function staticTable(slots, tajuk, sub) {
    var cols = dayCols(slots), rows = groupRows(slots);
    var th = 'border:1px solid #888;padding:6px 8px;background:#eef3f6;font-size:12px;text-align:left';
    var td = 'border:1px solid #888;padding:6px 8px;vertical-align:top;font-size:12px';
    return '<div style="font-family:Plus Jakarta Sans,Arial,sans-serif;color:#111"><div style="text-align:center;margin-bottom:10px"><div style="font-weight:800;font-size:16px">' + esc(tajuk) + '</div><div style="font-size:12px;color:#555">' + esc(sub) + '</div></div>' +
      '<table style="width:100%;border-collapse:collapse"><thead><tr><th style="' + th + '">Masa</th>' + cols.map(function (c) { return '<th style="' + th + '">' + UI.HARI[c] + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr><td style="' + td + ';white-space:nowrap">' + r.mula + '<br>' + r.tamat + '</td>' + cols.map(function (c) {
          var hit = slots.filter(function (s) { return +s.hari === c && s.masa_mula === r.mula && s.masa_tamat === r.tamat; });
          return '<td style="' + td + '">' + hit.map(function (s) { return '<b>' + esc(s.subjek) + '</b><br>' + esc([s.kelas, s.catatan].filter(Boolean).join(' · ')); }).join('<hr style="border:0;border-top:1px dashed #bbb;margin:4px 0">') + '</td>';
        }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>';
  }

  function mapImport(rows) {
    var A = {
      hari: ['hari', 'day'], masa_mula: ['masa mula', 'mula', 'start', 'dari', 'masa_mula', 'from'], masa_tamat: ['masa tamat', 'tamat', 'end', 'hingga', 'masa_tamat', 'to'],
      masa: ['masa', 'time', 'waktu'], subjek: ['subjek', 'mata pelajaran', 'matapelajaran', 'subject'], tahun: ['tahun', 'year', 'darjah'],
      kelas: ['kelas', 'class'], catatan: ['catatan', 'nota', 'note', 'lokasi']
    };
    var head = rows[0].map(function (h) { return String(h).toLowerCase().trim(); }), idx = {}, hasHead = false;
    Object.keys(A).forEach(function (k) { var i = head.findIndex(function (h) { return A[k].indexOf(h) >= 0; }); if (i >= 0) { idx[k] = i; hasHead = true; } });
    var body = rows;
    if (hasHead) body = rows.slice(1); else idx = { hari: 0, masa_mula: 1, masa_tamat: 2, subjek: 3, kelas: 4, catatan: 5 };
    return body.map(function (r) {
      var o = {};
      Object.keys(idx).forEach(function (k) { o[k] = r[idx[k]] === undefined ? '' : String(r[idx[k]]).trim(); });
      if (o.masa && !o.masa_mula) { var m = o.masa.split(/\s*(?:-|–|—|hingga|to)\s*/i); o.masa_mula = m[0]; o.masa_tamat = m[1] || ''; }
      return o;
    }).filter(function (o) { return o.hari || o.subjek || o.masa_mula; });
  }

  async function readFile(file) {
    var name = file.name.toLowerCase();
    if (/\.(xlsx|xls)$/.test(name)) {
      await UI.loadScript(XLSX_URL);
      var wb = window.XLSX.read(await file.arrayBuffer(), { type: 'array' }), ws = wb.Sheets[wb.SheetNames[0]];
      return window.XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' }).filter(function (r) { return r.some(function (c) { return String(c).trim() !== ''; }); })
        .map(function (r) { return r.map(function (c) { return String(c).trim(); }); });
    }
    return UI.parseDelimited(await file.text());
  }

  ERPH.pages.jadual = {
    render: async function (v) {
      var S = ERPH.S, me = S.user, target = me.emel, slots = [];
      var optGuru = ERPH.isReviewer() ? S.guru : [];

      async function load() {
        slots = await ERPH.api('jadual.senarai', { guru: target });
        draw();
      }
      function owner() { return target === me.emel; }

      function draw() {
        var cols = dayCols(slots), rows = groupRows(slots), gnama = ERPH.guruNama(target);
        var g = S.guru.filter(function (x) { return x.emel === target; })[0] || me;
        var grid;
        if (!slots.length) {
          grid = '<div class="empty">' + UI.icon('calendar') + (owner() ? 'Jadual waktu anda masih kosong.<br>Tambah slot sendiri atau import fail jadual daripada pentadbir.' : 'Guru ini belum mengisi jadual waktu.') + '</div>';
        } else {
          grid = '<div class="tbl-wrap tt-wrap"><div class="tt" style="--cols:' + cols.length + '" id="tt-grid"><div class="th">Masa</div>' +
            cols.map(function (c) { return '<div class="th">' + UI.HARI[c] + '</div>'; }).join('') +
            rows.map(function (r) {
              return '<div class="tm">' + r.mula + '<br>' + r.tamat + '</div>' + cols.map(function (c) {
                var hit = slots.filter(function (s) { return +s.hari === c && s.masa_mula === r.mula && s.masa_tamat === r.tamat; });
                return '<div>' + hit.map(function (s) {
                  return '<button type="button" class="slot' + (owner() ? '' : ' ro') + '" data-edit="' + esc(s.id) + '"><b>' + esc(s.subjek) + '</b><small>' + esc([s.kelas, s.catatan].filter(Boolean).join(' · ')) + '</small></button>';
                }).join('') + '</div>';
              }).join('');
            }).join('') + '</div>' +
            '<div class="daylist">' + cols.map(function (c) {
              var ds = slots.filter(function (s) { return +s.hari === c; }); if (!ds.length) return '';
              return '<h3 style="margin:12px 0 6px">' + UI.HARI[c] + '</h3>' + ds.map(function (s) {
                return '<button type="button" class="slot' + (owner() ? '' : ' ro') + '" data-edit="' + esc(s.id) + '"><b>' + esc(s.masa_mula) + ' – ' + esc(s.masa_tamat) + ' · ' + esc(s.subjek) + '</b><small>' + esc([s.kelas, s.catatan].filter(Boolean).join(' · ')) + '</small></button>';
              }).join('');
            }).join('') + '</div></div>';
        }
        v.innerHTML =
          '<div class="page-head"><div><div class="eyebrow">Modul jadual</div><h1>Jadual Waktu</h1><p>Isi slot jadual waktu yang diberikan pentadbir supaya anda sentiasa tahu apa yang diajar pada setiap hari. Tambah slot sendiri atau import fail.</p>' +
          '<p class="hint">Format import (CSV / Excel): <span class="mono">Hari, Masa Mula, Masa Tamat, Subjek, Kelas, Catatan</span> — <a href="#" data-tpl>muat turun templat</a></p></div>' +
          '<div class="actions no-print"><button class="btn" data-x="csv" type="button">' + UI.icon('download') + 'CSV</button><button class="btn" data-x="png" type="button">' + UI.icon('image') + 'PNG</button>' +
          '<button class="btn" data-x="pdf" type="button">' + UI.icon('pdf') + 'PDF</button><button class="btn" data-x="print" type="button">' + UI.icon('printer') + 'Cetak</button>' +
          (owner() ? '<button class="btn primary" data-import type="button">' + UI.icon('upload') + 'Import Fail</button>' : '') + '</div></div>' +
          '<div class="card"><div class="card-h"><div><div class="eyebrow">Jadual waktu mengajar</div><h2 style="font-size:17px;margin-top:2px">' + esc(gnama) + '</h2><div class="small muted">' + esc(g.jawatan || '') + ' · ' + slots.length + ' slot</div></div>' +
          '<div class="row no-print">' + (optGuru.length ? '<select id="sel-guru" style="width:auto;min-width:200px">' + optGuru.map(function (x) { return '<option value="' + esc(x.emel) + '"' + (x.emel === target ? ' selected' : '') + '>' + esc(x.nama) + (x.emel === me.emel ? ' (saya)' : '') + '</option>'; }).join('') + '</select>' : '') +
          (owner() ? '<button class="btn" data-clear type="button"' + (slots.length ? '' : ' hidden') + '>' + UI.icon('trash') + 'Kosongkan</button><button class="btn teal" data-add type="button">' + UI.icon('plus') + 'Tambah Slot</button>' : '') + '</div></div>' + grid + '</div>';
      }

      // ---- borang slot
      function slotForm(s) {
        s = s || { hari: '1', masa_mula: '07:30', masa_tamat: '08:30', subjek: '', kelas: '', catatan: '' };
        var body = '<datalist id="dl-kel">' + S.kelas.map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>' +
          '<form id="f-slot"><div class="fgrid c3"><div class="field"><label>Hari</label><select name="hari">' + [1, 2, 3, 4, 5, 6].map(function (i) { return '<option value="' + i + '"' + (+s.hari === i ? ' selected' : '') + '>' + UI.HARI[i] + '</option>'; }).join('') + '</select></div>' +
          '<div class="field"><label>Masa mula</label><input type="time" name="masa_mula" value="' + esc(s.masa_mula) + '" required></div>' +
          '<div class="field"><label>Masa tamat</label><input type="time" name="masa_tamat" value="' + esc(s.masa_tamat) + '" required></div>' +
          '<div class="field full" style="grid-column:1/-1"><label>Subjek</label><select name="subjek" required>' + UI.subjekOptions(s.subjek, pustakaRingkas, S.subjek) + '</select>' +
          '<input name="subjek_lain" placeholder="Taip nama subjek" hidden style="margin-top:6px"><div class="hint" id="sub-hint" style="color:var(--amber, #b45309)"></div></div>' +
          '<div class="field" style="grid-column:1/3"><label>Kelas</label><input name="kelas" list="dl-kel" value="' + esc(s.kelas) + '" placeholder="cth: 1 Alamanda"></div>' +
          '<div class="field"><label>Catatan</label><input name="catatan" value="' + esc(s.catatan) + '" maxlength="100"></div></div></form>';
        return body;
      }
      var pustakaRingkas = null; // senarai subjek Pustaka DSKP (dimuat sekali)
      function openSlot(s) {
        var m = UI.modal({
          title: s ? 'Kemas kini slot' : 'Tambah slot jadual', body: slotForm(s),
          footer: (s ? '<button class="btn danger" data-del type="button" style="margin-right:auto">' + UI.icon('trash') + 'Padam</button>' : '') + '<button class="btn" data-close type="button">Batal</button><button class="btn primary" data-save type="button">Simpan</button>'
        });
        var f0 = m.el.querySelector('#f-slot'), sub = f0.subjek, subLain = f0.subjek_lain, hint = m.el.querySelector('#sub-hint');
        function subjekUI() {
          var v = sub.value, lain = v === '__lain';
          subLain.hidden = !lain; subLain.required = lain;
          var ada = lain || !v || (pustakaRingkas || []).some(function (x) { return x.subjek === v; });
          hint.textContent = (!ada && pustakaRingkas && pustakaRingkas.length) ? 'Subjek ini tiada dalam Pustaka DSKP — standard perlu ditaip sendiri dalam RPH.' : '';
        }
        sub.addEventListener('change', function () { subjekUI(); if (sub.value === '__lain') subLain.focus(); });
        subjekUI();
        function muatSubjek(rows) { pustakaRingkas = rows || []; var cur = sub.value; sub.innerHTML = UI.subjekOptions(cur, pustakaRingkas, S.subjek); sub.value = cur; subjekUI(); }
        if (pustakaRingkas) muatSubjek(pustakaRingkas);
        else ERPH.api('pustaka.ringkas', {}, { quiet: true }).then(muatSubjek).catch(function () { pustakaRingkas = []; });
        UI.on(m.el, 'click', '[data-save]', function (e, b) {
          var f = m.el.querySelector('#f-slot'); if (!f.reportValidity()) return;
          var o = Object.fromEntries(new FormData(f)); if (s) o.id = s.id;
          if (o.subjek === '__lain') o.subjek = (o.subjek_lain || '').trim().replace(/\s+/g, ' ');
          delete o.subjek_lain;
          UI.run(b, async function () { await ERPH.api('jadual.simpan', o); m.close(); UI.toast('Slot disimpan.', 'ok'); await load(); }).catch(function () { });
        });
        UI.on(m.el, 'click', '[data-del]', async function (e, b) {
          if (!(await UI.confirm({ title: 'Padam slot', message: 'Padam slot "' + s.subjek + '" pada hari ' + UI.HARI[s.hari] + '?', ok: 'Padam', danger: true }))) return;
          UI.run(b, async function () { await ERPH.api('jadual.padam', { id: s.id }); m.close(); UI.toast('Slot dipadam.', 'ok'); await load(); }).catch(function () { });
        });
      }

      // ---- import
      function openImport() {
        var parsed = [];
        var m = UI.modal({
          title: 'Import jadual waktu', wide: true,
          body: '<div class="alert info" style="margin-bottom:12px">' + UI.icon('info') + '<div class="grow">Muat naik fail <b>CSV</b> atau <b>Excel (.xlsx)</b> dengan lajur <span class="mono">Hari, Masa Mula, Masa Tamat, Subjek, Kelas, Catatan</span>. Sistem akan terus memasukkan slot berdasarkan fail.</div></div>' +
            '<div class="field"><label>Pilih fail</label><input type="file" id="imp-file" accept=".csv,.tsv,.txt,.xlsx,.xls"></div>' +
            '<div class="field"><label>Cara import</label><div class="row"><label style="font-weight:500;margin:0"><input type="radio" name="mod" value="tambah" checked> Tambah pada jadual sedia ada</label>' +
            '<label style="font-weight:500;margin:0"><input type="radio" name="mod" value="ganti"> Gantikan keseluruhan jadual</label></div></div><div id="imp-prev"></div>',
          footer: '<button class="btn" data-close type="button">Batal</button><button class="btn primary" id="imp-go" type="button" disabled>Import</button>'
        });
        var inp = m.el.querySelector('#imp-file'), prev = m.el.querySelector('#imp-prev'), go = m.el.querySelector('#imp-go');
        inp.addEventListener('change', async function () {
          if (!inp.files[0]) return;
          prev.innerHTML = '<div class="loading"><span class="spin"></span></div>';
          try {
            var rows = await readFile(inp.files[0]);
            if (!rows.length) throw new Error('Fail kosong.');
            parsed = mapImport(rows);
            if (!parsed.length) throw new Error('Tiada baris data dikenali. Semak tajuk lajur.');
            prev.innerHTML = '<div class="small muted" style="margin-bottom:6px">' + parsed.length + ' baris dikesan. Pratonton:</div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Hari</th><th>Mula</th><th>Tamat</th><th>Subjek</th><th>Kelas</th><th>Catatan</th></tr></thead><tbody>' +
              parsed.slice(0, 8).map(function (o) { return '<tr><td>' + esc(o.hari) + '</td><td>' + esc(o.masa_mula) + '</td><td>' + esc(o.masa_tamat) + '</td><td>' + esc(o.subjek) + '</td><td>' + esc(o.kelas) + '</td><td>' + esc(o.catatan) + '</td></tr>'; }).join('') + '</tbody></table></div>' + (parsed.length > 8 ? '<div class="hint">…dan ' + (parsed.length - 8) + ' baris lagi.</div>' : '');
            go.disabled = false;
          } catch (e) { parsed = []; go.disabled = true; prev.innerHTML = '<div class="alert err">' + UI.icon('alert') + '<div class="grow">' + esc(e.message) + '</div></div>'; }
        });
        go.addEventListener('click', function () {
          var mod = m.el.querySelector('input[name=mod]:checked').value;
          if (mod === 'ganti') {
            UI.confirm({ title: 'Gantikan jadual', message: 'Semua slot sedia ada akan dipadam dan digantikan dengan ' + parsed.length + ' baris daripada fail. Teruskan?', ok: 'Gantikan', danger: true }).then(function (ok) { if (ok) doImport(mod); });
          } else doImport(mod);
        });
        function doImport(mod) {
          UI.run(go, async function () {
            var r = await ERPH.api('jadual.import', { rows: parsed, mod: mod });
            m.close();
            UI.toast(r.ditambah + ' slot dimasukkan' + (r.dilangkau ? ', ' + r.dilangkau + ' dilangkau (sudah wujud)' : '') + (r.ralat.length ? ', ' + r.ralat.length + ' baris bermasalah' : '') + '.', r.ralat.length ? '' : 'ok');
            if (r.ralat.length) UI.modal({ title: 'Baris bermasalah', body: '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Baris</th><th>Sebab</th></tr></thead><tbody>' + r.ralat.slice(0, 40).map(function (x) { return '<tr><td>' + x.baris + '</td><td>' + esc(x.sebab) + '</td></tr>'; }).join('') + '</tbody></table></div>' });
            await load();
          }).catch(function () { });
        }
      }

      // ---- eksport
      function title() { return 'Jadual Waktu — ' + ERPH.guruNama(target); }
      function html() { return staticTable(slots, title(), S.tetapan.nama_sekolah); }
      async function exportAs(kind, btn) {
        if (!slots.length) { UI.toast('Tiada slot untuk dieksport.', 'err'); return; }
        var fname = Templates.safeName(title());
        if (kind === 'csv') {
          var rows = [['Hari', 'Masa Mula', 'Masa Tamat', 'Subjek', 'Tahun', 'Kelas', 'Catatan']].concat(slots.map(function (s) { return [UI.HARI[s.hari], s.masa_mula, s.masa_tamat, s.subjek, s.tahun, s.kelas, s.catatan]; }));
          UI.download(fname + '.csv', UI.toCSV(rows), 'text/csv;charset=utf-8'); return;
        }
        if (kind === 'print') { Templates.print(html(), title()); return; }
        await UI.run(btn, async function () {
          var host = document.createElement('div');
          host.style.cssText = 'position:fixed;left:-10000px;top:0;background:#fff;padding:24px;width:1100px';
          host.innerHTML = html(); document.body.appendChild(host);
          try {
            var cv = await Templates.toCanvas(host, 2);
            if (kind === 'png') cv.toBlob(function (b) { UI.download(fname + '.png', b); }, 'image/png');
            else { var pdf = await Templates.canvasToPdf(cv, 'l'); pdf.save(fname + '.pdf'); }
          } finally { host.remove(); }
        }).catch(function () { });
      }

      UI.on(v, 'click', '[data-add]', function () { openSlot(null); });
      UI.on(v, 'click', '[data-edit]', function (e, b) {
        if (!owner()) return;
        openSlot(slots.filter(function (s) { return s.id === b.getAttribute('data-edit'); })[0]);
      });
      UI.on(v, 'click', '[data-import]', openImport);
      UI.on(v, 'click', '[data-x]', function (e, b) { exportAs(b.getAttribute('data-x'), b); });
      UI.on(v, 'click', '[data-tpl]', function (e) {
        e.preventDefault();
        UI.download('templat-jadual-waktu.csv', UI.toCSV([['Hari', 'Masa Mula', 'Masa Tamat', 'Subjek', 'Kelas', 'Catatan'], ['Isnin', '07:30', '08:30', 'Bahasa Melayu', '1 Alamanda', ''], ['Selasa', '08:30', '09:30', 'Matematik', '1 Bestari', 'Makmal']]), 'text/csv;charset=utf-8');
      });
      UI.on(v, 'click', '[data-clear]', async function (e, b) {
        if (!(await UI.confirm({ title: 'Kosongkan jadual', message: 'Padam SEMUA slot dalam jadual waktu anda?', ok: 'Kosongkan', danger: true }))) return;
        UI.run(b, async function () {
          await ERPH.api('jadual.padamSemua', {});
          UI.toast('Jadual dikosongkan.', 'ok'); await load();
        }).catch(function () { });
      });
      v.addEventListener('change', function (e) { if (e.target.id === 'sel-guru') { target = e.target.value; load(); } });

      await load();
    }
  };
})();
