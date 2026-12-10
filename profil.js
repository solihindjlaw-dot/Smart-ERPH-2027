/* Halaman: Profil Saya */
(function () {
  'use strict';
  var esc = UI.esc;

  ERPH.pages.profil = {
    render: async function (v) {
      var S = ERPH.S;

      function draw() {
        var u = S.user, py = u.penyelia ? ERPH.guruNama(u.penyelia) : '';
        v.innerHTML =
          '<div class="page-head"><div><div class="eyebrow">Akaun</div><h1>Profil Saya</h1><p>Kemas kini maklumat peribadi, jawatan dan subjek yang anda ajar.</p></div></div>' +
          '<div class="grid" style="grid-template-columns:300px minmax(0,1fr);align-items:start" id="prof-grid">' +
          '<div class="card" style="text-align:center">' + '<div style="display:flex;justify-content:center;margin-bottom:12px">' + UI.avatar(u, 'lg') + '</div>' +
          '<h2 style="font-size:15px">' + esc(u.nama) + '</h2><div class="small muted">' + esc(u.jawatan) + '</div><div class="small muted" style="word-break:break-all">' + esc(u.emel) + '</div>' +
          '<div style="margin:12px 0 6px"><button class="btn sm" id="btn-foto" type="button">' + UI.icon('camera') + 'Tukar Gambar</button><input type="file" id="in-foto" accept="image/*" hidden></div>' +
          '<div class="hint">Gambar profil boleh dilihat oleh warga sekolah.</div>' +
          '<div class="semester" style="text-align:left;margin-top:14px"><small>Penyelia</small><b>' + (py ? esc(py) : 'Belum ditetapkan') + '</b></div>' +
          '<div class="semester" style="text-align:left"><small>Peranan sistem</small><b>' + UI.jawatanPeranan(u.peranan) + '</b></div></div>' +
          '<div class="card"><div class="card-h"><h2>Maklumat Guru</h2></div><form id="f-prof"><div class="fgrid">' +
          '<div class="field"><label>Nama penuh</label><input name="nama" value="' + esc(u.nama) + '" required maxlength="120"></div>' +
          '<div class="field"><label>No. telefon</label><input name="telefon" value="' + esc(u.telefon) + '" placeholder="012-3456789" inputmode="tel" maxlength="30"></div>' +
          '<div class="field full"><label>Jawatan</label><select name="jawatan">' + UI.options(S.jawatan, u.jawatan) + '</select></div>' +
          '<div class="field"><label>Subjek diajar</label><input name="subjek_diajar" value="' + esc(u.subjek_diajar) + '" placeholder="Bahasa Melayu, Sains"></div>' +
          '<div class="field"><label>Kelas diajar</label><input name="kelas_diajar" value="' + esc(u.kelas_diajar) + '" placeholder="3 Bestari, 4 Cekal"></div></div>' +
          '<div class="row" style="justify-content:flex-end"><button class="btn primary" type="submit">Simpan Profil</button></div></form></div></div>' +
          (ERPH.isReviewer() ? '<div class="card" id="sig-card" style="margin-top:14px"></div>' : '');
        if (window.innerWidth < 860) v.querySelector('#prof-grid').style.gridTemplateColumns = '1fr';
        if (ERPH.isReviewer()) sigLoad();
      }

      // ---------------- tandatangan digital (penyelia / pentadbir)
      var sig = { semasa: '', baru: '', fail: null };
      var SIG_MAKS = 40000; // aksara data-URL; had sel Google Sheets 50,000
      function sigHtml() {
        var c = v.querySelector('#sig-card'); if (!c) return;
        var imej = function (d) { return '<div class="sig-box"><img alt="Tandatangan" src="' + d + '"></div>'; };
        c.innerHTML = '<div class="card-h"><h2>Tandatangan Digital</h2></div>' +
          '<p class="small muted" style="margin:0 0 10px">Muat naik sekali gambar tandatangan atau cop anda. Ia akan muncul <b>sendiri pada PDF</b> bagi RPH yang anda <b>sahkan</b> — tidak muncul pada RPH yang dikembalikan, belum disemak, atau disahkan oleh orang lain.</p>' +
          (sig.baru
            ? '<div class="small" style="font-weight:700;margin-bottom:4px">Pratonton</div>' + imej(sig.baru) +
              '<label class="small" style="display:flex;gap:6px;align-items:center;margin:8px 0"><input type="checkbox" id="sig-bg" checked> Buang latar putih (disyorkan)</label>' +
              '<div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn primary" id="sig-simpan" type="button">Simpan Tandatangan</button><button class="btn" id="sig-batal" type="button">Batal</button></div>'
            : (sig.semasa ? imej(sig.semasa) : '<div class="small muted" style="margin-bottom:8px">Belum ada tandatangan disimpan.</div>') +
              '<div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn' + (sig.semasa ? '' : ' primary') + '" id="sig-pilih" type="button">' + UI.icon('camera') + (sig.semasa ? 'Ganti Tandatangan' : 'Muat Naik Tandatangan') + '</button>' +
              (sig.semasa ? '<button class="btn danger" id="sig-buang" type="button">Buang</button>' : '') + '<input type="file" id="in-sig" accept="image/png,image/jpeg,image/webp" hidden></div>' +
              '<div class="hint" style="margin-top:8px">Cara terbaik: tandatangan dengan pen hitam/biru pada kertas putih, ambil gambar dalam cahaya terang (atau imbas). Sistem membuang latar putih dan memotong ruang kosong. Kekalkan rahsia — jangan kongsi imej ini.</div>');
      }
      async function sigLoad() {
        try { sig.semasa = (await ERPH.api('tandatangan.saya', {})).data || ''; } catch (e) { sig.semasa = ''; }
        sigHtml();
      }
      /** Imej -> PNG kecil: skala, buang latar putih (pilihan), potong tepi, kecilkan sehingga <= SIG_MAKS. */
      function sigProses(fail, buangLatar) {
        return new Promise(function (resolve, reject) {
          var url = URL.createObjectURL(fail), im = new Image();
          im.onerror = function () { URL.revokeObjectURL(url); reject(new Error('Imej tidak dapat dibaca. Gunakan fail PNG, JPG atau WEBP.')); };
          im.onload = function () {
            URL.revokeObjectURL(url);
            var k = Math.min(1, 900 / im.naturalWidth, 400 / im.naturalHeight), w = Math.max(1, Math.round(im.naturalWidth * k)), h = Math.max(1, Math.round(im.naturalHeight * k));
            var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
            var cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(im, 0, 0, w, h);
            var id = cx.getImageData(0, 0, w, h), d = id.data, x0 = w, y0 = h, x1 = -1, y1 = -1;
            for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
              var i = (y * w + x) * 4, a = d[i + 3];
              if (a && buangLatar) {
                var lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
                a = lum >= 225 ? 0 : lum <= 130 ? a : Math.round(a * (225 - lum) / 95); d[i + 3] = a;
              }
              if (a > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
            }
            if (x1 < 0) return reject(new Error('Tiada tandatangan dikesan dalam imej. Cuba imej yang lebih jelas atau nyahtanda "Buang latar putih".'));
            cx.putImageData(id, 0, 0);
            var p = 6; x0 = Math.max(0, x0 - p); y0 = Math.max(0, y0 - p); x1 = Math.min(w - 1, x1 + p); y1 = Math.min(h - 1, y1 + p);
            var cw = x1 - x0 + 1, ch = y1 - y0 + 1, sk = Math.min(1, 360 / cw, 140 / ch), out;
            for (var n = 0; n < 8; n++) {
              var o = document.createElement('canvas'); o.width = Math.max(40, Math.round(cw * sk)); o.height = Math.max(16, Math.round(ch * sk));
              o.getContext('2d').drawImage(cv, x0, y0, cw, ch, 0, 0, o.width, o.height);
              out = o.toDataURL('image/png');
              if (out.length <= SIG_MAKS) return resolve(out);
              sk *= 0.8;
            }
            reject(new Error('Imej terlalu rumit untuk disimpan. Gunakan tandatangan yang lebih ringkas pada latar putih.'));
          };
          im.src = url;
        });
      }
      async function sigPratonton() {
        sig.baru = await sigProses(sig.fail, (v.querySelector('#sig-bg') || { checked: true }).checked);
        sigHtml();
      }

      async function save(extra) {
        var f = v.querySelector('#f-prof'), o = Object.fromEntries(new FormData(f));
        if (!o.nama.trim()) o.nama = S.user.nama;
        Object.assign(o, extra || {});
        await ERPH.api('profil.simpan', o);
        await ERPH.refreshBoot(); draw();
      }

      v.addEventListener('submit', function (e) {
        if (e.target.id !== 'f-prof') return;
        e.preventDefault();
        UI.run(e.target.querySelector('button[type=submit]'), async function () { await save(); UI.toast('Profil disimpan.', 'ok'); }).catch(function () { });
      });
      UI.on(v, 'click', '#btn-foto', function () { v.querySelector('#in-foto').click(); });
      UI.on(v, 'click', '#sig-pilih', function () { v.querySelector('#in-sig').click(); });
      UI.on(v, 'click', '#sig-batal', function () { sig.baru = ''; sig.fail = null; sigHtml(); });
      UI.on(v, 'click', '#sig-simpan', function (e, b) {
        UI.run(b, async function () {
          var r = await ERPH.api('tandatangan.simpan', { data: sig.baru });
          sig.semasa = sig.baru; sig.baru = ''; sig.fail = null; S.user.ada_tandatangan = r.ada_tandatangan; sigHtml();
          UI.toast('Tandatangan disimpan. Ia akan muncul pada RPH yang anda sahkan.', 'ok');
        }).catch(function () { });
      });
      UI.on(v, 'click', '#sig-buang', function (e, b) {
        UI.confirm({ title: 'Buang tandatangan', message: 'Tandatangan dipadam daripada sistem. PDF baharu tidak lagi menunjukkan tandatangan anda.', ok: 'Buang', danger: true }).then(function (ok) {
          if (!ok) return;
          UI.run(b, async function () { await ERPH.api('tandatangan.buang', {}); sig.semasa = ''; sigHtml(); UI.toast('Tandatangan dibuang.', 'ok'); }).catch(function () { });
        });
      });
      v.addEventListener('change', function (e) {
        if (e.target.id === 'sig-bg' && sig.fail) { sigPratonton().catch(function (er) { UI.toast(er.message, 'err'); }); return; }
        if (e.target.id === 'in-sig' && e.target.files[0]) {
          sig.fail = e.target.files[0]; e.target.value = '';
          sigPratonton().catch(function (er) { sig.fail = null; UI.toast(er.message, 'err'); });
          return;
        }
        if (e.target.id !== 'in-foto' || !e.target.files[0]) return;
        UI.run(v.querySelector('#btn-foto'), async function () {
          var ref = await ERPH.media.upload('profil', e.target.files[0]);
          await save({ gambar_url: ref }); UI.toast('Gambar profil dikemas kini.', 'ok');
        }).catch(function () { });
      });
      draw();
    }
  };
})();
