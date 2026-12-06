# Dokumen Non-Fungsional
**Kasir Warung** · Status: Final · Desember 2026

Perangkat acuan: **HP Android kelas bawah-menengah** (RAM 3 GB, Android 10, layar 6,5 inci, 393 × 764 dp).

## 1. Kinerja
| Kode | Kebutuhan | Target |
|---|---|---|
| NFR-PRF-01 | Scan/ketuk barang hingga muncul di keranjang | ≤ 150 ms (offline maupun online) |
| NFR-PRF-02 | Hasil pencarian fuzzy (5.000 barang) | ≤ 200 ms per ketukan |
| NFR-PRF-03 | Menyimpan transaksi selesai ke database lokal | ≤ 300 ms |
| NFR-PRF-04 | Buka aplikasi terpasang dalam keadaan offline | ≤ 3 detik di perangkat acuan |
| NFR-PRF-05 | Sinkron 300 transaksi tertunda (4G) | ≤ 60 detik, di latar belakang |
| NFR-PRF-06 | Layar "Hari ini" dan laporan harian | ≤ 2 detik |
| NFR-PRF-07 | Unduhan awal aplikasi (terkompresi, tanpa foto) | ≤ 1,5 MB |
| NFR-PRF-08 | Ganti penjaga (foto + PIN) | ≤ 3 detik |
| NFR-PRF-09 | Mode cek harga: scan hingga harga tampil | ≤ 300 ms |
| NFR-PRF-10 | Impor 1.000 baris produk (pratinjau) | ≤ 10 detik |
| NFR-PRF-11 | Perubahan saldo laci, stok, dan kasbon dari satu perangkat tampil di perangkat lain yang online (BR-OFF-13) | ≤ 30 detik setelah diterima server (satu siklus sinkron) |

## 2. Kapasitas
| Kode | Kebutuhan | Target |
|---|---|---|
| NFR-CAP-01 | Barang per toko | sampai 5.000 (10.000 satuan/barcode) |
| NFR-CAP-02 | Transaksi per toko per hari | sampai 1.000 |
| NFR-CAP-03 | Data offline per perangkat | 7 hari transaksi + 60 hari riwayat lokal |
| NFR-CAP-04 | Perangkat aktif per toko | sampai 10, termasuk ≥ 3 perangkat pada satu laci bersama |
| NFR-CAP-05 | Toko di platform (uji coba) | sampai 200 |
| NFR-CAP-06 | Pelanggan per toko | sampai 2.000 |
| NFR-CAP-07 | Penulisan per toko diserialisasi oleh `toko_counters` (Model data §1): target ≥ 5 `sync_push` per detik per toko tanpa antrean berarti. Perencanaan kapasitas platform memakai asumsi realistis 100–300 transaksi per hari per toko; angka 1.000 adalah batas atas uji. Dikaji ulang di Fase 10. |

## 3. Offline dan Sinkronisasi
| Kode | Kebutuhan |
|---|---|
| NFR-OFF-01 | Semua fungsi kasir, buku pelanggan, kas, barang masuk, opname, dan **pengubahan data master** berjalan tanpa jaringan, termasuk setelah browser ditutup dan perangkat dinyalakan ulang. | Hanya fungsi yang tercantum "online saja" di matriks Tech stack bagian 12 membutuhkan jaringan.
| NFR-OFF-02 | Tidak ada transaksi hilang setelah tampil "Selesai", termasuk saat baterai habis atau aplikasi ditutup paksa. |
| NFR-OFF-03 | Sinkron idempoten: pengiriman ulang tidak pernah menghasilkan data ganda. |
| NFR-OFF-04 | Aplikasi meminta penyimpanan permanen dan memperingatkan bila ditolak. |
| NFR-OFF-05 | Pembaruan aplikasi tidak menghapus antrean kirim; dipasang saat tidak ada transaksi berjalan. |
| NFR-OFF-06 | Perubahan master dikirim per kolom; perubahan terakhir yang diterima server menang dan riwayatnya dapat dilihat pemilik. |
| NFR-OFF-07 | Waktu kejadian dikoreksi dengan selisih jam server; jam perangkat yang diubah mundur tidak dapat memindahkan transaksi ke hari lain. |
| NFR-OFF-08 | Status sinkron selalu terlihat sebagai tulisan: "Tersambung", "Offline – data aman di HP ini", "Mengirim 12 data". |
| NFR-OFF-09 | Lebih dari 7 hari tanpa sinkron mengunci layar jualan sampai sinkron berhasil. |
| NFR-OFF-10 | Fakta uang tidak ditolak karena jam perangkat, sesi ganda, penyetuju, atau nomor struk bentrok; hanya diberi tanda "Perlu ditinjau". Penolakan hanya sesuai BR-OFF-11. |

## 4. Aksesibilitas dan Kemudahan (Lansia)
| Kode | Kebutuhan |
|---|---|
| NFR-AKS-01 | Huruf isi minimal 18 px di HP dan 20 px di tablet; harga di kotak barang minimal 22 px; total dan kembalian minimal 48 px di HP, 56 px di tablet. Tiga ukuran: Normal, Besar (bawaan), Sangat besar. |
| NFR-AKS-02 | Target sentuh minimal 56 × 56 px; tombol utama minimal tinggi 64 px di HP, 72 px di tablet; jarak antar target ≥ 8 px. |
| NFR-AKS-03 | Kontras minimal 7:1 untuk angka uang dan tombol utama, 4,5:1 untuk teks lain, pada tema terang maupun gelap. |
| NFR-AKS-04 | Informasi tidak hanya lewat warna; selalu disertai teks atau ikon berlabel. |
| NFR-AKS-05 | Tidak ada gerakan wajib selain ketuk (geser, tekan lama, cubit hanya sebagai jalan pintas). |
| NFR-AKS-06 | Tindakan yang mengubah uang menampilkan konfirmasi jelas; layar tidak menutup sendiri saat transaksi berjalan. |
| NFR-AKS-07 | Bahasa Indonesia sehari-hari tanpa istilah teknis di layar kasir. |
| NFR-AKS-08 | Tampilan rapi saat ukuran huruf sistem 130%. |
| NFR-AKS-09 | Bunyi berhasil/gagal dan getar (dapat dimatikan). |
| NFR-AKS-10 | Suara kasir mulai ≤ 500 ms dan tidak menahan transaksi. |
| NFR-AKS-11 | Label harga rak: angka harga minimal 6 mm tinggi. |
| NFR-AKS-12 | Mode satu tangan: tombol utama berada di sepertiga bawah layar HP. |
| NFR-AKS-13 | Mode Sederhana menampilkan paling banyak 5 tombol menu di beranda. |
| NFR-AKS-14 | Setiap layar menyediakan bantuan singkat "?" berupa teks/animasi ringan yang dapat dibuka offline. |

## 5. Keamanan
| Kode | Kebutuhan |
|---|---|
| NFR-SEC-01 | Semua komunikasi melalui HTTPS. |
| NFR-SEC-02 | Isolasi data antar toko dengan Row Level Security di database. |
| NFR-SEC-03 | PIN disimpan sebagai hash PBKDF2-SHA256 (≥ 210.000 iterasi, salt per anggota). |
| NFR-SEC-04 | Salah PIN 5 kali mengunci anggota di perangkat itu 5 menit. |
| NFR-SEC-05 | Perangkat punya identitas sendiri yang dapat dicabut; undangan perangkat berlaku 15 menit dan sekali pakai. |
| NFR-SEC-06 | Kunci layanan hanya di sisi server. |
| NFR-SEC-07 | Unggah media memakai URL bertanda tangan ≤ 5 menit dengan batas jenis dan ukuran. |
| NFR-SEC-08 | Tindakan sensitif tercatat di log aktivitas tambah-saja. |
| NFR-SEC-09 | Admin tidak dapat membaca transaksi toko tanpa izin akses dukungan dari pemilik. |
| NFR-SEC-10 | Izin diperiksa ulang di server; data yang tidak diizinkan (modal, laba, selisih, rincian opname per penjaga) disaring dari respons RPC untuk anggota tanpa izin. Perangkat menyimpan data menurut gabungan izin anggota yang memakainya (BR-ROL-07); `owner_entries` tidak pernah dikirim ke perangkat. Penyaringan melindungi dari kekeliruan dan penyalahgunaan biasa, bukan dari pengguna teknis yang menguasai perangkat (Tech stack 3.5). |
| NFR-SEC-11 | Ekspor dan cadangan berisi data sensitif hanya untuk pemilik (atau anggota dengan izin ekspor); berkas ekspor di R2 berumur ≤ 24 jam. |
| NFR-SEC-12 | Percobaan kode undangan perangkat dibatasi: 5 salah per perangkat dan 20 per toko dalam 15 menit; kode sekali pakai (BR-LOG-12). |
| NFR-SEC-13 | Aksi pemilik yang sensitif memakai langkah PIN server: PIN diperiksa terhadap hash di server, kunci 5 menit setelah 5 kali salah (BR-ROL-08). |
| NFR-SEC-14 | Peran perangkat tidak punya akses baca/tulis langsung ke tabel; semua lewat RPC (Tech stack 3.4). |

## 6. Privasi dan Kepatuhan
| Kode | Kebutuhan |
|---|---|
| NFR-PRV-01 | Data pelanggan: nama, nomor HP, alamat, catatan, dan tanggal khusus bersifat opsional; ditampilkan hanya kepada anggota toko. |
| NFR-PRV-02 | Mengikuti UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi: kebijakan privasi, dasar pemrosesan, permintaan penghapusan data pelanggan. |
| NFR-PRV-03 | Pemilik dapat mengekspor seluruh data toko dan meminta penghapusan akun. |
| NFR-PRV-04 | Pesan WhatsApp dikirim oleh pengguna sendiri melalui tautan `wa.me`; aplikasi tidak mengirim pesan otomatis atas nama toko. |
| NFR-PRV-05 | Anonimisasi pelanggan juga membersihkan salinan data pribadi di riwayat perubahan, log, dan catatan transaksi yang terhubung (BR-PLG-05). |
| NFR-PRV-06 | Foto anggota di bawah 18 tahun hanya diunggah dengan persetujuan orang tua/wali yang dicatat pemilik (BR-ROL-09). |
| NFR-PRV-07 | Masa simpan data keuangan (usulan 10 tahun) dan teks kebijakan privasi dikonfirmasi penasihat hukum sebelum toko sungguhan (BR-DAT-03). |

## 7. Ketersediaan, Cadangan, Keandalan
| Kode | Kebutuhan |
|---|---|
| NFR-REL-01 | Kasir tetap berfungsi saat server tidak tersedia. |
| NFR-REL-02 | Ketersediaan server sinkron & laporan 99,5% per bulan (paket berbayar). |
| NFR-REL-03 | Proyek Supabase dijaga aktif dengan ping 2 hari. |
| NFR-REL-04 | Cadangan database harian ke R2 terenkripsi, retensi 30 hari, wajib sebelum toko nyata. |
| NFR-REL-05 | RPO ≤ 24 jam dari cadangan; data belum sinkron aman di perangkat, dan kejadian 60 hari terakhir dikirim ulang dari perangkat setelah pemulihan (BR-DAT-04). RTO ≤ 4 jam. |
| NFR-REL-06 | Pemilik dapat mengunduh cadangan data tokonya (Excel/JSON) kapan saja saat online. |
| NFR-REL-07 | Toko sungguhan (termasuk pilot P1) hanya di proyek Supabase berbayar dengan cadangan harian aktif; paket Gratis hanya untuk staging dan uji (Tech stack 11). |

## 8. Kompatibilitas
| Kode | Kebutuhan |
|---|---|
| NFR-CMP-01 | Utama: Chrome Android 2 versi terakhir, Android 10+, HP 5,5 inci ke atas (portrait). |
| NFR-CMP-02 | Didukung: tablet Android 8–11 inci (portrait & landscape), Chrome/Edge desktop. |
| NFR-CMP-03 | Sebisanya: Safari iPhone/iPad 2 versi terakhir sebagai PWA layar utama; tanpa cetak Bluetooth langsung. |
| NFR-CMP-04 | Scanner: kamera dan scanner eksternal USB/Bluetooth mode keyboard; timbangan dimasukkan manual. |
| NFR-CMP-05 | Printer: thermal BLE 58/80 mm ESC/POS lewat Web Bluetooth; printer Bluetooth klasik lewat cetak browser/aplikasi perantara. Daftar printer teruji diterbitkan setelah uji lapangan. |
| NFR-CMP-06 | Suara: Web Speech API dengan suara bahasa Indonesia bila tersedia. |
| NFR-CMP-07 | Notifikasi: Web Push di Chrome Android; iPhone hanya PWA terpasang (iOS 16.4+). |

## 9. Lokalisasi
| Kode | Kebutuhan |
|---|---|
| NFR-LOC-01 | Bahasa Indonesia. |
| NFR-LOC-02 | Rupiah tanpa desimal, titik ribuan (Rp24.500); berat dengan koma (0,25 kg) atau gram. |
| NFR-LOC-03 | Zona waktu per toko; hari buku dimulai pukul 04.00 (dapat diatur). |

## 10. Pemeliharaan dan Observabilitas
| Kode | Kebutuhan |
|---|---|
| NFR-MNT-01 | GitHub dengan lint, uji, build di setiap pull request. |
| NFR-MNT-02 | Migrasi skema berversi. |
| NFR-MNT-03 | Galat perangkat dicatat tanpa data pribadi dan dikirim saat online. |
| NFR-MNT-04 | Admin & pemilik melihat status sinkron per perangkat (terakhir terlihat, antrean, versi aplikasi). |
| NFR-MNT-05 | Logika uang & stok berada di satu modul bersama yang diuji properti. |
