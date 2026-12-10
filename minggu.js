/* Halaman: RPH Mengikut Minggu — gabungan semua RPH seorang guru pada satu minggu (templat rasmi + pengesahan & ulasan pentadbir) */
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

      /** Senarai RPH minggu ini, diisih ikut tarikh & masa, lengkap dengan nama guru/minggu untuk templat. */
      function senarai() {
        var m = ERPH.mingguById(mid), nama = ERPH.guruNama(guru);
        return res.rph.slice().sort(function (a, b) { return (a.tarikh + a.masa_mula) < (b.tarikh + b.masa_mula) ? -1 : 1; })
          .map(function (r) { return Object.assign({ guru_nama: nama, minggu_no: m ? m.no : '' }, r); });
      }
      /** Dokumen gabungan: halaman ringkasan + satu halaman bagi setiap RPH (templat rasmi dengan blok pengesahan). */
      function dokumen() {
        var m = ERPH.mingguById(mid), gu = S.guru.filter(function (g) { return g.emel === guru; })[0] || S.user, list = senarai();
        var tt = res.tandatangan || {};
        var info = { guru_nama: ERPH.guruNama(guru), jawatan: gu.jawatan || '', sekolah: S.tetapan.nama_sekolah, minggu_no: m ? m.no : '', mula: m ? m.mula : '', tamat: m ? m.tamat : '', tandatangan: tt };
        return [Templates.ringkasanMingguHtml(info, list)].concat(list.map(function (r) { return Templates.rphHtml(r, { pengesahan: true, tandatangan: tt[r.disemak_emel] }); }));
      }
      function namaFail() { var m = ERPH.mingguById(mid); return Templates.safeName('RPH Minggu ' + (m ? m.no : '') + ' ' + ERPH.guruNama(guru)); }

      function draw() {
        var m = ERPH.mingguById(mid), list = res.rph, n = list.length;
        var st = { s: 0, t: 0, b: 0, d: 0 };
        list.forEach(function (r) { if (r.status === 'Disahkan') st.s++; else if (r.status === 'Dihantar') st.t++; else if (r.status === 'Perlu Pembetulan') st.b++; else st.d++; });
        var docs = n ? dokumen() : [];
        v.innerHTML =
          '<div class="page-head"><div><div class="eyebrow">Sejarah RPH</div><h1>RPH Mengikut Minggu</h1><p>Semua RPH seorang guru pada satu minggu, digabungkan dalam templat rasmi sekolah bersama pengesahan, ulasan dan tandatangan digital pentadbir. Muat turun sebagai satu PDF atau cetak.</p></div>' +
          '<div class="actions">' + (optGuru.length ? '<select id="sel-guru" style="width:auto;max-width:260px">' + optGuru.map(function (g) { return '<option value="' + esc(g.emel) + '"' + (g.emel === guru ? ' selected' : '') + '>' + esc(g.nama) + (g.emel === S.user.emel ? ' (saya)' : '') + '</option>'; }).join('') + '</select>' : '') +
          '<select id="sel-minggu" style="width:auto;max-width:330px">' + ERPH.weekOptions(mid) + '</select>' +
          '<button class="btn" data-print type="button"' + (n ? '' : ' disabled') + '>' + UI.icon('printer') + 'Cetak</button>' + '<button class="btn primary" data-pdf type="button"' + (n ? '' : ' disabled') + '>' + UI.icon('pdf') + 'Muat turun PDF</button></div></div>' +
          '<div class="card" style="margin-bottom:14px"><div class="small muted">Minggu ' + esc(m ? m.no : '') + (m ? ' · ' + esc(UI.fmtRange(m.mula, m.tamat)) : '') + ' · ' + esc(ERPH.guruNama(guru)) + '</div>' +
          '<div class="small" style="margin-top:4px"><b>' + n + '</b> RPH · ' + st.s + ' disahkan · ' + st.t + ' menunggu pengesahan · ' + st.b + ' perlu pembetulan · ' + st.d + ' draf</div></div>' +
          (n ? docs.map(function (h) { return '<div class="paper">' + h + '</div>'; }).join('') : '<div class="card"><div class="empty">' + UI.icon('table') + 'Tiada RPH untuk minggu ini.</div></div>');
      }

      v.addEventListener('change', function (e) {
        if (e.target.id === 'sel-minggu') { mid = e.target.value; load(); }
        if (e.target.id === 'sel-guru') { guru = e.target.value; load(); }
      });
      UI.on(v, 'click', '[data-print]', function () {
        var docs = dokumen();
        Templates.print(docs.map(function (h, i) { return '<div' + (i < docs.length - 1 ? ' class="pb"' : '') + '>' + h + '</div>'; }).join(''), namaFail());
      });
      UI.on(v, 'click', '[data-pdf]', function (e, b) {
        UI.run(b, async function () {
          var docs = dokumen(), pdf = await Templates.htmlListToPdf(docs, 'p', function (i, t) { b.setAttribute('title', 'Menjana ' + i + '/' + t); });
          pdf.save(namaFail() + '.pdf'); UI.toast('PDF dimuat turun (' + docs.length + ' halaman).', 'ok');
        }).catch(function () { });
      });
      await load();
    }
  };
})();
