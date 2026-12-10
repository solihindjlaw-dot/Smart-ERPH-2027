/* Halaman: Tetapan (admin sahaja) */
(function () {
  'use strict';
  var esc = UI.esc, CU = ERPH_CORE.util;

  ERPH.pages.tetapan = {
    render: async function (v) {
      var S = ERPH.S;
      v.innerHTML = '<div class="page-head"><div><div class="eyebrow">Pentadbiran</div><h1>Tetapan</h1><p>Urus minggu persekolahan, guru &amp; penyelia, pengumuman, murid dan pustaka standard DSKP.</p></div></div>' +
        '<div class="set-grid">' +
        '<section class="card" id="c-minggu"></section><section class="card" id="c-guru"></section>' +
        '<section class="card" id="c-umum"></section><section class="card" id="c-murid"></section>' +
        '<section class="card" id="c-pustaka"></section><section class="card" id="c-integrasi"></section>' +
        '<section class="card" id="c-sekolah"></section></div>';
      var $ = function (id) { return v.querySelector(id); };
      function fail() { /* ralat sudah dipaparkan oleh UI.run */ }

      // =============================================================== MINGGU
      (function () {
        var el = $('#c-minggu'), list = S.minggu.slice().reverse(), edit = null;
        async function load() { await ERPH.refreshBoot(); list = S.minggu.slice().reverse(); draw(); }
        function nextDefaults() {
          var last = S.minggu[S.minggu.length - 1];
          if (!last) return { no: '1', mula: '', tamat: '' };
          var mula = CU.addDays(last.tamat, CU.weekday(last.tamat) === 5 ? 3 : 1);
          return { no: String(+last.no + 1), mula: mula, tamat: CU.addDays(mula, 4) };
        }
        function draw() {
          var d = edit || nextDefaults();
          el.innerHTML = '<div class="card-h"><h2>Minggu Persekolahan</h2><span class="chip">' + list.length + ' minggu</span></div>' +
            '<form id="f-mg"><div class="fgrid c3"><div class="field"><label>Minggu</label><input name="no" value="' + esc(d.no) + '" inputmode="numeric" required></div>' +
            '<div class="field"><label>Mula</label><input type="date" name="mula" value="' + esc(d.mula) + '" required></div><div class="field"><label>Tamat</label><input type="date" name="tamat" value="' + esc(d.tamat) + '" required></div></div>' +
            '<div class="row" style="justify-content:flex-end">' + (edit ? '<button class="btn" type="button" data-cancel>Batal</button>' : '') + '<button class="btn primary" type="submit">' + (edit ? 'Simpan' : 'Tambah') + '</button></div></form><hr class="sep">' +
            '<div class="mini-list">' + (list.length ? list.map(function (m) {
              return '<div class="mini-item hov" data-id="' + esc(m.id) + '"><div data-edit><b>Minggu ' + esc(m.no) + '</b><small>' + esc(UI.fmtRange(m.mula, m.tamat)) + '</small></div><div class="row" style="gap:6px;flex-wrap:nowrap">' +
                '<button class="chip ' + (m.status === 'Buka' ? 'green' : 'red') + '" data-toggle type="button" title="Klik untuk ' + (m.status === 'Buka' ? 'tutup' : 'buka') + ' minggu" style="cursor:pointer">' + (m.status === 'Buka' ? 'Buka' : 'Tutup') + '</button>' +
                '<button class="btn sm ghost icon" data-del type="button" aria-label="Padam">' + UI.icon('trash') + '</button></div></div>';
            }).join('') : '<div class="empty" style="padding:16px">Belum ada minggu. Tambah minggu persekolahan pertama.</div>') + '</div>' +
            '<div class="hint">Minggu <b>Tutup</b>: guru yang belum melengkapkan RPH akan ditandakan merah dan hanya mereka boleh terus mengisi; guru lain yang sudah menghantar hanya boleh melihat.</div>';
        }
        el.addEventListener('submit', function (e) {
          e.preventDefault();
          var o = Object.fromEntries(new FormData(e.target)); if (edit) o.id = edit.id;
          UI.run(e.target.querySelector('button[type=submit]'), async function () { await ERPH.api('minggu.simpan', o); UI.toast('Minggu disimpan.', 'ok'); edit = null; await load(); }).catch(fail);
        });
        UI.on(el, 'click', '[data-cancel]', function () { edit = null; draw(); });
        UI.on(el, 'click', '[data-edit]', function (e, b) { var id = b.closest('[data-id]').dataset.id; edit = list.filter(function (m) { return m.id === id; })[0]; draw(); });
        UI.on(el, 'click', '[data-toggle]', function (e, b) {
          var m = list.filter(function (x) { return x.id === b.closest('[data-id]').dataset.id; })[0], st = m.status === 'Buka' ? 'Tutup' : 'Buka';
          UI.run(b, async function () { await ERPH.api('minggu.status', { id: m.id, status: st }); UI.toast('Minggu ' + m.no + ' ' + (st === 'Tutup' ? 'ditutup.' : 'dibuka semula.'), 'ok'); await load(); }).catch(fail);
        });
        UI.on(el, 'click', '[data-del]', async function (e, b) {
          var m = list.filter(function (x) { return x.id === b.closest('[data-id]').dataset.id; })[0];
          if (!(await UI.confirm({ title: 'Padam minggu', message: 'Padam Minggu ' + m.no + ' (' + UI.fmtRange(m.mula, m.tamat) + ')?', ok: 'Padam', danger: true }))) return;
          UI.run(b, async function () { await ERPH.api('minggu.padam', { id: m.id }); UI.toast('Minggu dipadam.', 'ok'); await load(); }).catch(fail);
        });
        draw();
      })();

      // =============================================================== GURU & PENYELIA
      (function () {
        var el = $('#c-guru'), list = [];
        async function load() { list = await ERPH.api('guru.senarai', {}); draw(); }
        var aktif = function (g) { return g.aktif !== 'tidak'; };
        /** Guru yang sah di bawah seorang penyelia (aktif, bukan penyelia itu sendiri). */
        function bawah(emel) { return list.filter(function (g) { return aktif(g) && g.penyelia === emel && g.emel !== emel; }); }
        function tanpaPenyelia(pent) {
          var ok = {}; pent.forEach(function (p) { ok[p.emel] = 1; });
          return list.filter(function (g) { return aktif(g) && !ok[g.penyelia]; });
        }
        function seliaanHtml(pent) {
          var tp = tanpaPenyelia(pent);
          return '<hr class="sep"><div class="card-h" style="margin-bottom:4px"><h2 style="font-size:13.5px">Seliaan Penyelia</h2></div>' +
            '<p class="hint" style="margin:0 0 8px">Setiap penyelia (GPK1, GPK HEM, GPK Kokurikulum dll.) hanya melihat dan mengesahkan RPH guru di bawah seliaannya. GB/admin melihat semua guru. Tekan <b>Tetapkan guru</b> untuk memilih ramai guru sekali gus.</p>' +
            '<div class="mini-list" style="max-height:none">' + pent.map(function (p) {
              var n = bawah(p.emel).length;
              return '<div class="mini-item"><div><b>' + esc(p.nama) + '</b><small>' + esc(p.jawatan || '') + ' · ' + UI.jawatanPeranan(p.peranan) + ' · ' + n + ' guru di bawah</small></div>' +
                '<button class="btn sm" data-seliaan="' + esc(p.emel) + '" type="button">Tetapkan guru</button></div>';
            }).join('') +
            '<div class="mini-item"><div><b>Tanpa penyelia</b><small>' + tp.length + ' guru — disemak oleh GB/admin sahaja</small></div></div></div>';
        }
        function dialogSeliaan(p) {
          var sel = {}; bawah(p.emel).forEach(function (g) { sel[g.emel] = 1; });
          var senarai = list.filter(function (g) { return aktif(g) && g.emel !== p.emel && g.peranan !== 'admin'; });
          var nama = function (e) { var x = list.filter(function (g) { return g.emel === e; })[0]; return x ? x.nama : ''; };
          var m = UI.modal({
            title: 'Guru di bawah ' + p.nama, wide: false,
            body: '<p class="hint" style="margin-top:0">Tandakan guru yang dipertanggungjawabkan kepada penyelia ini. Guru yang sedang diselia penyelia lain akan dipindahkan.</p>' +
              '<div class="row" style="gap:8px;margin-bottom:8px"><input id="sl-q" placeholder="Cari nama guru" style="flex:1"><button class="btn sm" id="sl-semua" type="button">Pilih semua</button><button class="btn sm" id="sl-kosong" type="button">Kosongkan</button></div>' +
              '<div class="mini-list" id="sl-list" style="max-height:340px">' + senarai.map(function (g) {
                var lain = g.penyelia && g.penyelia !== p.emel && nama(g.penyelia) ? ' · kini: ' + esc(nama(g.penyelia)) : '';
                return '<label class="mini-item" data-n="' + esc(g.nama.toLowerCase()) + '" style="cursor:pointer"><span style="display:flex;gap:10px;align-items:center;min-width:0"><input type="checkbox" value="' + esc(g.emel) + '"' + (sel[g.emel] ? ' checked' : '') + '><span style="min-width:0"><b>' + esc(g.nama) + '</b><small>' + esc(g.jawatan || '') + lain + '</small></span></span></label>';
              }).join('') + '</div><div class="small muted" id="sl-kira" style="margin-top:8px"></div>',
            footer: '<button class="btn" data-close type="button">Batal</button><button class="btn primary" id="sl-simpan" type="button">Simpan</button>'
          });
          var kira = function () { m.el.querySelector('#sl-kira').textContent = m.el.querySelectorAll('#sl-list input:checked').length + ' guru dipilih'; };
          kira();
          m.el.addEventListener('change', kira);
          m.el.querySelector('#sl-q').addEventListener('input', function (e) {
            var q = e.target.value.toLowerCase().trim();
            m.el.querySelectorAll('#sl-list label').forEach(function (l) { l.style.display = !q || l.dataset.n.indexOf(q) >= 0 ? '' : 'none'; });
          });
          m.el.querySelector('#sl-semua').addEventListener('click', function () { m.el.querySelectorAll('#sl-list label:not([style*="none"]) input').forEach(function (c) { c.checked = true; }); kira(); });
          m.el.querySelector('#sl-kosong').addEventListener('click', function () { m.el.querySelectorAll('#sl-list input').forEach(function (c) { c.checked = false; }); kira(); });
          m.el.querySelector('#sl-simpan').addEventListener('click', function (e) {
            var emels = Array.prototype.map.call(m.el.querySelectorAll('#sl-list input:checked'), function (c) { return c.value; });
            UI.run(e.currentTarget, async function () {
              var r = await ERPH.api('guru.tetapSeliaan', { penyelia: p.emel, emels: emels });
              m.close(); await ERPH.refreshBoot(); await load();
              UI.toast(r.bilangan + ' guru kini di bawah ' + p.nama + (r.dilangkau.length ? ' (dilangkau: ' + r.dilangkau.join(', ') + ')' : '') + '.', 'ok');
            }).catch(fail);
          });
        }
        el.addEventListener('click', function (e) {
          var b = e.target.closest('[data-seliaan]'); if (!b) return;
          var p = list.filter(function (g) { return g.emel === b.dataset.seliaan; })[0]; if (p) dialogSeliaan(p);
        });
        function draw() {
          var pent = list.filter(function (g) { return (g.peranan === 'admin' || g.peranan === 'penyelia') && g.aktif !== 'tidak'; });
          el.innerHTML = '<div class="card-h"><h2>Guru &amp; Penyelia</h2><span class="chip">' + list.length + ' guru</span></div>' +
            '<p class="hint" style="margin:-4px 0 10px">Tetapkan peranan dan penyelia (pentadbir yang menyemak &amp; mengesahkan RPH guru di bawah seliaan).</p>' +
            '<div class="mini-list" style="max-height:330px">' + list.map(function (g) {
              return '<div class="guru-row" data-e="' + esc(g.emel) + '" style="' + (g.aktif === 'tidak' ? 'opacity:.55' : '') + '"><div style="min-width:0"><b style="color:var(--navy);font-size:12.5px">' + esc(g.nama) + '</b><div class="small muted" style="overflow:hidden;text-overflow:ellipsis">' + esc(g.emel) + (g.aktif === 'tidak' ? ' · tidak aktif' : '') + '</div></div>' +
                '<select data-f="peranan">' + UI.options([{ v: 'guru', l: 'Guru' }, { v: 'penyelia', l: 'Penyelia' }, { v: 'admin', l: 'Admin' }], g.peranan) + '</select>' +
                '<select data-f="penyelia"' + (g.peranan !== 'guru' && g.peranan !== 'penyelia' ? ' disabled' : '') + '>' + UI.options(pent.filter(function (p) { return p.emel !== g.emel; }).map(function (p) { return { v: p.emel, l: p.nama }; }), g.penyelia, '— tiada penyelia —') + '</select></div>';
            }).join('') + '</div>' +
            seliaanHtml(pent) +
            '<hr class="sep"><form id="f-gtambah" class="row" style="flex-wrap:nowrap"><input name="emel" type="email" placeholder="emel guru (pra-daftar)" required><input name="nama" placeholder="Nama (pilihan)"><button class="btn" type="submit">' + UI.icon('plus') + 'Tambah</button></form>' +
            '<div class="hint">Guru lain akan didaftar secara automatik apabila mereka log masuk buat kali pertama.</div>';
        }
        el.addEventListener('change', function (e) {
          var s = e.target.closest('[data-f]'); if (!s) return;
          var row = e.target.closest('[data-e]'), o = { emel: row.dataset.e }; o[s.dataset.f] = s.value;
          UI.run(null, async function () { await ERPH.api('guru.kemaskini', o); UI.toast('Dikemas kini.', 'ok'); await ERPH.refreshBoot(); await load(); }).catch(function () { load(); });
        });
        el.addEventListener('submit', function (e) {
          e.preventDefault();
          UI.run(e.target.querySelector('button'), async function () { await ERPH.api('guru.tambah', Object.fromEntries(new FormData(e.target))); UI.toast('Guru didaftarkan.', 'ok'); await ERPH.refreshBoot(); await load(); }).catch(fail);
        });
        load().catch(fail);
      })();

      // =============================================================== PENGUMUMAN
      (function () {
        var el = $('#c-umum'), list = [];
        async function load() { list = await ERPH.api('pengumuman.senarai', { semua: true }); draw(); }
        function draw() {
          el.innerHTML = '<div class="card-h"><h2>Pengumuman</h2></div><form id="f-ann"><div class="field"><label>Tajuk</label><input name="tajuk" placeholder="cth: Penghantaran RPH Minggu 46" required maxlength="150"></div>' +
            '<div class="field"><label>Kandungan</label><textarea name="kandungan" rows="3"></textarea></div><div class="row"><div class="field grow" style="margin:0"><label>Sasaran</label><select name="sasaran">' + UI.options(['Semua', 'Guru', 'Pentadbir'], 'Semua') + '</select></div>' +
            '<button class="btn primary" type="submit" style="align-self:flex-end">' + UI.icon('megaphone') + 'Siarkan</button></div></form><hr class="sep">' +
            (list.length ? '<div class="mini-list">' + list.map(function (a) {
              return '<div class="mini-item"><div><b>' + esc(a.tajuk) + '</b><small>' + esc(a.sasaran) + ' · ' + esc(UI.fmtStamp(a.tarikh)) + '</small></div><button class="btn sm ghost icon" data-del="' + esc(a.id) + '" type="button" aria-label="Padam">' + UI.icon('trash') + '</button></div>';
            }).join('') + '</div>' : '<div class="empty" style="padding:12px">Tiada pengumuman.</div>');
        }
        el.addEventListener('submit', function (e) {
          e.preventDefault();
          UI.run(e.target.querySelector('button'), async function () { await ERPH.api('pengumuman.simpan', Object.fromEntries(new FormData(e.target))); UI.toast('Pengumuman disiarkan.', 'ok'); await load(); }).catch(fail);
        });
        UI.on(el, 'click', '[data-del]', function (e, b) { UI.run(b, async function () { await ERPH.api('pengumuman.padam', { id: b.dataset.del }); await load(); }).catch(fail); });
        load().catch(fail);
      })();

      // =============================================================== MURID
      (function () {
        var el = $('#c-murid'), data = { murid: [], kelas: [], jumlah: 0 }, kelas = '', q = '', AGAMA = ['Islam', 'Bukan Islam'];
        async function load() { data = await ERPH.api('murid.senarai', { kelas: kelas, q: q }); draw(); }
        function draw() {
          el.innerHTML = '<div class="card-h"><h2>Pengurusan Murid</h2><span class="chip">' + data.jumlah + ' murid</span></div>' +
            '<div class="hint" style="margin:-4px 0 10px">Tetapkan <b>Agama</b> supaya senarai PBD guru Pendidikan Islam hanya memaparkan murid Islam dan guru Pendidikan Moral hanya murid Bukan Islam. Murid yang belum ditetapkan dipaparkan dalam kedua-duanya.</div>' +
            '<form id="f-m1"><div class="row" style="flex-wrap:nowrap"><div class="field grow" style="margin:0"><label>Nama murid</label><input name="nama" required maxlength="150"></div><div class="field" style="margin:0;width:130px"><label>Kelas</label><input name="kelas" list="dl-k" placeholder="1 Bestari" required></div>' +
            '<div class="field" style="margin:0;width:130px"><label>Agama</label><select name="agama">' + UI.options(AGAMA, '', '— belum —') + '</select></div>' +
            '<datalist id="dl-k">' + data.kelas.map(function (k) { return '<option value="' + esc(k) + '">'; }).join('') + '</datalist><button class="btn primary" type="submit" style="align-self:flex-end">' + UI.icon('plus') + 'Tambah</button></div></form><hr class="sep">' +
            '<div class="field"><label>Import pukal (tampal daripada Excel/Google Sheet)</label><textarea id="m-bulk" rows="4" placeholder="ID, Nama, Kelas, Agama&#10;A101, Nur Aisyah binti Ali, 1 Bestari, Islam&#10;A102, Tan Wei Ming, 1 Bestari, Bukan Islam"></textarea><div class="hint">Satu murid setiap baris. Format <b>ID, Nama, Kelas, Agama</b> (pemisah koma/tab). Agama: <b>Islam</b> atau <b>Bukan Islam</b> (pilihan; jika dikosongkan, agama sedia ada kekal). Jika ID sudah wujud, rekod dikemas kini.</div></div>' +
            '<div class="row" style="margin-bottom:10px"><button class="btn" id="m-imp" type="button">' + UI.icon('upload') + 'Import Pukal</button><label class="btn" style="margin:0;cursor:pointer">' + UI.icon('upload') + 'Daripada fail CSV<input type="file" id="m-file" accept=".csv,.txt,.tsv" hidden></label></div>' +
            '<div class="row" style="margin-bottom:8px;flex-wrap:nowrap"><select id="m-kelas"><option value="">Semua kelas</option>' + data.kelas.map(function (k) { return '<option value="' + esc(k) + '"' + (k === kelas ? ' selected' : '') + '>' + esc(k) + '</option>'; }).join('') + '</select><input id="m-q" placeholder="Cari nama/ID" value="' + esc(q) + '">' +
            (kelas ? '<select id="m-agama-semua" style="width:auto"><option value="">Tetapkan agama semua murid kelas…</option><option value="Islam">Semua → Islam</option><option value="Bukan Islam">Semua → Bukan Islam</option></select><button class="btn sm danger" id="m-delk" type="button">Padam kelas</button>' : '') + '</div>' +
            '<div class="small muted" style="margin-bottom:6px">Islam: <b>' + data.murid.filter(function (m) { return m.agama === 'Islam'; }).length + '</b> · Bukan Islam: <b>' + data.murid.filter(function (m) { return m.agama === 'Bukan Islam'; }).length + '</b> · Belum ditetapkan: <b>' + data.murid.filter(function (m) { return !m.agama; }).length + '</b> (dalam senarai di bawah)</div>' +
            '<div class="mini-list">' + (data.murid.length ? data.murid.map(function (m) {
              return '<div class="mini-item"><div><b>' + esc(m.nama) + '</b><small>' + esc(m.kelas) + ' · ' + esc(m.id) + '</small></div><div class="row" style="flex-wrap:nowrap;gap:6px"><select data-agama="' + esc(m.id) + '" style="width:auto;min-width:110px" aria-label="Agama">' + UI.options(AGAMA, m.agama || '', '— belum —') + '</select><button class="btn sm ghost icon" data-del="' + esc(m.id) + '" type="button" aria-label="Padam">' + UI.icon('trash') + '</button></div></div>';
            }).join('') + (data.jumlah > data.murid.length ? '<div class="hint" style="padding:8px 12px">Dipaparkan ' + data.murid.length + ' pertama — gunakan penapis kelas/carian.</div>' : '') : '<div class="empty" style="padding:14px">Belum ada murid. Tambah satu-satu atau import pukal.</div>') + '</div>';
        }
        function parseBulk(text) {
          var rows = UI.parseDelimited(text);
          if (rows.length && /^(id|nama|name)$/i.test(rows[0][0])) rows.shift();
          return rows.map(function (r) {
            var o = r.length >= 3 ? { id: r[0], nama: r[1], kelas: r[2] } : { id: '', nama: r[0], kelas: r[1] || '' };
            if (r.length >= 4 && String(r[3]).trim()) o.agama = r[3]; // tiada lajur agama -> agama sedia ada kekal
            return o;
          });
        }
        async function doImport(text, btn) {
          var rows = parseBulk(text); if (!rows.length) { UI.toast('Tiada data untuk diimport.', 'err'); return; }
          UI.run(btn, async function () {
            var r = await ERPH.api('murid.import', { rows: rows });
            UI.toast(r.ditambah + ' murid ditambah, ' + r.dikemaskini + ' dikemas kini' + (r.ralat.length ? ', ' + r.ralat.length + ' baris bermasalah' : '') + '.', r.ralat.length ? '' : 'ok');
            if (r.ralat.length) UI.modal({ title: 'Baris bermasalah', body: '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Baris</th><th>Sebab</th></tr></thead><tbody>' + r.ralat.slice(0, 40).map(function (x) { return '<tr><td>' + x.baris + '</td><td>' + esc(x.sebab) + '</td></tr>'; }).join('') + '</tbody></table></div>' });
            await load(); await ERPH.refreshBoot();
          }).catch(fail);
        }
        el.addEventListener('submit', function (e) {
          e.preventDefault(); var o = Object.fromEntries(new FormData(e.target));
          UI.run(e.target.querySelector('button'), async function () { await ERPH.api('murid.import', { rows: [{ id: '', nama: o.nama, kelas: o.kelas, agama: o.agama || '' }] }); UI.toast('Murid ditambah.', 'ok'); await load(); await ERPH.refreshBoot(); }).catch(fail);
        });
        UI.on(el, 'click', '#m-imp', function (e, b) { doImport(el.querySelector('#m-bulk').value, b); });
        el.addEventListener('change', async function (e) {
          if (e.target.id === 'm-file' && e.target.files[0]) { doImport(await e.target.files[0].text(), el.querySelector('#m-imp')); e.target.value = ''; }
          if (e.target.id === 'm-kelas') { kelas = e.target.value; load(); }
          if (e.target.dataset && e.target.dataset.agama) { // tukar agama seorang murid
            var m = data.murid.filter(function (x) { return x.id === e.target.dataset.agama; })[0]; if (!m) return;
            var val = e.target.value;
            ERPH.api('murid.import', { rows: [{ id: m.id, nama: m.nama, kelas: m.kelas, agama: val }] }).then(function () { m.agama = val; UI.toast('Agama dikemas kini.', 'ok'); draw(); }).catch(fail);
          }
          if (e.target.id === 'm-agama-semua' && e.target.value) { // tetapkan agama semua murid dalam kelas ditapis
            var val2 = e.target.value, n = data.murid.length; e.target.value = '';
            UI.confirm({ title: 'Tetapkan agama', message: 'Tetapkan ' + n + ' murid kelas "' + kelas + '" sebagai ' + val2 + '? Anda boleh mengubah murid tertentu selepas ini.', ok: 'Tetapkan' }).then(function (ya) {
              if (!ya) return;
              return ERPH.api('murid.import', { rows: data.murid.map(function (x) { return { id: x.id, nama: x.nama, kelas: x.kelas, agama: val2 }; }) }).then(function () { UI.toast('Agama ' + n + ' murid dikemas kini.', 'ok'); return load(); });
            }).catch(fail);
          }
        });
        el.addEventListener('input', UI.debounce(function (e) { if (e.target.id === 'm-q') { q = e.target.value; load().then(function () { var i = el.querySelector('#m-q'); i.focus(); i.setSelectionRange(q.length, q.length); }); } }, 350));
        UI.on(el, 'click', '[data-del]', function (e, b) { UI.run(b, async function () { await ERPH.api('murid.padam', { id: b.dataset.del }); await load(); await ERPH.refreshBoot(); }).catch(fail); });
        UI.on(el, 'click', '#m-delk', async function (e, b) {
          if (!(await UI.confirm({ title: 'Padam kelas', message: 'Padam SEMUA murid dalam kelas "' + kelas + '"? Rekod PBD sedia ada tidak dipadam tetapi tidak lagi dipaparkan.', ok: 'Padam kelas', danger: true }))) return;
          UI.run(b, async function () { var r = await ERPH.api('murid.padam', { kelas: kelas }); UI.toast(r.dipadam + ' murid dipadam.', 'ok'); kelas = ''; await load(); await ERPH.refreshBoot(); }).catch(fail);
        });
        load().catch(fail);
      })();

      // =============================================================== PUSTAKA STANDARD
      (function () {
        var el = $('#c-pustaka'), ring = [], rows = [], fs = { subjek: '', tahun: '' };
        async function load() {
          ring = await ERPH.api('pustaka.ringkas', {});
          var subs = Array.from(new Set(ring.map(function (x) { return x.subjek; })));
          if (!fs.subjek || subs.indexOf(fs.subjek) < 0) fs.subjek = subs[0] || '';
          rows = fs.subjek ? await ERPH.api('pustaka.cari', { subjek: fs.subjek, tahun: fs.tahun }, { quiet: true }) : [];
          draw(subs);
        }
        function draw(subs) {
          var total = ring.reduce(function (a, x) { return a + x.bilangan; }, 0);
          el.innerHTML = '<div class="card-h"><h2>Pustaka Standard (DSKP)</h2><span class="chip">' + total + ' standard · ' + subs.length + ' subjek</span></div>' +
            (ERPH.isDemo ? '' : '<div class="hint" style="margin:-4px 0 10px">Import DSKP penuh daripada Google Sheet: gunakan kad <b>Integrasi</b> di sebelah (pilih subjek yang diajar di sekolah).</div>') +
            '<form id="f-p"><div class="fgrid"><div class="field"><label>Mata pelajaran</label><input name="subjek" list="dl-ps" value="' + esc(fs.subjek) + '" required><datalist id="dl-ps">' + subs.map(function (s) { return '<option value="' + esc(s) + '">'; }).join('') + '</datalist></div>' +
            '<div class="field"><label>Tahun</label><select name="tahun">' + UI.options(['1', '2', '3', '4', '5', '6', 'PRA SEKOLAH', 'Semua'], fs.tahun || '1') + '</select></div>' +
            '<div class="field full"><label>Tajuk</label><input name="tajuk" maxlength="300"></div>' +
            '<div class="field"><label>Standard Kandungan</label><textarea name="standard_kandungan" rows="3"></textarea></div><div class="field"><label>Standard Pembelajaran</label><textarea name="standard_pembelajaran" rows="3"></textarea></div></div>' +
            '<button class="btn primary" type="submit" style="width:100%">Tambah Standard</button></form><hr class="sep">' +
            '<div class="field"><label>Import pukal (tampal baris daripada Sheet DSKP)</label><textarea id="p-bulk" rows="4" placeholder="UID[TAB]SUBJEK[TAB]TAHUN[TAB]SK[TAB]SP[TAB]TEMA/BIDANG/TERAS[TAB]TEMA[TAB]TAJUK/KEMAHIRAN[TAB]TAJUK"></textarea><div class="hint">Susunan lajur sama seperti Sheet DSKP (A–I). Maksimum 2000 baris sekali. Untuk DSKP penuh gunakan import Google Sheet.</div></div>' +
            '<div class="row" style="margin-bottom:10px"><button class="btn" id="p-imp" type="button">' + UI.icon('upload') + 'Import Pustaka</button><label class="btn" style="margin:0;cursor:pointer">' + UI.icon('upload') + 'Daripada fail CSV<input type="file" id="p-file" accept=".csv,.txt,.tsv" hidden></label></div>' +
            '<div class="row" style="margin-bottom:8px;flex-wrap:nowrap"><select id="p-sub">' + UI.options(subs, fs.subjek) + '</select><select id="p-thn" style="width:130px">' + UI.options(['1', '2', '3', '4', '5', '6', 'PRA SEKOLAH'], fs.tahun, 'Semua tahun') + '</select></div>' +
            '<div class="mini-list" style="max-height:300px">' + (rows.length ? rows.map(function (r) {
              return '<div class="mini-item"><div style="min-width:0"><b>' + esc((r.tajuk || '').slice(0, 70)) + '</b> <span class="small">Thn ' + esc(r.tahun) + '</span><small>' + esc((r.standard_pembelajaran || r.standard_kandungan).slice(0, 100)) + '</small></div><button class="btn sm ghost icon" data-del="' + esc(r.id) + '" type="button" aria-label="Padam">' + UI.icon('trash') + '</button></div>';
            }).join('') : '<div class="empty" style="padding:14px">Tiada standard. Import DSKP atau tambah secara manual.</div>') + '</div>';
        }
        // Susunan lajur Sheet DSKP: UID, SUBJEK, TAHUN, SK, SP, TEMA/BIDANG/TERAS, TEMA, TAJUK/KEMAHIRAN/NILAI TERAS, TAJUK
        function parseBulk(text) {
          var r = UI.parseDelimited(text);
          if (r.length && /^(uid|id)$/i.test((r[0][0] || '').trim())) r.shift();
          return r.map(function (c) { return { subjek: c[1], tahun: c[2], standard_kandungan: c[3], standard_pembelajaran: c[4], bidang: c[5], tema: c[6], kemahiran: c[7], tajuk: c[8] }; });
        }
        async function doImport(text, btn) {
          var rs = parseBulk(text); if (!rs.length) { UI.toast('Tiada data untuk diimport.', 'err'); return; }
          UI.run(btn, async function () {
            var r = await ERPH.api('pustaka.import', { rows: rs });
            UI.toast(r.ditambah + ' standard ditambah, ' + r.dikemaskini + ' dikemas kini' + (r.ralat.length ? ', ' + r.ralat.length + ' bermasalah' : '') + '.', r.ralat.length ? '' : 'ok'); await load();
          }).catch(fail);
        }
        el.addEventListener('submit', function (e) {
          e.preventDefault(); var o = Object.fromEntries(new FormData(e.target)); fs.subjek = o.subjek; fs.tahun = o.tahun === 'Semua' ? '' : o.tahun;
          UI.run(e.target.querySelector('button'), async function () { await ERPH.api('pustaka.tambah', o); UI.toast('Standard ditambah.', 'ok'); await load(); }).catch(fail);
        });
        UI.on(el, 'click', '#p-imp', function (e, b) { doImport(el.querySelector('#p-bulk').value, b); });
        UI.on(el, 'click', '[data-del]', function (e, b) { UI.run(b, async function () { await ERPH.api('pustaka.padam', { id: b.dataset.del }); await load(); }).catch(fail); });
        el.addEventListener('change', async function (e) {
          if (e.target.id === 'p-file' && e.target.files[0]) { doImport(await e.target.files[0].text(), el.querySelector('#p-imp')); e.target.value = ''; }
          if (e.target.id === 'p-sub') { fs.subjek = e.target.value; load(); }
          if (e.target.id === 'p-thn') { fs.tahun = e.target.value; load(); }
        });
        ERPH.reloadPustaka = function () { return load(); };
        load().catch(fail);
      })();
      // =============================================================== INTEGRASI
      (function () {
        var el = $('#c-integrasi'), info = null, dskp = { id: '', tab: 'DSKP', senarai: null, pilih: {} };
        // Subjek lazim sekolah kebangsaan dipilih awal (BM/BI/JAWI/BA); admin boleh ubah.
        var LUPA = /SJK|BERCANTUM|PPKI|SUAIAN|PENDENGARAN|PENGLIHATAN|IBAN|KADAZAN|SEMAI|TAMIL|CUTI|PROGRAM|TIADA|GPM|KAIMAL|TRANSISI|KEMANUSIAAN|FIZIKAL|KETRAMPILAN|PSSAS|ASAS 3M|DLP|^PRA |PRA SEKOLAH|PRA PPKI|PEND\.|PEMULIHAN KHAS MT/i;
        function lazim(x) { return (x.bahasa === 'BM' || x.bahasa === 'BI' || x.bahasa === 'JAWI' || x.bahasa === 'BA' || !x.bahasa) && !LUPA.test(x.subjek); }
        function dskpSenaraiHtml() {
          if (!dskp.senarai) return '';
          var tot = 0; dskp.senarai.forEach(function (x) { if (dskp.pilih[x.subjek]) tot += x.bilangan; });
          return '<div class="stdlist" style="max-height:260px;margin-top:10px">' + dskp.senarai.map(function (x) {
            return '<label><input type="checkbox" data-sj="' + esc(x.subjek) + '"' + (dskp.pilih[x.subjek] ? ' checked' : '') + '><span><b>' + esc(x.subjek) + '</b> <small>' + x.bilangan + ' standard · ' + esc(x.bahasa || '—') + ' → templat ' + esc(x.templat) + '</small></span></label>';
          }).join('') + '</div><div class="row between" style="margin-top:8px"><span class="hint">' + tot + ' standard dipilih' + (tot > 20000 ? ' — banyak; pilih subjek yang diperlukan sahaja' : '') + '</span>' +
            '<button class="btn teal" id="d-go" type="button">' + UI.icon('upload') + 'Import yang dipilih</button></div>';
        }
        function draw() {
          el.innerHTML = '<div class="card-h"><h2>Integrasi Google Drive &amp; Sheets</h2>' + (ERPH.isDemo ? '<span class="chip amber">Demo</span>' : '<span class="chip green">Live</span>') + '</div>' +
            '<div class="tree">Struktur folder automatik\n' + esc('SMART eRPH ' + S.tetapan.nama_sekolah.toUpperCase()) + '\n  └─ NAMA GURU\n       ├─ Minggu 1\n       └─ Minggu 2</div>' +
            '<p class="hint" style="margin:10px 0">Setiap RPH yang dihantar akan disimpan sebagai PDF ke folder guru dan minggu berkenaan. Pangkalan data utama ialah Google Sheets (tab Guru, RPH, PBD, Murid, Pustaka…).</p>' +
            '<button class="btn primary" id="i-sync" type="button" style="width:100%">' + UI.icon('refresh') + 'Segerakkan Semua ke Google Sheets</button>' +
            (info ? '<div class="alert ok" style="margin-top:12px">' + UI.icon('check') + '<div class="grow"><b>Struktur disemak</b>' + info.folder_guru + ' folder guru sedia.' +
              (info.sheet_url ? '<br><a href="' + esc(info.sheet_url) + '" target="_blank" rel="noopener">Buka Google Sheet</a> · <a href="' + esc(info.folder_url) + '" target="_blank" rel="noopener">Buka folder Drive</a>' : '<br>Mod demo: tiada Drive/Sheet sebenar.') +
              '<br><span class="small">' + Object.keys(info.kiraan).map(function (k) { return k + ': ' + info.kiraan[k]; }).join(' · ') + '</span></div></div>' : '') +
            (!ERPH.isDemo ? '<hr class="sep"><div class="field"><label>Import DSKP daripada Google Sheet</label><div class="row" style="flex-wrap:nowrap"><input id="d-id" placeholder="ID Sheet DSKP atau pautan penuh" value="' + esc(dskp.id) + '"><input id="d-tab" placeholder="Tab" value="' + esc(dskp.tab) + '" style="width:90px"></div>' +
              '<div class="hint">Lajur Sheet DSKP: UID, SUBJEK, TAHUN, SK, SP, TEMA/BIDANG/TERAS, TEMA, TAJUK/KEMAHIRAN, TAJUK. Tab <b>TRANSLATE</b> (subjek → BM/BI/JAWI/BA) menentukan templat RPH.</div></div>' +
              '<button class="btn" id="d-cek" type="button">' + UI.icon('search') + 'Semak subjek dalam Sheet</button>' + dskpSenaraiHtml() : '');
        }
        UI.on(el, 'click', '#i-sync', function (e, b) { UI.run(b, async function () { info = await ERPH.api('sistem.segerak', {}); UI.toast('Struktur disemak dan disegerakkan.', 'ok'); draw(); }).catch(fail); });
        function sheetId(v) { var m = /\/d\/([a-zA-Z0-9_-]+)/.exec(v); return m ? m[1] : v.trim(); }
        UI.on(el, 'click', '#d-cek', function (e, b) {
          var id = sheetId(el.querySelector('#d-id').value), tab = el.querySelector('#d-tab').value.trim() || 'DSKP';
          if (!id) { UI.toast('Masukkan ID atau pautan Sheet DSKP.', 'err'); return; }
          dskp.id = id; dskp.tab = tab;
          UI.run(b, async function () {
            var r = await ERPH.api('pustaka.importDskp', { id: id, tab: tab, senarai: true });
            dskp.senarai = r.senarai; dskp.pilih = {}; r.senarai.forEach(function (x) { if (lazim(x)) dskp.pilih[x.subjek] = 1; });
            draw();
          }).catch(fail);
        });
        el.addEventListener('change', function (e) {
          var c = e.target.closest('[data-sj]'); if (!c) return;
          if (c.checked) dskp.pilih[c.dataset.sj] = 1; else delete dskp.pilih[c.dataset.sj];
          draw();
        });
        UI.on(el, 'click', '#d-go', function (e, b) {
          var sj = Object.keys(dskp.pilih);
          if (!sj.length) { UI.toast('Pilih sekurang-kurangnya satu subjek.', 'err'); return; }
          UI.run(b, async function () {
            var r = await ERPH.api('pustaka.importDskp', { id: dskp.id, tab: dskp.tab, subjek: sj });
            UI.toast('DSKP: ' + r.ditambah + ' standard diimport (' + r.diganti + ' lama diganti).', 'ok');
            if (ERPH.reloadPustaka) ERPH.reloadPustaka();
          }).catch(fail);
        });
        draw();
      })();

      // =============================================================== SEKOLAH
      (function () {
        var el = $('#c-sekolah');
        el.innerHTML = '<div class="card-h"><h2>Tetapan Sekolah</h2></div><form id="f-sk"><div class="field"><label>Nama sekolah</label><input name="nama_sekolah" value="' + esc(S.tetapan.nama_sekolah) + '" required maxlength="120"></div>' +
          '<div class="field"><label>Moto / slogan</label><input name="moto" value="' + esc(S.tetapan.moto) + '" maxlength="160"></div>' +
          '<div class="field"><label>Simpan PDF ke Drive secara automatik semasa RPH dihantar</label><select name="auto_drive">' + UI.options([{ v: 'ya', l: 'Ya' }, { v: 'tidak', l: 'Tidak' }], S.tetapan.auto_drive) + '</select></div>' +
          '<div class="field"><label>Senarai subjek (satu setiap baris)</label><textarea name="senarai_subjek" rows="6">' + esc(S.tetapan.senarai_subjek) + '</textarea><div class="hint">Cadangan yang muncul dalam Jadual Waktu &amp; RPH. Guru masih boleh menaip subjek lain.</div></div>' +
          '<button class="btn primary" type="submit">Simpan Tetapan</button></form>';
        el.addEventListener('submit', function (e) {
          e.preventDefault();
          UI.run(e.target.querySelector('button'), async function () { await ERPH.api('tetapan.simpan', Object.fromEntries(new FormData(e.target))); await ERPH.refreshBoot(); UI.toast('Tetapan sekolah disimpan.', 'ok'); }).catch(fail);
        });
      })();
    }
  };
})();
