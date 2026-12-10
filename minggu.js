/* Halaman: RPH Mengikut Minggu (rangkuman seminggu + ulasan pentadbir) */
(function () {
  'use strict';
  var esc = UI.esc;

  ERPH.pages.minggu = {
    render: async function (v) {
      var S = ERPH.S, mid = S.mingguSemasa || (S.minggu.length ? S.minggu[S.minggu.length - 1].id : ''), guru = S.user.emel, res = null;
      var optGuru = ERPH.isReviewer() ? S.guru : [];

      if (!S.minggu.length) {
        v.innerHTML = '<div class="page-head"><div><div class="eyebrow">Sejarah RPH</div><h1>RPH Mengikut Minggu</h1></div></div><div class="card"><div class="empty">Belum ada minggu persekolahan ditetapkan.</div></div>';
        return;
      }

      async function load() { res = await ERPH.api('rph.senarai', { minggu_id: mid, guru: guru }); draw(); }

      function block(r) {
        var rtl = r.tulisan !== 'Rumi' ? ' class="rtl"' : '';
        function kv(l, t) { return '<dt>' + l + '</dt><dd' + rtl + '>' + (esc(t) || '—') + '</dd>'; }
        return '<div class="doc-block"><div class="hd"><b>' + esc(r.subjek) + ' · ' + esc(r.kelas) + '</b><span>' + esc(UI.fmtDate(r.tarikh)) + ' (' + esc(UI.fmtDayName(r.tarikh)) + ') · ' + esc(r.masa_mula) + '–' + esc(r.masa_tamat) + (UI.durasi(r.masa_mula, r.masa_tamat) ? ' · ' + UI.durasi(r.masa_mula, r.masa_tamat) : '') + '</span></div>' +
          '<dl class="kv">' + (r.tajuk ? kv('Tajuk / Tema / Bidang', r.tajuk) : '') + kv('Standard Kandungan / Pembelajaran', [r.standard_kandungan, r.standard_pembelajaran].filter(Boolean).join('\n')) +
          kv('Objektif Pembelajaran', r.objektif) + kv('Kriteria Kejayaan', r.kriteria) + kv(r.aktiviti_pengembangan ? 'Aktiviti PdPc — Pendahuluan' : 'Aktiviti PdPc', r.aktiviti) +
          (r.aktiviti_pengembangan ? kv('Aktiviti PdPc — Pengembangan', r.aktiviti_pengembangan) : '') + kv('Refleksi', r.refleksi) +
          '<dt>Status</dt><dd>' + UI.statusChip(r.status) + '</dd>' +
          (r.ulasan ? '<dt>Ulasan pentadbir</dt><dd><div class="ulasan' + (r.status === 'Disahkan' ? ' ok' : '') + '">' + esc(r.ulasan) + '<br><small>— ' + esc(r.disemak_oleh) + (r.tarikh_semak ? ', ' + esc(UI.fmtStamp(r.tarikh_semak)) : '') + '</small></div></dd>' : '') +
          '</dl></div>';
      }

      function draw() {
        var m = ERPH.mingguById(mid), gu = S.guru.filter(function (g) { return g.emel === guru; })[0] || S.user;
        v.innerHTML =
          '<div class="page-head"><div><div class="eyebrow">Sejarah RPH</div><h1>RPH Mengikut Minggu</h1><p>Lihat semua RPH minggu lepas dalam format cetak, lengkap dengan status pengesahan dan ulasan pentadbir.</p></div>' +
          '<div class="actions">' + (optGuru.length ? '<select id="sel-guru" style="width:auto;max-width:260px">' + optGuru.map(function (g) { return '<option value="' + esc(g.emel) + '"' + (g.emel === guru ? ' selected' : '') + '>' + esc(g.nama) + (g.emel === S.user.emel ? ' (saya)' : '') + '</option>'; }).join('') + '</select>' : '') +
          '<select id="sel-minggu" style="width:auto;max-width:330px">' + ERPH.weekOptions(mid) + '</select>' +
          '<button class="btn" data-print type="button">' + UI.icon('printer') + 'Cetak</button>' + '<button class="btn" data-pdf type="button">' + UI.icon('pdf') + 'PDF</button></div></div>' +
          '<div class="doc" id="doc"><div class="doc-head"><span class="eyebrow">Smart eRPH</span><h2>' + esc(S.tetapan.nama_sekolah.toUpperCase()) + '</h2><span class="eyebrow">' + esc(S.tetapan.moto || '') + '</span>' +
          '<h3>Rancangan Pengajaran Harian — Minggu ' + esc(m ? m.no : '') + '</h3><small>' + esc(gu.nama) + ' · ' + esc(gu.jawatan || '') + ' · ' + esc(m ? UI.fmtRange(m.mula, m.tamat) : '') + '</small></div>' +
          (res.rph.length ? res.rph.map(block).join('') : '<div class="empty">' + UI.icon('table') + 'Tiada RPH untuk minggu ini.</div>') + '</div>';
      }

      v.addEventListener('change', function (e) {
        if (e.target.id === 'sel-minggu') { mid = e.target.value; load(); }
        if (e.target.id === 'sel-guru') { guru = e.target.value; load(); }
      });
      UI.on(v, 'click', '[data-print]', function () { window.print(); });
      UI.on(v, 'click', '[data-pdf]', function (e, b) {
        UI.run(b, async function () {
          var host = document.getElementById('doc'), cv = await Templates.toCanvas(host, 2), pdf = await Templates.canvasToPdf(cv, 'p');
          var m = ERPH.mingguById(mid); pdf.save(Templates.safeName('RPH Minggu ' + (m ? m.no : '') + ' ' + ERPH.guruNama(guru)) + '.pdf');
        }).catch(function () { });
      });
      await load();
    }
  };
})();
