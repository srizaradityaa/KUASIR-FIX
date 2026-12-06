# Roadmap Implementasi
**Kasir Warung** · Status: Final · Desember 2026

Seluruh modul M01–M19 (PRD) dirilis bersamaan sebagai rilis pertama. Pengerjaan dibagi per fase agar fondasi (kasir, laci, offline) teruji sebelum fitur lain dibangun di atasnya, dan tiap fase dibagi lagi menjadi milestone kecil di Milestone.md untuk keperluan review. Fitur di Aturan bisnis bagian 35 tidak dikerjakan di sini. Setiap fase selesai bila acceptance criteria dan skenario uji terkait lulus.

---

## Fase 0 — Fondasi
- Repositori GitHub, CI (lint, uji, build), Supabase staging & produksi, Cloudflare Pages dengan preview per branch.
- Token Kontras tegas (terang & gelap, 3 ukuran huruf), font Archivo (dihosting sendiri, masuk precache), komponen dasar.
- Modul bersama `money.ts`/`qty.ts` (bilangan bulat, modal 1/100 rupiah) + uji properti.
- Skema Dexie, kerangka antrean kirim, jam terkoreksi.
- Worker cron ping 2 hari.
**Selesai bila:** PWA kosong dapat dipasang di HP Android, terbuka offline, ter-deploy otomatis dari `main`.

## Fase 1 — Toko, Perangkat, Anggota, Izin (M01–M03)
- Migrasi tokos, toko_settings, members (izin jsonb), devices, device_invites, drawers, audit_log; RLS dasar.
- Edge Functions admin-create-toko, device-invite-*, device-register-owner, device-revoke.
- Login foto + PIN offline, ganti penjaga, kunci salah PIN, auto-keluar.
- Kelola anggota: 4 preset peran, izin per anggota, mode Sederhana/Lengkap, log aktivitas.
- Reset password pemilik (`admin-reset-owner-password`), langkah PIN server, ganti dan setel ulang PIN, `device_members`, pembatasan kode undangan, peran perangkat tanpa akses tabel langsung.
**Uji:** FR-ADM-01, 04, FR-LOG-01..05, FR-USR-01..06; TS-ADM-06, TS-SEC-01..03, 08..09, TS-DEV-01..02, TS-ROL-02..04, TS-PIN-01..02.

## Fase 2 — Produk dan Kasir (M04 sebagian, M05)
- Produk, kategori/sub, kode singkat, multi-satuan, timbang, multi-barcode, barcode toko, arsip, duplikasi.
- Harga: eceran, grosir bertingkat, tipe pelanggan, harga khusus, promo berjangka.
- Kasir HP-first: pencarian fuzzy, scan kamera/scanner, grid favorit 6/8, keranjang, diskon, ubah harga, item bebas, catatan & nama pembeli, tahan/lanjutkan, pintasan keyboard, mode satu tangan, suara kasir.
**Uji:** FR-PRD-01, 03..04, 08, FR-KSR-01..03, 06..08; TS-SAT-01, TS-KSR-01, 05..07, 11, TS-HRG-01..03, TS-TRX-03, TS-FTR-09..11.

## Fase 3 — Offline dan Sinkron (M18)
- `sync_push` idempoten untuk kejadian, perubahan master per kolom + `master_changes`, `sync_pull` dengan penyaringan izin.
- Web Locks, percobaan ulang bertahap, status sinkron, batas 7 hari, persistent storage, penundaan pembaruan.
- Penggabungan sesi laci offline, `clock_suspect`.
- `toko_counters` (kursor tanpa celah), `review_flag`, catatan tertunda beserta penyelesaiannya, kode perangkat tidak dipakai ulang, `restore_epoch` dan kirim ulang. Validator `sync_push` diperluas bertahap: fase 4–7 menambah validator entitasnya dan wajib menjalankan ulang seluruh TS-SYN sebelum selesai.
**Uji:** FR-SYN-01..07; TS-SYN-01..10, 12..13, 15..21, TS-SEC-04, 07, 10. **Gerbang mutu:** fase berikutnya tidak dimulai sebelum TS-SYN-02/03/05/10/13/19 lulus; NFR-PRF-05 dan NFR-PRF-11 diukur di fase ini.

## Fase 4 — Laci dan Sesi (M07)
- Banyak laci bersama, satu laci banyak HP, laci pribadi + tutup buta, serah terima segmen, saldo laci perkiraan, pecahan & peringatan receh, selisih per laci/segmen, rekap per orang.
- Infrastruktur notifikasi lebih awal: `push_subscriptions`, `notify-dispatch`, preferensi per jenis, dan jenis notifikasi yang dibutuhkan fase 4–5 (selisih laci, catatan tertunda, rekonsiliasi QRIS).
**Uji:** FR-LAC-01..06; TS-LAC-01..09, TS-SYN-14, TS-NTF-02.

## Fase 5 — Pembayaran, Buku Pelanggan, Struk (M06, M08, M16)
- Tunai dengan tombol nominal, kembalian receh 4 pilihan, potongan kecil, QRIS statis + rekonsiliasi, transfer/e-wallet, kasbon, saldo pelanggan, campuran.
- Pelanggan (tipe, preferensi receh, tanggal khusus), kasbon FIFO, jatuh tempo, pemutihan, umur piutang, deposit wadah, kartu piutang PDF, tagih via WhatsApp.
- Pesanan DP (metode bayar `dp`, status pesanan diturunkan), ulangi pesanan; bayar kasbon lama dalam satu layar bayar; pajak termasuk harga.
- Anonimisasi pelanggan (BR-PLG-05).
- Cetak thermal BLE 58/80 mm + jalur cetak browser, template struk, struk WhatsApp, nota tagihan.
- Worker `media-sign` untuk R2.
**Uji:** FR-BYR-01..06, FR-PLG-01, FR-KAS-01..06, FR-KSR-04..05, FR-STR-01..02, FR-WA-01; TS-KSR-02..04, 08..10, TS-KMB-01..03, TS-DEP-01, TS-PLG-01..02, TS-KAS-01..07, TS-TRX-01..02, 04, TS-QRS-01, TS-SEC-05, TS-STR-01..02, TS-TAX-01.

### Tonggak P1 — Pilot internal tertutup (akhir Fase 5, bukan rilis pertama)
Setelah Fase 5 lulus, sudah ada jalur jual, bayar, laci, kasbon, dan struk yang lengkap dan tersinkron. Satu toko keluarga pemilik produk memakainya berdampingan dengan pencatatan lama minimal 2 minggu untuk menguji lansia, printer, dan sinkron nyata sebelum Fase 6–10 diteruskan. Hasilnya dapat mengubah urutan Fase 6–9 tetapi tidak mengubah lingkup rilis pertama. Syarat sebelum P1: proyek Supabase berbayar, cadangan harian ke R2, dan kesepakatan tertulis dengan toko pilot; butir "wajib sebelum toko sungguhan" di Fase 10 berlaku sejak P1.

## Fase 6 — Kulakan, Supplier, Stok (M09, M10)
- Supplier + sales + hari kunjungan; barang masuk dengan diskon/ongkir, parsial, foto nota; persetujuan harga pegawai; modal beli terakhir/rata-rata.
- Pesanan ke supplier via WhatsApp, utang supplier + pembayaran gabungan, retur & klaim, sales kanvas, daftar kulakan.
- Mutasi stok, stok minus opsional, penyesuaian beralasan, opname per kategori & bergilir, kedaluwarsa per batch FEFO, selisih stok mencurigakan, isi ulang & wadah.
**Uji:** FR-SUP-01..03, FR-BMS-01..02, FR-KLK-01, FR-STK-01..06, FR-ISI-01; TS-STK-01..16, TS-SYN-11, TS-HPP-01..04, TS-PMB-01, TS-SUP-01..02, TS-FTR-01..03, 12..14.

## Fase 7 — Titipan, PPOB, Buku Kas, Pos Pemilik, Retur (M11–M13)
- Penitip, barang titipan, setoran, retur sisa.
- PPOB pencatatan + saldo penyedia, tarik/transfer tunai (layar jasa tersendiri `cash_services`), jasa tanpa stok.
- Buku kas berkategori, pindah laci, laba rugi sederhana.
- Pos pemilik, uang aman diambil dengan pembanding kas tunai di laci dan kasbon belum tertagih, peringatan, grafik modal (online, langkah PIN server).
- Retur sebagian, pembatalan, catatan pembalik.
**Uji:** FR-TTP-01, FR-PPB-01..02, FR-JSA-01, FR-KSK-01..02, FR-VOD-01, FR-RTR-01, FR-PMK-01..02; TS-TTP-01, TS-PPB-01..02, TS-UANG-01..05, TS-LAP-05, TS-VOD-01..03, TS-RTR-01..07, TS-PMK-01..04.

## Fase 8 — Laporan, Target, Barang Dicari, Cek Harga, Notifikasi (M14, M15, M17)
- Hari ini, semua laporan detail, ekspor Excel/PDF, keterangan perangkat belum sinkron.
- Target harian/bulanan dengan saran.
- Barang dicari & penjualan hilang; mode cek harga & layar pelanggan.
- Jenis notifikasi sisanya dan ringkasan harian (infrastruktur sudah ada sejak Fase 4).
**Uji:** FR-LAP-01..04, FR-TGT-01, FR-DCR-01..02, FR-CEK-01..02, FR-NTF-01; TS-LAP-01..04, TS-ROL-01, TS-TGT-01, TS-DCR-01, TS-CEK-01, TS-NTF-01.

## Fase 9 — Produk Lanjutan, Pengaturan, Tutorial, Data (M04 sisa, M19)
- Impor/ekspor produk Excel/CSV, harga massal (pratinjau, pembulatan, batal 24 jam), riwayat & peringatan harga, rekomendasi dari margin, label rak.
- Profil toko, hari buku, pajak opsional, tema, printer.
- Tutorial interaktif + data latihan lokal, bantuan "?" per layar.
- Unduh cadangan, ekspor seluruh data, permintaan hapus akun.
**Uji:** FR-PRD-02, 05..07, FR-SET-01, FR-TUT-01, FR-DAT-01; TS-IMP-01, TS-FTR-04..08, TS-MOD-01..02, TS-TUT-01, TS-BAK-01.

## Fase 10 — Admin, Paket, Pengerasan, Rilis
- Konsol admin, paket Gratis/Manual/Langganan, tenggang → kunci, webhook langganan, akses dukungan (FR-ADM-02, FR-ADM-03).
- Uji kinerja (5.000 barang, 7 hari offline) di HP kelas bawah; audit aksesibilitas; uji printer BLE & klasik, scanner, iPhone.
- **Wajib sebelum toko sungguhan (berlaku sejak pilot P1):** proyek Supabase berbayar, cadangan harian ke R2, kebijakan privasi dan masa simpan data (NFR-PRV-07), pemantauan galat; ukur NFR-PRF di HP kelas bawah dan kaji ulang kapasitas (NFR-CAP-07).
- UAT lansia (Rencana pengujian bagian 7) dan perbaikan temuan.
**Uji:** FR-ADM-02..03; TS-ADM-01..05, TS-OFF-01, TS-SEC-06.
**Selesai bila:** kriteria lulus rilis (Rencana pengujian bagian 5) terpenuhi.

## Urutan Ketergantungan

```mermaid
flowchart LR
  F0[F0 Fondasi] --> F1[F1 Perangkat & izin]
  F1 --> F2[F2 Produk & kasir]
  F2 --> F3[F3 Offline & sinkron]
  F3 --> F4[F4 Laci]
  F4 --> F5[F5 Bayar, pelanggan, struk]
  F5 --> P1[P1 Pilot internal tertutup]
  F4 --> F6[F6 Kulakan & stok]
  F5 --> F7[F7 Titipan, PPOB, kas, pemilik, retur]
  F6 --> F7
  F7 --> F8[F8 Laporan, target, notifikasi]
  F6 --> F9[F9 Produk lanjutan, tutorial, data]
  F8 --> F10[F10 Admin & rilis]
  F9 --> F10
```

## Uji Coba Lapangan Setelah Rilis
1. 3–5 warung pertama didampingi langsung; uji printer di lokasi sebelum pemasangan.
2. Pantau status sinkron per perangkat dan cacat Kritis setiap hari selama 2 minggu pertama.
3. Wawancara pemilik hari ke-7 dan ke-30; bandingkan dengan indikator PRD.
