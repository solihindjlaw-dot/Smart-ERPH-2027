/* Halaman: Pengesahan Pentadbir (penyelia menyemak & mengesahkan RPH) */
(function () {
  'use strict';
  var esc = UI.esc;

  ERPH.pages.pengesahan = {
    render: async function (v) {
      var S = ERPH.S, mid = S.mingguSemasa || '', status = 'Dihantar', guru = '', list = [], sel = {}, open = {};
      var gurus = S.guru.filter(function (g) { return g.emel !== S.user.emel; });

      async function load() { list = await ERPH.api('pengesahan.senarai', { minggu_id: mid, status: status, guru: guru }); sel = {}; draw(); }

      function card(r) {
        var canAct = r.status === 'Dihantar', rtl = r.tulisan !== 'Rumi';
        return '<div class="rph-item" data-id="' + esc(r.id) + '"><div class="row" style="flex-wrap:nowrap;align-items:flex-start">' +
          (canAct ? '<input type="checkbox" data-sel style="margin-top:5px"' + (sel[r.id] ? ' checked' : '') + '>' : '') +
          '<div class="grow"><div class="top-line"><h3>' + esc(r.subjek) + '</h3><span class="muted small">' + esc(r.kelas) + '</span>' + UI.statusChip(r.status, true) + '</div>' +
          '<div class="meta"><b style="color:var(--navy)">' + esc(r.guru_nama) + '</b> · <span class="mono">' + esc(UI.fmtDate(r.tarikh)) + ', ' + esc(UI.fmtDayName(r.tarikh).toLowerCase()) + ' · ' + esc(r.masa_mula) + '–' + esc(r.masa_tamat) + ' · Minggu ' + esc(r.minggu_no) + '</span></div></div>' +
          '<button class="btn sm" data-toggle type="button">' + UI.icon('eye') + (open[r.id] ? 'Tutup' : 'Semak') + '</button></div>' +
          (open[r.id] ? '<div style="margin-top:10px;border-top:1px dashed var(--line-2);padding-top:6px"' + (rtl ? '' : '') + '>' + ERPH.rphDetailHtml(r) +
            (r.ulasan && !canAct ? '<div class="ulasan' + (r.status === 'Disahkan' ? ' ok' : '') + '" style="margin-top:10px"><b>Ulasan:</b> ' + esc(r.ulasan) + '</div>' : '') +
            '<div class="row" style="margin-top:12px;align-items:flex-start"><div class="grow" style="min-width:220px"><label>Ulasan / pembetulan</label><textarea data-ulasan rows="2" placeholder="Wajib jika dikembalikan; pilihan jika disahkan">' + esc(canAct ? '' : r.ulasan) + '</textarea></div>' +
            '<div class="row" style="padding-top:20px">' + (canAct ? '<button class="btn teal" data-ok type="button">' + UI.icon('check') + 'Sahkan</button>' : '') +
            '<button class="btn danger" data-back type="button">' + UI.icon('undo') + 'Kembalikan</button></div></div></div>' : '') + '</div>';
      }

      function draw() {
        var n = Object.keys(sel).length;
        v.innerHTML =
          '<div class="page-head"><div><div class="eyebrow">Semakan</div><h1>Pengesahan Pentadbir</h1><p>Semak RPH yang dihantar oleh guru di bawah seliaan anda. Sahkan, atau kembalikan dengan ulasan pembetulan.</p></div></div>' +
          '<div class="card" style="margin-bottom:14px"><div class="filters" style="grid-template-columns:repeat(3,minmax(0,1fr))"><div><label>Minggu</label><select id="f-minggu"><option value="">Semua minggu</option>' + ERPH.weekOptions(mid) + '</select></div>' +
          '<div><label>Guru</label><select id="f-guru"><option value="">Semua guru</option>' + gurus.map(function (g) { return '<option value="' + esc(g.emel) + '"' + (g.emel === guru ? ' selected' : '') + '>' + esc(g.nama) + '</option>'; }).join('') + '</select></div>' +
          '<div><label>Status</label><select id="f-status">' + UI.options([{ v: 'Dihantar', l: 'Menunggu pengesahan' }, { v: 'Disahkan', l: 'Disahkan' }, { v: 'Perlu Pembetulan', l: 'Perlu pembetulan' }, { v: 'semua', l: 'Semua (selain draf)' }], status) + '</select></div></div></div>' +
          '<div class="row between" style="margin-bottom:10px"><span class="small muted">' + list.length + ' RPH</span>' + (status === 'Dihantar' && list.length ? '<div class="row"><button class="btn sm" data-selall type="button">Pilih semua</button><button class="btn sm teal" data-bulk type="button"' + (n ? '' : ' disabled') + '>' + UI.icon('check') + 'Sahkan ' + (n ? n + ' ' : '') + 'dipilih</button></div>' : '') + '</div>' +
          (list.length ? list.map(card).join('') : '<div class="card"><div class="empty">' + UI.icon('shield') + (status === 'Dihantar' ? 'Tiada RPH yang menunggu pengesahan.' : 'Tiada rekod untuk penapis ini.') + '</div></div>');
      }

      v.addEventListener('change', function (e) {
        var t = e.target;
        if (t.id === 'f-minggu') { mid = t.value; load(); }
        if (t.id === 'f-guru') { guru = t.value; load(); }
        if (t.id === 'f-status') { status = t.value; load(); }
        if (t.matches('[data-sel]')) { var id = t.closest('[data-id]').dataset.id; if (t.checked) sel[id] = 1; else delete sel[id]; draw(); }
      });
      UI.on(v, 'click', '[data-toggle]', function (e, b) { var id = b.closest('[data-id]').dataset.id; open[id] = !open[id]; draw(); });
      UI.on(v, 'click', '[data-selall]', function () { list.filter(function (r) { return r.status === 'Dihantar'; }).forEach(function (r) { sel[r.id] = 1; }); draw(); });
      async function act(b, kind) {
        var c = b.closest('[data-id]'), id = c.dataset.id, ul = c.querySelector('[data-ulasan]').value;
        if (kind === 'back' && !ul.trim()) { UI.toast('Sila tulis ulasan pembetulan untuk guru.', 'err'); c.querySelector('[data-ulasan]').focus(); return; }
        UI.run(b, async function () {
          await ERPH.api(kind === 'ok' ? 'rph.sahkan' : 'rph.kembalikan', { id: id, ulasan: ul });
          UI.toast(kind === 'ok' ? 'RPH disahkan.' : 'RPH dikembalikan kepada guru.', 'ok'); delete open[id]; await load();
        }).catch(function () { });
      }
      UI.on(v, 'click', '[data-ok]', function (e, b) { act(b, 'ok'); });
      UI.on(v, 'click', '[data-back]', function (e, b) { act(b, 'back'); });
      UI.on(v, 'click', '[data-bulk]', async function (e, b) {
        var ids = Object.keys(sel);
        if (!(await UI.confirm({ title: 'Sahkan beramai-ramai', message: 'Sahkan ' + ids.length + ' RPH yang dipilih tanpa ulasan?', ok: 'Sahkan' }))) return;
        UI.run(b, async function () { var r = await ERPH.api('rph.sahkanBanyak', { ids: ids }); UI.toast(r.disahkan + ' RPH disahkan' + (r.dilangkau ? ', ' + r.dilangkau + ' dilangkau' : '') + '.', 'ok'); await load(); }).catch(function () { });
      });
      await load();
    }
  };
})();
