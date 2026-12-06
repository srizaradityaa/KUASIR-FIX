# PRD — Product Requirements Document
**Aplikasi Kasir Web untuk Warung Sembako/Kelontong (Ramah Lansia)**
Nama kerja: **Kasir Warung**
Status: Final · Desember 2026

Dokumen terkait: README.md (urutan prioritas dokumen dan konvensi kode), Aturan_bisnis_dan_glosarium.md (BR-xxx), Spesifikasi_fungsional___acceptance_criteria.md (FR-xxx), Model_data.md, Spesifikasi_API.md, UI-UX_dan_wireframe.md, Dokumen_non-fungsional.md (NFR-xxx), Tech_stack_dan_arsitektur.md, Roadmap_implementasi.md, Milestone.md, Rencana_pengujian.md (TS-xxx).

Bila dua dokumen bertentangan, ikuti urutan prioritas di README.md; gaya visual Kontras tegas.

---

## 1. Latar Belakang
Warung sembako/kelontong banyak dikelola pemilik berusia lanjut bersama keluarga dan sesekali pegawai. Pencatatan umumnya di buku atau ingatan, sehingga:
- uang laci sering tidak cocok, apalagi saat beberapa orang berjaga bergantian dari HP masing-masing;
- kasbon tercecer dan sering terlupa ditagih;
- pemilik tidak tahu laba nyata karena margin tipis, harga modal berubah, dan uang pribadi bercampur dengan uang usaha;
- stok habis tanpa disadari, barang kedaluwarsa menumpuk, dan permintaan pembeli yang tidak terlayani tidak tercatat.

Aplikasi kasir yang ada umumnya dirancang untuk pengguna muda dan kafe: huruf kecil, banyak menu, login rumit, bergantung pada internet stabil, dan menganggap satu shift = satu orang.

## 2. Visi Produk
Kasir di HP yang **bisa dipakai lansia tanpa pelatihan**, tetap berjalan saat sinyal hilang, dan membuat pemilik tenang karena uang, stok, kasbon, dan uang pribadinya tercatat rapi meskipun yang berjaga bergantian.

## 3. Prinsip Produk
1. HP Android dulu; tablet dan desktop didukung.
2. Tanpa pelatihan: transaksi pertama < 1 menit.
3. Cepat: tunai uang pas ≤ 3 ketukan, tunai dengan kembalian ≤ 5 ketukan.
4. Offline-first.
5. Kasbon adalah fitur utama.
6. Laba nyata, bukan hanya omzet.
7. Satu orang bisa merangkap semua peran; laci milik toko, bukan milik kasir.
8. Ramah lansia: gaya **Kontras tegas**, huruf besar, tanpa geser/tekan lama wajib.

## 4. Tujuan
| Kode | Tujuan |
|---|---|
| G-1 | Pengguna baru (termasuk lansia) menyelesaikan transaksi tunai tanpa bantuan dalam < 1 menit. |
| G-2 | Penjualan tidak pernah terhenti karena jaringan terputus; nol data hilang/ganda. |
| G-3 | Pemilik mengetahui saldo dan selisih tiap laci, termasuk laci bersama yang dipakai banyak HP. |
| G-4 | Kasbon, saldo pelanggan, deposit wadah, dan utang supplier tercatat lengkap dan mudah ditagih. |
| G-5 | Pemilik mengetahui laba nyata dan uang yang aman diambil, terpisah dari uang pribadi. |
| G-6 | Pemilik mengetahui peluang penjualan yang hilang (barang dicari, stok habis) dan barang yang perlu dikulak. |
| G-7 | Satu platform melayani banyak toko dengan paket yang diatur admin. |

## 5. Indikator Keberhasilan (target uji coba)
| Indikator | Target |
|---|---|
| Transaksi tunai pertama oleh pengguna baru tanpa bantuan (anggota yang sudah didaftarkan pada toko yang sudah disiapkan: perangkat terdaftar, laci terbuka; penyiapan toko tidak dihitung) | < 60 detik |
| Ketukan tunai uang pas / dengan kembalian | ≤ 3 / ≤ 5 |
| Pengguna lansia yang lulus uji tugas inti tanpa bantuan | ≥ 80% |
| Transaksi offline hilang (tidak tercatat di server maupun di catatan tertunda) atau ganda setelah sinkron | 0 |
| Toko uji coba yang masih aktif setelah 30 hari | ≥ 70% |
| Toko yang mencatat minimal 1 barang dicari per minggu | ≥ 50% |

Target adalah hipotesis untuk divalidasi pada uji coba.

## 6. Persona
**Bu Sri (64), pemilik.** Kacamata baca, terbiasa WhatsApp, tidak nyaman email/password. Ingin tahu "hari ini untung berapa", "siapa yang masih utang", dan "boleh ambil uang berapa untuk dapur". Berandanya di Mode Sederhana menampilkan untung hari ini dan uang aman diambil tanpa membuka menu.

**Pak Harjo (67), suami (kerabat).** Jaga pagi dari HP-nya sendiri ke laci bersama. Jari kurang lincah; memakai mode sederhana.

**Rina (35), anak (kerabat).** Paling paham teknologi. Input barang, impor dari Excel, kulakan, melihat laporan dari luar warung.

**Darto (28), pegawai.** Jaga sore–malam dengan laci pribadi; tutup buta.

**Dimas (14), cucu (pembantu).** Kadang membantu melayani; tidak boleh melihat laba atau mengubah harga. Fotonya hanya diunggah dengan persetujuan orang tua/wali (BR-ROL-09).

**Admin platform.** Membuat toko, mengatur paket, membantu saat kendala.

## 7. Peran
Admin platform, dan di toko: Pemilik, Kerabat, Pegawai, Pembantu sebagai preset izin yang dapat diubah per anggota. Rincian di Aturan bisnis bagian 3.

## 8. Lingkup Rilis Pertama (seluruhnya dirilis bersamaan)
Pilot internal tertutup P1 pada akhir Fase 5 Roadmap bukan rilis pertama (lihat Milestone.md).

| Modul | Isi utama |
|---|---|
| M01 Admin & paket toko | Buat toko + pemilik, paket Gratis/Langganan/Manual, tenggang, kunci, akses dukungan, reset password pemilik |
| M02 Perangkat & login | Undangan QR/kode/WhatsApp, foto + PIN, ganti dan setel ulang PIN, ganti orang, cabut perangkat, pulihkan ke perangkat baru |
| M03 Anggota, peran & izin | 4 preset peran, izin per anggota, mode sederhana/lengkap, log aktivitas |
| M04 Produk, satuan & harga | Kode singkat, kategori/sub, merek, tag, arsip, duplikasi, impor/ekspor Excel/CSV, multi-barcode, barcode toko, multi-satuan (bulat dalam satuan terkecil), timbang, eceran, grosir bertingkat, harga per tipe pelanggan, harga khusus pelanggan, promo berjangka, harga massal, riwayat & peringatan harga, rekomendasi dari margin, label rak |
| M05 Kasir | Scan/ketik toleran salah ketik/grid favorit, keranjang, satuan, diskon, ubah harga, item bebas, catatan & nama pembeli, tahan/lanjutkan, pesanan DP, ulangi pesanan, pintasan keyboard, mode satu tangan, suara kasir |
| M06 Pembayaran & kembalian | Tunai (tombol 2rb–100rb), QRIS statis + rekonsiliasi, transfer/e-wallet, kasbon, saldo pelanggan, campuran, bayar kasbon lama, kembalian receh 4 pilihan, potongan kecil |
| M07 Laci & sesi | Banyak laci bersama, satu laci banyak HP, laci pribadi + tutup buta, serah terima, saldo laci perkiraan, pecahan receh, selisih per laci |
| M08 Kasbon & buku pelanggan | Pelanggan, tipe, preferensi receh, kasbon FIFO, jatuh tempo, pemutihan, umur piutang, saldo pelanggan, deposit wadah, kartu piutang & tagih via WhatsApp |
| M09 Kulakan & supplier | Supplier + sales + hari kunjungan, barang masuk diskon/ongkir/parsial, persetujuan harga pegawai, utang supplier, riwayat harga beli, retur & klaim, pesanan via WhatsApp, sales kanvas, daftar kulakan |
| M10 Stok | Mutasi, stok minus opsional, penyesuaian beralasan, opname per kategori & bergilir, kedaluwarsa per batch FEFO, selisih stok mencurigakan, isi ulang & wadah |
| M11 Titipan, PPOB & jasa | Penitip, barang titipan, setoran, retur sisa; PPOB pencatatan + saldo PPOB; tarik/transfer tunai; jasa tanpa stok |
| M12 Buku kas & pos pemilik | Kas keluar/masuk berkategori, operasional, pindah laci, laba rugi; pos pemilik, uang aman diambil (dengan pembanding kas tunai di laci dan kasbon belum tertagih), grafik modal |
| M13 Retur & pembatalan | Retur sebagian, pembatalan, catatan pembalik |
| M14 Laporan & target | Hari ini, penjualan per jam/kasir/metode, margin, stok mati, nilai persediaan, umur piutang/utang, titipan, PPOB, pembulatan, barang dicari, target harian/bulanan, ekspor Excel/PDF |
| M15 Barang dicari & cek harga | Catat barang dicari, peringkat, omzet hilang; mode cek harga & layar pelanggan |
| M16 Struk, cetak & WhatsApp | Thermal 58/80 mm, BLE + cetak browser, template, struk digital, nota tagihan, label, tautan wa.me |
| M17 Notifikasi | Notifikasi aplikasi untuk pemilik, dapat diatur per jenis |
| M18 Offline & sinkron | Kejadian tambah-saja, data master offline per kolom, waktu terkoreksi, batas 7 hari |
| M19 Pengaturan, tutorial & data | Profil toko, hari buku, pajak opsional, printer, tema & ukuran huruf, tur, data latihan, backup & ekspor, hapus akun |

## 9. Di Luar Lingkup Rilis Pertama
Integrasi API PPOB; timbangan digital; katalog produk bawaan; multi-toko; promo lanjutan & poin; saran restok pintar; integrasi marketplace grosir; analisis barang sering dibeli bersamaan; pengiriman WhatsApp otomatis; QRIS dinamis; pesanan antar; aplikasi native (kecuali uji printer gagal).

## 10. Asumsi
- Perangkat utama HP Android dengan Chrome terbaru; tablet Android didukung; iPhone sebisanya.
- Laci bersama boleh dipakai beberapa HP sekaligus; laci pribadi pegawai memakai satu perangkat.
- Printer thermal 58/80 mm; jenis Bluetooth (BLE/klasik) diuji per toko sebelum dipakai.
- Pemilik memiliki satu akun password, dibantu admin/kerabat saat pertama kali., password disetel ulang oleh admin bila lupa (tanpa SMS/OTP).

## 11. Risiko Produk
| Risiko | Mitigasi |
|---|---|
| Lansia takut salah dan enggan memakai | Mode sederhana bawaan, tur + data latihan, konfirmasi jelas |
| Toko enggan mengetik ulang ratusan barang | Impor Excel/CSV, barang dibuat dari layar kasir, foto nota |
| Bukti bayar QRIS palsu | Konfirmasi tercatat per kasir, rekonsiliasi QRIS harian |
| Jam perangkat salah | Waktu terkoreksi terhadap server; urutan ditentukan server |
| Opname jarang sehingga tanda selisih tidak berguna | Opname bergilir beberapa barang per hari |
| Uang pribadi dan usaha bercampur | Pos pemilik, laporan uang aman diambil, peringatan pengambilan > laba |
| Printer Bluetooth klasik tidak didukung browser | Uji printer, cetak dari browser, struk digital, opsi pembungkus Android |
| Kecurangan lewat pembatalan/retur/kas | Izin per anggota, persetujuan PIN, alasan wajib, log aktivitas, notifikasi |
| PIN 4 digit dapat ditebak pengguna teknis yang menguasai perangkat | Diterima sadar (Tech stack 3.5); langkah PIN server untuk aksi pemilik; pencabutan perangkat; log aktivitas |
| Untung terlihat besar padahal uang di laci sedikit (kasbon, rekening) | Uang aman diambil selalu disertai kas tunai di laci dan kasbon belum tertagih |
| Catatan yang ditolak server membuat selisih palsu | Fakta uang diterima dengan tanda "Perlu ditinjau"; catatan tertunda dijelaskan di laporan laci |
