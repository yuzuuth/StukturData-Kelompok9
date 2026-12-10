# TirtaSiaga

Sistem pelaporan kebocoran pipa dan distribusi air bersih darurat berbasis struktur data.
Proyek Akhir Mata Kuliah Struktur Data, S1 Pendidikan Teknologi Informasi, Universitas Negeri Surabaya. Kelompok 9.

- Demo: https://6b17af21538b429c668fc555--tirtasiaga.netlify.app/
- Mendukung SDG 6 (Air Bersih dan Sanitasi Layak) dan SDG 11 (Kota dan Permukiman Berkelanjutan)

## Masalah

1. Laporan kebocoran pipa masuk secara tidak terstruktur sehingga penanganannya lambat dan kebocoran kecil membesar.
2. Warga tidak tahu seberapa luas wilayah yang terdampak saat pipa induk rusak.
3. Pengiriman truk tangki air darurat belum memakai rute dan prioritas yang jelas.

## Tujuan

- Memproses laporan secara adil menurut urutan masuk.
- Menghitung otomatis jumlah KK dan warga terdampak dari hierarki jaringan pipa.
- Memantau tiket perbaikan aktif, dengan fitur undo untuk mencegah salah input.
- Menyarankan rute terpendek truk tangki dari depo ke posko warga.

## Solusi

Aplikasi web responsif dengan empat peran: **Warga**, **Admin Operator**, **Teknisi Lapangan**, dan **Sopir Truk Tangki**. Setiap peran melihat dasbor dan hak akses yang berbeda. Enam konsep struktur data diimplementasikan langsung dalam alur kerja nyata (lihat tabel di bawah).

## Teknologi

HTML, CSS, JavaScript (tanpa framework), Supabase (autentikasi dan PostgreSQL), Netlify (hosting).
Pustaka eksternal: `@supabase/supabase-js` (v2.45.4, via CDN jsDelivr).

## Struktur Data

| Struktur | Kelas (`js/app.js`) | Dipakai untuk | Operasi dan kompleksitas |
|---|---|---|---|
| Queue | `Queue` | Antrean laporan dan permintaan air (FIFO) | enqueue, dequeue, peek: O(1) |
| Linked List | `SinglyLinkedList` | Daftar tiket perbaikan aktif | append: O(1); find, update, remove: O(n) |
| Stack | `Stack` | Riwayat status dan undo (LIFO) | push, pop, peek: O(1) |
| Tree | `PipeTree` | Hierarki IPA, pipa induk, zona, sub-blok | find: O(n) |
| Rekursif | `calculateImpact()` | Menjumlahkan KK dan warga terdampak dari seluruh anak simpul | O(k), k = jumlah simpul pada subtree |
| Graph + Dijkstra | `WaterGraph`, `MinHeap` | Rute terpendek truk tangki, dengan kondisi jalan (normal, macet, ditutup) | O((V+E) log V) |

Halaman **Monitor Proses & Struktur Data** (khusus Admin) menampilkan isi tiap struktur, log operasi beserta Big-O, dan lab uji.

## Cara Menjalankan

### 1. Siapkan Supabase
1. Buat project di [supabase.com](https://supabase.com).
2. Di **SQL Editor**, jalankan berurutan: `supabase/schema.sql`, lalu `data-master.sql`.
3. Di **Authentication → Providers → Email**, aktifkan Email dan matikan *Confirm email*.
4. Buat akun uji di **Authentication → Users** (`admin@demo.id`, `teknisi@demo.id`, `sopir@demo.id`, `warga@demo.id`), lalu jalankan `supabase/akun-demo.sql` untuk mengatur peran.

### 2. Isi konfigurasi
Buka `js/supabase.js`, isi `SUPABASE_URL` dan `SUPABASE_KEY` dengan URL project dan key **anon/publishable**. Jangan pernah memakai key `service_role`.

### 3. Jalankan
Buka `index.html` dengan Live Server (VS Code) atau server statis lain, lalu masuk dengan email dan kata sandi akun uji.

### 4. Deploy (opsional)
Unggah folder proyek ke Netlify (Drop atau hubungkan repositori GitHub).

## Struktur Folder

```
index.html
css/styles.css
js/config.js      konfigurasi umum
js/app.js         struktur data dan antarmuka
js/master.js      memuat data master dari Supabase
js/supabase.js    autentikasi dan penyimpanan Supabase
supabase/         skema dan data awal database
```

## Basis Data

- `profiles`: akun dan peran (terhubung ke Supabase Auth).
- `app_state`: data operasional (laporan, antrean, tiket, riwayat) dengan penguncian versi agar pengguna tidak saling menimpa.
- `jaringan_pipa_tree`, `graph_vertices`, `graph_edges`: data master pipa dan peta jalan.

## Keterbatasan

- Struktur data berjalan di sisi browser; Supabase dipakai untuk autentikasi dan penyimpanan.
- Pemeriksaan hak akses untuk data operasional masih di sisi klien, belum seluruhnya lewat aturan database.
- Laporan dan tiket tersimpan dalam satu dokumen JSON, belum dipecah per tabel.
- Nama wilayah dan jalan nyata, tetapi jumlah KK, jarak, dan koordinat peta adalah perkiraan ilustratif, bukan data resmi PDAM.

## Anggota Kelompok 9

1. Kent Reivan Arryan Bima (25050974091)
2. Gerald Septerio Hendrik (25050974100)
3. Muhammad Nur Rafi' (25050974108)