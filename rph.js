/* Halaman: Pengisian RPH */
(function () {
  'use strict';
  var esc = UI.esc;

  function nk(s) { return String(s || '').toLowerCase().replace(/\s+/g, ' ').trim(); }

  /** Blok butiran RPH (dipakai juga oleh halaman lain) */
  function detailHtml(r) {
    function item(l, t) { return '<div><dt>' + l + '</dt><dd>' + (esc(t) || '—') + '</dd></div>'; }
    var jawi = r.templat === 'JAWI' || r.templat === 'ARAB';
    return '<dl class="rph-detail" style="margin-bottom:0">' + item('Tajuk / Tema / Bidang', r.tajuk) + item('Standard Kandungan', r.standard_kandungan) + item('Standard Pembelajaran', r.standard_pembelajaran) +
      item('Objektif Pembelajaran', r.objektif) + (jawi ? '' : item('Kriteria Kejayaan', r.kriteria)) +
      item('Aktiviti PdPc', [r.aktiviti, r.aktiviti_pengembangan].filter(Boolean).join('\n')) + item('Refleksi', r.refleksi) + '</dl>';
  }
  ERPH.rphDetailHtml = detailHtml;

  /** Muat turun PDF RPH (dirender daripada templat BM/BI/Jawi/Arab) */
  ERPH.rphPdf = async function (r, opt) {
    opt = opt || {};
    var html = Templates.rphHtml(r, { sekolah: ERPH.S.tetapan.nama_sekolah, moto: ERPH.S.tetapan.moto });
    var pdf = await Templates.htmlToPdf(html, 'p'), name = Templates.safeName('RPH ' + r.tarikh + ' ' + r.subjek + ' ' + r.kelas) + '.pdf';
    if (opt.drive) {
      if (ERPH.isDemo) return { demo: true };
      return ERPH.api('rph.simpanDrive', { id: r.id, pdf_base64: Templates.pdfBase64(pdf) }, { quiet: !!opt.quiet });
    }
    pdf.save(name);
    return { nama: name };
  };

  ERPH.pages.rph = {
    detailHtml: detailHtml,
    render: async function (v, ctx) {
      var S = ERPH.S, me = S.user;
      var mid = (ctx.params && ctx.params.get('m')) || S.mingguSemasa || (S.minggu.length ? S.minggu[S.minggu.length - 1].id : '');
      var pre = null;
      try { pre = JSON.parse(sessionStorage.getItem('erph_prefill') || 'null'); sessionStorage.removeItem('erph_prefill'); } catch (e) { pre = null; }
      if (pre && pre.minggu_id) mid = pre.minggu_id;
      var res = { rph: [], kunci: '', tertunggak: false }, open = {};

      if (!S.minggu.length) {
        v.innerHTML = '<div class="page-head"><div><div class="eyebrow">Modul RPH</div><h1>Pengisian RPH</h1></div></div><div class="alert warn">' + UI.icon('alert') + '<div class="grow"><b>Minggu persekolahan belum ditetapkan</b>Minta pentadbir menambah minggu persekolahan dalam Tetapan.</div></div>';
        return;
      }

      async function load() { res = await ERPH.api('rph.senarai', { minggu_id: mid }); draw(); }

      function btns(r) {
        var edit = r.status === 'Draf' || r.status === 'Perlu Pembetulan', b = '';
        if (edit) b += '<button class="btn sm" data-a="edit" type="button">' + UI.icon('edit') + 'Kemas Kini</button>' + (r.status === 'Perlu Pembetulan' ? '<button class="btn sm teal" data-a="hantar" type="button">' + UI.icon('send') + 'Hantar Semula</button>' : '');
        else b += '<button class="btn sm" data-a="lihat" type="button">' + UI.icon('eye') + (open[r.id] ? 'Tutup' : 'Lihat') + '</button>';
        if (r.status === 'Dihantar') b += '<button class="btn sm" data-a="tarik" type="button">' + UI.icon('undo') + 'Tarik Balik</button>';
        b += '<button class="btn sm" data-a="refleksi" type="button">' + UI.icon('message') + 'Refleksi</button>';
        b += '<button class="btn sm" data-a="pbd" type="button">' + UI.icon('clipboard') + 'PBD</button><button class="btn sm" data-a="pdf" type="button">' + UI.icon('pdf') + 'PDF</button>' +
          '<button class="btn sm" data-a="drive" type="button">' + UI.icon('cloud') + 'Simpan ke Drive</button>';
        if (edit) b += '<button class="btn sm danger icon" data-a="padam" type="button" title="Padam" aria-label="Padam">' + UI.icon('trash') + '</button>';
        return b;
      }

      // Penghantaran dibuat sekali bagi seminggu penuh; penyelia hanya menerima RPH selepas butang ini ditekan
      function hantarBanner(m, st, locked) {
        if (!st.j) return '';
        var belum = st.draf + st.betul;
        if (belum) {
          return '<div class="alert info" style="margin-bottom:14px">' + UI.icon('send') + '<div class="grow"><b>' + belum + ' RPH belum dihantar</b>Isi semua RPH minggu ini, kemudian hantar sekali gus. Penyelia hanya menerima RPH selepas anda menekan <b>Hantar Minggu Ini</b>.</div>' +
            '<button class="btn primary" data-top="hantarMinggu" type="button">' + UI.icon('send') + 'Hantar Minggu Ini</button></div>';
        }
        return '<div class="alert ok" style="margin-bottom:14px">' + UI.icon('check') + '<div class="grow"><b>RPH Minggu ' + esc(m ? m.no : '') + ' telah dihantar</b>Semua ' + st.j + ' RPH sudah sampai kepada penyelia. Gunakan <i>Tarik Balik</i> pada RPH jika perlu mengubah suai.</div></div>';
      }

      function draw() {
        var m = ERPH.mingguById(mid), list = res.rph, locked = !!res.kunci;
        var st = { j: list.length, sah: 0, tunggu: 0, betul: 0, draf: 0 };
        list.forEach(function (r) { if (r.status === 'Disahkan') st.sah++; else if (r.status === 'Dihantar') st.tunggu++; else if (r.status === 'Perlu Pembetulan') st.betul++; else st.draf++; });
        var pct = st.j ? Math.round((st.sah + st.tunggu) / st.j * 100) : 0;
        v.innerHTML =
          '<div class="page-head"><div><div class="eyebrow">Modul RPH</div><h1>Pengisian RPH</h1><p>Pilih minggu persekolahan, kemudian tambah penyerahan RPH untuk setiap waktu mengajar.</p></div>' +
          '<div class="actions"><select id="sel-minggu" style="width:auto;max-width:330px">' + ERPH.weekOptions(mid) + '</select>' +
          '<button class="btn" data-top="salin" type="button"' + (locked ? ' disabled' : '') + '>' + UI.icon('copy') + 'Salin Minggu Lepas</button>' +
          '<button class="btn" data-top="jana" type="button"' + (locked ? ' disabled' : '') + ' title="Jana draf RPH daripada Jadual Waktu">' + UI.icon('wand') + 'Jana dari Jadual</button>' +
          '<button class="btn primary" data-top="tambah" type="button"' + (locked ? ' disabled' : '') + '>' + UI.icon('plus') + 'Tambah RPH</button></div></div>' +
          (locked ? '<div class="alert warn" style="margin-bottom:14px">' + UI.icon('lock') + '<div class="grow"><b>Minggu dikunci</b>' + esc(res.kunci) + '</div></div>' : '') +
          (res.tertunggak ? '<div class="alert err" style="margin-bottom:14px">' + UI.icon('alert') + '<div class="grow"><b>Minggu ini telah ditutup — RPH anda belum lengkap</b>Anda masih dibenarkan mengisi dan menghantar RPH untuk minggu ini. Sila lengkapkan segera.</div></div>' : '') +
          '<div class="card" style="margin-bottom:14px"><div class="weekhead"><div><div class="eyebrow">Minggu ' + esc(m ? m.no : '') + ' · ' + (m && m.status === 'Tutup' ? 'Tutup' : 'Buka') + '</div>' +
          '<h2 style="font-size:19px;margin:3px 0">' + esc(m ? UI.fmtRange(m.mula, m.tamat).replace(/ – /, ' – ') : '') + '</h2>' +
          '<div class="small muted">' + st.j + ' RPH · ' + st.tunggu + ' menunggu · ' + st.sah + ' disahkan · ' + st.betul + ' perlu pembetulan · ' + st.draf + ' draf</div></div>' +
          '<div class="prog"><div class="row" style="justify-content:space-between;margin-bottom:5px"><span>Kemajuan penyerahan</span><b>' + pct + '%</b></div><div class="progress"><i style="width:' + pct + '%"></i></div></div></div></div>' +
          hantarBanner(m, st, locked) +
          (list.length ? list.map(function (r) {
            return '<div class="rph-item" data-id="' + esc(r.id) + '"><div class="top-line"><h3>' + esc(r.subjek) + '</h3><span class="muted small">' + esc(r.kelas) + '</span>' + UI.statusChip(r.status) +
              (r.pdf_url ? '<a class="chip teal" href="' + esc(r.pdf_url) + '" target="_blank" rel="noopener">' + UI.icon('cloud') + 'Di Drive</a>' : '') + '</div>' +
              '<div class="meta mono">' + esc(UI.fmtDate(r.tarikh)) + ', ' + esc(UI.fmtDayName(r.tarikh).toLowerCase()) + ' · ' + esc(r.masa_mula) + '–' + esc(r.masa_tamat) + (UI.durasi(r.masa_mula, r.masa_tamat) ? ' · ' + UI.durasi(r.masa_mula, r.masa_tamat) : '') + '</div>' +
              (r.ulasan ? '<div class="ulasan' + (r.status === 'Disahkan' ? ' ok' : '') + '" style="margin-top:10px"><b>Ulasan ' + esc(r.disemak_oleh || 'pentadbir') + ':</b> ' + esc(r.ulasan) + '</div>' : '') +
              '<div class="btns">' + btns(r) + '</div>' + (open[r.id] ? '<div style="margin-top:12px;border-top:1px dashed var(--line-2);padding-top:6px">' + detailHtml(r) + '</div>' : '') + '</div>';
          }).join('') : '<div class="card"><div class="empty">' + UI.icon('edit') + 'Belum ada RPH untuk minggu ini.<br>Tekan <b>Tambah RPH</b>, atau <b>Jana dari Jadual</b> / <b>Salin Minggu Lepas</b> untuk mula dengan cepat.</div></div>');
      }

      // ---------------------------------------------------------- editor RPH
      function openEditor(r, def) {
        var m = ERPH.mingguById(mid);
        var d = r || Object.assign({ tarikh: (S.hariIni >= m.mula && S.hariIni <= m.tamat) ? S.hariIni : m.mula, masa_mula: '07:30', masa_tamat: '08:30', subjek: '', tahun: '', kelas: '', tulisan: 'Rumi', templat: 'BM',
          tajuk: '', standard_kandungan: '', standard_pembelajaran: '', objektif: '', kriteria: '', aktiviti: '', refleksi: '' }, def || {});
        // RPH lama yang masih ada 'pengembangan' digabungkan ke dalam satu Aktiviti PdPc supaya tiada kandungan hilang
        if (d.aktiviti_pengembangan) { d = Object.assign({}, d, { aktiviti: [d.aktiviti, d.aktiviti_pengembangan].filter(Boolean).join('\n'), aktiviti_pengembangan: '' }); }
        if (def && def.subjek) d.templat = ERPH_CORE.util.teka_templat(def.subjek);
        var templatManual = !!r;
        var pustakaRingkas = null;

        function ta(name, label, rows, hint) {
          return '<div class="field full" data-w="' + name + '"><label>' + label + '</label><textarea name="' + name + '" rows="' + rows + '" class="' + (d.tulisan !== 'Rumi' ? 'rtl' : '') + '">' + esc(d[name]) + '</textarea>' + (hint ? '<div class="hint">' + hint + '</div>' : '') + '</div>';
        }
        var tahunOpt = ['1', '2', '3', '4', '5', '6', 'Prasekolah'];
        // Subjek: senarai pilihan (DSKP dahulu) supaya nama subjek sentiasa sepadan dengan Pustaka
        function subjekHtml(selected) { return UI.subjekOptions(selected, pustakaRingkas, S.subjek); }
        var body = '<datalist id="dl-kel">' + S.kelas.map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>' +
          '<form id="f-rph" autocomplete="off"><div class="fgrid c3">' +
          '<div class="field"><label>Tarikh</label><input type="date" name="tarikh" value="' + esc(d.tarikh) + '" min="' + esc(m.mula) + '" max="' + esc(m.tamat) + '" required></div>' +
          '<div class="field"><label>Masa mula</label><input type="time" name="masa_mula" value="' + esc(d.masa_mula) + '" required></div>' +
          '<div class="field"><label>Masa tamat</label><input type="time" name="masa_tamat" value="' + esc(d.masa_tamat) + '" required></div>' +
          '<div class="field"><label>Subjek</label><select name="subjek" required>' + subjekHtml(d.subjek) + '</select>' +
          '<input name="subjek_lain" placeholder="Taip nama subjek" hidden style="margin-top:6px"><div class="hint" id="sub-hint" style="color:var(--amber, #b45309)"></div></div>' +
          '<div class="field"><label>Tahun</label><select name="tahun">' + UI.options(tahunOpt, d.tahun, '— pilih —') + '</select></div>' +
          '<div class="field"><label>Kelas</label><input name="kelas" list="dl-kel" value="' + esc(d.kelas) + '" placeholder="cth: 1 Alamanda" required></div>' +
          '<div class="field" style="grid-column:span 2"><label>Tulisan kandungan</label><div class="seg" id="seg-tulisan">' + ['Rumi', 'Arab', 'Jawi'].map(function (t) { return '<button type="button" data-t="' + t + '" class="' + (d.tulisan === t ? 'on' : '') + '">' + t + '</button>'; }).join('') + '</div><input type="hidden" name="tulisan" value="' + esc(d.tulisan) + '"></div>' +
          '<div class="field"><label>Templat PDF</label><select name="templat">' + UI.options([{ v: 'BM', l: 'Bahasa Melayu' }, { v: 'BI', l: 'Bahasa Inggeris' }, { v: 'JAWI', l: 'Jawi' }, { v: 'ARAB', l: 'Arab' }], d.templat) + '</select></div></div>' +
          '<div class="stdpick"><div class="row between"><div><b style="color:var(--navy);font-size:13px">Pustaka Standard (DSKP)</b><div class="hint" style="margin:0">Pilih standard daripada DSKP — teks akan dimasukkan ke medan di bawah.</div></div><button class="btn sm" type="button" id="btn-pus">' + UI.icon('book') + 'Pilih standard</button></div><div id="pus-box" hidden></div></div>' +
          '<div class="fgrid">' + ta('tajuk', 'Tajuk / Tema / Bidang', 2) + ta('standard_kandungan', 'Standard Kandungan', 3) + ta('standard_pembelajaran', 'Standard Pembelajaran', 4) +
          ta('objektif', 'Objektif Pembelajaran', 3, 'cth: Pada akhir pembelajaran, murid dapat…') + ta('kriteria', 'Kriteria Kejayaan', 3, 'Dicetak pada templat BM &amp; BI sahaja.') +
          ta('aktiviti', 'Aktiviti PdPc', 9, 'Langkah-langkah aktiviti pengajaran dan pembelajaran (dari awal hingga akhir).') +
          ta('refleksi', 'Refleksi', 3, 'Boleh diisi selepas pengajaran selesai.') + '</div></form>';

        var modal = UI.modal({
          title: r ? 'Kemas kini RPH' : 'Tambah RPH', wide: true, sticky: true, body: body,
          footer: '<button class="btn" data-close type="button">Batal</button><button class="btn primary" data-save="draf" type="button">' + (r && r.status === 'Perlu Pembetulan' ? 'Simpan' : 'Simpan Draf') + '</button>' + (r && r.status === 'Perlu Pembetulan' ? '<button class="btn teal" data-save="hantar" type="button">' + UI.icon('send') + 'Simpan &amp; Hantar Semula</button>' : '')
        });
        var f = modal.el.querySelector('#f-rph');
        function setTulisan(t) {
          f.tulisan.value = t;
          UI.$$('#seg-tulisan button', modal.el).forEach(function (b) { b.classList.toggle('on', b.dataset.t === t); });
          ['tajuk', 'standard_kandungan', 'standard_pembelajaran', 'objektif', 'kriteria', 'aktiviti', 'refleksi'].forEach(function (n) { f[n].classList.toggle('rtl', t !== 'Rumi'); });
          if (!templatManual) { if (t === 'Arab') f.templat.value = 'ARAB'; else if (t === 'Jawi') f.templat.value = 'JAWI'; }
          applyTemplat();
        }
        // Templat JAWI/ARAB: tiada "Kriteria Kejayaan" dalam templat cetakan
        function applyTemplat() {
          var jawi = f.templat.value === 'JAWI' || f.templat.value === 'ARAB';
          modal.el.querySelector('[data-w="kriteria"]').hidden = jawi;
        }
        UI.on(modal.el, 'click', '#seg-tulisan button', function (e, b) { setTulisan(b.dataset.t); });
        f.templat.addEventListener('change', function () { templatManual = true; applyTemplat(); });
        var subLain = f.subjek_lain, subHint = modal.el.querySelector('#sub-hint');
        function pustakaInfo(v) { return (pustakaRingkas || []).filter(function (x) { return x.subjek === v; })[0]; }
        function setTemplatDariSubjek(v, pi) {
          if (templatManual || !v) return;
          var tp = (pi && pi.templat) || ERPH_CORE.util.teka_templat(v);
          f.templat.value = tp; setTulisan(tp === 'ARAB' ? 'Arab' : tp === 'JAWI' ? 'Jawi' : 'Rumi');
        }
        function subjekUI() {
          var v = f.subjek.value, lain = v === '__lain';
          subLain.hidden = !lain; subLain.required = lain;
          var ada = lain || !v || pustakaInfo(v);
          subHint.textContent = (!ada && pustakaRingkas && pustakaRingkas.length) ? 'Subjek ini tiada dalam Pustaka DSKP — Standard Kandungan/Pembelajaran perlu ditaip sendiri.' : '';
        }
        f.subjek.addEventListener('change', function () {
          var v = f.subjek.value; subjekUI();
          if (v === '__lain') { subLain.focus(); return; }
          setTemplatDariSubjek(v, pustakaInfo(v));
          var ps = box && box.querySelector('#pus-sub'); // selaraskan pemilih Pustaka jika sedang dibuka
          if (ps && v && UI.$$('option', ps).some(function (o) { return o.value === v; })) { ps.value = v; if (ps.onchange) ps.onchange(); }
        });
        subLain.addEventListener('change', function () { if (!templatManual && subLain.value.trim()) { f.templat.value = ERPH_CORE.util.teka_templat(subLain.value); applyTemplat(); } });
        function setSubjek(v) { if (!UI.$$('option', f.subjek).some(function (o) { return o.value === v; })) f.subjek.innerHTML = subjekHtml(v); f.subjek.value = v; subjekUI(); }
        // muat senarai subjek Pustaka (DSKP) sekali sahaja; kemas kini pilihan tanpa menukar pilihan semasa
        ERPH.api('pustaka.ringkas', {}, { quiet: true }).then(function (rows) {
          pustakaRingkas = rows || [];
          var cur = f.subjek.value; f.subjek.innerHTML = subjekHtml(cur); f.subjek.value = cur; subjekUI();
        }).catch(function () { pustakaRingkas = []; });
        applyTemplat(); subjekUI();
        f.kelas.addEventListener('change', function () { var t = ERPH_CORE.util.tahunDariKelas(f.kelas.value); if (t && !f.tahun.value) f.tahun.value = t; });

        // ---- pustaka standard (DSKP): mata pelajaran -> tahun -> tajuk -> standard
        var box = modal.el.querySelector('#pus-box'), pusRows = [];
        modal.el.querySelector('#btn-pus').addEventListener('click', async function () {
          box.hidden = !box.hidden; if (box.hidden) return;
          if (!pustakaRingkas) { try { pustakaRingkas = await ERPH.api('pustaka.ringkas', {}); } catch (x) { pustakaRingkas = []; } }
          var info = {}, subs = [];
          pustakaRingkas.forEach(function (x) { if (!info[x.subjek]) { info[x.subjek] = x; subs.push(x.subjek); } });
          if (!subs.length) { box.innerHTML = '<div class="alert warn" style="margin-top:10px">' + UI.icon('alert') + '<div class="grow">Pustaka DSKP masih kosong. Pentadbir boleh mengimport dalam <b>Tetapan → Pustaka Standard</b>.</div></div>'; return; }
          var sv = nk(f.subjek.value === '__lain' ? f.subjek_lain.value : f.subjek.value);
          var cur = subs.filter(function (s) { return nk(s) === sv; })[0] || (sv && subs.filter(function (s) { return nk(s).indexOf(sv) === 0 || sv.indexOf(nk(s)) === 0; })[0]) || subs[0];
          var thnList = ['1', '2', '3', '4', '5', '6', 'Prasekolah'];
          box.innerHTML = '<div class="fgrid c3" style="margin-top:10px"><div class="field" style="margin:0"><label>Mata pelajaran</label><select id="pus-sub">' + UI.options(subs, cur) + '</select></div>' +
            '<div class="field" style="margin:0"><label>Tahun</label><select id="pus-thn">' + UI.options(thnList, f.tahun.value || '', '— semua tahun —') + '</select></div>' +
            '<div class="field" style="margin:0"><label>Tajuk</label><select id="pus-tjk"><option value="">— semua tajuk —</option></select></div></div>' +
            '<div class="field" style="margin:8px 0 0"><label>Cari</label><input id="pus-q" placeholder="kata kunci dalam tajuk / standard"></div><div id="pus-list" class="stdlist"></div>' +
            '<div class="row between" style="margin-top:8px"><span class="hint" id="pus-n"></span><button class="btn sm teal" type="button" id="pus-add">Masukkan yang dipilih</button></div>';
          var $s = function (id) { return box.querySelector(id); };
          function cari() {
            ERPH.api('pustaka.cari', { subjek: $s('#pus-sub').value, tahun: $s('#pus-thn').value, tajuk: $s('#pus-tjk').value, q: $s('#pus-q').value }, { quiet: true }).then(function (rows) {
              pusRows = rows; var lastSk = '';
              $s('#pus-n').textContent = rows.length + ' standard dijumpai' + (rows.length >= 400 ? ' (dihadkan — pilih tajuk atau guna carian)' : '');
              $s('#pus-list').innerHTML = rows.length ? rows.map(function (x, i) {
                var h = ''; if (x.standard_kandungan !== lastSk) { lastSk = x.standard_kandungan; h = '<div class="sk">' + esc(x.standard_kandungan) + '</div>'; }
                return h + '<label><input type="checkbox" data-i="' + i + '"><span>' + esc(x.standard_pembelajaran) + '</span></label>';
              }).join('') : '<div class="empty" style="padding:14px">Tiada padanan.</div>';
            });
          }
          function muatTajuk() {
            ERPH.api('pustaka.tajuk', { subjek: $s('#pus-sub').value, tahun: $s('#pus-thn').value }, { quiet: true }).then(function (tj) {
              $s('#pus-tjk').innerHTML = '<option value="">— semua tajuk (' + tj.length + ') —</option>' + tj.map(function (x) { return '<option value="' + esc(x.tajuk) + '">' + esc(x.tajuk) + '</option>'; }).join('');
              cari();
            });
          }
          $s('#pus-sub').onchange = muatTajuk; $s('#pus-thn').onchange = muatTajuk; $s('#pus-tjk').onchange = cari; $s('#pus-q').oninput = UI.debounce(cari, 300);
          $s('#pus-add').onclick = function () {
            var sel = UI.$$('input[data-i]:checked', box).map(function (c) { return pusRows[+c.dataset.i]; });
            if (!sel.length) { UI.toast('Tandakan sekurang-kurangnya satu standard.'); return; }
            function add(el, line) { line = (line || '').trim(); if (!line) return; var c = el.value.trim(); if (c.indexOf(line) >= 0) return; el.value = c ? c + '\n' + line : line; }
            sel.forEach(function (x) { add(f.standard_kandungan, x.standard_kandungan); add(f.standard_pembelajaran, x.standard_pembelajaran); });
            // Tajuk, subjek, tahun & templat diisi daripada pilihan DSKP (hanya jika masih kosong / belum ditetapkan manual)
            var tj = $s('#pus-tjk').value || sel[0].tajuk || ''; if (tj && tj !== '(tanpa tajuk)' && !f.tajuk.value.trim()) f.tajuk.value = tj;
            var pi = info[$s('#pus-sub').value] || {};
            if (!f.subjek.value || (f.subjek.value === '__lain' && !f.subjek_lain.value.trim())) setSubjek($s('#pus-sub').value);
            if (!f.tahun.value && $s('#pus-thn').value) f.tahun.value = $s('#pus-thn').value;
            if (!templatManual && pi.templat) { f.templat.value = pi.templat; setTulisan(pi.templat === 'ARAB' ? 'Arab' : pi.templat === 'JAWI' ? 'Jawi' : 'Rumi'); }
            UI.toast(sel.length + ' standard dimasukkan.', 'ok');
          };
          muatTajuk();
        });
        // ---- Bantu tulis dengan AI: menyediakan prompt untuk AI percuma pilihan guru (tiada kunci/token/kos dalam sistem ini)
        var aktWrap = modal.el.querySelector('[data-w="aktiviti"]');
        aktWrap.querySelector('label').insertAdjacentHTML('afterend',
          '<div class="ai-row"><button class="btn sm" type="button" id="btn-ai">' + UI.icon('sparkle') + 'Bantu tulis dengan AI</button>' +
          '<span class="hint">Percuma — guna akaun AI anda sendiri (ChatGPT, Gemini atau Claude).</span></div>');
        function salinTeks(t) {
          if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t).catch(function () { return salinLama(t); });
          return Promise.resolve(salinLama(t));
        }
        function salinLama(t) {
          var x = document.createElement('textarea'); x.value = t; x.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.appendChild(x); x.select();
          var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; } x.remove(); return ok;
        }
        modal.el.querySelector('#btn-ai').addEventListener('click', function () {
          if (!ERPH_CORE.util.promptAktiviti || !ERPH_CORE.util.bersihkanAI) { UI.toast('Fail core.js di GitHub masih versi lama. Muat naik core.js terbaru, kemudian tekan Ctrl+Shift+R.', 'err'); return; }
          var pend = ['Pembelajaran berasaskan inkuiri', 'Pembelajaran berasaskan permainan', 'Pembelajaran koperatif (kumpulan)', 'Pembelajaran berasaskan projek', 'Bercerita / main peranan', 'Pembelajaran kontekstual', 'Pemulihan (murid lemah)', 'Pengayaan (murid cemerlang)'];
          function medan() {
            var o = Object.fromEntries(new FormData(f));
            if (o.subjek === '__lain') o.subjek = (o.subjek_lain || '').trim();
            return o;
          }
          var ai = UI.modal({
            title: 'Bantu tulis Aktiviti PdPc dengan AI', wide: true, sticky: true,
            body: '<ol class="ai-steps"><li>Semak prompt di bawah (boleh diubah suai). Hasil lebih tepat jika Standard Pembelajaran dan objektif sudah diisi.</li>' +
              '<li>Tekan <b>Salin &amp; buka</b> pada AI pilihan anda, kemudian <b>tampal</b> prompt (Ctrl+V, atau tekan lama → Tampal) dan hantar.</li>' +
              '<li>Salin jawapan AI, tampal di kotak <b>Jawapan AI</b> di bawah, kemudian tekan <b>Masukkan ke Aktiviti PdPc</b>.</li></ol>' +
              '<div class="fgrid"><div class="field"><label>Pendekatan (pilihan)</label><select id="ai-pend">' + UI.options(pend, '', '— biar AI cadangkan —') + '</select></div>' +
              '<div class="field"><label>Catatan tambahan (pilihan)</label><input id="ai-cat" maxlength="300" placeholder="cth: kelas besar, tiada projektor"></div></div>' +
              '<div class="field full"><label>Prompt untuk AI</label><textarea id="ai-prompt" class="ai-prompt" rows="9"></textarea></div>' +
              '<div class="ai-links"><button class="btn primary sm" type="button" id="ai-salin">' + UI.icon('copy') + 'Salin prompt</button><span class="hint" style="margin:0">Salin &amp; buka:</span>' +
              '<a class="btn sm" data-ai href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">ChatGPT</a>' +
              '<a class="btn sm" data-ai href="https://gemini.google.com/app" target="_blank" rel="noopener noreferrer">Gemini</a>' +
              '<a class="btn sm" data-ai href="https://claude.ai/new" target="_blank" rel="noopener noreferrer">Claude</a></div>' +
              '<div class="field full"><label>Jawapan AI (tampal di sini)</label><textarea id="ai-jwp" rows="8" placeholder="Tampal jawapan AI di sini…"></textarea>' +
              '<div class="hint">Tanda markdown (** dan #) akan dibuang secara automatik. Semak jawapan supaya selaras dengan DSKP dan sesuai dengan kelas anda. Jangan masukkan nama murid atau maklumat peribadi.</div></div>',
            footer: '<button class="btn" data-close type="button">Tutup</button><button class="btn teal" type="button" id="ai-guna">' + UI.icon('check') + 'Masukkan ke Aktiviti PdPc</button>'
          });
          var $a = function (s) { return ai.el.querySelector(s); };
          function jana() { $a('#ai-prompt').value = ERPH_CORE.util.promptAktiviti(medan(), { pendekatan: $a('#ai-pend').value, catatan: $a('#ai-cat').value }); }
          jana();
          $a('#ai-pend').addEventListener('change', jana); $a('#ai-cat').addEventListener('change', jana);
          function salin() {
            return Promise.resolve(salinTeks($a('#ai-prompt').value)).then(function (ok) {
              if (ok === false) { UI.toast('Salin tidak berjaya. Pilih teks prompt dan salin sendiri.', 'err'); $a('#ai-prompt').select(); }
              else UI.toast('Prompt disalin. Tampal di AI pilihan anda.', 'ok');
            });
          }
          $a('#ai-salin').addEventListener('click', salin);
          UI.$$('a[data-ai]', ai.el).forEach(function (a) { a.addEventListener('click', function () { salin(); }); });
          $a('#ai-guna').addEventListener('click', async function () {
            var t = ERPH_CORE.util.bersihkanAI($a('#ai-jwp').value);
            if (!t) { UI.toast('Tampal jawapan AI dahulu.'); $a('#ai-jwp').focus(); return; }
            if (f.aktiviti.value.trim()) {
              var ya = await UI.confirm({ title: 'Gantikan Aktiviti PdPc?', message: 'Kotak Aktiviti PdPc sudah ada kandungan. Gantikan dengan jawapan AI?', note: 'Pilih Batal untuk mengekalkan teks sedia ada.', ok: 'Gantikan' });
              if (!ya) return;
            }
            f.aktiviti.value = t; ai.close(); UI.toast('Dimasukkan. Semak dan ubah suai sebelum menyimpan.', 'ok'); f.aktiviti.focus();
          });
        });

        var current = r;
        UI.on(modal.el, 'click', '[data-save]', function (e, b) {
          if (!f.reportValidity()) return;
          var o = Object.fromEntries(new FormData(f)), hantar = b.dataset.save === 'hantar';
          if (o.subjek === '__lain') o.subjek = (o.subjek_lain || '').trim().replace(/\s+/g, ' ');
          delete o.subjek_lain;
          if (current) o.id = current.id; else o.minggu_id = mid;
          UI.run(b, async function () {
            var saved = await ERPH.api('rph.simpan', o); current = saved;
            if (hantar) { saved = await ERPH.api('rph.hantar', { id: saved.id }); autoDrive(saved); }
            modal.close(); UI.toast(hantar ? 'RPH dihantar semula untuk pengesahan.' : (current && current.status === 'Perlu Pembetulan' ? 'RPH disimpan.' : 'RPH disimpan sebagai draf. Hantar bersama RPH lain melalui Hantar Minggu Ini.'), 'ok'); await load(); await refreshBadge();
          }).catch(function () { if (current && !r) load(); });
        });
      }

      // simpan PDF ke Drive satu demi satu (di latar) selepas Hantar Minggu
      function autoDriveSemua(senarai) {
        if (ERPH.isDemo || S.tetapan.auto_drive === 'tidak' || !senarai || !senarai.length) return;
        (async function () {
          var gagal = 0;
          for (var i = 0; i < senarai.length; i++) { try { await ERPH.rphPdf(senarai[i], { drive: true, quiet: true }); } catch (e) { gagal++; } }
          if (gagal) UI.toast('RPH dihantar, tetapi ' + gagal + ' PDF belum dapat disimpan ke Drive. Cuba "Simpan ke Drive" kemudian.');
          load();
        })();
      }
      function autoDrive(rec) {
        if (ERPH.isDemo || S.tetapan.auto_drive === 'tidak') return;
        ERPH.rphPdf(rec, { drive: true, quiet: true }).then(function () { load(); }).catch(function () { UI.toast('RPH dihantar, tetapi PDF belum dapat disimpan ke Drive. Cuba "Simpan ke Drive" kemudian.'); });
      }
      async function refreshBadge() { await ERPH.refreshBoot(); }

      function openRefleksi(r) {
        var rtl = r.tulisan !== 'Rumi';
        var m = UI.modal({
          title: 'Refleksi pengajaran', body: '<p class="small muted" style="margin-bottom:10px">' + esc(r.subjek) + ' · ' + esc(r.kelas) + ' · ' + esc(UI.fmtDateLong(r.tarikh)) + '</p><div class="field"><label>Refleksi</label><textarea id="t-ref" rows="7" class="' + (rtl ? 'rtl' : '') + '" autofocus>' + esc(r.refleksi) + '</textarea><div class="hint">Isi selepas pengajaran selesai. Refleksi boleh dikemas kini walaupun RPH sudah dihantar.</div></div>',
          footer: '<button class="btn" data-close type="button">Batal</button><button class="btn primary" data-ok type="button">Simpan Refleksi</button>'
        });
        UI.on(m.el, 'click', '[data-ok]', function (e, b) {
          UI.run(b, async function () { await ERPH.api('rph.refleksi', { id: r.id, refleksi: m.el.querySelector('#t-ref').value }); m.close(); UI.toast('Refleksi disimpan.', 'ok'); await load(); }).catch(function () { });
        });
      }

      // ---------------------------------------------------------- acara
      v.addEventListener('change', function (e) { if (e.target.id === 'sel-minggu') { mid = e.target.value; open = {}; history.replaceState(null, '', '#/rph?m=' + encodeURIComponent(mid)); load(); } });
      UI.on(v, 'click', '[data-top]', async function (e, b) {
        var k = b.dataset.top;
        if (k === 'tambah') return openEditor(null);
        if (k === 'hantarMinggu') {
          var m0 = ERPH.mingguById(mid), n0 = res.rph.filter(function (x) { return x.status === 'Draf' || x.status === 'Perlu Pembetulan'; }).length;
          if (!(await UI.confirm({ title: 'Hantar RPH Minggu ' + (m0 ? m0.no : ''), message: 'Hantar ' + n0 + ' RPH Minggu ' + (m0 ? m0.no : '') + ' kepada penyelia untuk pengesahan?', note: 'Semua RPH yang belum dihantar akan dihantar serentak. Selepas dihantar, RPH tidak boleh dikemas kini kecuali ditarik balik.', ok: 'Hantar Minggu Ini' }))) return;
          return UI.run(b, async function () {
            var x;
            try { x = await ERPH.api('rph.hantarMinggu', { minggu_id: mid }); }
            catch (er) {
              if (er && er.code === 'SAH') { UI.modal({ title: 'Minggu belum boleh dihantar', body: '<p>' + esc(er.message) + '</p><p class="hint" style="margin-top:8px">Tiada RPH yang dihantar. Lengkapkan RPH di atas, kemudian tekan Hantar Minggu Ini semula.</p>', footer: '<button class="btn primary" data-close type="button">Faham</button>' }); return; }
              throw er;
            }
            UI.toast(x.dihantar + ' RPH Minggu ' + x.minggu_no + ' dihantar kepada penyelia.', 'ok');
            autoDriveSemua(x.rph); await load(); await refreshBadge();
          }).catch(function () { });
        }
        if (k === 'salin') {
          if (!(await UI.confirm({ title: 'Salin minggu lepas', message: 'Salin semua RPH minggu sebelumnya ke ' + UI.minggu(ERPH.mingguById(mid)) + '? RPH akan menjadi draf baharu (refleksi dikosongkan).', ok: 'Salin' }))) return;
          UI.run(b, async function () { var r = await ERPH.api('rph.salin', { ke: mid }); UI.toast(r.disalin + ' RPH disalin daripada Minggu ' + r.dari + (r.dilangkau ? ' (' + r.dilangkau + ' dilangkau)' : '') + '.', 'ok'); await load(); await refreshBadge(); }).catch(function () { });
        }
        if (k === 'jana') {
          if (!(await UI.confirm({ title: 'Jana dari Jadual Waktu', message: 'Cipta draf RPH kosong bagi setiap slot dalam Jadual Waktu anda untuk minggu ini?', ok: 'Jana' }))) return;
          UI.run(b, async function () { var r = await ERPH.api('rph.jana', { minggu_id: mid }); UI.toast(r.dijana + ' draf RPH dijana' + (r.dilangkau ? ' (' + r.dilangkau + ' sudah wujud)' : '') + '.', 'ok'); await load(); }).catch(function () { });
        }
      });
      UI.on(v, 'click', '[data-a]', async function (e, b) {
        var id = b.closest('[data-id]').dataset.id, r = res.rph.filter(function (x) { return x.id === id; })[0], a = b.dataset.a;
        if (a === 'edit') return openEditor(r);
        if (a === 'lihat') { open[id] = !open[id]; return draw(); }
        if (a === 'refleksi') return openRefleksi(r);
        if (a === 'pbd') return ERPH.go('#/pbd/' + id);
        if (a === 'hantar') {
          if (!(await UI.confirm({ title: 'Hantar RPH', message: 'Hantar RPH "' + r.subjek + ' — ' + r.kelas + '" untuk pengesahan pentadbir? Selepas dihantar, RPH tidak boleh dikemas kini kecuali ditarik balik.', ok: 'Hantar' }))) return;
          return UI.run(b, async function () { var s = await ERPH.api('rph.hantar', { id: id }); UI.toast('RPH dihantar.', 'ok'); autoDrive(s); await load(); await refreshBadge(); }).catch(function () { });
        }
        if (a === 'tarik') return UI.run(b, async function () { await ERPH.api('rph.tarik', { id: id }); UI.toast('RPH ditarik balik ke draf.', 'ok'); await load(); await refreshBadge(); }).catch(function () { });
        if (a === 'padam') {
          if (!(await UI.confirm({ title: 'Padam RPH', message: 'Padam RPH "' + r.subjek + ' — ' + r.kelas + '" pada ' + UI.fmtDate(r.tarikh) + '? Rekod PBD yang berkaitan juga akan dipadam.', ok: 'Padam', danger: true }))) return;
          return UI.run(b, async function () { await ERPH.api('rph.padam', { id: id }); UI.toast('RPH dipadam.', 'ok'); await load(); await refreshBadge(); }).catch(function () { });
        }
        if (a === 'pdf') return UI.run(b, async function () { var x = await ERPH.rphPdf(r); UI.toast('PDF dimuat turun: ' + x.nama, 'ok'); }).catch(function () { });
        if (a === 'drive') {
          if (ERPH.isDemo) { UI.toast('Mod demo: simpanan ke Google Drive aktif dalam mod live. Gunakan butang PDF untuk muat turun.'); return; }
          return UI.run(b, async function () { var x = await ERPH.rphPdf(r, { drive: true }); UI.toast('PDF disimpan ke Google Drive.', 'ok'); await load(); return x; }).catch(function () { });
        }
      });

      await load();
      if (pre) openEditor(null, pre);
    }
  };
})();
