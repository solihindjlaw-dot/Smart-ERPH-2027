/* Halaman: Dashboard */
(function () {
  'use strict';
  var esc = UI.esc;

  ERPH.pages.dashboard = {
    render: async function (v) {
      var S = ERPH.S, d = await ERPH.api('dashboard', {}), u = S.user, m = d.minggu;
      var p = d.prestasi, sy = d.saya;
      var skopLabel = d.skop === 'sekolah' ? 'Seluruh sekolah' : d.skop === 'selia' ? 'Guru di bawah seliaan anda' : 'Anda';
      var maxHari = Math.max(1, Math.max.apply(null, d.hari.map(function (x) { return x.jumlah; }).concat([1])));

      var alerts = '';
      if (d.tertunggak.length) {
        alerts += '<div class="alert err" style="margin-bottom:14px">' + UI.icon('alert') + '<div class="grow"><b>RPH tertunggak</b>' +
          d.tertunggak.map(function (id) { var mm = ERPH.mingguById(id); return mm ? 'Minggu ' + mm.no : ''; }).join(', ') +
          ' telah ditutup tetapi RPH anda belum lengkap dihantar. Sila lengkapkan segera.</div><a class="btn sm" href="#/rph">Isi RPH</a></div>';
      }
      if (d.menunggu_semak) {
        alerts += '<div class="alert warn" style="margin-bottom:14px">' + UI.icon('shield') + '<div class="grow"><b>' + d.menunggu_semak + ' RPH menunggu pengesahan anda</b>Semak dan sahkan atau kembalikan dengan ulasan.</div><a class="btn sm" href="#/pengesahan">Buka pengesahan</a></div>';
      }

      var hariBars = d.hari.map(function (x) {
        var h = Math.round(x.jumlah / maxHari * 100);
        return '<div class="d"><div class="col" style="height:' + (x.jumlah ? Math.max(h, 8) : 4) + '%" title="' + esc(UI.fmtDayName(x.tarikh)) + ': ' + x.jumlah + ' RPH">' +
          (x.disahkan ? '<span class="s-sah" style="flex:' + x.disahkan + '"></span>' : '') + (x.menunggu ? '<span class="s-hantar" style="flex:' + x.menunggu + '"></span>' : '') +
          (x.betul ? '<span class="s-betul" style="flex:' + x.betul + '"></span>' : '') + (x.draf ? '<span class="s-draf" style="flex:' + x.draf + '"></span>' : '') +
          '</div><small>' + esc(UI.HARI_S[x.hari]) + '</small></div>';
      }).join('');

      var sched = '';
      if (!d.jadual_hari_ini.length) {
        sched = '<div class="empty">' + UI.icon('calendar') + (d.hujung_minggu ? 'Hari ini hujung minggu — tiada sesi pengajaran.' : 'Tiada slot pada jadual anda hari ini. <a href="#/jadual">Isi Jadual Waktu</a>') + '</div>';
      } else {
        sched = d.jadual_hari_ini.map(function (s) {
          var act = '';
          if (s.jenis === 'relief') act = '<span class="chip amber">Relief</span>';
          else if (s.rph_id) act = UI.statusChip(s.rph_status);
          else act = '<button class="btn sm" data-prefill type="button" data-mula="' + esc(s.masa_mula) + '" data-tamat="' + esc(s.masa_tamat) + '" data-subjek="' + esc(s.subjek) + '" data-kelas="' + esc(s.kelas) + '">' + UI.icon('plus') + 'Isi RPH</button>';
          return '<div class="sched-row"><div class="t">' + esc(s.masa_mula) + '<small>' + esc(s.masa_tamat) + '</small></div><div><b>' + esc(s.subjek || 'Slot') + '</b>' +
            '<div class="sub">' + esc([s.kelas, s.catatan].filter(Boolean).join(' · ')) + (UI.durasi(s.masa_mula, s.masa_tamat) ? ' · ' + UI.durasi(s.masa_mula, s.masa_tamat) : '') + '</div></div><div>' + act + '</div></div>';
        }).join('');
      }

      v.innerHTML = alerts +
        '<div class="dash-top">' +
        '<div class="card welcome">' + UI.avatar(u, '') + '<div><div class="eyebrow">Selamat datang</div><h1>SMART eRPH ' + esc(S.tetapan.nama_sekolah) + '</h1>' +
        '<div class="meta"><b>' + esc(u.nama) + '</b><span class="chip">' + esc(u.jawatan) + '</span>' + (u.peranan !== 'guru' ? '<span class="chip teal">' + UI.jawatanPeranan(u.peranan) + '</span>' : '') + '</div></div></div>' +
        '<div class="card weekcard"><div class="eyebrow">Minggu persekolahan</div>' + (m ? '<b>Minggu ' + esc(m.no) + '</b><small>' + esc(UI.fmtRange(m.mula, m.tamat)) + (m.status === 'Tutup' ? ' · Ditutup' : '') + '</small>' : '<b>—</b><small>Belum ditetapkan</small>') + '</div>' +
        '<div class="card"><div class="eyebrow">Hari ini</div><b style="font-size:20px;color:var(--navy);display:block;margin:4px 0 2px">' + esc(UI.fmtDayName(d.hari_ini)) + '</b><small class="muted">' + esc(UI.fmtDate(d.hari_ini)) + '</small></div>' +
        '</div>' +

        '<div class="tiles">' +
        '<a class="tile" href="#/rph"><span class="ti">' + UI.icon('edit') + '</span><b>Isi RPH</b><small>' + (m ? 'Minggu ' + esc(m.no) : 'Rancangan harian') + '</small></a>' +
        '<a class="tile" href="#/jadual"><span class="ti">' + UI.icon('calendar') + '</span><b>Jadual Waktu</b><small>Urus slot mengajar</small></a>' +
        '<a class="tile" href="#/relief">' + (d.relief_hari_ini ? '<span class="count">' + d.relief_hari_ini + '</span>' : '') + '<span class="ti">' + UI.icon('users') + '</span><b>Guru Relief</b><small>' + (d.relief_hari_ini ? d.relief_hari_ini + ' tugasan hari ini' : 'Tugasan ganti') + '</small></a>' +
        (ERPH.isReviewer() ? '<a class="tile" href="#/laporan"><span class="ti">' + UI.icon('chart') + '</span><b>Laporan</b><small>Analisis penghantaran</small></a>' :
          '<a class="tile" href="#/pbd"><span class="ti">' + UI.icon('clipboard') + '</span><b>Perkembangan Murid</b><small>Isi TP murid</small></a>') +
        '</div>' +

        '<div class="dash-mid">' +
        '<div class="card perf"><span class="eyebrow">' + (d.skop === 'peribadi' ? 'Gambaran peribadi' : 'Gambaran sekolah · ' + esc(skopLabel)) + '</span><h2>Prestasi RPH Minggu Ini</h2>' +
        '<div class="perf-grid">' +
        '<div class="perf-box"><div class="lbl">RPH disahkan</div><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><div class="bignum">' + p.disahkan + '</div>' +
        '<div class="ring" style="--p:' + p.peratus + '"><i>' + p.peratus + '%</i></div></div>' +
        '<div class="small" style="color:#b7cbdc;margin-top:8px">' + (m ? 'Minggu ' + esc(m.no) + ' · ' : '') + p.guru_hantar + ' daripada ' + p.guru_jumlah + ' guru telah menghantar RPH seminggu penuh</div></div>' +
        '<div class="perf-box"><div class="lbl">Penyemakan mengikut hari</div>' + (d.hari.length ? '<div class="daybars">' + hariBars + '</div>' : '<div class="small" style="color:#9fc4d8;margin-top:10px">Tiada minggu aktif.</div>') + '</div>' +
        '<div class="perf-box" style="grid-column:1/-1"><div class="lbl">Pengesahan</div><div class="trio"><div><b>' + p.disahkan + '</b><small>Disahkan</small></div><div><b>' + p.menunggu + '</b><small>Menunggu</small></div><div><b>' + p.betul + '</b><small>Pembetulan</small></div></div></div>' +
        '</div><div class="perf-foot"><span>' + esc(u.nama) + '</span><span>' + p.jumlah + ' RPH minggu ini</span></div></div>' +

        '<div class="stack">' +
        '<div class="card"><div class="card-h"><h2>Status RPH Minggu Ini</h2><span class="chip">' + sy.jumlah + ' RPH</span></div>' +
        '<div class="statgrid"><div class="stat"><small>Jumlah RPH</small><b>' + sy.jumlah + '</b></div><div class="stat"><small>Draf</small><b>' + sy.draf + '</b></div>' +
        '<div class="stat s-sah"><small>Disahkan</small><b>' + sy.disahkan + '</b></div><div class="stat s-hantar"><small>Menunggu pengesahan</small><b>' + sy.menunggu + '</b></div>' +
        '<div class="stat s-betul"><small>Perlu pembetulan</small><b>' + sy.betul + '</b></div><div class="stat dark"><small>Tugas relief hari ini</small><b>' + d.relief_hari_ini + '</b></div></div></div>' +
        '<div class="card"><div class="card-h"><h2>Pengumuman</h2>' + UI.icon('megaphone') + '</div>' +
        (d.pengumuman.length ? '<div class="stack-s">' + d.pengumuman.map(function (a) {
          return '<div class="ann"><b>' + esc(a.tajuk) + '</b>' + (a.kandungan ? '<p>' + esc(a.kandungan) + '</p>' : '') + '<small>' + esc(UI.fmtStamp(a.tarikh)) + ' · ' + esc(a.oleh) + '</small></div>';
        }).join('') + '</div>' : '<div class="empty" style="padding:14px">Tiada pengumuman buat masa ini.</div>') + '</div>' +
        '</div></div>' +

        (d.penyelia_status ? '<div class="card" style="margin-bottom:14px"><div class="card-h"><div><h2>' + (d.skop === 'sekolah' ? 'Pengesahan oleh Penyelia' : 'Status Pengesahan Saya') + (m ? ' — Minggu ' + esc(m.no) : '') + '</h2>' +
          '<div class="small muted">' + (d.skop === 'sekolah' ? 'Penyelia (GPK) yang masih ada RPH guru bawahan menunggu pengesahan.' : 'RPH guru di bawah seliaan anda.') + '</div></div><a class="eyebrow" href="#/laporan">Butiran →</a></div>' +
          (d.skop === 'sekolah' && d.penyelia_status.some(function (x) { return x.status === 'belum_sahkan'; })
            ? '<div class="alert warn" style="margin-bottom:10px">' + UI.icon('alert') + '<div class="grow"><b>' + d.penyelia_status.filter(function (x) { return x.status === 'belum_sahkan'; }).length + ' penyelia belum selesai mengesahkan RPH minggu ini</b>' + d.penyelia_status.filter(function (x) { return x.status === 'belum_sahkan'; }).map(function (x) { return esc(x.nama); }).join('; ') + '</div></div>' : '') +
          UI.penyeliaStatus(d.penyelia_status) + '</div>' : '') +

        '<div class="card"><div class="card-h"><h2>Jadual Hari Ini</h2><a class="eyebrow" href="#/jadual">Buka jadual →</a></div>' + sched + '</div>';

      UI.on(v, 'click', '[data-prefill]', function (e, b) {
        sessionStorage.setItem('erph_prefill', JSON.stringify({
          tarikh: d.hari_ini, masa_mula: b.dataset.mula, masa_tamat: b.dataset.tamat, subjek: b.dataset.subjek, kelas: b.dataset.kelas, minggu_id: m ? m.id : ''
        }));
        ERPH.go('#/rph');
      });
    }
  };
})();
