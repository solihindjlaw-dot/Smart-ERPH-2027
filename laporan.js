/* Halaman: Laporan & Analitik penghantaran RPH */
(function () {
  'use strict';
  var esc = UI.esc;

  function waLink(tel, text) {
    var d = String(tel || '').replace(/\D/g, '');
    if (!d) return '';
    if (d.charAt(0) === '0') d = '6' + d;
    return 'https://wa.me/' + d + '?text=' + encodeURIComponent(text);
  }

  ERPH.pages.laporan = {
    render: async function (v) {
      var S = ERPH.S, f = { guru: '', penyelia: '', minggu_id: S.mingguSemasa || '', subjek: '', status: '', dari: '', hingga: '' }, d = null;
      var jenisAdmin = S.user.peranan === 'admin';
      // penyelia yang mempunyai guru di bawahnya (untuk penapis GB/admin)
      var penyeliaOpt = S.guru.filter(function (g) { return (g.peranan === 'admin' || g.peranan === 'penyelia') && S.guru.some(function (x) { return x.penyelia === g.emel; }); });

      async function load() { d = await ERPH.api('laporan', f); draw(); }

      function chart() {
        if (!d.siri.length) return '<div class="empty">' + UI.icon('chart') + 'Tiada data untuk dipaparkan.</div>';
        var max = Math.max.apply(null, d.siri.map(function (s) { return s.jumlah; }).concat([1])), H = 170;
        return '<div class="chart">' + d.siri.map(function (s) {
          var h = Math.round(s.jumlah / max * H);
          return '<div class="bar" title="Minggu ' + s.no + ': ' + s.jumlah + ' RPH"><div class="val">' + (s.jumlah || '') + '</div><div class="stackbar" style="height:' + (s.jumlah ? Math.max(h, 6) : 0) + 'px">' +
            (s.disahkan ? '<span class="c-sah" style="flex:' + s.disahkan + '"></span>' : '') + (s.menunggu ? '<span class="c-hantar" style="flex:' + s.menunggu + '"></span>' : '') +
            (s.betul ? '<span class="c-betul" style="flex:' + s.betul + '"></span>' : '') + (s.draf ? '<span class="c-draf" style="flex:' + s.draf + '"></span>' : '') + '</div><div class="lab">M' + esc(s.no) + '</div></div>';
        }).join('') + '</div><div class="legend"><span><i class="c-sah"></i>Disahkan</span><span><i class="c-hantar"></i>Menunggu</span><span><i class="c-betul"></i>Perlu pembetulan</span><span><i class="c-draf"></i>Draf</span></div>';
      }

      function remindText() {
        return 'Peringatan: RPH Minggu ' + d.minggu_rujukan_no + ' belum dihantar oleh:\n' + d.belum_hantar.map(function (g, i) { return (i + 1) + '. ' + g.nama; }).join('\n') + '\nSila hantar melalui SMART eRPH secepat mungkin. Terima kasih.';
      }

      function draw() {
        var k = d.kpi;
        v.innerHTML =
          '<div class="page-head"><div><div class="eyebrow">Modul laporan</div><h1>Laporan &amp; Analitik</h1><p>Statistik penyerahan dan pengesahan RPH, boleh ditapis dan dieksport. Gunakan senarai guru belum hantar untuk membuat makluman.</p></div>' +
          '<div class="actions"><button class="btn" data-x="csv" type="button">' + UI.icon('download') + 'CSV</button><button class="btn" data-x="pdf" type="button">' + UI.icon('pdf') + 'PDF</button></div></div>' +
          '<div class="card" style="margin-bottom:14px"><div class="card-h"><div><h2>Status Pengesahan Penyelia' + (d.minggu_rujukan_no ? ' — Minggu ' + esc(d.minggu_rujukan_no) : '') + '</h2>' +
          '<div class="small muted">' + (jenisAdmin ? 'Setiap penyelia (GPK) dan guru di bawah seliaannya. Merah = masih ada RPH menunggu disahkan.' : 'Status RPH guru di bawah seliaan anda.') + '</div></div></div>' +
          UI.penyeliaStatus(d.penyelia_status, { detail: true }) + '</div>' +
          '<div class="card" style="margin-bottom:14px"><div class="filters">' +
          (jenisAdmin ? '<div><label>Penyelia</label><select id="f-penyelia"><option value="">Semua penyelia</option>' + penyeliaOpt.map(function (g) { return '<option value="' + esc(g.emel) + '"' + (g.emel === f.penyelia ? ' selected' : '') + '>' + esc(g.nama) + '</option>'; }).join('') + '<option value="-"' + (f.penyelia === '-' ? ' selected' : '') + '>Tanpa penyelia</option></select></div>' : '') +
          '<div><label>Guru</label><select id="f-guru"><option value="">Semua guru</option>' + (d.guru_skop || S.guru).map(function (g) { return '<option value="' + esc(g.emel) + '"' + (g.emel === f.guru ? ' selected' : '') + '>' + esc(g.nama) + '</option>'; }).join('') + '</select></div>' +
          '<div><label>Minggu</label><select id="f-minggu"><option value="">Semua minggu</option>' + ERPH.weekOptions(f.minggu_id) + '</select></div>' +
          '<div><label>Subjek</label><input id="f-subjek" value="' + esc(f.subjek) + '" placeholder="Semua subjek" list="dl-sub"><datalist id="dl-sub">' + S.subjek.map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist></div>' +
          '<div><label>Status</label><select id="f-status">' + UI.options(['Draf', 'Dihantar', 'Disahkan', 'Perlu Pembetulan'], f.status, 'Semua status') + '</select></div>' +
          '<div><label>Dari</label><input type="date" id="f-dari" value="' + esc(f.dari) + '"></div><div><label>Hingga</label><input type="date" id="f-hingga" value="' + esc(f.hingga) + '"></div></div></div>' +
          '<div class="card" style="margin-bottom:14px"><div class="card-h"><h2>Ringkasan Sekolah</h2><span class="muted small">' + k.jumlah + ' rekod</span></div>' +
          '<div class="grid g5" style="margin-bottom:16px"><div class="kpi"><small>Guru terlibat</small><b>' + k.guru_terlibat + '</b></div><div class="kpi"><small>RPH dihantar</small><b>' + k.rph_dihantar + '</b></div>' +
          '<div class="kpi amber"><small>Menunggu pengesahan</small><b>' + k.menunggu + '</b></div><div class="kpi green"><small>Disahkan</small><b>' + k.disahkan + '</b></div><div class="kpi red"><small>Perlu pembetulan</small><b>' + k.betul + '</b></div></div>' + chart() + '</div>' +
          '<div class="card" style="margin-bottom:14px"><div class="card-h"><div><h2>Guru belum menghantar RPH' + (d.minggu_rujukan_no ? ' — Minggu ' + esc(d.minggu_rujukan_no) : '') + '</h2><div class="small muted">Guru dikira belum menghantar jika tiada RPH atau masih ada RPH yang belum dihantar bagi minggu itu.</div></div>' +
          (d.belum_hantar.length ? '<button class="btn sm" data-copy type="button">' + UI.icon('copy') + 'Salin peringatan</button>' : '') + '</div>' +
          (d.belum_hantar.length ? '<div class="mini-list" style="max-height:none">' + d.belum_hantar.map(function (g) {
            var wa = waLink(g.telefon, 'Assalamualaikum ' + g.nama + ', peringatan: sila hantar RPH Minggu ' + d.minggu_rujukan_no + ' melalui SMART eRPH. Terima kasih.');
            return '<div class="mini-item"><div><b>' + esc(g.nama) + '</b><small>' + esc(g.jawatan) + (jenisAdmin ? ' · Penyelia: ' + esc(g.penyelia_nama || 'tiada') : '') + (g.bilangan_jumlah ? ' · ' + g.bilangan_dihantar + ' / ' + g.bilangan_jumlah + ' RPH dihantar, ' + g.bilangan_draf + ' draf belum dihantar' : ' · tiada RPH') + '</small></div>' +
              (wa ? '<a class="btn sm" href="' + esc(wa) + '" target="_blank" rel="noopener">' + UI.icon('message') + 'WhatsApp</a>' : '<span class="small muted">tiada no. telefon</span>') + '</div>';
          }).join('') + '</div>' : '<div class="alert ok">' + UI.icon('check') + '<div class="grow">Semua guru dalam skop anda telah menghantar RPH bagi minggu ini.</div></div>') + '</div>' +
          '<div class="card"><div class="card-h"><h2>Senarai RPH</h2><span class="muted small">' + (d.jumlah_senarai > d.senarai.length ? 'Memaparkan ' + d.senarai.length + ' terkini daripada ' + d.jumlah_senarai : d.jumlah_senarai + ' rekod') + '</span></div>' +
          (d.senarai.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Minggu</th><th>Tarikh</th><th>Guru</th><th>Subjek</th><th>Kelas</th><th>Masa</th><th>Status</th></tr></thead><tbody>' +
            d.senarai.map(function (r) { return '<tr><td>' + esc(r.minggu_no) + '</td><td>' + esc(UI.fmtDate(r.tarikh)) + '</td><td>' + esc(r.guru_nama) + '</td><td>' + esc(r.subjek) + '</td><td>' + esc(r.kelas) + '</td><td class="mono">' + esc(r.masa_mula) + '–' + esc(r.masa_tamat) + '</td><td>' + UI.statusChip(r.status) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="empty">Tiada rekod untuk penapis ini.</div>') + '</div>';
      }

      v.addEventListener('change', function (e) {
        var map = { 'f-penyelia': 'penyelia', 'f-guru': 'guru', 'f-minggu': 'minggu_id', 'f-subjek': 'subjek', 'f-status': 'status', 'f-dari': 'dari', 'f-hingga': 'hingga' };
        if (map[e.target.id]) { f[map[e.target.id]] = e.target.value; load(); }
      });
      UI.on(v, 'click', '[data-copy]', function () {
        var t = remindText();
        (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { UI.toast('Peringatan disalin. Tampal ke kumpulan WhatsApp.', 'ok'); }, function () {
          UI.modal({ title: 'Salin peringatan', body: '<textarea rows="8" readonly onfocus="this.select()">' + esc(t) + '</textarea>' });
        });
      });
      UI.on(v, 'click', '[data-x]', function (e, b) {
        var kind = b.dataset.x, name = Templates.safeName('Laporan RPH ' + S.tetapan.nama_sekolah);
        if (kind === 'csv') {
          var rows = [['Minggu', 'Tarikh', 'Guru', 'Subjek', 'Kelas', 'Masa Mula', 'Masa Tamat', 'Status', 'Ulasan']].concat(d.senarai.map(function (r) { return [r.minggu_no, r.tarikh, r.guru_nama, r.subjek, r.kelas, r.masa_mula, r.masa_tamat, r.status, r.ulasan]; }));
          UI.download(name + '.csv', UI.toCSV(rows), 'text/csv;charset=utf-8'); return;
        }
        UI.run(b, async function () {
          var k = d.kpi, th = 'border:1px solid #999;padding:5px 7px;background:#eef3f6;text-align:left;font-size:11px', td = 'border:1px solid #bbb;padding:5px 7px;font-size:11px';
          var html = '<div style="font-family:Plus Jakarta Sans,Arial,sans-serif;color:#111"><div style="text-align:center;margin-bottom:12px"><div style="font-weight:800;font-size:16px">' + esc(S.tetapan.nama_sekolah.toUpperCase()) + '</div><div style="font-size:13px;font-weight:700">Laporan Penghantaran RPH</div><div style="font-size:11px;color:#555">Dijana ' + esc(UI.fmtDate(S.hariIni)) + '</div></div>' +
            '<p style="font-size:12px"><b>Guru terlibat:</b> ' + k.guru_terlibat + ' &nbsp; <b>Dihantar:</b> ' + k.rph_dihantar + ' &nbsp; <b>Menunggu:</b> ' + k.menunggu + ' &nbsp; <b>Disahkan:</b> ' + k.disahkan + ' &nbsp; <b>Pembetulan:</b> ' + k.betul + '</p>' +
            (d.belum_hantar.length ? '<p style="font-size:12px"><b>Belum menghantar (Minggu ' + esc(d.minggu_rujukan_no) + '):</b> ' + d.belum_hantar.map(function (g) { return esc(g.nama); }).join('; ') + '</p>' : '') +
            '<table style="width:100%;border-collapse:collapse"><thead><tr>' + ['Minggu', 'Tarikh', 'Guru', 'Subjek', 'Kelas', 'Status'].map(function (h) { return '<th style="' + th + '">' + h + '</th>'; }).join('') + '</tr></thead><tbody>' +
            d.senarai.map(function (r) { return '<tr><td style="' + td + '">' + esc(r.minggu_no) + '</td><td style="' + td + '">' + esc(UI.fmtDate(r.tarikh)) + '</td><td style="' + td + '">' + esc(r.guru_nama) + '</td><td style="' + td + '">' + esc(r.subjek) + '</td><td style="' + td + '">' + esc(r.kelas) + '</td><td style="' + td + '">' + esc(r.status) + '</td></tr>'; }).join('') + '</tbody></table></div>';
          var pdf = await Templates.htmlToPdf(html, 'p'); pdf.save(name + '.pdf');
        }).catch(function () { });
      });
      await load();
    }
  };
})();
