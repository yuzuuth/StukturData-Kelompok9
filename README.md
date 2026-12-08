# TirtaSiaga — struktur file

## Struktur folder

```text
TirtaSiaga/
├── index.html
├── css/
│   └── styles.css
├── js/
│   ├── config.js
│   └── app.js
└── README.md
```

## Fungsi setiap file

- `index.html`: kerangka halaman dan pemanggilan library eksternal serta file CSS/JavaScript.
- `css/styles.css`: seluruh CSS yang sebelumnya berada di dalam tag `<style>`.
- `js/config.js`: konfigurasi database dan konstanta aplikasi.
- `js/app.js`: logika aplikasi, struktur data, penyimpanan, autentikasi demo, aksi, render, dan event handler.

## Cara menjalankan

1. Ekstrak folder ZIP.
2. Buka folder `TirtaSiaga` di VS Code.
3. Jalankan `index.html` menggunakan Live Server (disarankan), atau server lokal lain.
4. Pastikan koneksi internet tersedia karena versi ini masih memuat Google Fonts, Tailwind CDN, dan Firebase SDK dari CDN.

## Catatan backend penting

File sumber yang diberikan masih menggunakan **Firebase Realtime Database**, bukan Supabase. Di `js/config.js`, `DB_CONFIG.firebase` masih kosong, sehingga aplikasi otomatis memakai LocalStorage di browser.

Artinya:
- Data LocalStorage hanya tersimpan di browser/perangkat masing-masing.
- Menambahkan anggota ke Organization Supabase tidak otomatis menghubungkan aplikasi ini ke Supabase.
- Belum ada migrasi Firebase ke Supabase pada hasil pemisahan file ini.
- Login dan pemeriksaan role yang dilakukan di browser pada versi ini hanya cocok untuk demo/proyek kuliah, bukan keamanan aplikasi publik. Jangan gunakan kredensial rahasia/service-role key di frontend.

## Mengatur Firebase (jika tetap memakai Firebase)

Isi nilai `apiKey`, `authDomain`, `databaseURL`, `projectId`, dan `appId` pada `js/config.js` sesuai konfigurasi Firebase milik tim. Pastikan Realtime Database Rules juga disiapkan dengan benar.

## Mengubah tampilan atau logika

- Perubahan warna, ukuran, layout, dan responsive design: `css/styles.css`.
- Perubahan alur aplikasi, tombol, form, struktur data, dan render: `js/app.js`.
- Pengaturan koneksi database dan konstanta: `js/config.js`.

Pemisahan ini mempertahankan logika sumber semula; belum merupakan refactor arsitektur atau migrasi backend.
# StukturData-Kelompok9
