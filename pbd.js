/* Halaman: Rekod Perkembangan Murid (PBD) */
(function () {
  'use strict';
  var esc = UI.esc;
  var TP_NAMA = ['', 'Mengetahui', 'Memahami', 'Mengaplikasi', 'Menganalisis', 'Menilai', 'Mencipta'];

  ERPH.pages.pbd = {
    render: async function (v, ctx) {
      var S = ERPH.S;
      var mid = (ctx.params && ctx.params.get('m')) || S.mingguSemasa || '', kelas = 'semua', data = null;
      var direct = ctx.args && ctx.args[0];

      async function load() { data = await ERPH.api('pbd.senarai', { minggu_id: mid, kelas: kelas }); draw(); }

      function draw() {
        var r = data.ringkas;
        v.innerHTML =
          '<div class="page-head"><div><div class="eyebrow">Modul PBD</div><h1>Rekod Perkembangan Murid</h1><p>Isi tahap penguasaan (TP1–TP6) murid bagi setiap RPH yang telah anda sediakan. Anda juga boleh membuka minggu-minggu lepas atau semua kelas untuk melengkapkan murid yang belum dinilai.</p></div>' +
          '<div class="actions"><select id="sel-minggu" style="width:auto;max-width:330px">' + ERPH.weekOptions(mid, { semua: 'Semua minggu (belum lengkap)' }) + '</select>' +
          '<select id="sel-kelas" style="width:auto"><option value="semua">Semua kelas</option>' + data.kelas.map(function (k) { return '<option value="' + esc(k) + '"' + (k === kelas ? ' selected' : '') + '>' + esc(k) + '</option>'; }).join('') + '</select></div></div>' +
          (data.tertunggak && mid !== 'semua' ? '<div class="alert warn" style="margin-bottom:14px">' + UI.icon('alert') + '<div class="grow"><b>' + data.tertunggak + ' RPH belum lengkap penilaian PBD</b>Termasuk minggu-minggu lepas.</div><button class="btn sm" data-all type="button">Lihat semua</button></div>' : '') +
          '<div class="card flat" style="margin-bottom:12px;padding:12px 16px"><span class="mono small"><b>' + r.jumlah + '</b> RPH · <b>' + r.siap + '</b> telah diisi · <b>' + r.belum + '</b> belum diisi</span></div>' +
          (data.rph.length ? data.rph.map(function (x) {
            var pct = x.jumlah_murid ? Math.round(x.dinilai / x.jumlah_murid * 100) : 0;
            return '<div class="rph-item" data-id="' + esc(x.id) + '"><div class="row between" style="flex-wrap:nowrap"><div class="grow"><div class="top-line"><h3>' + esc(x.subjek) + '</h3><span class="muted small">' + esc(x.kelas) + '</span>' + UI.statusChip(x.status) + '</div>' +
              '<div class="meta mono">' + esc(UI.fmtDate(x.tarikh)) + ', ' + esc(UI.fmtDayName(x.tarikh).toLowerCase()) + ' · ' + esc(x.masa_mula) + '–' + esc(x.masa_tamat) + ' · Minggu ' + esc(x.minggu_no) + '</div>' +
              (x.jumlah_murid ? '<div class="row" style="margin-top:8px;gap:10px"><div class="progress" style="width:150px"><i style="width:' + pct + '%"></i></div><span class="small ' + (x.lengkap ? '' : 'muted') + '">' + x.dinilai + ' / ' + x.jumlah_murid + ' murid dinilai</span></div>' :
                '<div class="small" style="color:var(--amber);margin-top:6px">Tiada murid yang sesuai untuk subjek ini dalam kelas ini. Minta pentadbir menambah murid atau menetapkan agama murid dalam Tetapan.</div>') + '</div>' +
              '<button class="btn teal" data-open type="button"' + (x.jumlah_murid ? '' : ' disabled') + '>' + UI.icon('clipboard') + (x.lengkap ? 'Semak PBD' : 'Isi PBD') + '</button></div></div>';
          }).join('') : '<div class="card"><div class="empty">' + UI.icon('clipboard') + (mid === 'semua' ? 'Tiada RPH yang belum lengkap dinilai. Syabas!' : 'Tiada RPH untuk dipaparkan. PBD berdasarkan RPH yang anda sediakan dalam <a href="#/rph">Pengisian RPH</a>.') + '</div></div>');
      }

      // ---------------------------------------------------------- editor PBD
      async function openEditor(rphId) {
        var d = await ERPH.api('pbd.muat', { rph_id: rphId }), rows = d.murid.map(function (m) { return Object.assign({}, m); }), filter = 'semua', pick = null;
        var r = d.rph, editable = d.boleh_isi;
        var cam = document.createElement('input'); cam.type = 'file'; cam.accept = 'image/*'; cam.setAttribute('capture', 'environment');
        var gal = document.createElement('input'); gal.type = 'file'; gal.accept = 'image/*';

        var m = UI.modal({
          title: 'PBD — ' + r.subjek + ' · ' + r.kelas, wide: true, sticky: true,
          body: '<div id="pbd-body"></div>',
          footer: '<span class="hint" style="margin-right:auto" id="pbd-count"></span><button class="btn" data-close type="button">Tutup</button>' + (editable ? '<button class="btn primary" data-save type="button">Simpan PBD</button>' : '')
        });
        var host = m.el.querySelector('#pbd-body');
        function nilaiCount() { return rows.filter(function (x) { return x.tp; }).length; }
        function legend() {
          return '<div class="small muted" style="margin-top:6px">' + [1, 2, 3, 4, 5, 6].map(function (i) { return '<b>TP' + i + '</b> ' + TP_NAMA[i]; }).join(' · ') + '</div>';
        }
        function rowHtml(x) {
          return '<div class="pbd-row" data-m="' + esc(x.id) + '"><div class="nm">' + esc(x.nama) + '<small>' + (x.tp ? 'TP' + x.tp + ' — ' + TP_NAMA[+x.tp] : 'Belum dinilai') + '</small></div>' +
            '<div class="tps">' + [1, 2, 3, 4, 5, 6].map(function (i) { return '<button type="button" data-tp="' + i + '" class="tp' + i + (+x.tp === i ? ' on' : '') + '" title="TP' + i + ' ' + TP_NAMA[i] + (d.tp_huraian['tp' + i] ? ': ' + esc(d.tp_huraian['tp' + i]) : '') + '"' + (editable ? '' : ' disabled') + '>' + i + '</button>'; }).join('') + '</div>' +
            '<div class="ev">' + (x.evidens_url ? '<img class="thumb" alt="Evidens" data-ref="' + esc(x.evidens_url) + '"><button class="btn sm danger icon" type="button" data-evx title="Buang evidens">' + UI.icon('x') + '</button>' : '') +
            (editable ? '<button class="btn sm icon" type="button" data-cam title="Snap gambar">' + UI.icon('camera') + '</button><button class="btn sm icon" type="button" data-gal title="Pilih gambar">' + UI.icon('image') + '</button>' : '') + '</div>' +
            '<div class="pbd-note"><input data-note placeholder="Catatan (pilihan)" value="' + esc(x.catatan) + '" maxlength="300"' + (editable ? '' : ' disabled') + '></div></div>';
        }
        function drawList() {
          var list = rows.filter(function (x) { return filter === 'semua' || !x.tp; });
          host.querySelector('#pbd-rows').innerHTML = list.length ? list.map(rowHtml).join('') : '<div class="empty">Semua murid telah dinilai.</div>';
          m.el.querySelector('#pbd-count').textContent = nilaiCount() + ' / ' + rows.length + ' murid dinilai';
          ERPH.hydrateMedia(host);
        }
        // Murid dipaparkan mengikut subjek: Pendidikan Islam/Jawi/Arab -> murid Islam; Pendidikan Moral -> murid Bukan Islam
        function kumpulanBanner() {
          if (!d.kumpulan) return '';
          var teks = d.semua
            ? 'Memaparkan <b>semua murid kelas</b> (' + d.jumlah_kelas + ' murid).'
            : 'Memaparkan murid <b>' + esc(d.kumpulan) + '</b> sahaja (' + rows.length + ' daripada ' + d.jumlah_kelas + ' murid kelas).' + (d.tanpa_agama ? ' ' + d.tanpa_agama + ' murid belum ditetapkan agama turut dipaparkan.' : '');
          return '<div class="alert info" style="margin-bottom:10px">' + UI.icon('info') + '<div class="grow">' + teks + '</div><button class="btn sm" data-semua type="button">' + (d.semua ? 'Tunjuk ' + esc(d.kumpulan) + ' sahaja' : 'Tunjuk semua murid kelas') + '</button></div>';
        }
        function drawAll() {
          host.innerHTML = kumpulanBanner() + '<div class="row between" style="margin-bottom:10px"><div class="small muted">' + esc(UI.fmtDateLong(r.tarikh)) + ' · ' + esc(r.masa_mula) + '–' + esc(r.masa_tamat) + ' · Minggu ' + esc(r.minggu_no) + '</div>' +
            '<div class="row"><select id="pbd-filter" style="width:auto"><option value="semua">Semua murid</option><option value="belum">Belum dinilai sahaja</option></select>' +
            (editable ? '<select id="pbd-bulk" style="width:auto"><option value="">Tetapkan semua…</option>' + [1, 2, 3, 4, 5, 6].map(function (i) { return '<option value="' + i + '">Semua → TP' + i + '</option>'; }).join('') + '<option value="x">Kosongkan semua</option></select>' : '') + '</div></div>' + legend() +
            '<div id="pbd-rows" style="margin-top:10px"></div>';
          host.querySelector('#pbd-filter').value = filter;
          drawList();
        }
        drawAll();

        // Tukar antara "murid dalam kumpulan subjek" dan "semua murid kelas" tanpa membuang TP yang belum disimpan
        UI.on(host, 'click', '[data-semua]', function (e, b) {
          UI.run(b, async function () {
            var d2 = await ERPH.api('pbd.muat', { rph_id: rphId, semua: !d.semua }), cur = {};
            rows.forEach(function (x) { cur[x.id] = x; });
            rows = d2.murid.map(function (m) { return cur[m.id] || Object.assign({}, m); });
            d.semua = d2.semua; d.jumlah_kelas = d2.jumlah_kelas; d.tanpa_agama = d2.tanpa_agama;
            drawAll();
          }).catch(function () { });
        });
        host.addEventListener('change', function (e) {
          if (e.target.id === 'pbd-filter') { filter = e.target.value; drawList(); }
          if (e.target.id === 'pbd-bulk') {
            var val = e.target.value; if (!val) return;
            rows.forEach(function (x) { if (val === 'x') x.tp = ''; else if (!x.tp) x.tp = val; });
            UI.toast(val === 'x' ? 'Semua TP dikosongkan.' : 'TP' + val + ' ditetapkan kepada murid yang belum dinilai.'); e.target.value = ''; drawList();
          }
        });
        host.addEventListener('input', function (e) {
          if (e.target.matches('[data-note]')) { var x = rows.filter(function (y) { return y.id === e.target.closest('[data-m]').dataset.m; })[0]; if (x) x.catatan = e.target.value; }
        });
        function rowOf(el) { return rows.filter(function (y) { return y.id === el.closest('[data-m]').dataset.m; })[0]; }
        UI.on(host, 'click', '[data-tp]', function (e, b) {
          var x = rowOf(b), val = b.dataset.tp; x.tp = String(x.tp) === val ? '' : val;
          var rowEl = b.closest('[data-m]'); rowEl.outerHTML = rowHtml(x);
          m.el.querySelector('#pbd-count').textContent = nilaiCount() + ' / ' + rows.length + ' murid dinilai';
          ERPH.hydrateMedia(host);
        });
        UI.on(host, 'click', '[data-cam]', function (e, b) { pick = rowOf(b); cam.value = ''; cam.click(); });
        UI.on(host, 'click', '[data-gal]', function (e, b) { pick = rowOf(b); gal.value = ''; gal.click(); });
        UI.on(host, 'click', '[data-evx]', function (e, b) { var x = rowOf(b), rowEl = b.closest('[data-m]'); x.evidens_url = ''; rowEl.outerHTML = rowHtml(x); });
        UI.on(host, 'click', '.thumb', function (e, img) { if (img.src) UI.lightbox(img.src); });
        function onFile(inp) {
          inp.addEventListener('change', async function () {
            var f = inp.files[0], x = pick; if (!f || !x) return;
            UI.toast('Memuat naik gambar…');
            try {
              x.evidens_url = await ERPH.media.upload('evidens', f);
              var rowEl = host.querySelector('[data-m="' + CSS.escape(x.id) + '"]');
              if (rowEl) { rowEl.outerHTML = rowHtml(x); ERPH.hydrateMedia(host); }
              UI.toast('Gambar evidens dimuat naik.', 'ok');
            } catch (er) { UI.toast(er.message, 'err'); }
          });
        }
        onFile(cam); onFile(gal);

        UI.on(m.el, 'click', '[data-save]', function (e, b) {
          UI.run(b, async function () {
            var res = await ERPH.api('pbd.simpan', { rph_id: rphId, rekod: rows.map(function (x) { return { murid_id: x.id, tp: x.tp, evidens_url: x.evidens_url, catatan: x.catatan }; }) });
            m.close(); UI.toast('PBD disimpan (' + res.disimpan + ' murid).', 'ok');
            if (location.hash.indexOf('#/pbd/') === 0) history.replaceState(null, '', '#/pbd');
            await load();
          }).catch(function () { });
        });
      }

      v.addEventListener('change', function (e) {
        if (e.target.id === 'sel-minggu') { mid = e.target.value; kelas = 'semua'; load(); }
        if (e.target.id === 'sel-kelas') { kelas = e.target.value; load(); }
      });
      UI.on(v, 'click', '[data-open]', function (e, b) { openEditor(b.closest('[data-id]').dataset.id).catch(function (er) { UI.toast(er.message, 'err'); }); });
      UI.on(v, 'click', '[data-all]', function () { mid = 'semua'; load(); });

      await load();
      if (direct) {
        try {
          var d0 = (data.rph.filter(function (x) { return x.id === direct; })[0]);
          if (!d0) { var one = await ERPH.api('rph.satu', { id: direct }); if (one && one.minggu_id !== mid) { mid = one.minggu_id; await load(); } }
          await openEditor(direct);
        } catch (er) { UI.toast(er.message, 'err'); }
      }
    }
  };
})();
