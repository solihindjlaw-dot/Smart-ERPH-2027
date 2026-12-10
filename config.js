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
  SUPABASE_URL: 'https://jwwbojoiavyushmfmpnc.supabase.co/rest/v1/',
  SUPABASE_ANON_KEY: 'sb_publishable_nH8U2eQZE2-mDXolXqH5Gg_b6qgS0Ub',

  // Nama baldi storan (dicipta oleh supabase/setup.sql)
  BUCKET_PROFIL: 'profil',
  BUCKET_EVIDENS: 'evidens',

  // Cadangan domain Google semasa log masuk (hanya pilihan paparan; sekatan sebenar di Code.gs)
  DOMAIN_GOOGLE: 'moe-dl.edu.my'
};
