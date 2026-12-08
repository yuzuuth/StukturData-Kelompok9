"use strict";
/* ============================================================================
   1) KONFIGURASI DATABASE — isi di sini untuk memakai Firebase Realtime Database.
   Bila apiKey atau databaseURL kosong, aplikasi otomatis memakai LocalStorage.
   PERINGATAN KEAMANAN: login & hak akses diperiksa di browser. Ini cukup untuk
   demo / proyek kuliah, tetapi BUKAN pengamanan. Sebelum dipakai publik, ganti
   dengan Firebase Authentication + Security Rules.
   ============================================================================ */
const DB_CONFIG = {
  firebase: {
    apiKey: "",          // contoh: "AIzaSy..."
    authDomain: "",      // contoh: "proyek-anda.firebaseapp.com"
    databaseURL: "",     // contoh: "https://proyek-anda-default-rtdb.asia-southeast1.firebasedatabase.app"
    projectId: "",
    appId: ""
  },
  path: "tirtasiaga/v3/state",
  logPath: "tirtasiaga/v3/oplog",
  localKey: "tirtasiaga_state_v3",
  logKey: "tirtasiaga_oplog_v3",
  sessionKey: "tirtasiaga_session_v3"
};
const DEMO_PASSWORD = "demo123";
const NORMAL_KMH = 30;       // asumsi kecepatan rata-rata truk tangki saat lalu lintas normal (macet = bobot ×2,5)
const LITER_PER_ORANG = 15;  // asumsi kebutuhan air darurat minimum per orang per hari
const TANKI_LITER = 5000;
