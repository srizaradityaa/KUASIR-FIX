# Dokumentasi Kasir Warung

Kumpulan dokumen ini adalah sumber kebenaran untuk membangun aplikasi web Kasir Warung (PWA offline-first untuk warung sembako/kelontong). Status: Final · Desember 2026.

## Isi

| Dokumen | Fungsi |
|---|---|
| PRD.md | Latar belakang, persona, tujuan, indikator keberhasilan, lingkup |
| Aturan_bisnis_dan_glosarium.md | Aturan bisnis (BR) dan istilah |
| Model_data.md | Struktur data, rumus hitung, invarian akuntansi |
| Spesifikasi_API.md | Kontrak server dan klien |
| Spesifikasi_fungsional___acceptance_criteria.md | Kebutuhan fungsional (FR) dan acceptance criteria (AC) |
| UI-UX_dan_wireframe.md | Tata letak, token desain, teks layar |
| Tech_stack_dan_arsitektur.md | Teknologi, keamanan, sinkron, matriks kemampuan offline |
| Dokumen_non-fungsional.md | Target mutu (NFR) |
| Roadmap_implementasi.md | Fase pengerjaan |
| Milestone.md | Pembagian fase menjadi milestone kecil untuk review |
| Rencana_pengujian.md | Skenario uji (TS), kriteria rilis, UAT |

## Urutan prioritas bila dua dokumen bertentangan

1. **Aturan_bisnis_dan_glosarium.md** (BR-xxx): perilaku bisnis dan istilah. Menang atas dokumen lain untuk soal "apa yang benar".
2. **Model_data.md**: bentuk data, rumus hitung, invarian, dan aturan penyimpanan. Menang atas API dan UI untuk soal angka.
3. **Spesifikasi_API.md**: kontrak server dan klien.
4. **Spesifikasi_fungsional___acceptance_criteria.md** (FR-xxx dan AC): kriteria penerimaan per fitur.
5. **UI-UX_dan_wireframe.md**: tata letak, token desain, teks layar.
6. **Tech_stack_dan_arsitektur.md** dan **Dokumen_non-fungsional.md** (NFR-xxx): teknologi dan target mutu. Untuk keamanan dan kerahasiaan, Tech_stack bagian 3 menang atas NFR; untuk target angka mutu, NFR menang atas Tech_stack. Konflik lain di level ini dicatat sebagai isu terbuka, bukan dipilih diam-diam.
7. **Roadmap_implementasi.md**, **Milestone.md**, dan **Rencana_pengujian.md** (TS-xxx). Roadmap menentukan urutan fase; Milestone memerinci fase tanpa menambah atau mengubah cakupan; Rencana pengujian menentukan skenario uji. Ketiganya tidak boleh mengubah perilaku; bila uji dan aturan bisnis berbeda, perbaiki ujinya.
8. **PRD.md**: latar belakang dan tujuan produk. Rincian di dokumen nomor 1 sampai 7 lebih rinci dan didahulukan.

Dua hal yang selalu berlaku: kerahasiaan dan keamanan di Tech_stack bagian 3 (termasuk bagian 3.5 tentang identitas anggota di perangkat), dan gaya visual **Kontras tegas**.

## Konvensi kode

| Awalan | Arti | Dokumen |
|---|---|---|
| BR-xxx | Aturan bisnis | Aturan_bisnis |
| FR-xxx | Kebutuhan fungsional (AC1, AC2, ...) | Spesifikasi_fungsional |
| NFR-xxx | Kebutuhan non-fungsional | Dokumen_non-fungsional |
| TS-xxx | Skenario uji | Rencana_pengujian |
| M01..M19 | Modul | PRD, Spesifikasi_fungsional, Roadmap |
| MS-x.y | Milestone kecil | Milestone |
| KP-xx | Keputusan produk | README |
| O-xx | Isu terbuka | README |

Setiap FR merujuk BR atau NFR (baris rujukan di bawah judul FR). Setiap TS merujuk FR, BR, atau NFR pada kolom **Rujukan**. Setiap FR dan setiap TS dipetakan ke tepat satu milestone. Kunci izin (mis. `sell`, `cash_service`, `see_cost_profit`) didefinisikan pada tabel peran di Aturan_bisnis (BR-ROL-06) dan dipakai apa adanya di API dan kode.

## Mockup visual

Mockup visual awal ("Kontras tegas") tidak ada di repositori. Wireframe dan token di UI-UX_dan_wireframe.md yang berlaku.

## Keputusan produk

Seluruh keputusan berikut disetujui pemilik produk dan mengikat. Mengubahnya berarti mengubah dokumen yang tercantum pada kolom kanan.

| No | Keputusan | Dokumen terkait |
|---|---|---|
| KP-01 | **DP dan pesanan**: DP dicatat sebagai pembayaran metode `dp`; omzet dan stok dicatat saat pesanan selesai; status pesanan diturunkan | BR-TRX-08, FR-KSR-04 |
| KP-02 | **Kasbon dibayar di layar yang sama dengan belanja** tidak dihitung dua kali pada uang seharusnya laci | BR-TRX-13, BR-TRX-19, Model_data 14 |
| KP-03 | **Pajak** dianggap sudah termasuk harga: pajak = total × tarif ÷ (100% + tarif) | BR-TOK-08 |
| KP-04 | **Tarik dan transfer tunai** dicatat dari layar jasa tersendiri (`cash_services`) dan masuk "pendapatan lain", bukan omzet | BR-PPB-05/06, UI-UX 4.24 |
| KP-05 | **Anonimisasi pelanggan** untuk permintaan hapus data pribadi; riwayat keuangan tetap; salinan data pribadi di riwayat perubahan, log, dan catatan terhubung ikut dibersihkan | BR-PLG-05, NFR-PRV-05 |
| KP-06 | **Identitas anggota** diterima server dari klien perangkat yang sudah ter-autentikasi; risiko diterima dan dibatasi oleh KP-15 | Tech_stack 3.5 |
| KP-07 | **Persentase target** dibulatkan ke bawah | BR-TGT-04 |
| KP-08 | **Pesanan DP**: penyelesaian membawa ulang seluruh baris dengan harga yang dikunci saat pesanan dibuat; bila penyelesaian di-void, pesanan kembali `terbuka`, DP tetap tercatat, stok kembali | API entitas, BR-TRX-08 |
| KP-09 | **Catatan master** membawa `id` UUID v7 sebagai kunci idempotensi | API, Model_data |
| KP-10 | **customer_ledger dan ppob_ledger** dikirim klien sebagai entitas sendiri; server memvalidasi kecocokannya dengan `sale` | API |
| KP-11 | **Kunci izin API**: label `owner` diganti kunci BR-ROL-06; `restock_to_order` hanya butuh `purchase` | API, BR-ROL-06 |
| KP-12 | **Grid kasir**: HP 6 kotak (2×3); tablet 6 atau 8. Tombol uang cepat tetap 2rb–100rb; "25rb/30rb" adalah saran dinamis | BR-TRX-01/03, FR-KSR-01, UI-UX 4.17, 6 |
| KP-13 | **Pajak** hanya informasi, tidak dikurangkan dari omzet/laba | BR-TOK-08, BR-KAS-K08 |
| KP-14 | **Kunci izin untuk rekonsiliasi QRIS, kelola pelanggan/supplier, dan "lewati hitung"** memakai kunci terdekat (`see_reports_export`, `sell`, `purchase`, `see_selisih`); kunci khusus hanya `cash_service` (KP-25) | BR-ROL-06, O-04 |
| KP-15 | **Batas baca data dan langkah PIN server.** Peran perangkat tidak punya SELECT langsung ke tabel; `owner_entries` tidak dikirim ke perangkat; aksi sensitif pemilik memeriksa PIN di server (online); `device_members` menentukan izin data per perangkat | BR-ROL-07/08, Model_data 3.5/4.2a/12.3, API 1/5/6, Tech_stack 3.3–3.5, NFR-SEC-10/13/14 |
| KP-16 | **Pemulihan akses.** Ganti dan setel ulang PIN; reset password pemilik oleh admin (tanpa SMS/OTP); pembatasan percobaan kode undangan; kode perangkat tidak pernah dipakai ulang | BR-LOG-11..14, FR-USR-05, FR-ADM-04, API 3/4.2, NFR-SEC-12 |
| KP-17 | **Diterima dengan tanda, bukan ditolak.** Fakta uang yang sudah terjadi diterima dengan `review_flag`; penolakan hanya untuk kasus tertentu; pemilik menyelesaikan catatan tertunda (terima, perbaiki, buang); nomor struk bentrok diberi `-R` | BR-OFF-11/14/15, BR-TOK-05, API 5, Model_data 1/13, FR-SYN-02, NFR-OFF-10 |
| KP-18 | **Invarian uang dan waktu modal.** Persamaan rekonsiliasi tunai divalidasi server; modal beli terakhir menurut waktu kejadian, rata-rata menurut urutan server; tanpa penghitungan ulang laba | BR-TRX-19, BR-HPP-06/07, Model_data 14/14.1 |
| KP-19 | **Uang aman diambil.** "Pengambilan" = pribadi + gaji pemilik; selalu disertai Kas tunai di laci dan Kasbon belum tertagih; kategori operasional "gaji" bernama "gaji pegawai" | BR-PMK-05/06/08, FR-PMK-02, UI-UX 4.22 |
| KP-20 | **Matriks kemampuan offline** sebagai daftar resmi; daftar kulakan, opname bergilir, pratinjau titipan dihitung lokal | Tech_stack 12, API 6/7, NFR-OFF-01, BR-OFF-01 |
| KP-21 | **Kursor sinkron tanpa celah** lewat penghitung `toko_counters` yang dikunci | Model_data 1/3.5, Tech_stack 4.3, FR-SYN-06, NFR-CAP-07 |
| KP-22 | **Mode Sederhana bawaan untuk semua**, termasuk Pemilik; beranda memuat kartu ringkasan (untung hari ini, uang aman diambil) tanpa menambah tombol | BR-ROL-05, BR-MOD-01, FR-USR-03, UI-UX 4.16, PRD 6 |
| KP-23 | **Privasi.** Foto anggota di bawah 18 tahun memerlukan persetujuan wali; masa simpan data keuangan 10 tahun (dikonfirmasi penasihat hukum sebelum toko sungguhan) | BR-ROL-09, BR-DAT-03, Model_data 4.1, NFR-PRV-06/07, FR-USR-06 |
| KP-24 | **Pemulihan server.** `restore_epoch` memicu kirim ulang kejadian 60 hari dari perangkat; toko sungguhan hanya di Supabase berbayar | BR-DAT-04, Tech_stack 4.6/11, FR-SYN-07, NFR-REL-05/07 |
| KP-25 | **Kunci izin `cash_service`** untuk tarik/transfer tunai (tidak untuk anggota di bawah umur); hitung buta berlaku di laci bersama dan serah terima | BR-ROL-06, BR-PPB-08, BR-SEL-02, BR-LAC-08, FR-LAC-03/04, FR-PPB-02 |
| KP-26 | **Definisi tanda stok mencurigakan:** dua tanda (T1, T2) menghasilkan tingkat rendah, sedang, tinggi | BR-STK-08, FR-STK-06, TS-STK-13/16 |
| KP-27 | **Pengerjaan:** pilot internal tertutup P1 di akhir Fase 5; infrastruktur notifikasi dibangun di Fase 4; validator sinkron diperluas bertahap tiap fase | Roadmap, Milestone, PRD 8 |

## Isu terbuka

| No | Isu | Status |
|---|---|---|
| O-01 | Mockup visual awal tidak ada di repositori | Terbuka |
| O-02 | Angka kinerja (NFR-PRF) belum diukur pada perangkat nyata, termasuk waktu bangun indeks pencarian 5.000 barang | Ukur di MS-5.12 dan MS-10.3 |
| O-03 | Tarif langganan, ketentuan pembayaran, dan teks kebijakan privasi belum ditentukan | Terbuka |
| O-04 | Belum ada kunci izin khusus untuk rekonsiliasi QRIS, kelola pelanggan/supplier, dan "lewati hitung"; "lewati hitung" memakai `see_selisih` | Tambah kunci bila perlu pemisahan lebih halus |
| O-05 | PIN 4 digit dengan hash di semua perangkat toko dapat ditebak pengguna teknis | Diterima; dimitigasi KP-15 |
| O-06 | Saldo rekening toko tidak dicatat, sehingga "uang aman diambil" tidak dipotong otomatis oleh kas | Diterima (KP-19) |
| O-07 | Perilaku Web Bluetooth (pairing berulang, ukuran paket BLE) dan Web Push pada perangkat target belum diverifikasi | Uji di MS-5.9 dan MS-5.12 |
| O-08 | Kebijakan data anak (UU PDP) dan masa simpan perlu ditinjau penasihat hukum | Sebelum MS-5.12 |
| O-09 | SMS/OTP tidak dipakai; bila password pemilik hilang, pemulihan bergantung pada admin dan verifikasi manual | Diterima |

## Aturan perubahan dokumen

1. Setiap perubahan perilaku dicatat dulu sebagai KP bernomor di README (keputusan, dokumen terkait), lalu dokumen yang terkait diubah bersamaan.
2. Jangan mengubah dokumen berprioritas rendah untuk mengakali dokumen berprioritas tinggi; perbaiki yang rendah.
3. ID (BR, FR, NFR, TS, MS, KP) tidak pernah dipakai ulang; yang dihapus ditandai "dicabut".
4. Perubahan pada rumus uang menyertakan contoh angka di Model_data dan skenario di Rencana_pengujian.
5. Setiap FR dan TS baru harus langsung dipetakan ke satu milestone di Milestone.md.
