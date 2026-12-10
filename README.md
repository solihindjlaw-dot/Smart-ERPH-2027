# SMART eRPH — SK Taman Anggerik

Sistem Pengurusan Rancangan Pengajaran Harian (RPH) digital.

| Lapisan | Teknologi |
|---|---|
| Frontend | HTML/JS/CSS statik (tiada proses *build*) — GitHub Pages dari folder `docs/` |
| Log masuk & gambar | Supabase (Auth Google / pautan emel, Storage `profil` & `evidens`) |
| API | Google Apps Script Web App (`backend/`) |
| Pangkalan data | Google Sheets (tab Guru, Jadual, RPH, PBD, Murid, Pustaka, Minggu, Pengumuman, Relief, Tetapan, Log) |
| Fail PDF | Google Drive (`SMART eRPH SK TAMAN ANGGERIK / <Guru> / Minggu N`) |

## Struktur

```
backend/Core.gs      logik perniagaan (dikongsi: Apps Script + demo + ujian)
backend/Code.gs      penyambung Sheets/Drive/Supabase, setupAwal()
supabase/setup.sql   baldi storan & polisi akses
docs/                laman web (index.html, manual.html, tests.html, js/, css/)
tools/serve.ps1      pelayan statik tempatan (port 8080)
tools/sync-core.ps1  salin Core.gs -> docs/js/core.js (jalankan selepas ubah Core.gs)
```

## Cuba segera (mod demo)

```powershell
powershell -ExecutionPolicy Bypass -File tools/serve.ps1
```

Buka <http://localhost:8080/>. Tambah `?hari=2026-11-10` untuk menetapkan "hari ini" bagi demo.

## Pemasangan penuh

Ikut **[LIST-SEMAK.md](LIST-SEMAK.md)** (ringkas) atau **[PANDUAN-PEMASANGAN.md](PANDUAN-PEMASANGAN.md)** (terperinci). Manual pengguna: `docs/manual.html`.
