# Rencana Pengujian
**Kasir Warung** · Status: Final · Desember 2026

## 1. Tujuan
Memastikan setiap acceptance criteria (FR-xxx) terpenuhi, data uang dan stok selalu benar, sinkron tidak pernah kehilangan atau menggandakan data, dan aplikasi benar-benar bisa dipakai lansia.

## 2. Tingkat Pengujian
| Tingkat | Alat | Cakupan | Kapan |
|---|---|---|---|
| Unit | Vitest | Perhitungan uang, kembalian & receh, potongan kecil, tier & tipe harga, promo, konversi satuan, timbang, harga modal (terakhir & rata-rata), FIFO kasbon, FEFO, selisih, uang aman diambil, antrean kirim | Setiap commit (CI) |
| Properti | fast-check | Invarian bilangan bulat: Σ alokasi diskon = diskon; uang seharusnya = rekonstruksi; stok = Σ mutasi | Setiap commit |
| Komponen | Testing Library | Keranjang, papan angka, layar bayar, persetujuan PIN | Setiap commit |
| Database | pgTAP | RLS per peran & toko, RPC `sync_push` idempoten, validasi bisnis, rumus turunan | Setiap PR yang menyentuh `/supabase` |
| End-to-end | Playwright (Chromium, emulasi **HP 393×764** & tablet, mode offline) | Alur lengkap per peran & izin | Setiap PR ke `main` |
| Sinkron & ketahanan | Playwright + proxy gangguan jaringan | Skenario TS-SYN | Harian di staging |
| Kinerja | Playwright trace + data 5.000 barang | NFR-PRF | Sebelum rilis |
| Aksesibilitas | axe-core + pemeriksaan manual | NFR-AKS | Setiap rilis |
| Perangkat nyata | Tablet & HP Android, printer Bluetooth, scanner | Matriks bagian 6 | Setiap rilis kandidat |
| UAT lansia | Sesi tatap muka | Bagian 7 | Sebelum rilis |

## 3. Data Uji
- Toko A "Warung Bu Sri": pemilik Sri, kerabat Harjo & Rina, pegawai Darto, pembantu Dimas; 5 perangkat (A1 HP-Sri, A2 HP-Harjo, A3 HP-Darto, A4 HP-Rina, A5 tablet cek harga); Laci Utama dipakai A1 & A2; Darto memakai laci pribadi di A3. Nama anggota dan perangkat sama dengan data contoh di Spesifikasi fungsional.
- Toko B terpisah untuk uji isolasi data.
- 5.000 barang sintetis, termasuk: rokok (batang; bungkus = 12 batang; slop = 10 bungkus = 120 batang), beras curah (kg/karung 25 kg), Indomie dengan tier (1–9 Rp3.500, 10+ Rp3.300), permen Rp500 sebagai barang receh, Gas LPG 3 kg (isi Rp22.000, tabung Rp150.000; stok penuh 10, kosong 5), gula dengan stok minimum 5 kg dan target 20 kg.
- Pelanggan kasbon Bu Siti (batas Rp200.000, tipe Langganan, saldo Rp12.000, deposit 1 galon); supplier "CV Sumber Rejeki" (kunjungan Senin & Kamis); penitip "Bu Ani – kue basah"; penyedia PPOB "Agen A" saldo Rp500.000; susu UHT dengan dua batch kedaluwarsa.

## 4. Skenario Pengujian Utama

Tabel berikut adalah skenario utama dan regresi prioritas. Kolom Rujukan menunjuk ke FR/BR/NFR yang diuji dan wajib ada di dokumen sumbernya. Skenario TS tidak menggantikan acceptance criteria: setiap AC di Spesifikasi fungsional wajib memiliki uji otomatis (unit, komponen, E2E, atau pgTAP) yang dibuat pada fase pengerjaannya dan dinamai `FR-xxx-nn ACn`. AC yang hanya dapat diuji di perangkat nyata atau oleh pengguna dicakup oleh bagian 6 dan 7. Pemetaan tiap TS ke milestone ada di Milestone.md.

### TS-KSR — Kasir
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-KSR-01 | Scan, ketik, dan ketuk grid untuk 3 barang | Ketiganya masuk keranjang ≤ 150 ms, bip berbunyi | FR-KSR-01 |
| TS-KSR-02 | Total Rp24.500, bayar Rp50.000 | Kembalian Rp25.500 | FR-BYR-01 |
| TS-KSR-03 | Total Rp24.500, bayar Rp30.000, pilih "Rp5.000 + barang" (permen Rp500) | Total Rp25.000, kembalian Rp5.000, stok permen −1 | FR-BYR-02 |
| TS-KSR-04 | Sama, pilih "Dibulatkan" | Kembalian Rp5.000, pembulatan Rp500, uang seharusnya +Rp25.000 | FR-BYR-02 |
| TS-KSR-05 | Jual 1 bungkus rokok | Stok −12 batang | FR-PRD-03 |
| TS-KSR-06 | Jual beras curah Rp10.000 (harga Rp14.000/kg) | Jumlah 714 g, total baris Rp10.000 (input nominal), stok −714 g | FR-PRD-03 |
| TS-KSR-07 | Indomie 9 → 10 pcs | Harga per pcs berubah Rp3.300 | FR-PRD-04 |
| TS-KSR-08 | Bayar gabungan Rp20.000 tunai + sisa kasbon | Dua pembayaran; saldo kasbon naik sesuai sisa | FR-BYR-06 |
| TS-KSR-09 | QRIS statis offline | QR tampil; uang seharusnya tidak berubah | FR-BYR-04 |
| TS-KSR-10 | Cetak struk, printer mati | Transaksi tersimpan, tombol cetak ulang | FR-STR-02 |
| TS-KSR-11 | Matikan browser tepat setelah "Tersimpan" | Transaksi ada setelah dibuka lagi | FR-KSR-08 |
| TS-KSR-12 | Di HP: tambah barang, ketuk BAYAR, tekan tombol Kembali HP | Kembali ke `/kasir`, keranjang utuh; Kembali lagi menuju `/`, aplikasi tidak tertutup | FR-KSR-09 AC1 |
| TS-KSR-13 | Muat ulang di `/kasir/bayar` (keranjang berisi), lalu dengan keranjang kosong | Isi keranjang tetap; keranjang kosong dialihkan ke `/kasir` | FR-KSR-09 AC2 |
| TS-KSR-14 | SELESAI, lalu tekan Kembali | `/kasir/bayar` tidak terbuka lagi untuk transaksi tersimpan | FR-KSR-09 AC3 |

### TS-TRX — Transaksi: tahan, pesanan DP, item bebas
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-TRX-01 | Tahan transaksi A, layani B, lanjutkan A | Keranjang A utuh | BR-TRX-07, FR-KSR-04 |
| TS-TRX-02 | Pesanan DP Rp50.000 lalu dibatalkan | DP dikembalikan; stok tidak berubah | BR-TRX-08 |
| TS-TRX-03 | Item bebas "Kantong Rp1.000" | Masuk omzet, laba = harga (modal kosong) dengan tanda | BR-TRX-09, FR-KSR-03 |
| TS-TRX-04 | Pesanan total Rp120.000 dengan DP Rp50.000 tunai; hari berikutnya diselesaikan, sisa Rp70.000 tunai | Uang seharusnya +Rp50.000 saat DP dan +Rp70.000 saat selesai; stok berkurang saat selesai; omzet Rp120.000 dicatat di hari selesai; DP tidak dihitung dua kali (BR-TRX-08) | BR-TRX-08, FR-KSR-04 |

### TS-KMB — Kembalian receh dan potongan kecil
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-KMB-01 | Total Rp24.500, Bu Siti bayar Rp25.000, pilih "ke saldo" | Saldo Bu Siti +Rp500, uang seharusnya +Rp25.000 | BR-KMB-01, FR-BYR-02 |
| TS-KMB-02 | Potongan kecil Rp500 oleh pegawai tanpa izin | Diminta PIN anggota berizin | BR-KMB-05, FR-BYR-03 |
| TS-KMB-03 | Potongan Rp1.500 (di atas batas Rp1.000) | Ditolak sebagai potongan kecil; diarahkan ke diskon | BR-KMB-05, FR-BYR-03 |

### TS-TAX — Pajak
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-TAX-01 | Pajak diaktifkan 11%; total belanja Rp111.000 | Total tetap Rp111.000; struk menampilkan pajak Rp11.000 yang sudah termasuk (BR-TOK-08) | BR-TOK-08, FR-KSR-08 |

### TS-HRG — Harga
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-HRG-01 | Bu Siti (Langganan) membeli Indomie | Harga tipe Langganan dipakai, label "Langganan" | BR-HRG-03, FR-PRD-04 |
| TS-HRG-02 | Promo minyak berakhir pukul 23.59 saat perangkat offline | Transaksi 00.01 memakai harga normal | BR-HRG-05 |
| TS-HRG-03 | Harga khusus pelanggan vs grosir (BR-HRG-06) | Harga khusus pelanggan didahulukan walau grosir lebih murah | BR-HRG-06 |

### TS-SAT — Satuan dan timbang
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-SAT-01 | Gula curah 250 g @Rp17.000/kg | Rp4.250, stok −250 g | BR-SAT-04 |

### TS-QRS — QRIS dan rekonsiliasi
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-QRS-01 | Rekonsiliasi QRIS beda Rp2.000 | Selisih dicatat, pemilik diberi tahu | BR-TRX-05, FR-BYR-04 |

### TS-LAC — Laci dan selisih
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-LAC-01 | Darto buka laci modal Rp100.000, jual tunai Rp450.000, bayar sales Rp50.000, tutup dengan hitungan Rp493.000 | Selisih −Rp7.000; Darto tidak melihat selisih; pemilik mendapat peringatan (ambang Rp5.000) | FR-LAC-04 |
| TS-LAC-02 | Sama, izin lihat selisih Darto dinyalakan | Darto melihat uang seharusnya Rp500.000 dan selisih −Rp7.000 | FR-USR-01, BR-SEL-03 |
| TS-LAC-03 | Laci bersama di A1 dan laci Darto di A3 berjualan bersamaan | Transaksi masuk ke laci masing-masing; stok berkurang dari stok yang sama | BR-LAC-03 |
| TS-LAC-04 | Laci Darto dibuka di dua perangkat saat keduanya offline | Sesi kedua digabung ke sesi pertama (`merged`); semua transaksi tetap ada; pemilik mendapat peringatan | FR-LAC-01, BR-LAC-11 |
| TS-LAC-05 | Laporan/RPC dipanggil dengan `member_id` Darto (tanpa izin lihat selisih), termasuk lewat API langsung | Kolom selisih tidak dikembalikan | BR-SEL-03, NFR-SEC-10 |
| TS-LAC-06 | Sesi dibuka Rp100.000; jual tunai Rp200.000; serah terima dihitung Rp300.000; jual tunai Rp50.000; serah terima kedua "Lanjut tanpa hitung"; jual tunai Rp30.000; tutup dihitung Rp380.000 | Segmen 1 selisih 0; segmen 2 tanpa selisih (tidak dihitung); segmen 3 mulai dari uang seharusnya Rp350.000 dan selisih 0; selisih sesi 0 | FR-LAC-03, FR-LAC-04 |
| TS-LAC-07 | Dua perangkat membuka Laci Utama saat offline: modal Rp100.000 di A1 dan Rp120.000 di A2 | Sesi yang diterima server lebih dulu menjadi sesi laci (modal awal laci memakai angkanya); sesi lain `merged`; perbedaan modal ditandai untuk pemilik | FR-LAC-01, BR-LAC-11 |
| TS-LAC-08 | Dimas menutup Laci Utama (laci bersama) | Hitung buta: uang seharusnya dan selisih tidak tampil | FR-LAC-04, BR-SEL-02 |
| TS-LAC-09 | Serah terima oleh Darto, lalu memilih "Lanjut tanpa hitung" | Perlu persetujuan PIN anggota ber-`see_selisih` | FR-LAC-03, BR-LAC-08 |

### TS-UANG — Uang laci dan buku kas
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-UANG-01 | Pemilik ambil pribadi Rp100.000 dari laci bersama | Uang seharusnya −Rp100.000; untung tidak berubah | FR-PMK-01 |
| TS-UANG-02 | Pemilik ambil dari laci Darto dengan PIN-nya | Selisih Darto tetap 0 bila hitungan sesuai; ringkasan shift Darto menampilkannya | FR-PMK-01, BR-PMK-03 |
| TS-UANG-03 | Pegawai tambah uang tanpa PIN | Tidak bisa | FR-KSK-01, BR-KAS-K04 |
| TS-UANG-04 | Pindah Rp50.000 dari laci bersama ke laci Darto (offline) | Asal −50.000, tujuan +50.000 setelah sinkron; satu `transfer_id` | FR-KSK-01, BR-KAS-K06 |
| TS-UANG-05 | Pegawai mencatat kas keluar harian (es batu) | Tersedia dan tercatat; Pengeluaran operasional tidak tersedia | FR-KSK-01, BR-ROL-03 |

### TS-PMK — Pos pemilik
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-PMK-01 | Uang aman diambil | Sama dengan rumus Model data §14 untuk data uji | BR-PMK-05, FR-PMK-02 |
| TS-PMK-02 | Pemilik ambil Rp200.000 dari laci | Uang seharusnya laci turun; pos pemilik bertambah; tidak masuk biaya | BR-PMK-03, FR-PMK-01 |
| TS-PMK-03 | Laba bersih tinggi, kas tunai di laci kecil, kasbon besar | Aman diambil tampil bersama Kas tunai di laci dan Kasbon belum tertagih; muncul keterangan "Sebagian untung ada di kasbon atau rekening" | BR-PMK-08, FR-PMK-02 |
| TS-PMK-04 | Pemilik membuka Uang pribadi saat offline | Ditolak dengan penjelasan perlu internet; mencatat pengambilan offline tetap bisa | BR-ROL-08, FR-PMK-01 |

### TS-KAS — Kasbon
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-KAS-01 | Pegawai memberi kasbon yang melewati batas | Diminta PIN pemilik/kerabat; tanpa PIN transaksi tidak selesai | FR-BYR-06, BR-KAS-02 |
| TS-KAS-02 | Kasbon diberi Sri, dibayar sebagian Rp20.000 ke Darto | Saldo berkurang; Rp20.000 masuk uang seharusnya Laci Darto; riwayat mencatat Sri pemberi dan Darto penerima | FR-KAS-02, BR-KAS-04 |
| TS-KAS-03 | Dua perangkat offline memberi kasbon ke pelanggan sama hingga melewati batas | Keduanya diterima, ditandai melewati batas | BR-OFF-08, BR-KAS-01 |
| TS-KAS-04 | Bayar kasbon Rp50.000 tanpa memilih utang | Alokasi FIFO ke utang terlama | BR-KAS-06, FR-KAS-02 |
| TS-KAS-05 | Kirim pengingat WhatsApp | Tautan wa.me dengan nominal & nama toko terbuka | FR-KAS-04 |
| TS-KAS-06 | Kartu piutang PDF | PDF sesuai riwayat | FR-KAS-04 |
| TS-KAS-07 | Belanja Rp24.500 dan bayar kasbon lama Rp20.000 dalam satu layar bayar, uang tunai Rp50.000 | Kembalian Rp5.500; uang seharusnya laci +Rp44.500 (tidak dihitung ganda); kasbon berkurang Rp20.000 (BR-TRX-13) | FR-BYR-06, BR-TRX-13 |

### TS-DEP — Deposit wadah
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-DEP-01 | Pembeli baru beli galon dengan deposit | Deposit tercatat; stok wadah turun; saat kembali, deposit dikembalikan dari laci | BR-ISI-02, FR-ISI-01 |

### TS-PLG — Pelanggan dan privasi
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-PLG-01 | Anonimkan pelanggan Bu Siti yang masih berkasbon Rp35.000 | Nama, telepon, alamat, catatan, dan tanggal khusus terhapus; tampil "Pelanggan dihapus"; kasbon Rp35.000 dan riwayat tetap; tidak muncul di pencarian (BR-PLG-05) | BR-PLG-05, FR-KAS-05 |
| TS-PLG-02 | Anonimkan pelanggan yang telepon dan alamatnya pernah diubah | `master_changes`, `audit_log`, dan `buyer_name` terhubung tidak lagi memuat data pribadi lama | BR-PLG-05, NFR-PRV-05 |

### TS-RTR — Retur penjualan
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-RTR-01 | Retur 1 dari 5 Indomie tunai, kembali ke rak | Uang seharusnya laci aktif −Rp3.500; stok +1; transaksi berlabel "Ada retur" | FR-RTR-01 |
| TS-RTR-02 | Retur 3 dari 12 Indomie harga grosir | Nilai retur Rp9.900; harga grosir tidak dihitung ulang | BR-RTR-04 |
| TS-RTR-03 | Retur transaksi gabungan tunai + kasbon | Kasbon berkurang lebih dulu, sisanya tunai | BR-RTR-05 |
| TS-RTR-04 | Retur kondisi rusak | Stok tidak berubah bersih; kerugian = harga modal | BR-RTR-06 |
| TS-RTR-05 | Retur melebihi sisa jumlah | Tidak bisa (tombol + berhenti) dan API menolak | BR-RTR-01 |
| TS-RTR-06 | Pegawai retur tanpa PIN / lewat 7 hari | Tidak bisa; pemilik dapat melanjutkan lewat batas | BR-RTR-02/03 |
| TS-RTR-07 | Retur dikirim dua kali saat sinkron | Satu retur tersimpan | BR-OFF-04 |

### TS-VOD — Pembatalan
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-VOD-01 | Pegawai membatalkan transaksi tanpa PIN penyetuju | Tidak bisa | BR-RTR-02, FR-VOD-01 |
| TS-VOD-02 | Pembatalan disetujui Rina | Stok kembali, uang seharusnya berkurang, transaksi berlabel "Dibatalkan" dengan nama Darto dan Rina | BR-VOD-01, FR-VOD-01 |
| TS-VOD-03 | Pegawai mencoba "Pengeluaran warung" | Pilihan tidak tersedia; API menolak | BR-ROL-04, FR-KSK-01 |

### TS-STK — Stok, barang masuk, supplier
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-STK-01 | Harga modal rata-rata: stok 5 kg @15.000, masuk 10 kg @16.000 | Modal Rp15.667/kg ditampilkan (disimpan 1.566.667 per 1/100 rupiah, BR-HPP-03) | BR-HPP-03, FR-BMS-01 |
| TS-STK-02 | Ganti ke "beli terakhir" hari ini | Untung hari ini memakai Rp16.000; laporan kemarin tidak berubah | BR-HPP-02, FR-SET-01 |
| TS-STK-03 | Pegawai mencatat barang masuk | Stok langsung bertambah; harga modal tetap sampai disetujui | BR-BMS-03, FR-BMS-01 |
| TS-STK-04 | Pemilik menolak barang masuk pegawai | Stok kembali seperti semula | BR-BMS-03 |
| TS-STK-05 | Pemilik mengoreksi jumlah 10 → 8 | Stok dan harga modal disesuaikan | BR-BMS-03 |
| TS-STK-06 | Bayar supplier Rp500.000, laci Rp300.000 + pribadi Rp200.000 | Uang seharusnya −Rp300.000; utang supplier −Rp500.000 | BR-BMS-08, FR-SUP-02 |
| TS-STK-07 | Pegawai bayar supplier, laci tidak cukup | Pilihan uang pribadi tidak ada; sisa tetap utang | BR-BMS-08, FR-SUP-02 |
| TS-STK-08 | Opname sambil jualan: sistem 20, terjual 2, dihitung 18 | Selisih 0 | BR-STK-04, FR-STK-04 |
| TS-STK-09 | Opname pegawai | Stok sistem tidak tampil; berlaku setelah disetujui | BR-STK-05, FR-STK-04 |
| TS-STK-10 | Buang 2 telur rusak | Stok −2, kerugian = 2 × harga modal | BR-STK-03, FR-STK-03 |
| TS-STK-11 | Stok terakhir dijual dua perangkat offline | Stok −1, barang ditandai "Perlu dicek" | BR-STK-02, FR-STK-02 |
| TS-STK-12 | Opname bergilir hari ini | 5 barang diusulkan, tidak berulang sebelum semua barang tercakup | BR-STK-04, FR-STK-04 |
| TS-STK-13 | Selisih negatif opname rokok 3 kali berturut-turut dengan total nilai ≥ ambang | Tingkat mencurigakan "tinggi"; rincian per penjaga hanya untuk pemilik | BR-STK-08, FR-STK-06 |
| TS-STK-14 | Susu UHT dua batch, jual 3 | Batch kedaluwarsa terdekat berkurang dulu (FEFO) | BR-STK-06, FR-STK-05 |
| TS-STK-15 | Kedaluwarsa ≤ 7 hari | Muncul di "Perlu dicek" dan notifikasi | BR-STK-06, FR-STK-05 |
| TS-STK-16 | Selisih negatif kecil pada 2 dari 3 opname (nilai < ambang) | Tanda "Rendah" | BR-STK-08, FR-STK-06 |

### TS-HPP — Harga modal
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-HPP-01 | Metode beli terakhir: masuk 10 @Rp3.000 lalu 10 @Rp3.200 | Modal Rp3.200 | BR-HPP-01 |
| TS-HPP-02 | Rokok 1 slop Rp250.000 (10 bungkus × 12 batang = 120 batang) | Modal per batang Rp2.083,33 tersimpan 208333 c100; laba tidak meleset > Rp1 per 100 batang | BR-HPP-03, BR-SAT-01 |
| TS-HPP-03 | Penjualan offline pukul 09.00 tersinkron setelah pembelian baru pukul 10.00 (metode beli terakhir) | Modal penjualan memakai harga sebelum pembelian pukul 10.00 | BR-HPP-06 |
| TS-HPP-04 | Pemilik menolak harga beli pegawai setelah 5 penjualan barang itu | Laba 5 penjualan tidak berubah; stok dan modal ke depan disesuaikan | BR-HPP-07, FR-BMS-01 |

### TS-PMB — Pembelian
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-PMB-01 | Pembelian 10 dus diskon Rp10.000 + ongkir Rp5.000 | Modal per satuan memasukkan alokasi; Σ alokasi tepat | BR-HPP-05, FR-BMS-01 |

### TS-SUP — Supplier
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-SUP-01 | Pesanan 20 dus, diterima 12 | Status "sebagian"; sisa 8 tetap di pesanan | BR-BMS-04, FR-SUP-02 |
| TS-SUP-02 | Retur ke supplier potong utang | Utang turun, stok turun | BR-BMS-09, FR-SUP-03 |

### TS-FTR — Kulakan, harga massal, label, suara, isi ulang
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-FTR-01 | Gula stok 4 kg, min 5, target 20, satuan beli karung 25 kg | Muncul di daftar kulakan dengan saran 1 karung | FR-KLK-01 |
| TS-FTR-02 | "Jadikan barang masuk" | Draf barang masuk terisi barang tercentang | FR-KLK-01 |
| TS-FTR-03 | Pegawai membuka daftar kulakan | Tanpa harga modal & tanpa tombol ubah | FR-KLK-01 |
| TS-FTR-04 | Rokok naik Rp1.000 massal | Semua satuan & tier naik; perangkat lain menerima saat sinkron | FR-PRD-05 |
| TS-FTR-05 | Naik 7%, bulat Rp100, harga Rp3.500 | Rp3.800 | FR-PRD-05 |
| TS-FTR-06 | Batalkan harga massal, satu barang sudah diubah lagi | Barang itu dilewati, sisanya kembali | FR-PRD-05 |
| TS-FTR-07 | Buat barcode toko lalu scan labelnya di kasir | Barang masuk keranjang; barcode unik di toko | FR-PRD-07 |
| TS-FTR-08 | Cetak label 10 barang di 2 merek printer | Nama, harga, tier, barcode terbaca & terpindai | FR-PRD-07 |
| TS-FTR-09 | Suara aktif, total Rp24.500, kembalian Rp5.500 | Diucapkan benar; transaksi tidak tertunda | FR-KSR-07 |
| TS-FTR-10 | Uji fungsi terbilang (0, 500, 1.000, 11.000, 100.000, 1.250.750, 10.000.000) | Kalimat benar ("seribu", "seratus ribu", "satu juta dua ratus lima puluh ribu tujuh ratus lima puluh") | BR-SRA-01 |
| TS-FTR-11 | Perangkat tanpa suara Indonesia | Pesan panduan tampil; kasir tetap berjalan | BR-SRA-02 |
| TS-FTR-12 | Jual Gas 3 kg Tukar isi | Total Rp22.000; penuh 9, kosong 6 | FR-ISI-01 |
| TS-FTR-13 | Jual Gas 3 kg Beli baru | Total Rp172.000; penuh 9, kosong 5 | FR-ISI-01 |
| TS-FTR-14 | Barang masuk agen 10 penuh, serahkan 5 kosong | Penuh +10, kosong −5 | BR-ISI-04 |

### TS-TTP — Barang titipan
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-TTP-01 | Titipan kue: titip 30, sisa 8 | Terjual 22; setoran = 22 × harga setor; laba titipan benar | BR-TTP-03, FR-TTP-01 |

### TS-PPB — PPOB dan jasa tunai
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-PPB-01 | Jual layanan bernominal bebas Rp10.000 + admin Rp2.000 | Saldo Agen A −Rp10.000 (harga beli = nominal); laba Rp2.000; tidak mengurangi stok | BR-PPB-02, FR-PPB-01 |
| TS-PPB-02 | Tarik tunai Rp100.000 admin Rp5.000 | Laci −Rp100.000 +Rp5.000 | BR-PPB-05, FR-PPB-02 |

### TS-SYN — Offline dan sinkron (prioritas tertinggi)
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-SYN-01 | 300 transaksi offline lalu online | Semua terkirim ≤ 60 detik; jumlah di server = 300 | NFR-PRF-05, FR-SYN-02 |
| TS-SYN-02 | Jaringan putus setelah server menyimpan, sebelum perangkat menerima jawaban; kirim ulang | Server menjawab duplicate; tidak ada data ganda | BR-OFF-04, FR-SYN-02 |
| TS-SYN-03 | Kirim batch yang sama 10 kali berturut-turut | Data tetap satu salinan | BR-OFF-04, NFR-OFF-03 |
| TS-SYN-04 | Dua tab aplikasi terbuka bersamaan | Hanya satu proses sinkron berjalan | BR-OFF-04, NFR-OFF-03 |
| TS-SYN-05 | Perangkat mati saat sinkron di tengah batch | Setelah menyala, sisa antrean terkirim; tidak ada ganda | BR-OFF-05, FR-SYN-02 |
| TS-SYN-06 | Offline 6 hari | Peringatan tampil; masih bisa jual | BR-OFF-10, FR-LOG-05 |
| TS-SYN-07 | Offline 7 hari + 1 menit | Jualan dikunci sampai sinkron | BR-OFF-10, NFR-OFF-09 |
| TS-SYN-08 | Pembaruan aplikasi saat antrean berisi | Pembaruan ditunda sampai antrean kosong | FR-SYN-05, NFR-OFF-05 |
| TS-SYN-09 | Penjualan dengan penyetuju tidak sah (izin dicabut saat perangkat offline) | Diterima dengan tanda "Perlu ditinjau"; terlihat pemilik dari perangkat lain; tidak hilang | BR-OFF-11, FR-SYN-02 |
| TS-SYN-10 | A1 ubah harga Minyak offline jam 09.00, A2 ubah harga yang sama offline jam 09.05, A2 sinkron dulu lalu A1 | Harga akhir = nilai A1 (terakhir diterima); riwayat menyimpan keduanya; pemilik diberi tahu | BR-OFF-07, FR-SYN-03 |
| TS-SYN-11 | Foto nota diambil offline | Terunggah ke R2 saat online; kunci tersimpan | NFR-OFF-01 |
| TS-SYN-12 | A1 ubah nama barang, A2 ubah harga barang sama, keduanya offline | Kedua perubahan dipertahankan (beda kolom) | BR-OFF-07, FR-SYN-03 |
| TS-SYN-13 | Jam A3 dimundurkan 1 hari lalu jual | Transaksi tidak masuk hari kemarin; `clock_suspect` ditandai | BR-OFF-09, FR-SYN-04 |
| TS-SYN-14 | Laci Utama dipakai A1 & A2 offline, lalu serah terima di A1 | Uang seharusnya mencakup transaksi kedua perangkat setelah keduanya sinkron | BR-LAC-11, FR-LAC-02 |
| TS-SYN-15 | Pegawai memberi diskon dengan PIN penyetuju yang izinnya dicabut saat perangkat offline | Penjualan diterima dengan `review_flag = penyetuju_tidak_sah`; tampil "Perlu ditinjau" di pemilik; uang seharusnya laci tetap mencatatnya | BR-OFF-11, FR-SYN-02 |
| TS-SYN-16 | Catatan dengan `cash_received − change_given` tidak sama dengan pembayaran tunai (galat klien, dikirim lewat API langsung) | Ditolak `INVARIANT_VIOLATION`; muncul di "Perlu perhatian"; tercatat di `client_errors` | BR-TRX-19, NFR-OFF-03 |
| TS-SYN-17 | Toko terkunci pukul 10.00; perangkat terakhir berkontak 08.00 dan belum tahu; menjual 11.00 dengan jam mundur lalu sinkron | Diterima (perangkat belum berkontak sejak sebelum kunci); ditandai `jam_berubah` | BR-TOK-05, BR-OFF-11 |
| TS-SYN-18 | Dua penjualan ber-ID berbeda dengan `receipt_no` sama (penyimpanan lokal ter-reset) | Keduanya diterima; yang kedua diberi akhiran `-R` dan tanda "Perlu ditinjau" | BR-OFF-15 |
| TS-SYN-19 | Tiga perangkat `sync_push` bersamaan ke satu toko, lalu satu perangkat `sync_pull` dari kursor lama | Semua baris diterima tanpa ada yang terlewat | FR-SYN-06, NFR-CAP-07 |
| TS-SYN-20 | Database dipulihkan ke titik 24 jam lalu; `restore_epoch` dinaikkan; perangkat sinkron | Perangkat mengirim ulang kejadian 60 hari; yang hilang `accepted`, yang ada `duplicate`; peringatan memeriksa data master | BR-DAT-04, FR-SYN-07 |
| TS-SYN-21 | Pemilik menyelesaikan catatan tertunda dengan tiga cara (terima apa adanya, perbaiki dan kirim ulang, buang dengan alasan) | Efek ke uang seharusnya sesuai pilihan; semuanya tercatat di log; hanya setelah PIN server benar | BR-OFF-14, FR-SYN-02 |

### TS-OFF — Kemampuan offline
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-OFF-01 | Daftar kulakan, opname bergilir, dan pratinjau setoran titipan dibuka saat offline | Semuanya berfungsi dari data lokal | BR-OFF-01, NFR-OFF-01 |
| TS-OFF-02 | Offline: buka langsung `/riwayat` dan `/kasir`; buka `/pos-pemilik`; buka `/kasir` tanpa masuk | Path terbuka dari cache; `/pos-pemilik` menampilkan "Perlu internet"; tanpa masuk → `/masuk` | FR-KSR-09 AC4, AC5 |

### TS-SEC — Keamanan
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-SEC-01 | Perangkat toko A membaca data toko B | Ditolak RLS | NFR-SEC-02 |
| TS-SEC-02 | Perangkat dicabut mencoba sinkron | DEVICE_REVOKED; data lokal dihapus setelah antrean kosong | BR-LOG-06, FR-LOG-04 |
| TS-SEC-03 | 5 kali salah PIN | Terkunci 5 menit | BR-LOG-05, FR-LOG-02 |
| TS-SEC-04 | Mencoba INSERT langsung ke tabel `sales` | Ditolak; hanya lewat `sync_push` | NFR-SEC-02, FR-SYN-02 |
| TS-SEC-05 | Meminta URL unggah R2 untuk toko lain | Ditolak Worker | NFR-SEC-07 |
| TS-SEC-06 | Kode frontend dipindai untuk kunci rahasia | Tidak ada service role/kunci R2 | NFR-SEC-06 |
| TS-SEC-07 | Perangkat toko A membaca tabel `sales` atau `owner_entries` langsung lewat PostgREST | Ditolak untuk peran perangkat; hanya lewat RPC | NFR-SEC-14, NFR-SEC-10 |
| TS-SEC-08 | Langkah PIN server: PIN pemilik salah 5 kali di `report_owner` | `STEPUP_REQUIRED`, terkunci 5 menit di server | BR-ROL-08, NFR-SEC-13 |
| TS-SEC-09 | Mencoba 6 kode undangan salah dari satu perangkat dalam 15 menit | Percobaan ke-6 `RATE_LIMITED`; kode yang benar pun ditunda | BR-LOG-12, NFR-SEC-12 |
| TS-SEC-10 | Respons `sync_pull` di perangkat pegawai diperiksa | Tidak memuat `owner_entries`; kolom modal dan laba hanya bila ada anggota berizin di `device_members` | BR-ROL-07, NFR-SEC-10 |

### TS-DEV — Perangkat
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-DEV-01 | Undang HP baru via QR, setujui | HP terdaftar sebagai A6; kode tidak bisa dipakai lagi | FR-LOG-01 |
| TS-DEV-02 | Kode undangan dipakai setelah 15 menit | INVITE_EXPIRED | FR-LOG-01, NFR-SEC-05 |

### TS-ROL — Peran dan izin
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-ROL-01 | Pembantu Dimas mencoba melihat laba | Menu & data laba tidak tersedia; API tidak mengembalikan modal | NFR-SEC-10, FR-USR-01 |
| TS-ROL-02 | Pemilik memberi Darto izin diskon | Darto bisa diskon tanpa PIN; perubahan tercatat di log | BR-ROL-02, FR-USR-01 |
| TS-ROL-03 | Pemilik memberi kerabat izin "Pos pemilik" | Ditolak (izin khusus pemilik) | BR-ROL-02, FR-USR-01 |
| TS-ROL-04 | Pemilik memberi Dimas (di bawah umur) izin `cash_service` | Ditolak server | BR-ROL-09, FR-USR-06 |

### TS-PIN — PIN
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-PIN-01 | Pemilik menyetel PIN baru Darto; Darto mengganti PIN sendiri dengan PIN lama | PIN lama tidak berlaku di perangkat setelah sinkron; PIN baru berlaku | BR-LOG-11, FR-USR-05 |
| TS-PIN-02 | Pemilik menyetel PIN yang sama dengan anggota lain | Ditolak dengan pesan umum tanpa menyebut siapa | BR-LOG-07, BR-LOG-11 |

### TS-MOD — Mode tampilan
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-MOD-01 | Mode Sederhana | 5 tombol beranda; menu lain tidak tampil | BR-MOD-01, FR-USR-03 |
| TS-MOD-02 | Pemilik baru masuk pertama kali | Mode Sederhana; kartu untung hari ini dan uang aman diambil tampil; tetap 5 tombol | BR-ROL-05, BR-MOD-01 |

### TS-ADM — Admin dan paket
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-ADM-01 | Masa aktif habis | Status tenggang, pita peringatan | FR-ADM-02 |
| TS-ADM-02 | Tenggang 7 hari berlalu | Terkunci; pemilik bisa login lihat cara perpanjang | FR-ADM-02 |
| TS-ADM-03 | Transaksi offline sebelum kunci dikirim setelah kunci | Diterima | BR-TOK-05, FR-ADM-02 |
| TS-ADM-04 | Admin perpanjang paket manual | Toko aktif kembali | FR-ADM-02 |
| TS-ADM-05 | Webhook langganan terkirim dua kali | Masa aktif diperpanjang sekali | FR-ADM-02 |
| TS-ADM-06 | Admin mereset password pemilik | Pemilik login dengan password baru dan diminta menggantinya; tercatat di log | BR-LOG-13, FR-ADM-04 |

### TS-LAP — Laporan
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-LAP-01 | Bandingkan "Hari ini" dengan perhitungan manual data uji | Omzet, untung, laci, kasbon cocok sampai rupiah | FR-LAP-01 |
| TS-LAP-02 | Ekspor Excel laporan penjualan bulan ini | File terbuka di Excel/Google Sheets, angka sama dengan layar | FR-LAP-03 |
| TS-LAP-03 | Pegawai membuka laporan | Hanya ringkasan shift sendiri | BR-LAP-11, FR-LAP-04 |
| TS-LAP-04 | Satu perangkat belum sinkron | Laporan menampilkan keterangan perangkat belum sinkron | FR-LAP-02 |
| TS-LAP-05 | Laporan laba rugi & ekspor PDF | Angka sama dengan layar | BR-LAP-07, FR-KSK-02 |

### TS-TGT — Target
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-TGT-01 | Target omzet harian Rp2.000.000, tercapai Rp2.450.000 | Pencapaian 122%, ditampilkan di Hari ini | BR-TGT-04, FR-TGT-01 |

### TS-DCR — Barang dicari
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-DCR-01 | Catat "Kopi sachet X" 3 kali dari 2 HP, memilih saran catatan yang sama | Satu catatan, 3 permintaan; penjualan hilang dihitung. Bila dua HP offline membuat catatan terpisah, muncul dua catatan dan pemilik menggabungkannya secara manual (BR-DCR-02) | BR-DCR-02, FR-DCR-01 |

### TS-CEK — Cek harga
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-CEK-01 | Tablet dikunci mode cek harga | Hanya harga; keluar butuh PIN | BR-CEK-05, FR-CEK-02 |

### TS-TUT — Tutorial
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-TUT-01 | Selesaikan tutorial dengan data latihan | Tidak ada data latihan di server; antrean kirim kosong | BR-TUT-02, FR-TUT-01 |

### TS-NTF — Notifikasi
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-NTF-01 | Transaksi > Rp500.000 | Notifikasi push ke HP pemilik ≤ 5 menit setelah sinkron | BR-NTF-01, FR-NTF-01 |
| TS-NTF-02 | Selisih laci ≥ ambang terjadi | Push hanya ke perangkat yang didaftarkan anggota penerima; teks notifikasi tidak memuat nominal; rincian terbuka setelah anggota berizin masuk (NFR-SEC-10) | NFR-SEC-10, BR-NTF-01 |

### TS-STR — Struk dan cetak
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-STR-01 | Struk via WhatsApp | Tautan wa.me berisi rincian struk | BR-STR-04, FR-STR-02 |
| TS-STR-02 | Printer Bluetooth klasik | Jalur cetak browser berfungsi | BR-STR-01, FR-STR-01 |

### TS-IMP — Impor produk
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-IMP-01 | Impor 1.000 produk Excel dengan 12 baris salah | 988 masuk; 12 ditampilkan dengan alasan | BR-PRD-05, FR-PRD-02 |

### TS-BAK — Cadangan
| ID | Skenario | Hasil diharapkan | Rujukan |
|---|---|---|---|
| TS-BAK-01 | Unduh cadangan data | Berkas berisi semua tabel toko; terbuka di Excel | BR-DAT-01, FR-DAT-01 |

## 5. Kriteria Lulus Rilis
- 100% skenario TS-SYN, TS-SEC, TS-LAC, TS-KSR, TS-RTR, TS-ROL, TS-HPP, TS-KMB, TS-KAS, TS-PMK, TS-UANG, TS-VOD, TS-STK, TS-PMB, TS-TRX, TS-TAX, TS-PIN, TS-OFF lulus.
- Setiap AC di Spesifikasi fungsional memiliki uji otomatis yang lulus, kecuali AC yang dicakup bagian 6 (perangkat nyata) dan bagian 7 (UAT).
- ≥ 95% skenario lain lulus; sisanya tanpa dampak ke uang/stok dan tercatat sebagai isu diketahui.
- Cakupan uji unit modul uang, stok, dan sinkron ≥ 90%.
- Tidak ada temuan axe-core tingkat serius pada layar kasir, bayar, login, tutup laci.
- UAT lansia memenuhi target PRD bagian 5.

## 6. Matriks Perangkat
| Perangkat | Browser | Uji |
|---|---|---|
| **HP Android kelas bawah (RAM 3 GB, Android 10)** | Chrome terbaru | Lengkap + kinerja + printer + kamera |
| HP Android kelas menengah 6,5 inci | Chrome terbaru | Lengkap + laci bersama multi-perangkat |
| Tablet Android 8–11 inci | Chrome terbaru | Tata letak tablet + mode cek harga |
| iPhone | Safari terbaru (PWA layar utama) | Jual, laporan, notifikasi; tanpa cetak Bluetooth |
| Laptop | Chrome/Edge | Admin, laporan, impor/ekspor |
| Printer thermal BLE 58 mm & 80 mm (≥ 2 merek) | — | Cetak struk, label, kulakan |
| Printer Bluetooth klasik 58 mm | — | Jalur cetak browser |
| Scanner barcode USB & Bluetooth (mode keyboard) | — | Scan beruntun cepat |

## 7. UAT dengan Pengguna Lansia
- Peserta: minimal 6 pemilik/kerabat warung usia ≥ 60 tahun dan 2 pegawai.
- Pendampingan pertama 10 menit, lalu tugas tanpa bantuan:
  1. Login dengan foto + PIN.
  2. Jual 3 barang (1 scan, 1 ketik, 1 grid) dan terima uang tunai dengan kembalian receh.
  3. Catat kasbon dan terima pembayaran kasbon sebagian.
  4. Tutup laci dengan menghitung uang.
  5. (Pemilik) Baca untung hari ini dan selisih pegawai.
  6. Cek harga satu barang dan catat satu barang dicari.
  7. Serah terima laci bersama ke anggota lain.
- Ukuran: berhasil tanpa bantuan, waktu tugas, jumlah salah ketuk, komentar spontan.
- Lulus: ≥ 80% peserta menyelesaikan tugas 1–4 tanpa bantuan; transaksi 3 barang ≤ 45 detik.

## 8. Pelacakan Cacat
- Tingkat: Kritis (uang/stok/data salah atau hilang), Tinggi (fitur inti tidak berjalan), Sedang, Rendah.
- Cacat Kritis menghentikan rilis dan wajib memiliki uji regresi otomatis setelah diperbaiki.
