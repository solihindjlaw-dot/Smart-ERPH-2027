/**
 * SMART eRPH — Konfigurasi frontend
 * Ubah fail ini sahaja selepas memasang Apps Script & Supabase.
 * (Kunci "anon" Supabase memang direka untuk didedahkan di pelayar — selamat.)
 */
window.ERPH_CONFIG = {
  // 'demo' = cuba aplikasi tanpa pelayan (data disimpan dalam pelayar anda sahaja)
  // 'live' = guna Supabase (log masuk) + Apps Script (data Google Sheets)
  MODE: 'live',

  // URL Web App Apps Script (berakhir dengan /exec)
  API_URL: 'https://script.google.com/macros/s/AKfycby5dupg5VYA9D2jJG7wvW-4goENoQjLF0RP-r6s_twc5Hzk92pbi_WtcVXw_yLfzSF-/exec',

  // Projek Supabase (Settings → API)
  SUPABASE_URL: 'https://jwwbojoiavyushmfmpnc.supabase.co',
  SUPABASE_ANON_KEY: 'sb_secret_6R3uC8m1-ZfS-DGdcF-xBQ_t3suNhtQ',

  // Nama baldi storan (dicipta oleh supabase/setup.sql)
  BUCKET_PROFIL: 'profil',
  BUCKET_EVIDENS: 'evidens',

  // Cadangan domain Google semasa log masuk (hanya pilihan paparan; sekatan sebenar di Code.gs)
  DOMAIN_GOOGLE: 'moe-dl.edu.my'
};
