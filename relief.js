/* Halaman: Pengurusan Guru Relief */
(function () {
  'use strict';
  var esc = UI.esc;

  ERPH.pages.relief = {
    render: async function (v) {
      var S = ERPH.S, admin = ERPH.isAdmin(), list = [], slots = [];
      var dari = ERPH_CORE.util.addDays(S.hariIni, -7), hingga = ERPH_CORE.util.addDays(S.hariIni, 60);

      async function load() { list = await ERPH.api('relief.senarai', { dari: dari, hingga: hingga }); draw(); }

      function formHtml() {
        return '<div class="card" style="margin-bottom:14px"><div class="card-h"><h2>Tugasan relief baharu</h2></div><form id="f-rel"><div class="fgrid c3">' +
          '<div class="field"><label>Tarikh</label><input type="date" name="tarikh" value="' + esc(S.hariIni) + '" required></div>' +
          '<div class="field"><label>Guru tidak hadir</label><select name="guru_asal" required>' + UI.options(S.guru.map(function (g) { return { v: g.emel, l: g.nama }; }), '', '— pilih —') + '</select></div>' +
          '<div class="field"><label>Guru relief</label><select name="guru_relief" required>' + UI.options(S.guru.map(function (g) { return { v: g.emel, l: g.nama }; }), '', '— pilih —') + '</select></div>' +
          '<div class="field" style="grid-column:1/-1"><label>Slot daripada jadual guru tidak hadir</label><select id="rel-slot"><option value="">— pilih guru & tarikh dahulu —</option></select><div class="hint">Memilih slot akan mengisi masa, subjek dan kelas secara automatik. Anda juga boleh isi sendiri.</div></div>' +
          '<div class="field"><label>Masa mula</label><input type="time" name="masa_mula" required></div><div class="field"><label>Masa tamat</label><input type="time" name="masa_tamat" required></div>' +
          '<div class="field"><label>Kelas</label><input name="kelas" placeholder="cth: 1 Alamanda"></div>' +
          '<div class="field" style="grid-column:span 2"><label>Subjek</label><input name="subjek"></div><div class="field"><label>Catatan</label><input name="catatan" maxlength="200"></div></div>' +
          '<div class="row" style="justify-content:flex-end"><button class="btn primary" type="submit">' + UI.icon('plus') + 'Tambah tugasan</button></div></form></div>';
      }

      function draw() {
        var byDate = {};
        list.forEach(function (r) { (byDate[r.tarikh] = byDate[r.tarikh] || []).push(r); });
        var dates = Object.keys(byDate).sort();
        v.innerHTML =
          '<div class="page-head"><div><div class="eyebrow">Modul relief</div><h1>' + (admin ? 'Pengurusan Guru Relief' : 'Tugas Relief Saya') + '</h1><p>' + (admin ? 'Tetapkan guru ganti apabila guru tidak hadir. Guru relief akan melihat tugasan pada dashboard dan jadual hari ini.' : 'Senarai tugasan relief anda (dan tugasan guru ganti bagi kelas anda).') + '</p></div></div>' +
          (admin ? formHtml() : '') +
          '<div class="card"><div class="card-h"><h2>Senarai tugasan</h2><div class="row no-print"><label style="margin:0">Dari</label><input type="date" id="r-dari" value="' + esc(dari) + '" style="width:auto"><label style="margin:0">Hingga</label><input type="date" id="r-hingga" value="' + esc(hingga) + '" style="width:auto"></div></div>' +
          (dates.length ? dates.map(function (d) {
            return '<h3 style="margin:14px 0 6px">' + esc(UI.fmtDateLong(d)) + (d === S.hariIni ? ' <span class="chip teal">Hari ini</span>' : '') + '</h3>' + byDate[d].map(function (r) {
              var mine = r.guru_relief === S.user.emel;
              return '<div class="mini-item"><div><b>' + esc(r.masa_mula) + '–' + esc(r.masa_tamat) + ' · ' + esc(r.subjek || 'Slot') + (r.kelas ? ' · ' + esc(r.kelas) : '') + '</b><small>' + esc(r.relief_nama) + (mine ? ' (anda)' : '') + ' menggantikan ' + esc(r.asal_nama) + (r.catatan ? ' · ' + esc(r.catatan) : '') + '</small></div>' +
                (admin ? '<button class="btn sm danger icon" data-del="' + esc(r.id) + '" type="button" aria-label="Padam">' + UI.icon('trash') + '</button>' : '') + '</div>';
            }).join('');
          }).join('') : '<div class="empty">' + UI.icon('users') + 'Tiada tugasan relief dalam julat tarikh ini.</div>') + '</div>';
      }

      async function refreshSlots() {
        var f = v.querySelector('#f-rel'); if (!f) return;
        var g = f.guru_asal.value, t = f.tarikh.value, sel = v.querySelector('#rel-slot');
        if (!g || !t) { slots = []; sel.innerHTML = '<option value="">— pilih guru & tarikh dahulu —</option>'; return; }
        try { slots = await ERPH.api('relief.slot', { guru: g, tarikh: t }, { quiet: true }); } catch (e) { slots = []; }
        sel.innerHTML = '<option value="">' + (slots.length ? '— pilih slot (' + slots.length + ') —' : 'Tiada slot pada hari tersebut') + '</option>' +
          slots.map(function (s, i) { return '<option value="' + i + '">' + esc(s.masa_mula + '–' + s.masa_tamat + ' · ' + s.subjek + ' · ' + s.kelas) + '</option>'; }).join('');
      }

      v.addEventListener('change', function (e) {
        var t = e.target;
        if (t.id === 'r-dari') { dari = t.value; load(); }
        if (t.id === 'r-hingga') { hingga = t.value; load(); }
        if (t.name === 'guru_asal' || t.name === 'tarikh') refreshSlots();
        if (t.id === 'rel-slot' && t.value !== '') {
          var s = slots[+t.value], f = v.querySelector('#f-rel');
          f.masa_mula.value = s.masa_mula; f.masa_tamat.value = s.masa_tamat; f.subjek.value = s.subjek; f.kelas.value = s.kelas;
        }
      });
      v.addEventListener('submit', function (e) {
        if (e.target.id !== 'f-rel') return;
        e.preventDefault();
        var o = Object.fromEntries(new FormData(e.target));
        UI.run(e.target.querySelector('button[type=submit]'), async function () { await ERPH.api('relief.simpan', o); UI.toast('Tugasan relief ditambah.', 'ok'); await load(); }).catch(function () { });
      });
      UI.on(v, 'click', '[data-del]', async function (e, b) {
        if (!(await UI.confirm({ title: 'Padam tugasan', message: 'Padam tugasan relief ini?', ok: 'Padam', danger: true }))) return;
        UI.run(b, async function () { await ERPH.api('relief.padam', { id: b.dataset.del }); UI.toast('Tugasan dipadam.', 'ok'); await load(); }).catch(function () { });
      });
      await load();
    }
  };
})();
