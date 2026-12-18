# Milestone — Pembagian Kerja Kecil untuk Review
**Kasir Warung** · Status: Final · Desember 2026

Dokumen terkait: README.md (urutan prioritas dan keputusan produk), Roadmap_implementasi.md (fase), Spesifikasi_fungsional___acceptance_criteria.md (FR dan AC), Rencana_pengujian.md (TS), Aturan_bisnis_dan_glosarium.md (BR).

---

## 1. Cara memakai dokumen ini
Roadmap membagi pekerjaan menjadi 11 fase (0–10). Dokumen ini memecah tiap fase menjadi **74 milestone kecil**. Setiap milestone:
- dapat didemokan sendiri dalam beberapa menit;
- memiliki cakupan FR dan TS yang **tidak tumpang tindih**: setiap FR dan setiap TS muncul tepat satu kali di dokumen ini;
- berhenti pada syarat lulus yang dapat diperiksa dengan ya/tidak.

**Ukuran** dihitung dari jumlah acceptance criteria (AC) ditambah jumlah skenario uji (TS) dalam cakupan: Kecil ≤ 8, Sedang 9–16, Besar ≥ 17. Ukuran bukan perkiraan waktu.

**Urutan.** Ikuti nomor dalam fase. Kolom "Bergantung pada" menandai prasyarat, termasuk lintas fase; milestone yang tidak saling bergantung boleh dikerjakan paralel.

## 2. Daftar periksa review (berlaku untuk semua milestone)
1. Baca FR, BR, dan bagian Model data atau API yang dirujuk pada cakupan milestone.
2. Jalankan demo yang tertulis dan cocokkan hasilnya dengan layar atau angka di dokumen.
3. Setiap AC dalam cakupan memiliki uji otomatis bernama `FR-xxx-nn ACn` dan seluruhnya lulus.
4. Semua TS dalam cakupan lulus.
5. **Regresi sinkron.** Mulai Fase 4, jalankan ulang TS-SYN-02, 03, 05, 10, 13, dan 19 sebelum milestone dinyatakan selesai.
6. Tidak ada perilaku di luar dokumen. Bila perlu menyimpang, ubah dokumen lebih dulu sesuai aturan perubahan di README.
7. Untuk milestone yang menyentuh kasir, laci, atau pembayaran, uji juga di HP Android kelas bawah dan di mode offline.

## 3. Ringkasan
| Milestone | Judul | Ukuran | AC | TS | Bergantung pada |
|---|---|---|---|---|---|
| MS-0.1 | Kerangka proyek dan pipeline | Kecil | 0 | 0 | — |
| MS-0.2 | Modul uang dan kuantitas | Kecil | 0 | 0 | MS-0.1 |
| MS-0.3 | Token desain dan komponen dasar | Kecil | 0 | 0 | MS-0.1 |
| MS-0.4 | Penyimpanan lokal dan jam terkoreksi | Kecil | 0 | 0 | MS-0.1, MS-0.2 |
| MS-1.1 | Toko dan pemilik | Kecil | 4 | 2 | MS-0.1, MS-0.4 |
| MS-1.2 | Undangan dan pendaftaran perangkat | Kecil | 5 | 3 | MS-1.1 |
| MS-1.3 | Login foto + PIN dan ganti orang | Sedang | 8 | 1 | MS-1.2 |
| MS-1.4 | Cabut, pulihkan, dan batas offline | Kecil | 3 | 1 | MS-1.3 |
| MS-1.5 | Anggota, peran, dan izin | Sedang | 7 | 2 | MS-1.3 |
| MS-1.6 | Langkah PIN server | Kecil | 0 | 1 | MS-1.5 |
| MS-1.7 | Mode tampilan, PIN, dan anggota di bawah umur | Sedang | 10 | 3 | MS-1.6 |
| MS-2.1 | Produk dasar dan barcode tak dikenal | Kecil | 7 | 0 | MS-0.4, MS-1.5 |
| MS-2.2 | Satuan, konversi, dan timbang | Kecil | 5 | 3 | MS-2.1, MS-0.2 |
| MS-2.3 | Harga bertingkat dan promo | Sedang | 5 | 4 | MS-2.1 |
| MS-2.4 | Kasir: menambah barang dan keranjang | Sedang | 10 | 2 | MS-2.2, MS-2.3 |
| MS-2.5 | Kasir: pintasan, satu tangan, suara, path | Sedang | 9 | 7 | MS-2.4 |
| MS-2.6 | Simpan transaksi | Kecil | 4 | 1 | MS-2.4, MS-0.4 |
| MS-3.1 | Kirim idempoten | Sedang | 6 | 5 | MS-2.6, MS-1.6 |
| MS-3.2 | Tarik dan penyaringan izin | Kecil | 1 | 4 | MS-3.1 |
| MS-3.3 | Data master offline | Kecil | 2 | 2 | MS-3.2 |
| MS-3.4 | Waktu terkoreksi, status koneksi, batas 7 hari | Kecil | 3 | 4 | MS-3.1 |
| MS-3.5 | Pembaruan aplikasi dan pemulihan server | Kecil | 3 | 2 | MS-3.2 |
| MS-3.6 | Tanda "Perlu ditinjau" dan catatan tertunda | Kecil | 0 | 5 | MS-3.1, MS-1.6 |
| MS-4.1 | Buka sesi dan saldo laci perkiraan | Sedang | 6 | 4 | MS-3.4 |
| MS-4.2 | Serah terima dan tutup sesi | Sedang | 9 | 6 | MS-4.1 |
| MS-4.3 | Pecahan receh dan rekap per orang | Kecil | 4 | 0 | MS-4.1 |
| MS-4.4 | Infrastruktur notifikasi | Kecil | 0 | 1 | MS-4.2 |
| MS-5.1 | Tunai dan kembalian | Sedang | 9 | 4 | MS-4.2 |
| MS-5.2 | Pelanggan, saldo, dan deposit wadah | Sedang | 9 | 3 | MS-5.1 |
| MS-5.3 | Kasbon | Sedang | 7 | 4 | MS-5.2 |
| MS-5.4 | Bayar campuran dan kasbon di layar bayar | Kecil | 6 | 2 | MS-5.3 |
| MS-5.5 | Tahan, pesanan DP, dan ulangi pesanan | Sedang | 8 | 3 | MS-5.2, MS-5.4 |
| MS-5.6 | QRIS dan transfer | Kecil | 4 | 2 | MS-5.1, MS-4.4 |
| MS-5.7 | Tagih dan kartu piutang | Kecil | 2 | 2 | MS-5.3 |
| MS-5.8 | Penyimpanan media | Kecil | 0 | 1 | MS-1.2 |
| MS-5.9 | Cetak dan struk | Sedang | 8 | 3 | MS-5.1, MS-5.8 |
| MS-5.10 | Pajak termasuk harga | Kecil | 0 | 1 | MS-5.9 |
| MS-5.11 | Potongan kecil | Kecil | 2 | 2 | MS-5.1 |
| MS-5.12 | Pilot internal P1 | Kecil | 0 | 0 | MS-5.1, MS-5.2, MS-5.3, MS-5.4, MS-5.5, MS-5.6, MS-5.7, MS-5.8, MS-5.9, MS-5.10, MS-5.11 |
| MS-6.1 | Supplier dan barang masuk | Sedang | 7 | 4 | MS-5.8, MS-2.1, MS-3.3 |
| MS-6.2 | Harga modal | Kecil | 0 | 7 | MS-6.1 |
| MS-6.3 | Pesanan supplier dan terima parsial | Kecil | 2 | 1 | MS-6.1 |
| MS-6.4 | Utang dan retur supplier | Kecil | 5 | 3 | MS-6.1 |
| MS-6.5 | Daftar kulakan | Kecil | 4 | 3 | MS-6.2 |
| MS-6.6 | Mutasi dan penyesuaian stok | Kecil | 6 | 2 | MS-6.1 |
| MS-6.7 | Opname dan selisih mencurigakan | Sedang | 8 | 5 | MS-6.6 |
| MS-6.8 | Kedaluwarsa dan FEFO | Kecil | 4 | 2 | MS-6.1 |
| MS-6.9 | Isi ulang dan wadah | Kecil | 4 | 3 | MS-6.6, MS-5.2 |
| MS-7.1 | Barang titipan | Kecil | 4 | 1 | MS-6.6 |
| MS-7.2 | PPOB dan jasa | Kecil | 6 | 1 | MS-5.1 |
| MS-7.3 | Tarik dan transfer tunai | Kecil | 4 | 1 | MS-7.2, MS-1.7 |
| MS-7.4 | Buku kas | Sedang | 6 | 5 | MS-4.2 |
| MS-7.5 | Pembatalan | Kecil | 1 | 2 | MS-5.4 |
| MS-7.6 | Retur penjualan | Sedang | 7 | 7 | MS-7.5 |
| MS-7.7 | Pos pemilik | Sedang | 5 | 4 | MS-1.6, MS-7.4 |
| MS-7.8 | Uang aman diambil | Kecil | 6 | 2 | MS-7.7, MS-5.3 |
| MS-8.1 | Hari ini dan rekap pribadi | Kecil | 3 | 3 | MS-7.4 |
| MS-8.2 | Laporan detail dan ekspor | Sedang | 7 | 2 | MS-8.1 |
| MS-8.3 | Target | Kecil | 6 | 1 | MS-8.1 |
| MS-8.4 | Barang dicari | Sedang | 9 | 1 | MS-2.4 |
| MS-8.5 | Cek harga dan layar pelanggan | Kecil | 7 | 1 | MS-2.3 |
| MS-8.6 | Notifikasi lengkap | Kecil | 3 | 1 | MS-4.4, MS-8.1 |
| MS-9.1 | Impor dan ekspor produk | Kecil | 3 | 1 | MS-2.1 |
| MS-9.2 | Harga massal | Kecil | 5 | 3 | MS-2.3 |
| MS-9.3 | Riwayat dan rekomendasi harga | Kecil | 3 | 0 | MS-6.2, MS-9.2 |
| MS-9.4 | Barcode toko dan label rak | Kecil | 2 | 2 | MS-2.1 |
| MS-9.5 | Pengaturan toko dan mode | Kecil | 2 | 2 | MS-1.7, MS-8.1 |
| MS-9.6 | Tutorial dan data latihan | Kecil | 5 | 1 | MS-2.6 |
| MS-9.7 | Cadangan, ekspor, dan hapus akun | Kecil | 2 | 1 | MS-1.6, MS-5.2 |
| MS-10.1 | Konsol admin dan paket | Sedang | 8 | 5 | MS-1.1, MS-3.1 |
| MS-10.2 | Uji offline menyeluruh | Kecil | 0 | 1 | MS-8.6, MS-9.7 |
| MS-10.3 | Kinerja dan aksesibilitas | Kecil | 0 | 0 | MS-10.2 |
| MS-10.4 | Pengerasan keamanan dan operasi | Kecil | 0 | 1 | MS-10.2 |
| MS-10.5 | UAT lansia dan rilis | Kecil | 0 | 0 | MS-10.3, MS-10.4 |

**Jalur kritis:** MS-0.1 → MS-0.4 → MS-1.1 → MS-1.2 → MS-1.3 → MS-1.5 → MS-1.6 → MS-2.6 → MS-3.1 → MS-3.4 → MS-4.1 → MS-4.2 → MS-5.1 → MS-5.2 → MS-5.3 → MS-5.4 → MS-5.12 (pilot P1). Fase 6–9 dapat dikerjakan paralel setelah syaratnya terpenuhi; urutannya dapat disesuaikan dengan hasil pilot tanpa mengubah lingkup.

## 4. Milestone per fase

### Fase 0 — Fondasi

#### MS-0.1 Kerangka proyek dan pipeline
**Tujuan:** Repositori, CI, dan deploy otomatis berjalan sejak awal.  
**Ukuran:** Kecil (0 AC · 0 TS) · **Bergantung pada:** —  
**Cakupan:**
- Tidak ada FR baru.
**Uji wajib:** —  
**Demo:** PWA kosong terpasang di HP Android dan terbuka offline; push ke `main` men-deploy otomatis.  
**Syarat lulus:**
- [ ] Seluruh milestone yang menjadi prasyarat sudah lulus
- [ ] CI menjalankan lint, uji, dan build pada setiap pull request
- [ ] Cloudflare Pages membuat pratinjau per branch
- [ ] Supabase staging dan produksi terpisah; tidak ada kunci rahasia di kode klien
- [ ] Worker cron ping 2 hari aktif
- [ ] React Router terpasang; fallback SPA Cloudflare Pages dan navigation fallback service worker aktif (path apa pun terbuka offline)

#### MS-0.2 Modul uang dan kuantitas
**Tujuan:** Satu modul hitung bersama untuk klien dan server.  
**Ukuran:** Kecil (0 AC · 0 TS) · **Bergantung pada:** MS-0.1  
**Cakupan:**
- Tidak ada FR baru.
**Uji wajib:** —  
**Demo:** Jalankan uji properti: pembulatan, bagi proporsional, pajak termasuk harga, harga dari margin, modal 1/100 rupiah.  
**Syarat lulus:**
- [ ] Seluruh milestone yang menjadi prasyarat sudah lulus
- [ ] Semua nilai uang bilangan bulat; tidak ada bilangan desimal
- [ ] Contoh angka di Aturan bisnis dan Model data ada sebagai uji
- [ ] Uji properti lulus untuk pembulatan, bagi diskon, pajak, dan margin

#### MS-0.3 Token desain dan komponen dasar
**Tujuan:** Gaya Kontras tegas dalam tema terang dan gelap.  
**Ukuran:** Kecil (0 AC · 0 TS) · **Bergantung pada:** MS-0.1  
**Cakupan:**
- Tidak ada FR baru.
**Uji wajib:** —  
**Demo:** Halaman galeri komponen di HP: tombol, kolom angka, tab, pita status.  
**Syarat lulus:**
- [ ] Seluruh milestone yang menjadi prasyarat sudah lulus
- [ ] Token terang dan gelap, 3 ukuran huruf
- [ ] Font Archivo dihosting sendiri dan masuk precache
- [ ] Target sentuh dan kontras sesuai NFR-AKS

#### MS-0.4 Penyimpanan lokal dan jam terkoreksi
**Tujuan:** Skema Dexie, kerangka antrean kirim, dan jam terkoreksi.  
**Ukuran:** Kecil (0 AC · 0 TS) · **Bergantung pada:** MS-0.1, MS-0.2  
**Cakupan:**
- Tidak ada FR baru.
**Uji wajib:** —  
**Demo:** Data di IndexedDB bertahan setelah browser ditutup; jam terkoreksi tampil di layar uji.  
**Syarat lulus:**
- [ ] Seluruh milestone yang menjadi prasyarat sudah lulus
- [ ] Skema Dexie dan antrean kirim (`outbox`) ada, belum mengirim
- [ ] Jam terkoreksi menghitung selisih dari server saat online
- [ ] Penyimpanan persisten diminta


### Fase 1 — Toko, Perangkat, Anggota, Izin

#### MS-1.1 Toko dan pemilik
**Tujuan:** Toko dibuat admin dan pemilik dapat masuk.  
**Ukuran:** Kecil (4 AC · 2 TS) · **Bergantung pada:** MS-0.1, MS-0.4  
**Cakupan:**
- FR-ADM-01 Membuat toko (2 AC)
- FR-ADM-04 Reset password pemilik (2 AC)
**Uji wajib:** TS-ADM-06, TS-SEC-01 dan seluruh uji otomatis AC di atas  
**Demo:** Admin membuat toko; pemilik masuk dengan password; admin menyetel ulang password; pemilik toko B tidak melihat data toko A.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Migrasi tokos, toko_settings, members, devices, drawers, audit_log, dan RLS dasar
- [ ] Fungsi admin-create-toko dan admin-reset-owner-password berjalan
- [ ] Akses lintas toko ditolak

#### MS-1.2 Undangan dan pendaftaran perangkat
**Tujuan:** Perangkat baru bergabung dengan persetujuan pemilik.  
**Ukuran:** Kecil (5 AC · 3 TS) · **Bergantung pada:** MS-1.1  
**Cakupan:**
- FR-LOG-01 Undangan perangkat (5 AC)
**Uji wajib:** TS-DEV-01..02, TS-SEC-09 dan seluruh uji otomatis AC di atas  
**Demo:** HP kedua bergabung lewat kode atau QR setelah pemilik menyetujui; kode salah ke-6 ditunda.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Kode 6 digit atau QR berlaku 15 menit, sekali pakai
- [ ] Layar persetujuan menampilkan nama, jenis, dan waktu permintaan
- [ ] Pembatasan percobaan kode berfungsi
- [ ] Peran perangkat tidak punya akses tabel langsung

#### MS-1.3 Login foto + PIN dan ganti orang
**Tujuan:** Anggota masuk dan bergantian di satu perangkat.  
**Ukuran:** Sedang (8 AC · 1 TS) · **Bergantung pada:** MS-1.2  
**Cakupan:**
- FR-LOG-02 Login foto + PIN (5 AC)
- FR-LOG-03 Ganti orang (3 AC)
**Uji wajib:** TS-SEC-03 dan seluruh uji otomatis AC di atas  
**Demo:** Ganti dari Sri ke Darto dalam 3 ketukan; 5 PIN salah mengunci 5 menit; auto-keluar berjalan.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Verifikasi PIN lokal berjalan offline
- [ ] Kunci 5 menit setelah 5 PIN salah dan auto-keluar berfungsi
- [ ] `device_members` terisi saat anggota pertama kali masuk

#### MS-1.4 Cabut, pulihkan, dan batas offline
**Tujuan:** Perangkat dapat dicabut dan dipulihkan; batas offline ditegakkan.  
**Ukuran:** Kecil (3 AC · 1 TS) · **Bergantung pada:** MS-1.3  
**Cakupan:**
- FR-LOG-04 Cabut dan pulihkan perangkat (2 AC)
- FR-LOG-05 Batas offline (1 AC)
**Uji wajib:** TS-SEC-02 dan seluruh uji otomatis AC di atas  
**Demo:** Pemilik mencabut HP; HP itu tak bisa sinkron; pemilik memulihkan ke HP baru; HP offline 5 hari menampilkan sisa hari.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Cabut menutup akses server dan menyembunyikan data di perangkat
- [ ] Pemulihan memakai kode perangkat baru (tidak pernah dipakai ulang)
- [ ] Pita sisa hari tampil mulai hari ke-5 dan perangkat terkunci pada hari ke-7

#### MS-1.5 Anggota, peran, dan izin
**Tujuan:** Pemilik mengelola anggota dan izin.  
**Ukuran:** Sedang (7 AC · 2 TS) · **Bergantung pada:** MS-1.3  
**Cakupan:**
- FR-USR-01 Mengelola anggota (4 AC)
- FR-USR-02 Persetujuan PIN (2 AC)
- FR-USR-04 Log aktivitas (1 AC)
**Uji wajib:** TS-ROL-02..03 dan seluruh uji otomatis AC di atas  
**Demo:** Pemilik menambah Dimas sebagai Pembantu dan mengatur izin; Dimas tak melihat menu laba; persetujuan PIN pemilik di HP Dimas; log aktivitas mencatat.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] 4 preset peran dan izin per anggota sesuai BR-ROL-06
- [ ] Izin (P) hanya untuk pemilik; server menolak yang lain
- [ ] Persetujuan PIN berjalan offline
- [ ] Log aktivitas hanya terlihat anggota berizin

#### MS-1.6 Langkah PIN server
**Tujuan:** Aksi sensitif pemilik diperiksa PIN-nya oleh server.  
**Ukuran:** Kecil (0 AC · 1 TS) · **Bergantung pada:** MS-1.5  
**Cakupan:**
- Tidak ada FR baru.
**Uji wajib:** TS-SEC-08  
**Demo:** Pemilik membuka aksi bertanda 🔒 saat online dan memasukkan PIN; PIN salah 5 kali terkunci 5 menit di server.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] RPC 🔒 meminta PIN dan memeriksanya ke server
- [ ] Kunci 5 menit berlaku di server, bukan di perangkat
- [ ] Saat offline tampil penjelasan bahwa aksi ini perlu internet

#### MS-1.7 Mode tampilan, PIN, dan anggota di bawah umur
**Tujuan:** Mode Sederhana bawaan, PIN dapat diganti, dan aturan anggota di bawah umur.  
**Ukuran:** Sedang (10 AC · 3 TS) · **Bergantung pada:** MS-1.6  
**Cakupan:**
- FR-USR-03 Mode sederhana/lengkap (4 AC)
- FR-USR-05 Ganti dan setel ulang PIN (4 AC)
- FR-USR-06 Anggota di bawah umur (2 AC)
**Uji wajib:** TS-PIN-01..02, TS-ROL-04 dan seluruh uji otomatis AC di atas  
**Demo:** Semua anggota baru memulai di Mode Sederhana; pemilik mengganti PIN Darto; PIN bentrok ditolak tanpa menyebut siapa; Dimas tak bisa diberi izin tarik tunai.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Mode sederhana bawaan untuk semua, pindah mode satu ketuk
- [ ] Ganti dan setel ulang PIN berjalan online
- [ ] Foto anggota di bawah 18 tahun menuntut persetujuan wali
- [ ] Izin `cash_service` ditolak untuk anggota di bawah umur


### Fase 2 — Produk dan Kasir

#### MS-2.1 Produk dasar dan barcode tak dikenal
**Tujuan:** Data produk dapat dikelola.  
**Ukuran:** Kecil (7 AC · 0 TS) · **Bergantung pada:** MS-0.4, MS-1.5  
**Cakupan:**
- FR-PRD-01 Data produk (5 AC)
- FR-PRD-08 Barcode tak dikenal (2 AC)
**Uji wajib:** — dan seluruh uji otomatis AC di atas  
**Demo:** Tambah produk dengan kategori, kode singkat, dan barcode; scan barcode tak dikenal menawarkan tambah produk.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Produk, kategori/sub, kode singkat, multi-barcode, arsip, dan duplikasi berfungsi
- [ ] Perubahan master masuk antrean kirim

#### MS-2.2 Satuan, konversi, dan timbang
**Tujuan:** Satu barang dapat dijual dalam beberapa satuan dan ditimbang.  
**Ukuran:** Kecil (5 AC · 3 TS) · **Bergantung pada:** MS-2.1, MS-0.2  
**Cakupan:**
- FR-PRD-03 Satuan, konversi, timbang (5 AC)
**Uji wajib:** TS-SAT-01, TS-KSR-05..06 dan seluruh uji otomatis AC di atas  
**Demo:** Jual rokok per batang dan per slop; timbang 250 gram beras dengan nominal.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Konversi satuan bilangan bulat
- [ ] Contoh angka timbang sesuai Model data

#### MS-2.3 Harga bertingkat dan promo
**Tujuan:** Eceran, grosir bertingkat, tipe pelanggan, harga khusus, promo berjangka.  
**Ukuran:** Sedang (5 AC · 4 TS) · **Bergantung pada:** MS-2.1  
**Cakupan:**
- FR-PRD-04 Harga bertingkat, tipe pelanggan, khusus, promo (5 AC)
**Uji wajib:** TS-HRG-01..03, TS-KSR-07 dan seluruh uji otomatis AC di atas  
**Demo:** Harga berubah otomatis menurut jumlah dan tipe pelanggan; promo berakhir tepat waktu.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Urutan prioritas harga sesuai aturan bisnis
- [ ] Harga yang dikunci tidak berubah bila promo berakhir

#### MS-2.4 Kasir: menambah barang dan keranjang
**Tujuan:** Kasir HP-first dapat membangun keranjang.  
**Ukuran:** Sedang (10 AC · 2 TS) · **Bergantung pada:** MS-2.2, MS-2.3  
**Cakupan:**
- FR-KSR-01 Menambah barang (4 AC)
- FR-KSR-02 Keranjang dan menu item (5 AC)
- FR-KSR-03 Item bebas (1 AC)
**Uji wajib:** TS-KSR-01, TS-TRX-03 dan seluruh uji otomatis AC di atas  
**Demo:** Scan, ketik, dan ketuk grid; ubah jumlah; beri diskon; ubah harga; tambah item bebas.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Pencarian fuzzy dan scan kamera/scanner berfungsi
- [ ] Grid favorit 6 kotak di HP (2×3), 6 atau 8 di tablet
- [ ] Item bebas dan catatan pembeli berfungsi

#### MS-2.5 Kasir: pintasan, satu tangan, suara, path
**Tujuan:** Kasir nyaman dipakai cepat dan tombol Kembali wajar.  
**Ukuran:** Sedang (9 AC · 7 TS) · **Bergantung pada:** MS-2.4  
**Cakupan:**
- FR-KSR-06 Pintasan, layar penuh, satu tangan (2 AC)
- FR-KSR-07 Suara kasir (2 AC)
- FR-KSR-09 Path layar dan tombol Kembali (5 AC)
**Uji wajib:** TS-FTR-09..11, TS-KSR-12..14, TS-OFF-02 dan seluruh uji otomatis AC di atas  
**Demo:** Pintasan keyboard di desktop; mode satu tangan di HP; suara kasir membacakan total.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Pintasan, layar penuh, dan mode satu tangan berfungsi
- [ ] Suara kasir dapat dimatikan
- [ ] Tombol Kembali HP, muat ulang, dan penjaga rute (masuk, izin, laci) sesuai UI-UX §3a

#### MS-2.6 Simpan transaksi
**Tujuan:** Transaksi tersimpan aman di perangkat.  
**Ukuran:** Kecil (4 AC · 1 TS) · **Bergantung pada:** MS-2.4, MS-0.4  
**Cakupan:**
- FR-KSR-08 Penyimpanan transaksi (4 AC)
**Uji wajib:** TS-KSR-11 dan seluruh uji otomatis AC di atas  
**Demo:** Selesaikan transaksi dengan uang pas; tutup browser tepat setelah "Tersimpan"; transaksi tetap ada.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Transaksi tersimpan ke IndexedDB sebelum layar "Tersimpan" tampil
- [ ] Transaksi memakai ID UUID v7 dan masuk antrean kirim
- [ ] Pembayaran lengkap diuji di milestone Fase 5; di sini transaksi diselesaikan dengan uang pas


### Fase 3 — Offline dan Sinkron

#### MS-3.1 Kirim idempoten
**Tujuan:** Kejadian dari perangkat diterima server tanpa ganda dan tanpa hilang.  
**Ukuran:** Sedang (6 AC · 5 TS) · **Bergantung pada:** MS-2.6, MS-1.6  
**Cakupan:**
- FR-SYN-02 Sinkron tanpa ganda (6 AC)
**Uji wajib:** TS-SYN-01..05 dan seluruh uji otomatis AC di atas  
**Demo:** Kirim transaksi dua kali: server menjawab `duplicate`; matikan tab saat mengirim: antrean tetap utuh dan terkirim saat online.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] `sync_push` idempoten dengan batch ≤ 50
- [ ] Percobaan ulang bertahap dan kunci antar tab (Web Locks) berfungsi
- [ ] Antrean tidak hilang saat tab atau browser ditutup

#### MS-3.2 Tarik dan penyaringan izin
**Tujuan:** Perangkat menarik perubahan tanpa celah dan sesuai izin.  
**Ukuran:** Kecil (1 AC · 4 TS) · **Bergantung pada:** MS-3.1  
**Cakupan:**
- FR-SYN-06 Kursor sinkron tanpa celah (1 AC)
**Uji wajib:** TS-SYN-19, TS-SEC-04, 07, 10 dan seluruh uji otomatis AC di atas  
**Demo:** Tiga perangkat mengirim bersamaan; semua baris terbaca tanpa terlewat; perangkat pegawai tidak menerima `owner_entries`.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Kursor `change_seq` dari `toko_counters` yang dikunci
- [ ] Penyaringan menurut gabungan izin `device_members` (30 hari)
- [ ] Peran perangkat tak dapat membaca atau menulis tabel langsung

#### MS-3.3 Data master offline
**Tujuan:** Master dapat diubah offline dan digabung per kolom.  
**Ukuran:** Kecil (2 AC · 2 TS) · **Bergantung pada:** MS-3.2  
**Cakupan:**
- FR-SYN-03 Data master offline (2 AC)
**Uji wajib:** TS-SYN-10, 12 dan seluruh uji otomatis AC di atas  
**Demo:** Dua perangkat mengubah kolom berbeda produk yang sama saat offline; keduanya tersimpan.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Perubahan master per kolom dan `master_changes`
- [ ] Kolom turunan (stok, saldo) tak dapat diubah klien

#### MS-3.4 Waktu terkoreksi, status koneksi, batas 7 hari
**Tujuan:** Waktu dan koneksi dapat dipercaya.  
**Ukuran:** Kecil (3 AC · 4 TS) · **Bergantung pada:** MS-3.1  
**Cakupan:**
- FR-SYN-01 Status koneksi (1 AC)
- FR-SYN-04 Waktu terkoreksi (2 AC)
**Uji wajib:** TS-SYN-06..07, 13, 17 dan seluruh uji otomatis AC di atas  
**Demo:** Jam HP dimundurkan: transaksi ditandai; HP offline 7 hari terkunci; indikator ONLINE/OFFLINE akurat.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Waktu kejadian terkoreksi dan `clock_suspect` berfungsi
- [ ] Toko terkunci menerima catatan dari perangkat yang belum berkontak sejak sebelum kunci
- [ ] Status sinkron dan jumlah antrean tampil

#### MS-3.5 Pembaruan aplikasi dan pemulihan server
**Tujuan:** Pembaruan aman dan server dapat dipulihkan dari perangkat.  
**Ukuran:** Kecil (3 AC · 2 TS) · **Bergantung pada:** MS-3.2  
**Cakupan:**
- FR-SYN-05 Pembaruan aplikasi (1 AC)
- FR-SYN-07 Pemulihan server dan kirim ulang (2 AC)
**Uji wajib:** TS-SYN-08, 20 dan seluruh uji otomatis AC di atas  
**Demo:** Versi baru menunggu sampai transaksi selesai; setelah `restore_epoch` naik, perangkat mengirim ulang kejadian 60 hari.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Pembaruan ditunda sampai aman
- [ ] Kirim ulang dari store `facts` idempoten
- [ ] Peringatan memeriksa data master setelah pemulihan

#### MS-3.6 Tanda "Perlu ditinjau" dan catatan tertunda
**Tujuan:** Fakta uang tidak hilang walau ada masalah izin, jam, atau nomor struk.  
**Ukuran:** Kecil (0 AC · 5 TS) · **Bergantung pada:** MS-3.1, MS-1.6  
**Cakupan:**
- Tidak ada FR baru.
**Uji wajib:** TS-SYN-09, 15..16, 18, 21  
**Demo:** Penjualan dengan penyetuju tak sah diterima dengan tanda "Perlu ditinjau"; catatan yang melanggar invarian ditolak lalu diselesaikan pemilik.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Fakta uang diterima dengan `review_flag`; penolakan hanya sesuai BR-OFF-11
- [ ] Catatan tertunda dapat diselesaikan pemilik: terima apa adanya, perbaiki dan kirim ulang, atau buang dengan alasan (langkah PIN server)
- [ ] Nomor struk bentrok diberi akhiran `-R`, tidak ditolak


### Fase 4 — Laci dan Sesi

#### MS-4.1 Buka sesi dan saldo laci perkiraan
**Tujuan:** Laci dibuka dan saldo perkiraan berjalan.  
**Ukuran:** Sedang (6 AC · 4 TS) · **Bergantung pada:** MS-3.4  
**Cakupan:**
- FR-LAC-01 Buka sesi (4 AC)
- FR-LAC-02 Saldo laci perkiraan (2 AC)
**Uji wajib:** TS-LAC-03..04, 07, TS-SYN-14 dan seluruh uji otomatis AC di atas  
**Demo:** Buka Laci Utama dengan modal awal; jual; saldo perkiraan naik; HP kedua bergabung ke laci yang sama.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Laci bersama dan laci pribadi berfungsi
- [ ] Dua perangkat membuka laci yang sama offline digabung saat sinkron
- [ ] Saldo laci perkiraan dihitung lokal dengan rumus yang sama dengan server

#### MS-4.2 Serah terima dan tutup sesi
**Tujuan:** Laci dapat diserahterimakan dan ditutup, termasuk tutup buta.  
**Ukuran:** Sedang (9 AC · 6 TS) · **Bergantung pada:** MS-4.1  
**Cakupan:**
- FR-LAC-03 Serah terima (3 AC)
- FR-LAC-04 Tutup sesi (6 AC)
**Uji wajib:** TS-LAC-01..02, 05..06, 08..09 dan seluruh uji otomatis AC di atas  
**Demo:** Darto menutup laci pribadi tanpa melihat uang seharusnya; Dimas menutup laci bersama dengan hitung buta; pemilik melihat selisih.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Hitung buta berlaku untuk anggota tanpa `see_selisih`, di laci pribadi maupun bersama
- [ ] "Lanjut tanpa hitung" memerlukan persetujuan PIN bila tanpa izin
- [ ] Selisih per segmen dan per laci benar
- [ ] Catatan tertunda bernilai tunai tampil di laporan penutupan

#### MS-4.3 Pecahan receh dan rekap per orang
**Tujuan:** Peringatan receh dan rekap per penjaga.  
**Ukuran:** Kecil (4 AC · 0 TS) · **Bergantung pada:** MS-4.1  
**Cakupan:**
- FR-LAC-05 Pecahan receh (2 AC)
- FR-LAC-06 Rekap per orang (2 AC)
**Uji wajib:** — dan seluruh uji otomatis AC di atas  
**Demo:** Stok receh menipis memunculkan peringatan; rekap menunjukkan penjualan per orang.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Hitung pecahan saat buka dan tutup
- [ ] Peringatan receh sesuai ambang

#### MS-4.4 Infrastruktur notifikasi
**Tujuan:** Notifikasi dapat dikirim ke pemilik sejak fase ini.  
**Ukuran:** Kecil (0 AC · 1 TS) · **Bergantung pada:** MS-4.2  
**Cakupan:**
- Tidak ada FR baru.
**Uji wajib:** TS-NTF-02  
**Demo:** Selisih laci besar mengirim notifikasi ke HP pemilik.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] `push_subscriptions`, `notify-dispatch`, dan preferensi per jenis ada
- [ ] Notifikasi tidak memuat angka sensitif
- [ ] Jenis untuk selisih laci, catatan tertunda, dan rekonsiliasi QRIS aktif


### Fase 5 — Pembayaran, Buku Pelanggan, Struk

#### MS-5.1 Tunai dan kembalian
**Tujuan:** Pembayaran tunai lengkap dengan kembalian receh.  
**Ukuran:** Sedang (9 AC · 4 TS) · **Bergantung pada:** MS-4.2  
**Cakupan:**
- FR-BYR-01 Tunai (3 AC)
- FR-BYR-02 Kembalian receh (6 AC)
**Uji wajib:** TS-KSR-02..04, TS-KMB-01 dan seluruh uji otomatis AC di atas  
**Demo:** Bayar Rp30.000 untuk Rp24.500: pilih kembalian pas, dibulatkan, barang pengganti, atau simpan ke saldo.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Tombol uang cepat 2rb–100rb dan satu saran dinamis
- [ ] Empat pilihan receh sesuai BR-KMB-01
- [ ] Invarian tunai transaksi tervalidasi (Model data 14.1)

#### MS-5.2 Pelanggan, saldo, dan deposit wadah
**Tujuan:** Buku pelanggan dasar.  
**Ukuran:** Sedang (9 AC · 3 TS) · **Bergantung pada:** MS-5.1  
**Cakupan:**
- FR-PLG-01 Pelanggan (3 AC)
- FR-KAS-05 Saldo pelanggan (4 AC)
- FR-KAS-06 Deposit wadah (2 AC)
**Uji wajib:** TS-DEP-01, TS-PLG-01..02 dan seluruh uji otomatis AC di atas  
**Demo:** Tambah pelanggan; isi saldo; deposit botol; anonimkan pelanggan dan cek riwayatnya bersih.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Tipe pelanggan, preferensi receh, tanggal khusus
- [ ] Anonimisasi membersihkan riwayat perubahan, log, dan catatan terhubung

#### MS-5.3 Kasbon
**Tujuan:** Kasbon FIFO dengan jatuh tempo dan pemutihan.  
**Ukuran:** Sedang (7 AC · 4 TS) · **Bergantung pada:** MS-5.2  
**Cakupan:**
- FR-KAS-01 Daftar dan detail kasbon (2 AC)
- FR-KAS-02 Bayar kasbon (3 AC)
- FR-KAS-03 Jatuh tempo, pemutihan (2 AC)
**Uji wajib:** TS-KAS-01..04 dan seluruh uji otomatis AC di atas  
**Demo:** Belanja kasbon; bayar sebagian; alokasi FIFO; pemutihan oleh pemilik.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Kasbon FIFO dan umur piutang benar
- [ ] Pemutihan hanya pemilik

#### MS-5.4 Bayar campuran dan kasbon di layar bayar
**Tujuan:** Satu layar bayar untuk campuran dan kasbon lama.  
**Ukuran:** Kecil (6 AC · 2 TS) · **Bergantung pada:** MS-5.3  
**Cakupan:**
- FR-BYR-06 Kasbon, saldo, campuran (6 AC)
**Uji wajib:** TS-KSR-08, TS-KAS-07 dan seluruh uji otomatis AC di atas  
**Demo:** Belanja Rp24.500 + kasbon lama Rp10.000 dengan uang Rp50.000; uang seharusnya laci naik Rp34.500.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Kasbon yang dibayar di layar yang sama tidak dihitung dua kali
- [ ] Invarian tunai transaksi lulus

#### MS-5.5 Tahan, pesanan DP, dan ulangi pesanan
**Tujuan:** Pesanan dengan DP dan pelanggan cepat.  
**Ukuran:** Sedang (8 AC · 3 TS) · **Bergantung pada:** MS-5.2, MS-5.4  
**Cakupan:**
- FR-KSR-04 Tahan, lanjutkan, pesanan DP (6 AC)
- FR-KSR-05 Ulangi pesanan dan pelanggan cepat (2 AC)
**Uji wajib:** TS-TRX-01..02, 04 dan seluruh uji otomatis AC di atas  
**Demo:** Buat pesanan dengan DP; selesaikan; batalkan penyelesaian: pesanan terbuka kembali, DP tetap.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] DP dicatat sebagai metode `dp`; omzet dan stok saat selesai
- [ ] Harga terkunci saat pesanan dibuat
- [ ] Tahan dan lanjutkan transaksi berfungsi

#### MS-5.6 QRIS dan transfer
**Tujuan:** QRIS statis, transfer, dan e-wallet dengan rekonsiliasi.  
**Ukuran:** Kecil (4 AC · 2 TS) · **Bergantung pada:** MS-5.1, MS-4.4  
**Cakupan:**
- FR-BYR-04 QRIS statis dan rekonsiliasi (3 AC)
- FR-BYR-05 Transfer/e-wallet (1 AC)
**Uji wajib:** TS-KSR-09, TS-QRS-01 dan seluruh uji otomatis AC di atas  
**Demo:** Bayar QRIS; rekonsiliasi harian menandai selisih.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] QRIS tampil dari cache saat offline
- [ ] Rekonsiliasi QRIS memberi notifikasi bila selisih

#### MS-5.7 Tagih dan kartu piutang
**Tujuan:** Penagihan lewat WhatsApp dan kartu piutang PDF.  
**Ukuran:** Kecil (2 AC · 2 TS) · **Bergantung pada:** MS-5.3  
**Cakupan:**
- FR-KAS-04 Tagih dan kartu piutang (2 AC)
**Uji wajib:** TS-KAS-05..06 dan seluruh uji otomatis AC di atas  
**Demo:** Tagih pelanggan jatuh tempo lewat tautan WhatsApp; unduh kartu piutang.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Tautan WhatsApp berisi pesan yang benar
- [ ] Kartu piutang PDF akurat

#### MS-5.8 Penyimpanan media
**Tujuan:** Foto dan berkas tersimpan aman di R2.  
**Ukuran:** Kecil (0 AC · 1 TS) · **Bergantung pada:** MS-1.2  
**Cakupan:**
- Tidak ada FR baru.
**Uji wajib:** TS-SEC-05  
**Demo:** Unggah foto anggota; tautan toko lain ditolak.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Worker `media-sign` menandatangani URL berumur pendek
- [ ] Akses lintas toko ditolak

#### MS-5.9 Cetak dan struk
**Tujuan:** Struk thermal, cetak browser, dan WhatsApp.  
**Ukuran:** Sedang (8 AC · 3 TS) · **Bergantung pada:** MS-5.1, MS-5.8  
**Cakupan:**
- FR-STR-01 Printer dan uji printer (2 AC)
- FR-STR-02 Struk (4 AC)
- FR-WA-01 Tautan WhatsApp (2 AC)
**Uji wajib:** TS-KSR-10, TS-STR-01..02 dan seluruh uji otomatis AC di atas  
**Demo:** Cetak struk di printer BLE 58 mm; kirim struk WhatsApp.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Uji printer dan template struk berfungsi
- [ ] Jalur cetak browser tersedia bila BLE gagal

#### MS-5.10 Pajak termasuk harga
**Tujuan:** Pajak opsional ditampilkan sebagai informasi.  
**Ukuran:** Kecil (0 AC · 1 TS) · **Bergantung pada:** MS-5.9  
**Cakupan:**
- Tidak ada FR baru.
**Uji wajib:** TS-TAX-01  
**Demo:** Nyalakan pajak 11%: total Rp11.100 menampilkan pajak Rp1.100 di struk; omzet tak berubah.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Pajak = total × tarif ÷ (100% + tarif)
- [ ] Pajak tidak dikurangkan dari omzet atau laba

#### MS-5.11 Potongan kecil
**Tujuan:** Kekurangan receh dapat diikhlaskan kasir dan tercatat terpisah.  
**Ukuran:** Kecil (2 AC · 2 TS) · **Bergantung pada:** MS-5.1  
**Cakupan:**
- FR-BYR-03 Potongan kecil (2 AC)
**Uji wajib:** TS-KMB-02..03 dan seluruh uji otomatis AC di atas  
**Demo:** Pembeli kurang Rp500: kasir menekan "Potong Rp500"; transaksi selesai dan potongan kecil tercatat.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Potongan kecil tercatat terpisah dari omzet
- [ ] Batas potongan kecil sesuai BR-KMB-05

#### MS-5.12 Pilot internal P1
**Tujuan:** Fondasi diuji di toko nyata sebelum fase berikutnya.  
**Ukuran:** Kecil (0 AC · 0 TS) · **Bergantung pada:** MS-5.1, MS-5.2, MS-5.3, MS-5.4, MS-5.5, MS-5.6, MS-5.7, MS-5.8, MS-5.9, MS-5.10, MS-5.11  
**Cakupan:**
- Tidak ada FR baru. Milestone ini membuktikan jalur Fase 1–5 di toko nyata.
**Uji wajib:** —  
**Demo:** Satu toko keluarga memakai aplikasi berdampingan dengan pencatatan lama selama 2 minggu.  
**Syarat lulus:**
- [ ] Seluruh milestone yang menjadi prasyarat sudah lulus
- [ ] Proyek Supabase berbayar dan cadangan harian ke R2 aktif
- [ ] Kesepakatan tertulis dengan toko pilot
- [ ] Temuan pilot dicatat di Pelacakan Cacat; hasil dapat mengubah urutan Fase 6–9 tanpa mengubah lingkup


### Fase 6 — Kulakan, Supplier, Stok

#### MS-6.1 Supplier dan barang masuk
**Tujuan:** Barang masuk dengan diskon, ongkir, dan foto nota.  
**Ukuran:** Sedang (7 AC · 4 TS) · **Bergantung pada:** MS-5.8, MS-2.1, MS-3.3  
**Cakupan:**
- FR-SUP-01 Supplier (2 AC)
- FR-BMS-01 Barang masuk (5 AC)
**Uji wajib:** TS-STK-03..05, TS-SYN-11 dan seluruh uji otomatis AC di atas  
**Demo:** Catat barang masuk dengan diskon dan ongkir; foto nota offline terkirim saat online; pegawai mengajukan harga untuk disetujui pemilik.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Diskon dan ongkir dibagi proporsional
- [ ] Persetujuan harga pegawai berjalan lewat kejadian `purchase_review`
- [ ] Foto nota diantre offline

#### MS-6.2 Harga modal
**Tujuan:** Modal beli terakhir atau rata-rata.  
**Ukuran:** Kecil (0 AC · 7 TS) · **Bergantung pada:** MS-6.1  
**Cakupan:**
- Tidak ada FR baru.
**Uji wajib:** TS-STK-01..02, TS-HPP-01..04, TS-PMB-01  
**Demo:** Tiga pembelian berbeda harga; ganti metode modal; laporan lama tak berubah.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Modal menurut waktu kejadian (beli terakhir) dan urutan server (rata-rata)
- [ ] Koreksi harga beli tidak menghitung ulang laba lampau

#### MS-6.3 Pesanan supplier dan terima parsial
**Tujuan:** Pesan ke supplier lewat WhatsApp dan terima bertahap.  
**Ukuran:** Kecil (2 AC · 1 TS) · **Bergantung pada:** MS-6.1  
**Cakupan:**
- FR-BMS-02 Pesanan ke supplier dan terima parsial (2 AC)
**Uji wajib:** TS-SUP-01 dan seluruh uji otomatis AC di atas  
**Demo:** Buat pesanan, terima sebagian, sisa tetap terbuka.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Pesanan dan penerimaan parsial konsisten dengan stok

#### MS-6.4 Utang dan retur supplier
**Tujuan:** Utang, pembayaran gabungan, dan klaim.  
**Ukuran:** Kecil (5 AC · 3 TS) · **Bergantung pada:** MS-6.1  
**Cakupan:**
- FR-SUP-02 Utang dan pembayaran supplier (3 AC)
- FR-SUP-03 Retur ke supplier dan klaim (2 AC)
**Uji wajib:** TS-STK-06..07, TS-SUP-02 dan seluruh uji otomatis AC di atas  
**Demo:** Bayar dua faktur sekaligus dari laci; retur dan klaim ke supplier.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Utang supplier dan jatuh tempo benar
- [ ] Pembayaran dari laci mengurangi uang seharusnya

#### MS-6.5 Daftar kulakan
**Tujuan:** Daftar belanja per supplier dihitung lokal.  
**Ukuran:** Kecil (4 AC · 3 TS) · **Bergantung pada:** MS-6.2  
**Cakupan:**
- FR-KLK-01 Daftar kulakan (4 AC)
**Uji wajib:** TS-FTR-01..03 dan seluruh uji otomatis AC di atas  
**Demo:** Buka daftar kulakan saat offline; ubah menjadi pesanan.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Daftar dihitung lokal dari stok dan batas minimum
- [ ] Berfungsi tanpa internet

#### MS-6.6 Mutasi dan penyesuaian stok
**Tujuan:** Setiap perubahan stok tercatat sebagai mutasi.  
**Ukuran:** Kecil (6 AC · 2 TS) · **Bergantung pada:** MS-6.1  
**Cakupan:**
- FR-STK-01 Mutasi stok (1 AC)
- FR-STK-02 Stok minus opsional (2 AC)
- FR-STK-03 Penyesuaian (3 AC)
**Uji wajib:** TS-STK-10..11 dan seluruh uji otomatis AC di atas  
**Demo:** Penyesuaian dengan alasan; stok minus opsional.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Stok = Σ mutasi
- [ ] Penyesuaian wajib beralasan dan berizin

#### MS-6.7 Opname dan selisih mencurigakan
**Tujuan:** Opname per kategori dan bergilir dengan penandaan.  
**Ukuran:** Sedang (8 AC · 5 TS) · **Bergantung pada:** MS-6.6  
**Cakupan:**
- FR-STK-04 Opname per kategori dan bergilir (3 AC)
- FR-STK-06 Selisih stok mencurigakan (5 AC)
**Uji wajib:** TS-STK-08..09, 12..13, 16 dan seluruh uji otomatis AC di atas  
**Demo:** Opname bergilir 5 barang; tanda Rendah, Sedang, Tinggi sesuai BR-STK-08.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Selisih memakai stok pada saat barang dihitung
- [ ] Opname bergilir dipilih lokal

#### MS-6.8 Kedaluwarsa dan FEFO
**Tujuan:** Batch dengan tanggal kedaluwarsa dan urutan FEFO.  
**Ukuran:** Kecil (4 AC · 2 TS) · **Bergantung pada:** MS-6.1  
**Cakupan:**
- FR-STK-05 Kedaluwarsa dan FEFO (4 AC)
**Uji wajib:** TS-STK-14..15 dan seluruh uji otomatis AC di atas  
**Demo:** Jual barang berbatch: batch tercepat kedaluwarsa keluar lebih dulu.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] FEFO benar
- [ ] Peringatan kedaluwarsa tampil

#### MS-6.9 Isi ulang dan wadah
**Tujuan:** Barang isi ulang dan deposit wadah.  
**Ukuran:** Kecil (4 AC · 3 TS) · **Bergantung pada:** MS-6.6, MS-5.2  
**Cakupan:**
- FR-ISI-01 Isi ulang dan wadah (4 AC)
**Uji wajib:** TS-FTR-12..14 dan seluruh uji otomatis AC di atas  
**Demo:** Jual minyak curah dengan wadah pelanggan.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Stok wadah dan deposit konsisten


### Fase 7 — Titipan, PPOB, Buku Kas, Pos Pemilik, Retur

#### MS-7.1 Barang titipan
**Tujuan:** Penitip, setoran, dan retur sisa.  
**Ukuran:** Kecil (4 AC · 1 TS) · **Bergantung pada:** MS-6.6  
**Cakupan:**
- FR-TTP-01 Barang titipan (4 AC)
**Uji wajib:** TS-TTP-01 dan seluruh uji otomatis AC di atas  
**Demo:** Terima barang titipan, jual, setor, retur sisa.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Pratinjau setoran dihitung lokal
- [ ] Titipan tidak mengubah modal sendiri

#### MS-7.2 PPOB dan jasa
**Tujuan:** Pencatatan PPOB dengan saldo penyedia dan jasa tanpa stok.  
**Ukuran:** Kecil (6 AC · 1 TS) · **Bergantung pada:** MS-5.1  
**Cakupan:**
- FR-PPB-01 PPOB pencatatan dan saldo (5 AC)
- FR-JSA-01 Jasa (1 AC)
**Uji wajib:** TS-PPB-01 dan seluruh uji otomatis AC di atas  
**Demo:** Jual pulsa; saldo penyedia berkurang; jasa fotokopi.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Saldo penyedia konsisten
- [ ] Jasa tidak menyentuh stok

#### MS-7.3 Tarik dan transfer tunai
**Tujuan:** Layar jasa tunai tersendiri.  
**Ukuran:** Kecil (4 AC · 1 TS) · **Bergantung pada:** MS-7.2, MS-1.7  
**Cakupan:**
- FR-PPB-02 Tarik dan transfer tunai (4 AC)
**Uji wajib:** TS-PPB-02 dan seluruh uji otomatis AC di atas  
**Demo:** Tarik tunai Rp100.000 dengan admin Rp5.000: laci turun Rp95.000; masuk pendapatan lain.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Menu hanya untuk anggota berizin `cash_service`
- [ ] Dicatat sebagai pendapatan lain, bukan omzet

#### MS-7.4 Buku kas
**Tujuan:** Kas keluar dan masuk berkategori dan laba rugi sederhana.  
**Ukuran:** Sedang (6 AC · 5 TS) · **Bergantung pada:** MS-4.2  
**Cakupan:**
- FR-KSK-01 Buku kas (5 AC)
- FR-KSK-02 Laba rugi sederhana (1 AC)
**Uji wajib:** TS-UANG-03..05, TS-LAP-05, TS-VOD-03 dan seluruh uji otomatis AC di atas  
**Demo:** Pegawai mencatat kas keluar harian; pemilik mencatat pengeluaran operasional; laba rugi sederhana.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Pegawai hanya melihat tombol yang diizinkan
- [ ] Pindah laci seimbang

#### MS-7.5 Pembatalan
**Tujuan:** Pembatalan transaksi dengan catatan pembalik.  
**Ukuran:** Kecil (1 AC · 2 TS) · **Bergantung pada:** MS-5.4  
**Cakupan:**
- FR-VOD-01 Pembatalan (1 AC)
**Uji wajib:** TS-VOD-01..02 dan seluruh uji otomatis AC di atas  
**Demo:** Batalkan transaksi; stok dan uang laci kembali; tercatat pembalik.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Pembatalan butuh izin atau persetujuan PIN
- [ ] Catatan pembalik tidak menghapus data

#### MS-7.6 Retur penjualan
**Tujuan:** Retur sebagian dengan batas waktu.  
**Ukuran:** Sedang (7 AC · 7 TS) · **Bergantung pada:** MS-7.5  
**Cakupan:**
- FR-RTR-01 Retur penjualan (7 AC)
**Uji wajib:** TS-RTR-01..07 dan seluruh uji otomatis AC di atas  
**Demo:** Retur 2 dari 5 barang; refund tunai, kasbon, atau saldo.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Sisa retur dicek lokal dan server
- [ ] Retur di luar batas waktu butuh persetujuan

#### MS-7.7 Pos pemilik
**Tujuan:** Uang pribadi pemilik terpisah dari uang warung.  
**Ukuran:** Sedang (5 AC · 4 TS) · **Bergantung pada:** MS-1.6, MS-7.4  
**Cakupan:**
- FR-PMK-01 Pos pemilik (5 AC)
**Uji wajib:** TS-UANG-01..02, TS-PMK-02, 04 dan seluruh uji otomatis AC di atas  
**Demo:** Online dengan PIN pemilik: lihat pos pemilik; offline hanya dapat mencatat pengambilan.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Hanya online dengan langkah PIN server
- [ ] `owner_entries` tidak ada di perangkat
- [ ] Pegawai tak melihat menu ini

#### MS-7.8 Uang aman diambil
**Tujuan:** Angka aman diambil dengan pembanding kas.  
**Ukuran:** Kecil (6 AC · 2 TS) · **Bergantung pada:** MS-7.7, MS-5.3  
**Cakupan:**
- FR-PMK-02 Uang aman diambil, peringatan, grafik modal (6 AC)
**Uji wajib:** TS-PMK-01, 03 dan seluruh uji otomatis AC di atas  
**Demo:** Laba tinggi, kas laci kecil, kasbon besar: tampil keterangan bahwa untung ada di kasbon atau rekening.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Pengambilan = pribadi + gaji pemilik
- [ ] Kas tunai di laci dan kasbon belum tertagih selalu tampil
- [ ] Peringatan pengambilan melebihi laba


### Fase 8 — Laporan, Target, Barang Dicari, Cek Harga, Notifikasi

#### MS-8.1 Hari ini dan rekap pribadi
**Tujuan:** Ringkasan harian dan rekap per anggota.  
**Ukuran:** Kecil (3 AC · 3 TS) · **Bergantung pada:** MS-7.4  
**Cakupan:**
- FR-LAP-01 Hari ini (2 AC)
- FR-LAP-04 Rekap pribadi (1 AC)
**Uji wajib:** TS-LAP-01, 03, TS-ROL-01 dan seluruh uji otomatis AC di atas  
**Demo:** Pemilik melihat untung hari ini; Pembantu tak melihat laba atau modal.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Laporan hari ini dihitung lokal saat offline dan berlabel perkiraan
- [ ] Rekap pribadi hanya milik sendiri

#### MS-8.2 Laporan detail dan ekspor
**Tujuan:** Semua laporan detail dan ekspor Excel/PDF.  
**Ukuran:** Sedang (7 AC · 2 TS) · **Bergantung pada:** MS-8.1  
**Cakupan:**
- FR-LAP-02 Laporan detail (6 AC)
- FR-LAP-03 Ekspor (1 AC)
**Uji wajib:** TS-LAP-02, 04 dan seluruh uji otomatis AC di atas  
**Demo:** Ekspor laporan penjualan sebulan ke Excel dan PDF; keterangan perangkat belum sinkron.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Laporan detail hanya online
- [ ] Ekspor dibuat di klien dari respons laporan

#### MS-8.3 Target
**Tujuan:** Target harian dan bulanan dengan saran.  
**Ukuran:** Kecil (6 AC · 1 TS) · **Bergantung pada:** MS-8.1  
**Cakupan:**
- FR-TGT-01 Target (6 AC)
**Uji wajib:** TS-TGT-01 dan seluruh uji otomatis AC di atas  
**Demo:** Saran target Sabtu dari rata-rata 4 Sabtu; persentase dibulatkan ke bawah.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Persentase target dibulatkan ke bawah

#### MS-8.4 Barang dicari
**Tujuan:** Catat permintaan yang tak terlayani.  
**Ukuran:** Sedang (9 AC · 1 TS) · **Bergantung pada:** MS-2.4  
**Cakupan:**
- FR-DCR-01 Catat barang dicari (4 AC)
- FR-DCR-02 Kelola dan tindak lanjut (5 AC)
**Uji wajib:** TS-DCR-01 dan seluruh uji otomatis AC di atas  
**Demo:** Catat "susu kental"; saran catatan sebelumnya; gabung manual.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Penggabungan manual online
- [ ] Penjualan hilang terhitung

#### MS-8.5 Cek harga dan layar pelanggan
**Tujuan:** Mode cek harga terkunci dan layar pelanggan.  
**Ukuran:** Kecil (7 AC · 1 TS) · **Bergantung pada:** MS-2.3  
**Cakupan:**
- FR-CEK-01 Mode cek harga (5 AC)
- FR-CEK-02 Layar pelanggan (2 AC)
**Uji wajib:** TS-CEK-01 dan seluruh uji otomatis AC di atas  
**Demo:** Kunci perangkat ke mode cek harga; layar pelanggan menampilkan keranjang.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Mode cek harga terkunci per perangkat

#### MS-8.6 Notifikasi lengkap
**Tujuan:** Semua jenis notifikasi dan ringkasan harian.  
**Ukuran:** Kecil (3 AC · 1 TS) · **Bergantung pada:** MS-4.4, MS-8.1  
**Cakupan:**
- FR-NTF-01 Notifikasi ke pemilik (3 AC)
**Uji wajib:** TS-NTF-01 dan seluruh uji otomatis AC di atas  
**Demo:** Transaksi besar memicu notifikasi dalam 5 menit; ringkasan harian pukul 21.00.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Setiap jenis dapat dimatikan
- [ ] Notifikasi tak memuat angka sensitif


### Fase 9 — Produk Lanjutan, Pengaturan, Tutorial, Data

#### MS-9.1 Impor dan ekspor produk
**Tujuan:** Impor Excel/CSV dengan pratinjau.  
**Ukuran:** Kecil (3 AC · 1 TS) · **Bergantung pada:** MS-2.1  
**Cakupan:**
- FR-PRD-02 Impor/ekspor (3 AC)
**Uji wajib:** TS-IMP-01 dan seluruh uji otomatis AC di atas  
**Demo:** Impor 500 produk; baris salah ditandai.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Pratinjau sebelum simpan
- [ ] Ekspor produk lengkap

#### MS-9.2 Harga massal
**Tujuan:** Ubah harga massal dengan pratinjau dan batal 24 jam.  
**Ukuran:** Kecil (5 AC · 3 TS) · **Bergantung pada:** MS-2.3  
**Cakupan:**
- FR-PRD-05 Ubah harga massal (5 AC)
**Uji wajib:** TS-FTR-04..06 dan seluruh uji otomatis AC di atas  
**Demo:** Naikkan harga 5% satu kategori, bulatkan, lalu batalkan.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Pratinjau, pembulatan, dan pembatalan 24 jam

#### MS-9.3 Riwayat dan rekomendasi harga
**Tujuan:** Riwayat harga, peringatan, dan rekomendasi dari margin.  
**Ukuran:** Kecil (3 AC · 0 TS) · **Bergantung pada:** MS-6.2, MS-9.2  
**Cakupan:**
- FR-PRD-06 Riwayat, peringatan, rekomendasi harga (3 AC)
**Uji wajib:** — dan seluruh uji otomatis AC di atas  
**Demo:** Harga di bawah margin target memunculkan peringatan dan rekomendasi.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Harga dari modal ÷ (1 − margin) sesuai contoh

#### MS-9.4 Barcode toko dan label rak
**Tujuan:** Barcode internal dan label rak.  
**Ukuran:** Kecil (2 AC · 2 TS) · **Bergantung pada:** MS-2.1  
**Cakupan:**
- FR-PRD-07 Barcode toko dan label rak (2 AC)
**Uji wajib:** TS-FTR-07..08 dan seluruh uji otomatis AC di atas  
**Demo:** Buat barcode toko; cetak label rak.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Barcode toko dengan awalan internal
- [ ] Label dicetak dari data

#### MS-9.5 Pengaturan toko dan mode
**Tujuan:** Profil toko, hari buku, pajak, tema, printer.  
**Ukuran:** Kecil (2 AC · 2 TS) · **Bergantung pada:** MS-1.7, MS-8.1  
**Cakupan:**
- FR-SET-01 Pengaturan toko (2 AC)
**Uji wajib:** TS-MOD-01..02 dan seluruh uji otomatis AC di atas  
**Demo:** Ubah hari buku; tema gelap; mode sederhana pemilik menampilkan kartu ringkasan.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Beranda sederhana memuat 5 tombol dan kartu ringkasan (bukan tombol)

#### MS-9.6 Tutorial dan data latihan
**Tujuan:** Tur interaktif dengan database latihan terpisah.  
**Ukuran:** Kecil (5 AC · 1 TS) · **Bergantung pada:** MS-2.6  
**Cakupan:**
- FR-TUT-01 Tur dan data latihan (5 AC)
**Uji wajib:** TS-TUT-01 dan seluruh uji otomatis AC di atas  
**Demo:** Jalankan tutorial; data latihan tak masuk laporan sungguhan.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Database lokal terpisah untuk latihan

#### MS-9.7 Cadangan, ekspor, dan hapus akun
**Tujuan:** Data milik pemilik.  
**Ukuran:** Kecil (2 AC · 1 TS) · **Bergantung pada:** MS-1.6, MS-5.2  
**Cakupan:**
- FR-DAT-01 Backup, ekspor, hapus akun (2 AC)
**Uji wajib:** TS-BAK-01 dan seluruh uji otomatis AC di atas  
**Demo:** Unduh cadangan; ekspor semua data (langkah PIN server); ajukan hapus akun.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Cadangan terunduh lengkap
- [ ] Hapus akun melalui admin setelah masa simpan hukum


### Fase 10 — Admin, Paket, Pengerasan, Rilis

#### MS-10.1 Konsol admin dan paket
**Tujuan:** Paket Gratis/Manual/Langganan, tenggang, kunci, dan dukungan.  
**Ukuran:** Sedang (8 AC · 5 TS) · **Bergantung pada:** MS-1.1, MS-3.1  
**Cakupan:**
- FR-ADM-02 Paket, tenggang, dan kunci (5 AC)
- FR-ADM-03 Pemantauan dan dukungan (3 AC)
**Uji wajib:** TS-ADM-01..05 dan seluruh uji otomatis AC di atas  
**Demo:** Masa aktif habis: tenggang 7 hari lalu kunci; perpanjang manual; webhook langganan.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Transaksi offline sebelum kunci tetap diterima
- [ ] Akses dukungan tercatat

#### MS-10.2 Uji offline menyeluruh
**Tujuan:** Semua kemampuan offline sesuai matriks diuji berurutan.  
**Ukuran:** Kecil (0 AC · 1 TS) · **Bergantung pada:** MS-8.6, MS-9.7  
**Cakupan:**
- Tidak ada FR baru.
**Uji wajib:** TS-OFF-01  
**Demo:** Matikan internet seharian di perangkat uji dan jalankan semua alur yang berstatus offline penuh.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Matriks kemampuan offline terpenuhi
- [ ] Seluruh TS-SYN lulus ulang

#### MS-10.3 Kinerja dan aksesibilitas
**Tujuan:** Ukur angka kinerja dan aksesibilitas di HP kelas bawah.  
**Ukuran:** Kecil (0 AC · 0 TS) · **Bergantung pada:** MS-10.2  
**Cakupan:**
- Tidak ada FR baru.
**Uji wajib:** —  
**Demo:** 5.000 barang dan 7 hari offline di HP RAM 3 GB; audit aksesibilitas.  
**Syarat lulus:**
- [ ] Seluruh milestone yang menjadi prasyarat sudah lulus
- [ ] NFR-PRF terpenuhi atau dicatat sebagai isu terbuka
- [ ] NFR-AKS terpenuhi
- [ ] Uji printer BLE dan klasik, scanner, dan iPhone

#### MS-10.4 Pengerasan keamanan dan operasi
**Tujuan:** Siap untuk toko sungguhan.  
**Ukuran:** Kecil (0 AC · 1 TS) · **Bergantung pada:** MS-10.2  
**Cakupan:**
- Tidak ada FR baru.
**Uji wajib:** TS-SEC-06  
**Demo:** Latihan pulihkan cadangan ke staging; pindai kunci rahasia pada kode klien.  
**Syarat lulus:**
- [ ] Semua AC dan TS dalam cakupan lulus
- [ ] Cadangan harian ke R2 dan latihan pemulihan berhasil
- [ ] Kebijakan privasi dan masa simpan data ditetapkan
- [ ] Pemantauan galat aktif

#### MS-10.5 UAT lansia dan rilis
**Tujuan:** Uji penerimaan dengan pengguna lansia dan keputusan rilis.  
**Ukuran:** Kecil (0 AC · 0 TS) · **Bergantung pada:** MS-10.3, MS-10.4  
**Cakupan:**
- Tidak ada FR baru.
**Uji wajib:** —  
**Demo:** UAT sesuai Rencana pengujian bagian 7.  
**Syarat lulus:**
- [ ] Seluruh milestone yang menjadi prasyarat sudah lulus
- [ ] Kriteria lulus rilis (Rencana pengujian bagian 5) terpenuhi
- [ ] Temuan UAT diperbaiki
