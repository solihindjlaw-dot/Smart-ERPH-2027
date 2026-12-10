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
          '<div class="row" style="justify-content:flex-end"><button class="btn primary" type="submit">Simpan Profil</button></div></form></div></div>';
        if (window.innerWidth < 860) v.querySelector('#prof-grid').style.gridTemplateColumns = '1fr';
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
      v.addEventListener('change', function (e) {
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
