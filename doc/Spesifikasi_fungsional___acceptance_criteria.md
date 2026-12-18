# Spesifikasi Fungsional & Acceptance Criteria
**Kasir Warung** · Status: Final · Desember 2026

Format: setiap kebutuhan (FR-xxx) merujuk aturan bisnis (BR-xxx) dan memiliki acceptance criteria (AC) bergaya *Diberikan / Ketika / Maka*. Data contoh: toko "Warung Bu Sri"; anggota Sri (Pemilik), Harjo & Rina (Kerabat), Darto (Pegawai), Dimas (Pembantu); perangkat HP-Sri (A1), HP-Harjo (A2), HP-Darto (A3).

---

## M01 — Admin dan Paket Toko

### FR-ADM-01 Membuat toko
(BR-TOK-01, BR-ROL-01)
- **AC1** Admin mengisi nama toko, zona waktu, nama & login pemilik, password awal, PIN, dan paket; maka toko, pengaturan bawaan, satu laci bersama "Laci Utama", dan anggota Pemilik terbentuk.
- **AC2** Login yang sudah dipakai menampilkan "Login sudah terdaftar" dan tidak membuat data.

### FR-ADM-02 Paket, tenggang, dan kunci
(BR-TOK-02 s.d. 06)
- **AC1** Admin memilih Gratis, Langganan, atau Manual; Manual mencatat tanggal aktif dan pembayaran di riwayat.
- **AC2** Masa aktif habis → status "tenggang" dan pita "Masa aktif habis. Toko terkunci dalam X hari." di semua layar.
- **AC3** 7 hari berlalu → "terkunci": jualan tidak tersedia; pemilik tetap bisa login melihat cara perpanjangan.
- **AC4** Transaksi offline yang dibuat sebelum waktu kunci tetap diterima.
- **AC5** Diperpanjang → status aktif paling lambat pada sinkron berikutnya.

### FR-ADM-03 Pemantauan dan dukungan
(BR-ROL-01, BR-DAT-03)
- **AC1** Admin melihat daftar toko: status, paket, tanggal habis, jumlah perangkat, sinkron terakhir.
- **AC2** Admin hanya membuka data transaksi bila "Izinkan akses dukungan" aktif.
- **AC3** Admin memproses permintaan hapus akun dan mencatat tanggal penghapusan (BR-DAT-03).

### FR-ADM-04 Reset password pemilik
(BR-LOG-13)
- **AC1** Admin memilih toko dan mengisi password baru; pemilik login dengan password itu dan diminta menggantinya.
- **AC2** Tindakan tercatat di log admin (nama admin, waktu); pemilik yang aplikasinya terpasang menerima notifikasi.

## M02 — Perangkat dan Login

### FR-LOG-01 Undangan perangkat
(BR-LOG-01)
- **AC1** Pemilik menekan "Tambah perangkat" dan melihat QR, kode 6 digit (berlaku 15 menit), dan tombol "Kirim lewat WhatsApp".
- **AC2** Perangkat baru membuka tautan/memindai QR/mengetik kode, memberi nama perangkat, lalu menunggu.
- **AC3** Pemilik melihat permintaan "HP-Harjo ingin bergabung" dan menekan "Setujui"; perangkat mendapat kode (A2) dan mengunduh data toko.
- **AC4** Kode kedaluwarsa menampilkan "Kode sudah tidak berlaku, minta kode baru".
- **AC5** Percobaan kode salah dibatasi (5 per perangkat, 20 per toko dalam 15 menit); layar persetujuan memuat nama, jenis, dan waktu permintaan serta peringatan "Setujui hanya bila HP ini ada di depan Anda" (BR-LOG-12).

### FR-LOG-02 Login foto + PIN
(BR-LOG-02, 03, 05, 07)
- **AC1** Layar login menampilkan foto/nama besar anggota aktif; PIN benar → masuk ke kasir (atau buka laci bila belum ada sesi).
- **AC2** Login berhasil saat offline.
- **AC3** Papan angka PIN minimal 72 px tanpa keyboard sistem.
- **AC4** Salah 5 kali → terkunci 5 menit dengan hitung mundur.
- **AC5** PIN 0000/1111/1234 atau PIN yang sudah dipakai anggota lain ditolak saat dibuat.

### FR-LOG-03 Ganti orang
(BR-LOG-02, 08)
- **AC1** Tombol foto di bilah atas membuka "Ganti orang"; transaksi berikutnya tercatat atas nama orang baru di laci yang sama.
- **AC2** Kembali ke layar foto setelah 10 menit tanpa sentuhan (dapat diatur/dimatikan).
- **AC3** Perangkat yang terhubung ke laci pribadi Darto hanya bisa dipakai jualan oleh Darto; anggota lain dapat masuk untuk persetujuan.

### FR-LOG-04 Cabut dan pulihkan perangkat
(BR-LOG-06, 10)
- **AC1** "Cabut" pada daftar perangkat → perangkat keluar saat online berikutnya; data lokal dihapus setelah antrean terkirim.
- **AC2** Pemilik login dengan password di perangkat baru → setelah didaftarkan, seluruh data toko terunduh dan kasir siap dipakai.

### FR-LOG-05 Batas offline
(BR-OFF-10)
- **AC1** Mulai hari ke-5 offline tampil sisa hari; lewat 7 hari jualan dikunci dengan "Perlu tersambung internet untuk lanjut berjualan".

## M03 — Anggota, Peran, Izin, Mode

### FR-USR-01 Mengelola anggota
(BR-ROL-02, 03, BR-LAC-02)
- **AC1** Pemilik menambah anggota dengan nama, foto opsional, PIN, peran (Kerabat/Pegawai/Pembantu), dan pilihan laci (bersama tertentu atau pribadi).
- **AC2** Memilih peran mengisi izin sesuai preset; pemilik dapat mengubah tiap izin dengan sakelar. Izin khusus Pemilik tidak dapat diberikan.
- **AC3** Memilih "laci pribadi" membuat laci pribadi untuk anggota tersebut.
- **AC4** Anggota nonaktif hilang dari layar login setelah sinkron; riwayatnya tetap.

### FR-USR-02 Persetujuan PIN
(BR-ROL-04)
- **AC1** Ketika anggota tanpa izin melakukan aksi yang butuh izin, muncul pop-up "Perlu persetujuan" dengan foto anggota yang berizin; setelah PIN benar, aksi berlanjut dan penyetuju tercatat.
- **AC2** "Batal" menghentikan aksi tanpa mengubah data.

### FR-USR-03 Mode sederhana/lengkap
(BR-ROL-05, BR-MOD-01..03)
- **AC1** Semua anggota baru, termasuk Pemilik, memulai di mode sederhana; Pemilik dan Kerabat dapat pindah ke mode lengkap dengan satu ketuk (BR-ROL-05).
- **AC2** Mode sederhana menampilkan grid favorit besar, keranjang, Bayar, dan tombol "Lainnya"; menu admin tersembunyi.
- **AC3** Bila diizinkan, satu ketuk "Mode lengkap" berpindah mode; pilihan tersimpan per anggota.
- **AC4** Beranda mode sederhana menampilkan kartu ringkasan (bukan tombol): untung hari ini dan uang aman diambil bagi anggota yang boleh melihat laba, atau penjualan hari ini bagi yang lain; jumlah tombol tetap 5 (BR-MOD-01).

### FR-USR-04 Log aktivitas
(BR-DAT-02)
- **AC1** Pemilik membuka "Log aktivitas" dan dapat menyaring per anggota, jenis aksi, dan tanggal; setiap baris berisi siapa, apa, kapan, perangkat.

### FR-USR-05 Ganti dan setel ulang PIN
(BR-LOG-07, BR-LOG-11)
- **AC1** Pemilik membuka anggota → "Setel PIN baru" (online, langkah PIN server); PIN lama tidak berlaku lagi setelah perangkat menyinkron.
- **AC2** Anggota membuka "Ganti PIN saya", memasukkan PIN lama dan PIN baru (online).
- **AC3** PIN baru yang bentrok dengan anggota lain ditolak dengan pesan "PIN ini tidak dapat dipakai, pilih yang lain" tanpa menyebut siapa.
- **AC4** Pemilik yang lupa PIN login dengan password di perangkat, lalu menyetel PIN baru.

### FR-USR-06 Anggota di bawah umur
(BR-ROL-09)
- **AC1** Menandai anggota "di bawah 18 tahun" mewajibkan isian persetujuan orang tua/wali sebelum foto dapat diunggah.
- **AC2** Izin `cash_service` tidak dapat diberikan kepada anggota tersebut.

## M04 — Produk, Satuan, Harga

### FR-PRD-01 Data produk
(BR-PRD-01..04, 06, 08)
- **AC1** Anggota berizin membuat produk: nama, kode singkat, jenis, kategori/sub, merek, foto, deskripsi, tag, satuan, barcode, stok minimum/target, lokasi rak, favorit, barang receh, lacak kedaluwarsa.
- **AC2** Kode singkat dan barcode unik per toko.
- **AC3** "Duplikasi" membuat salinan dengan nama "(salinan)" tanpa barcode dan tanpa stok.
- **AC4** "Arsipkan" menyembunyikan produk dari kasir; riwayat tetap; dapat diaktifkan kembali.
- **AC5** Produk dapat dibuat dan diubah saat offline (BR-OFF-07).

### FR-PRD-02 Impor/ekspor
(BR-PRD-05)
- **AC1** Pemilik mengunduh templat Excel, mengisi, lalu mengunggah; pratinjau menampilkan baris valid dan baris gagal beserta alasannya.
- **AC2** Hanya baris valid yang disimpan; laporan baris gagal dapat diunduh.
- **AC3** "Ekspor produk" menghasilkan Excel/CSV seluruh produk aktif.

### FR-PRD-03 Satuan, konversi, timbang
(BR-SAT-01..04)
- **AC1** Rokok: dasar batang, bungkus = 12, slop = 10 bungkus; menjual 1 slop mengurangi 120 batang.
- **AC2** Stok tampil dalam satuan nyaman, contoh 245 pcs dengan dus isi 40 → "6 dus 5 pcs".
- **AC3** Beras Rp14.000/kg, kasir mengetik 750 g → total round(750 × 14.000 ÷ 1.000) = Rp10.500.
- **AC4** Kasir mengetik "Rp10.000" untuk beras → jumlah 714 g, total Rp10.000 (dihitung balik lalu total dibulatkan sekali).
- **AC5** Tombol cepat timbang mengikuti langkah produk (0,25 kg → ¼, ½, ¾, 1 kg).

### FR-PRD-04 Harga bertingkat, tipe pelanggan, khusus, promo
(BR-HRG-01..06)
- **AC1** Indomie eceran 1–9 Rp3.500, 10+ Rp3.300; jumlah 10 → Rp3.300/pcs bertanda "harga grosir".
- **AC2** Daftar harga Reseller Indomie Rp3.200; pelanggan bertipe Reseller → Rp3.200 (terendah).
- **AC3** Promo Indomie Rp3.000 berlaku 1–7 Desember → harga Rp3.000 untuk semua pembeli pada rentang itu dan kembali otomatis tanggal 8.
- **AC4** Harga khusus pelanggan Bu Siti Rp3.400 → Bu Siti membayar Rp3.400 walau promo lebih murah (harga khusus didahulukan).
- **AC5** Keranjang menampilkan label sumber harga (Grosir, Reseller, Promo, Khusus).

### FR-PRD-05 Ubah harga massal
(BR-HRG-07)
- **AC1** Pilih per kategori/supplier/pencarian/centang; mode naik/turun Rp, naik/turun %, tetapkan; pembulatan Rp50/100/500.
- **AC2** Naik 7% dari Rp3.500 dengan bulat Rp100 → Rp3.800.
- **AC3** Pratinjau lama → baru; baris di bawah modal bertanda "Di bawah modal".
- **AC4** "Batalkan perubahan" tersedia 24 jam; barang yang sudah diubah lagi dilewati.
- **AC5** Setelah simpan, tawaran "Cetak label untuk N barang ini?".

### FR-PRD-06 Riwayat, peringatan, rekomendasi harga
(BR-HRG-08..10)
- **AC1** Tab "Riwayat harga" menampilkan perubahan harga jual dan beli dengan tanggal dan pengubah.
- **AC2** Menyimpan harga jual di bawah harga modal menampilkan peringatan dan meminta konfirmasi.
- **AC3** Modal Rp2.000, target margin 15%, pembulatan Rp100 → saran Rp2.400 dengan tombol "Pakai".

### FR-PRD-07 Barcode toko dan label rak
(BR-PRD-02, BR-LBL-01)
- **AC1** "Buat barcode toko" menghasilkan EAN-13 unik; label yang dicetak dapat dipindai di kasir.
- **AC2** Label berisi nama, harga per satuan, harga grosir, barcode; dapat dicetak per barang, pilihan, kategori, atau "harga berubah sejak".

### FR-PRD-08 Barcode tak dikenal
(BR-PRD-07)
- **AC1** Anggota berizin: "Barang belum terdaftar" + "Daftarkan sekarang" dengan barcode terisi.
- **AC2** Anggota lain: "Cari manual" dan "Catat sebagai barang dicari".

## M05 — Kasir

### FR-KSR-01 Menambah barang
(BR-TRX-01)
- **AC1** Scan kamera/scanner menambah barang dengan bunyi bip.
- **AC2** Mengetik ≥ 2 huruf menampilkan hasil; "indomei" tetap menemukan "Indomie" (toleran salah ketik); kode singkat "IDM" langsung cocok.
- **AC3** Grid HP selalu 6 kotak (2 kolom × 3 baris); tablet 6 atau 8 kotak sesuai pengaturan (UI-UX 4.2 dan bagian ukuran layar), dengan tab kategori dan tombol halaman ◀ ▶; kotak tanpa foto menampilkan warna + inisial.
- **AC4** Barang stok 0 dapat dijual bila stok minus diizinkan (label "Stok habis"); bila tidak, meminta persetujuan (BR-STK-02).

### FR-KSR-02 Keranjang dan menu item
(BR-MOD-03, BR-TRX-10)
- **AC1** Baris: nama, satuan, jumlah, subtotal, − / + minimal 56 px; ketuk jumlah membuka papan angka.
- **AC2** Tombol "⋯" pada baris membuka: ganti satuan, ubah harga, diskon item, catatan, hapus. Opsi tanpa izin meminta persetujuan.
- **AC3** Tombol "⋯" keranjang: diskon total, catatan & nama pembeli, tahan, batalkan semua.
- **AC4** Diskon total Rp1.000 pada baris Rp10.000 dan Rp5.000 → dibagi Rp667 dan Rp333; jumlah baris = total.
- **AC5** Total selalu terlihat tanpa menggulir.

### FR-KSR-03 Item bebas
(BR-TRX-09)
- **AC1** "Barang lain" meminta nama dan harga; baris tersimpan tanpa mengurangi stok.

### FR-KSR-04 Tahan, lanjutkan, pesanan DP
(BR-TRX-07, 08)
- **AC1** "Tahan" menyimpan keranjang dengan nama (contoh "Bu Siti") dan mengosongkan layar; daftar "Tertahan (3)" tampil di bilah atas.
- **AC2** Mengetuk transaksi tertahan memulihkannya; boleh beberapa sekaligus; transaksi tertahan tersimpan di perangkat.
- **AC3** "Jadikan pesanan" menerima DP (contoh Rp50.000 tunai) → uang seharusnya laci +Rp50.000; stok belum berkurang.
- **AC4** Menyelesaikan pesanan menampilkan sisa tagihan setelah DP; DP terpakai sebagai pembayaran dengan metode `dp` sehingga uang seharusnya laci tidak bertambah dua kali; stok berkurang dan omzet dicatat saat selesai.
- **AC5** Membatalkan pesanan mengembalikan DP (tunai dari laci aktif atau ke saldo pelanggan); stok tidak berubah.
- **AC6** Status pesanan (`terbuka`, `selesai`, `batal`) diturunkan server dari penjualan yang membawa `order_id` dan dari `void`, bukan diisi klien (Model_data).

### FR-KSR-05 Ulangi pesanan dan pelanggan cepat
(BR-TRX-11, 12)
- **AC1** Memilih pelanggan langganan menampilkan "Ulangi belanja terakhir (5 barang)"; mengetuk mengisi keranjang dengan harga saat ini.
- **AC2** "Nama pembeli" dapat diisi tanpa membuat pelanggan.

### FR-KSR-06 Pintasan, layar penuh, satu tangan
(BR-DEV-05)
- **AC1** Desktop: F2 cari, F4 tahan, F9 bayar, Esc batal.
- **AC2** HP: mode satu tangan memindahkan tombol utama ke sepertiga bawah layar.

### FR-KSR-07 Suara kasir
(BR-SRA-01, 02)
- **AC1** BAYAR mengucapkan total; SELESAI mengucapkan kembalian atau "Terima kasih".
- **AC2** Tanpa suara Indonesia: panduan di pengaturan; kasir tetap normal.

### FR-KSR-08 Penyimpanan transaksi
(BR-TRX-14..17, BR-OFF-02, 03)
- **AC1** SELESAI menyimpan transaksi, mutasi stok, dan antrean dalam satu langkah atomik; "Tersimpan" lalu keranjang kosong.
- **AC2** Mematikan perangkat setelah "Tersimpan" tidak menghilangkan transaksi.
- **AC3** Harga di transaksi lama tidak berubah saat harga produk diubah.
- **AC4** Bila pajak dinyalakan (BR-TOK-08), harga dianggap sudah termasuk pajak: total Rp11.100 dengan tarif 11% → pajak Rp1.100 tampil di struk, total yang dibayar tetap Rp11.100.

### FR-KSR-09 Path layar dan tombol Kembali
(UI-UX §3a)
- **AC1** Tombol Kembali HP dari `/kasir/bayar` kembali ke `/kasir` dengan keranjang utuh; dari `/kasir` menuju `/`, tidak menutup aplikasi.
- **AC2** Memuat ulang `/kasir`, `/kasir/keranjang`, atau `/kasir/bayar` mempertahankan isi keranjang; `/kasir/bayar` dengan keranjang kosong dialihkan ke `/kasir`.
- **AC3** Setelah SELESAI, tombol Kembali tidak membuka kembali `/kasir/bayar` untuk transaksi yang sudah tersimpan.
- **AC4** Membuka path langsung: belum masuk → `/masuk`; tanpa izin → layar "Tidak diizinkan"; sesi laci belum dibuka → `/buka-laci`.
- **AC5** Semua path terbuka saat offline; `/pos-pemilik` dan `/perlu-perhatian` saat offline menampilkan "Perlu internet".

## M06 — Pembayaran dan Kembalian

### FR-BYR-01 Tunai
(BR-TRX-03, 06)
- **AC1** Tombol Uang Pas, 2rb, 5rb, 10rb, 20rb, 50rb, 100rb; total Rp24.500 + Rp50.000 → kembalian Rp25.500 angka terbesar.
- **AC2** Uang pas: BAYAR → Uang Pas → SELESAI (3 ketukan dari keranjang).
- **AC3** Uang kurang → SELESAI nonaktif dan "Uang kurang Rp…".

### FR-BYR-02 Kembalian receh
(BR-KMB-01..07)
- **AC1** Total Rp24.500, uang Rp30.000 → pilihan: Kembalian pas Rp5.500, Dibulatkan Rp5.000, Rp5.000 + barang, Simpan sebagai saldo (bila pelanggan dipilih).
- **AC2** Dibulatkan → kembalian Rp5.000, baris pembulatan Rp500; uang seharusnya +Rp25.000.
- **AC3** Barang pengganti Permen Rp500 → baris penjualan permen, stok −1, kembalian Rp5.000.
- **AC4** Barang pengganti Kerupuk Rp1.000 untuk sisa Rp500 → aplikasi menampilkan "Kurang Rp500" dan kembalian menjadi Rp4.500.
- **AC5** Pelanggan bertanda "tidak mau receh" → pilihan "Dibulatkan" terpilih otomatis; SELESAI langsung dapat ditekan.
- **AC6** Saldo → saldo pelanggan +Rp500, kembalian Rp5.000.

### FR-BYR-03 Potongan kecil
(BR-KMB-05)
- **AC1** Total Rp24.500, uang Rp24.000, kasir menekan "Potong Rp500" → transaksi selesai dengan baris potongan Rp500 alasan "diikhlaskan".
- **AC2** Kekurangan di atas batas (Rp1.000) tidak menampilkan tombol Potong.

### FR-BYR-04 QRIS statis dan rekonsiliasi
(BR-TRX-04, 05)
- **AC1** QRIS menampilkan QR toko layar penuh dengan nominal huruf besar, "Sudah diterima", "Batal", kolom referensi opsional; tersedia offline.
- **AC2** Transaksi mencatat anggota yang mengonfirmasi; tidak menambah uang seharusnya.
- **AC3** Pemilik membuka "Cocokkan QRIS" untuk satu hari, mengetik total dari aplikasi merchant; selisih ≠ 0 ditandai dan memunculkan notifikasi.

### FR-BYR-05 Transfer/e-wallet
(BR-TRX-02, BR-TRX-04)
- **AC1** Menampilkan rekening/e-wallet toko dan "Sudah diterima"; tidak menambah uang seharusnya.

### FR-BYR-06 Kasbon, saldo, campuran
(BR-TRX-02, 13, BR-KAS-01, 02, 12)
- **AC1** Kasbon meminta pelanggan (cepat dari nama) dan menampilkan saldo kasbon & saldo pelanggan.
- **AC2** Campuran: Rp20.000 tunai + Rp33.000 kasbon; jumlah = total.
- **AC3** Pelanggan punya saldo Rp10.000 → pilihan "Pakai saldo Rp10.000" tampil di atas.
- **AC4** Melewati batas kasbon: peringatan; tanpa izin → persetujuan PIN.
- **AC5** "Sekalian bayar kasbon" menambahkan pembayaran kasbon lama ke layar bayar yang sama; total yang harus dibayar = belanja + kasbon dibayar.
- **AC6** Contoh: belanja Rp24.500 + kasbon lama Rp10.000, uang Rp50.000 → total bayar Rp34.500, kembalian Rp15.500; uang seharusnya laci naik Rp34.500, bukan Rp44.500 (kasbon yang dibayar di layar yang sama tidak dihitung dua kali). Invarian: `cash_received − change_given` = Rp34.500 = tunai belanja Rp24.500 + kasbon dibayar tunai Rp10.000 (BR-TRX-19).

## M07 — Laci dan Sesi

### FR-LAC-01 Buka sesi
(BR-LAC-03..06, 11)
- **AC1** Harjo masuk di A2 saat Laci Utama sudah dibuka Sri di A1 → A2 langsung bergabung ke sesi yang sama tanpa modal awal.
- **AC2** Laci belum terbuka → layar "Buka laci" meminta modal awal (dan pecahan, opsional).
- **AC3** Darto masuk → laci pribadinya; bila laci pribadinya terbuka di perangkat lain saat online, muncul "Laci Darto sedang dipakai di [perangkat]".
- **AC4** Dua perangkat membuka sesi laci yang sama saat offline → setelah sinkron, transaksi sesi kedua berada di sesi pertama dan pemilik melihat tanda "Sesi digabung".

### FR-LAC-02 Saldo laci perkiraan
(BR-LAC-07)
- **AC1** Anggota berizin melihat saldo laci di menu laci; semua HP di laci bersama menampilkan angka yang sama setelah sinkron.
- **AC2** Bila ada perangkat dengan antrean belum terkirim, tampil "Perkiraan · menunggu sinkronisasi HP-Harjo".

### FR-LAC-03 Serah terima
(BR-LAC-08, BR-SEL-01, 04)
- **AC1** "Serah terima" menawarkan "Hitung uang" atau "Lanjut tanpa hitung". "Lanjut tanpa hitung" hanya muncul untuk anggota ber-`see_selisih`; lainnya memerlukan persetujuan PIN. Anggota tanpa `see_selisih` menghitung buta (BR-LAC-08).
- **AC2** Hitung uang → segmen baru dimulai; selisih segmen tercatat dan terlihat oleh anggota berizin.
- **AC3** Laporan sesi menampilkan segmen dengan jam, penjaga yang tercatat, dan selisih per segmen.

### FR-LAC-04 Tutup sesi
(BR-SEL-01..05)
- **AC1** Hitung uang per pecahan atau total.
- **AC2** Anggota tanpa izin lihat selisih (laci pribadi maupun bersama) → tutup buta; setelahnya "Laci ditutup" dengan jumlah transaksi dan penjualan (BR-SEL-02).
- **AC3** Anggota berizin melihat uang seharusnya, terhitung, selisih.
- **AC4** Selisih ≥ ambang → notifikasi pemilik.
- **AC5** Laci bersama belum ditutup sampai jam mulai hari buku → pengingat saat aplikasi dibuka.
- **AC6** Catatan tertunda bernilai tunai tampil sebagai baris "Catatan tertunda Rp..." di laporan penutupan, dan selisih yang dapat dijelaskan olehnya diberi keterangan (BR-OFF-14).

### FR-LAC-05 Pecahan receh
(BR-LAC-13)
- **AC1** Bila diaktifkan, buka/tutup laci meminta jumlah per pecahan; total dihitung otomatis.
- **AC2** Perkiraan pecahan ≤ Rp2.000 di bawah batas → pengingat "Receh hampir habis".

### FR-LAC-06 Rekap per orang
(BR-LAP-11, BR-SEL-04)
- **AC1** Rekap per anggota: jumlah transaksi dan penjualan di sesi; selisih tetap di tingkat laci.
- **AC2** Pembantu melihat rekap pribadinya hanya bila diizinkan.

## M08 — Kasbon dan Buku Pelanggan

### FR-PLG-01 Pelanggan
(BR-PLG-01..04)
- **AC1** Data pelanggan sesuai BR-PLG-01; telepon "0812…" tersimpan "62812…".
- **AC2** Halaman pelanggan: riwayat belanja, 5 barang tersering, total belanja, kasbon, saldo, deposit.
- **AC3** Hari spesial pelanggan tampil di "Hari ini" dengan tombol ucapan WhatsApp.

### FR-KAS-01 Daftar dan detail kasbon
(BR-KAS-08, 10)
- **AC1** Daftar dapat diurutkan "Terbesar" atau "Terlama"; ringkasan total piutang dan umur 0–7, 8–30, > 30 hari.
- **AC2** Detail per utang: tanggal, isi belanja, jumlah, sisa, pemberi, jatuh tempo, status.

### FR-KAS-02 Bayar kasbon
(BR-KAS-04..06)
- **AC1** Utang 1 Des Rp30.000 dan 5 Des Rp20.000, bayar Rp40.000 → utang 1 Des lunas, utang 5 Des sisa Rp10.000.
- **AC2** Kasir dapat memilih utang tertentu sebelum membayar.
- **AC3** Pembayaran tunai masuk laci sesi aktif penerima; riwayat mencatat penerima dan laci.

### FR-KAS-03 Jatuh tempo, pemutihan
(BR-KAS-07, 09)
- **AC1** Kasbon dengan jatuh tempo lewat → label "Terlambat" dan notifikasi.
- **AC2** Pemilik "Putihkan sisa" dengan alasan → sisa menjadi 0 dan tercatat sebagai kerugian piutang.

### FR-KAS-04 Tagih dan kartu piutang
(BR-KAS-11, BR-WA-01)
- **AC1** "Tagih lewat WhatsApp" membuka WhatsApp ke nomor pelanggan dengan pesan berisi sisa kasbon dan rincian; pengguna menekan kirim sendiri.
- **AC2** "Kartu piutang" menghasilkan teks/PDF rincian; "Cetak nota tagihan" mencetak ke printer struk.

### FR-KAS-05 Saldo pelanggan
(BR-KAS-12, 13)
- **AC1** Lebih bayar/sisa kembalian/prabayar menambah saldo; dipakai di belanja berikutnya.
- **AC2** Pelanggan dengan saldo Rp10.000 dan kasbon Rp25.000 → tawaran "Potong saldo ke kasbon" → kasbon Rp15.000, saldo Rp0.
- **AC3** "Cairkan saldo" mengurangi uang seharusnya laci aktif.
- **AC4** Pemilik "Anonimkan pelanggan" (BR-PLG-05) → nama menjadi "Pelanggan dihapus", telepon/alamat/catatan/hari spesial kosong; riwayat transaksi, kasbon, saldo, deposit tetap; salinan nama/telepon/alamat/catatan di riwayat perubahan, log aktivitas, dan catatan transaksi terhubung ikut dibersihkan; pelanggan tidak muncul di pencarian.

### FR-KAS-06 Deposit wadah
(BR-KAS-14, BR-ISI-02, 03)
- **AC1** Jual Gas 3 kg "Pinjam dengan deposit" (isi Rp22.000, deposit Rp150.000) → total Rp172.000; deposit tercatat di buku pelanggan.
- **AC2** Tabung kembali → wadah kosong +1, deposit dikembalikan tunai dari laci aktif atau ke saldo.

## M09 — Kulakan dan Supplier

### FR-SUP-01 Supplier
(BR-BMS-01, 06)
- **AC1** Data supplier, sales, hari kunjungan; pada hari kunjungan, "Hari ini" menampilkan "Sales CV Sumber Rejeki biasanya datang hari ini" dengan tautan daftar kulakan.
- **AC2** Riwayat harga beli per barang per supplier dapat dibandingkan dalam satu tabel.

### FR-BMS-01 Barang masuk
(BR-BMS-02, 03, 05, BR-HPP-05)
- **AC1** Isian: supplier, barang, satuan, jumlah, harga beli, diskon, ongkir, foto nota, lunas/tempo.
- **AC2** Diskon Rp10.000 dan ongkir Rp5.000 pada dua barang bernilai Rp100.000 dan Rp50.000 → modal tambahan dibagi Rp−3.333 dan Rp−1.667 (bersih) sesuai nilai.
- **AC3** Oleh Pegawai: stok bertambah, harga menunggu persetujuan; ditolak/dikoreksi → stok dan modal disesuaikan.
- **AC4** Harga beli baru memperbarui modal (cara hitung toko); margin di bawah target → barang bertanda "Tinjau harga".
- **AC5** Koreksi atau penolakan harga beli tidak menghitung ulang laba penjualan yang sudah tercatat; hanya modal dan stok ke depan yang disesuaikan (BR-HPP-07).

### FR-BMS-02 Pesanan ke supplier dan terima parsial
(BR-BMS-04, 10)
- **AC1** Pesanan dibuat dari daftar kulakan atau manual; "Kirim lewat WhatsApp" membuka pesan berisi daftar barang.
- **AC2** Pesanan 10 dus diterima 6 → status "Diterima sebagian", sisa 4 tetap terbuka; penerimaan berikutnya menutup pesanan.

### FR-SUP-02 Utang dan pembayaran supplier
(BR-BMS-07, 08)
- **AC1** Barang masuk tempo mencatat jatuh tempo; pengingat H-3.
- **AC2** Bayar Rp500.000: laci Rp300.000 + uang pribadi Rp200.000 (Pemilik) → laci −Rp300.000; pos pemilik "pinjaman pribadi ke usaha" +Rp200.000; utang −Rp500.000.
- **AC3** Pegawai tidak melihat pilihan uang pribadi.

### FR-SUP-03 Retur ke supplier dan klaim
(BR-BMS-09, 11)
- **AC1** Retur 5 pcs rusak → stok −5, klaim dengan pilihan: potong utang, uang kembali, tukar barang.
- **AC2** Tukar barang kedaluwarsa dengan sales kanvas → retur + barang masuk dengan nilai sama; stok bersih tetap, batch kedaluwarsa diganti batch baru.

### FR-KLK-01 Daftar kulakan
(BR-STK-07)
- **AC1** Gula stok 4 kg, min 5, target 20, satuan beli karung 25 kg → saran 1 karung.
- **AC2** Dikelompokkan per supplier; centang, ubah jumlah, tambah manual, hapus.
- **AC3** Cetak, Excel, WhatsApp ke supplier, atau "Jadikan barang masuk"/"Jadikan pesanan".
- **AC4** Pegawai melihat tanpa harga modal dan tanpa tombol ubah.

## M10 — Stok

### FR-STK-01 Mutasi stok
(BR-STK-01)
- **AC1** Kartu stok menampilkan semua mutasi (jual, retur, batal, masuk, koreksi, opname, buang, konsumsi sendiri, wadah) dengan pelaku, waktu, alasan.

### FR-STK-02 Stok minus opsional
(BR-STK-02, BR-OFF-08)
- **AC1** Bawaan: stok minus diizinkan; barang minus masuk "Perlu dicek" dengan tombol "Sesuaikan stok".
- **AC2** Pemilik mematikan stok minus → menjual barang berstok 0 meminta persetujuan PIN; penjualan offline dari perangkat lain tetap diterima dan ditandai.

### FR-STK-03 Penyesuaian
(BR-STK-03)
- **AC1** Alasan: rusak, hilang, kedaluwarsa, dikonsumsi sendiri.
- **AC2** Dikonsumsi sendiri 2 mi (modal Rp2.800) → stok −2; pos pemilik "konsumsi barang sendiri" Rp5.600; bukan kerugian.
- **AC3** Rusak/hilang/kedaluwarsa → kerugian sebesar modal.

### FR-STK-04 Opname per kategori dan bergilir
(BR-STK-04, 05)
- **AC1** Opname per kategori: toko tetap berjualan; stok 20, terjual 2 sebelum dihitung, dihitung 18 → selisih 0.
- **AC2** Opname bergilir: setiap hari aplikasi menyarankan 5 barang (jumlah dapat diatur), mendahulukan yang bertanda mencurigakan dan yang terlama tidak dihitung.
- **AC3** Pegawai menghitung buta; hasil berlaku setelah disetujui.

### FR-STK-05 Kedaluwarsa dan FEFO
(BR-STK-06)
- **AC1** Barang "lacak kedaluwarsa" meminta tanggal kedaluwarsa per baris barang masuk.
- **AC2** Batch A (exp 10 Des, 5 pcs) dan B (exp 20 Des, 10 pcs); menjual 7 → A habis, B tersisa 8.
- **AC3** Batch dalam 7 hari kedaluwarsa tampil di "Hari ini" dan notifikasi; kartu batch menampilkan tanggal dan sisa.
- **AC4** Membuang batch kedaluwarsa mengurangi batch tersebut dan mencatat kerugian.

### FR-STK-06 Selisih stok mencurigakan
(BR-STK-08, 09)
- **AC1** Satu tanda saja (selisih negatif pada 2 dari 3 opname terakhir, atau satu opname bernilai ≥ ambang) → tanda "Rendah".
- **AC2** Detail tanda: jumlah kejadian, total selisih, nilai rupiah, tren, kemungkinan penyebab netral, saran tindakan.
- **AC3** Rincian per penjaga hanya tampil untuk Pemilik.
- **AC4** Ambang nilai dapat diubah Pemilik.
- **AC5** Kedua tanda terpenuhi bersamaan → "Sedang"; selisih negatif pada 3 dari 3 opname terakhir dengan total nilai ≥ ambang → "Tinggi" (BR-STK-08).

### FR-ISI-01 Isi ulang dan wadah
(BR-ISI-01..05)
- **AC1** Baris gas menampilkan tombol besar "Tukar isi" (terpilih), "Beli baru", "Pinjam + deposit".
- **AC2** Tukar isi → Rp22.000, penuh −1, kosong +1. Beli baru → Rp172.000, penuh −1.
- **AC3** Kulakan agen 10 penuh, serahkan 10 kosong → penuh +10, kosong −10.
- **AC4** Laporan: penuh, kosong, dipinjam pelanggan, total wadah.

## M11 — Titipan, PPOB, Jasa

### FR-TTP-01 Barang titipan
(BR-TTP-01..05)
- **AC1** Penitip "Bu Ani" dengan produk Gorengan harga jual Rp1.000, harga setor Rp800.
- **AC2** Titipan masuk 50; sore dihitung sisa 8 → terjual 42, setoran 42 × Rp800 = Rp33.600; bila penjualan tercatat 40, tampil "Selisih 2 pcs".
- **AC3** Bayar setoran dari laci → buku kas "setoran titipan" −Rp33.600; sisa 8 diretur atau dilanjutkan.
- **AC4** Barang titipan tidak masuk nilai persediaan; laporan per penitip menampilkan masuk, terjual, sisa, setoran, laba.

### FR-PPB-01 PPOB pencatatan dan saldo
(BR-PPB-01..04)
- **AC1** Produk layanan "Pulsa 10rb" harga jual Rp12.000, beli Rp10.200; menjual mengurangi saldo PPOB penyedia Rp10.200.
- **AC2** Tagihan PLN nominal bebas: kasir mengetik Rp150.000 + admin Rp3.000 → total Rp153.000; saldo PPOB berkurang Rp150.000, laba Rp3.000.
- **AC3** Nomor pelanggan opsional tercetak di struk.
- **AC4** "Isi saldo PPOB" dari laci → buku kas −; saldo penyedia +.
- **AC5** Saldo di bawah ambang → peringatan di kasir dan notifikasi.

### FR-PPB-02 Tarik dan transfer tunai
(BR-PPB-05, 06)
- **AC1** Tarik tunai Rp100.000, admin Rp5.000 dipotong → laci −Rp95.000, rekening toko +Rp100.000, pendapatan Rp5.000.
- **AC2** Transfer tunai Rp200.000, admin Rp5.000 → laci +Rp205.000, rekening toko −Rp200.000, pendapatan Rp5.000.
- **AC3** Keduanya dicatat dari layar jasa tersendiri (`cash_services`), bukan keranjang; pendapatan admin masuk "pendapatan lain", bukan omzet.
- **AC4** Menu Jasa tunai hanya terlihat anggota dengan izin `cash_service` (BR-PPB-08).

### FR-JSA-01 Jasa
(BR-PPB-07)
- **AC1** "Fotokopi" Rp500/lembar dijual tanpa mutasi stok.

## M12 — Buku Kas dan Pos Pemilik

### FR-KSK-01 Buku kas
(BR-KAS-K01..07)
- **AC1** "Uang laci" menampilkan tombol sesuai izin: Kas keluar harian, Bayar supplier/sales, Pengeluaran operasional, Tambah uang, Pindah ke laci lain, Ambil untuk pemilik (khusus Pemilik).
- **AC2** Pengeluaran operasional memilih kategori (listrik, sewa, gaji pegawai, plastik, kardus, lainnya, atau kategori baru).
- **AC3** Tambah uang oleh Pegawai meminta persetujuan PIN.
- **AC4** Pindah Rp50.000 Laci Utama → Laci Darto: asal −50.000, tujuan +50.000, satu nomor pemindahan; berfungsi offline.
- **AC5** Keterangan "Tukar receh dengan orang lain tidak perlu dicatat" tampil di layar.

### FR-KSK-02 Laba rugi sederhana
(BR-KAS-K08)
- **AC1** Laporan bulanan: omzet, laba kotor, pengeluaran operasional per kategori, kerugian, pendapatan lain, laba bersih.

### FR-PMK-01 Pos pemilik
(BR-PMK-01..04)
- **AC1** Hanya Pemilik melihat menu "Uang pribadi".
- **AC2** Jenis: gaji pemilik, pengambilan pribadi, konsumsi barang sendiri, setoran modal, pinjaman pribadi ke usaha & pengembaliannya.
- **AC3** Ambil Rp100.000 dari Laci Utama → laci −Rp100.000; laba rugi tidak berubah.
- **AC4** Ambil dari laci Darto dengan PIN Sri di HP Darto → rekap Darto menampilkan "Diambil pemilik Rp100.000"; selisih Darto tidak terpengaruh.
- **AC5** Membuka "Uang pribadi" memerlukan koneksi internet dan PIN pemilik yang diperiksa server; mencatat pengambilan tetap dapat dilakukan offline lewat antrean (BR-ROL-08).

### FR-PMK-02 Uang aman diambil, peringatan, grafik modal
(BR-PMK-05..07)
- **AC1** Laba bersih bulan ini Rp3.000.000, utang supplier jatuh tempo Rp800.000, daftar kulakan Rp700.000, sudah diambil Rp500.000 → "Aman diambil: Rp1.000.000".
- **AC2** Hasil negatif ditampilkan Rp0 dengan keterangan "Belum ada yang aman diambil bulan ini".
- **AC3** Pengambilan bulan ini > laba bersih → peringatan lembut di "Uang pribadi" dan "Hari ini".
- **AC4** Grafik modal usaha per bulan, 12 bulan terakhir.
- **AC5** Di bawah angka aman diambil tampil "Kas tunai di laci" dan "Kasbon belum tertagih"; bila aman diambil lebih besar dari kas tunai di laci, tampil "Sebagian untung ada di kasbon atau rekening, bukan di laci" (BR-PMK-08).
- **AC6** Pengambilan dalam rumus = pengambilan pribadi + gaji pemilik; konsumsi barang sendiri ditampilkan terpisah dan tidak mengurangi angka aman diambil (BR-PMK-05).

## M13 — Retur dan Pembatalan

### FR-RTR-01 Retur penjualan
(BR-RTR-01..08)
- **AC1** Dari riwayat, "Retur barang" menampilkan baris dengan − / + jumlah retur (maks. sisa).
- **AC2** Tanpa izin → persetujuan PIN; alasan wajib.
- **AC3** Retur 1 dari 5 Indomie tunai @Rp3.500 → laci aktif −Rp3.500 (atau saldo pelanggan +Rp3.500 bila dipilih), stok +1.
- **AC4** Retur 3 dari 12 @Rp3.300 → Rp9.900.
- **AC5** Transaksi kasbon → kasbon berkurang lebih dulu.
- **AC6** Kondisi rusak → stok + lalu dibuang sebagai kerugian.
- **AC7** Lewat 7 hari → "Lewat batas retur"; anggota berizin dapat melanjutkan.

### FR-VOD-01 Pembatalan
(BR-VOD-01)
- **AC1** Pembatalan mengembalikan stok, uang laci (sesi tempat pembatalan), kasbon, saldo, deposit; transaksi berlabel "Dibatalkan" dengan pelaku dan penyetuju.

## M14 — Laporan dan Target

### FR-LAP-01 Hari ini
(BR-LAP-01)
- **AC1** Angka besar: omzet, laba (bila berizin), kas per laci, kasbon baru, kasbon diterima, barang menipis, kemajuan target.
- **AC2** Peringatan: selisih, stok minus, persetujuan tertunda, utang jatuh tempo, kasbon terlambat, kedaluwarsa dekat, saldo PPOB rendah, rekonsiliasi QRIS, perangkat belum sinkron, pengambilan > laba.

### FR-LAP-02 Laporan detail
(BR-LAP-02..09, 12)
- **AC1** Periode: Hari ini, Kemarin, 7 hari, Bulan ini, Pilih tanggal; mengikuti hari buku.
- **AC2** Penjualan per hari/jam/produk/kategori/kasir/metode; margin per produk/kategori; terlaris; stok mati (tidak terjual 30 hari, dapat diatur).
- **AC3** Stok: nilai persediaan (Σ stok × modal), menipis, minus, kedaluwarsa dekat, dibuang, retur, opname, tanda mencurigakan, wadah.
- **AC4** Piutang & utang dengan umur; saldo pelanggan; deposit.
- **AC5** Titipan per penitip; PPOB per penyedia; pembulatan & barang pengganti; barang dicari.
- **AC6** Laporan menampilkan "Data dari HP-Harjo belum masuk sejak [waktu]" bila ada perangkat belum sinkron.

### FR-LAP-03 Ekspor
(BR-LAP-10)
- **AC1** Setiap laporan detail punya "Unduh Excel" dan "Unduh PDF"; nama file berisi nama laporan dan periode.

### FR-LAP-04 Rekap pribadi
(BR-LAP-11)
- **AC1** Pegawai/Pembantu melihat jumlah transaksi dan penjualan sendiri, tanpa laba/modal/selisih kecuali diizinkan, ditambah catatan "Diambil/ditambah pemilik".

### FR-TGT-01 Target
(BR-TGT-01..06)
- **AC1** Pemilik mengatur target omzet, laba kotor, jumlah transaksi per hari/bulan; dapat mematikannya.
- **AC2** "Sarankan" mengisi target hari Sabtu dari rata-rata 4 Sabtu sebelumnya.
- **AC3** Target berbeda untuk hari biasa, akhir pekan, dan rentang musim ramai.
- **AC4** Indikator: 102% hijau "Tercapai 102%", 85% kuning "85% — sedikit lagi", 60% merah "60%", selalu dengan teks.
- **AC5** Ringkasan akhir hari: tercapai/belum dan selisihnya, bahasa penyemangat.
- **AC6** Target laba tidak terlihat oleh anggota tanpa izin lihat laba.

## M15 — Barang Dicari dan Cek Harga

### FR-DCR-01 Catat barang dicari
(BR-DCR-01, 02, 06)
- **AC1** Tombol "Barang dicari tidak ada" di kasir membuka isian nama, jumlah, foto opsional, nama pelanggan opsional.
- **AC2** Mengetik "susu kental" menampilkan saran catatan sebelumnya; memilih saran menambah frekuensi; tidak ada penggabungan otomatis.
- **AC3** Memilih produk katalog yang stoknya habis mencatat penjualan hilang senilai jumlah × harga jual.
- **AC4** Berfungsi offline.

### FR-DCR-02 Kelola dan tindak lanjut
(BR-DCR-03..05, 07, 08)
- **AC1** Peringkat 7/30/90 hari dengan frekuensi; "Gabungkan" manual menyatukan dua catatan.
- **AC2** Status: baru, dipertimbangkan, sudah tersedia, ditolak.
- **AC3** "Jadikan produk" membuka form produk dengan nama terisi; "Masukkan kulakan" menambah ke daftar kulakan.
- **AC4** Status "sudah tersedia" menampilkan tombol WhatsApp ke setiap pelanggan yang meminta.
- **AC5** Laporan mingguan: perkiraan omzet hilang dan 5 barang paling layak dikulak.

### FR-CEK-01 Mode cek harga
(BR-CEK-01..04, 06)
- **AC1** Scan/ketik menampilkan harga semua satuan, tingkat grosir, harga per tipe pelanggan, stok, lokasi rak.
- **AC2** Tidak membuat transaksi atau mutasi.
- **AC3** Harga beli dan margin hanya untuk anggota berizin.
- **AC4** "Tambah ke keranjang" memindahkan barang ke kasir.
- **AC5** Tidak ditemukan → "Catat sebagai barang dicari tidak ada".

### FR-CEK-02 Layar pelanggan
(BR-CEK-05)
- **AC1** Anggota berizin mengunci perangkat ke "Layar cek harga" tampilan besar tanpa menu.
- **AC2** Keluar hanya dengan PIN anggota berizin.

## M16 — Struk, Cetak, WhatsApp

### FR-STR-01 Printer dan uji printer
(BR-STR-01, 02)
- **AC1** Pengaturan > Printer: pilih lebar 58/80 mm; "Uji printer" mencoba sambungan BLE dan mencetak halaman uji.
- **AC2** Bila BLE gagal, aplikasi menampilkan "Printer ini kemungkinan Bluetooth klasik" dan menawarkan "Cetak lewat browser" atau panduan aplikasi perantara cetak.

### FR-STR-02 Struk
(BR-STR-03..05)
- **AC1** Template: nama, alamat, logo, penutup, tampil kasir/pelanggan; pratinjau langsung.
- **AC2** Struk memuat barang, diskon, pembulatan/potongan, pajak (bila aktif), metode, uang diterima, kembalian, saldo/kasbon pelanggan bila ada.
- **AC3** Printer tidak tersambung → transaksi tetap tersimpan, "Struk belum tercetak" + "Cetak ulang".
- **AC4** "Kirim struk WhatsApp" membuka pesan teks ke nomor pelanggan; "Bagikan gambar" membuka menu bagikan perangkat.

### FR-WA-01 Tautan WhatsApp
(BR-WA-01, 02, BR-PLG-03)
- **AC1** Semua tombol WhatsApp membuka `wa.me/62…?text=…` dengan pesan siap kirim; aplikasi tidak mengirim apa pun sendiri.
- **AC2** Pelanggan tanpa nomor → tombol meminta nomor atau membuka WhatsApp tanpa tujuan.

## M17 — Notifikasi
### FR-NTF-01 Notifikasi ke pemilik
(BR-NTF-01, 02)
- **AC1** Pemilik menerima notifikasi aplikasi untuk jenis di BR-NTF-01, termasuk saat aplikasi tertutup (setelah izin notifikasi diberikan).
- **AC2** Setiap jenis dapat dimatikan; ambang transaksi besar dapat diatur.
- **AC3** Ringkasan harian dikirim pada jam yang diatur pemilik (bawaan 21.00).

## M18 — Offline dan Sinkron

### FR-SYN-01 Status koneksi
(BR-OFF-12)
- **AC1** Bilah atas: "ONLINE · Semua data terkirim", "ONLINE · Mengirim 5 data…", "OFFLINE · 3 transaksi menunggu kirim".

### FR-SYN-02 Sinkron tanpa ganda
(BR-OFF-02..06)
- **AC1** Kembali online → antrean terkirim otomatis.
- **AC2** Respons hilang setelah server menyimpan → kirim ulang dijawab "duplicate"; jumlah data tidak bertambah.
- **AC3** Antrean dihapus hanya setelah accepted/duplicate.
- **AC4** Catatan ditolak tampil di "Perlu perhatian".
- **AC5** Penjualan dengan penyetuju tidak sah, jam berubah, sesi ganda, atau nomor struk bentrok diterima dengan tanda "Perlu ditinjau" dan tidak muncul sebagai ditolak (BR-OFF-11, BR-OFF-15).
- **AC6** Pemilik menyelesaikan catatan tertunda dengan "Terima apa adanya", "Perbaiki dan kirim ulang", atau "Buang dengan alasan" (BR-OFF-14).

### FR-SYN-03 Data master offline
(BR-OFF-07)
- **AC1** Sri mengubah harga Indomie di A1 (offline) jam 10.00, Rina mengubah nama Indomie di A2 jam 10.05; setelah sinkron, harga dari Sri dan nama dari Rina keduanya berlaku.
- **AC2** Keduanya mengubah harga: perubahan yang diterima server terakhir berlaku; riwayat menyimpan keduanya.

### FR-SYN-04 Waktu terkoreksi
(BR-OFF-09)
- **AC1** Jam perangkat terlambat 2 jam terhadap server saat kontak terakhir → transaksi offline tercatat dengan waktu terkoreksi dan masuk hari buku yang benar.
- **AC2** Jam perangkat diubah mundur saat offline → transaksi ditandai "Jam perangkat berubah" dan memakai waktu diterima server.

### FR-SYN-05 Pembaruan aplikasi
(NFR-OFF-05)
- **AC1** Versi baru dipasang hanya saat keranjang kosong, tidak ada transaksi tertahan yang sedang dibuka, dan antrean kosong.

### FR-SYN-06 Kursor sinkron tanpa celah
(NFR-CAP-07, NFR-OFF-03)
- **AC1** Tiga perangkat mengirim `sync_push` bersamaan ke satu toko; setelah selesai, `sync_pull` dari kursor lama mengembalikan semua baris tanpa ada yang terlewat.

### FR-SYN-07 Pemulihan server dan kirim ulang
(BR-DAT-04)
- **AC1** Setelah `restore_epoch` dinaikkan, perangkat mengirim ulang kejadian lokal yang lebih baru dari titik pemulihan; server menjawab `accepted` untuk yang hilang dan `duplicate` untuk yang masih ada.
- **AC2** Pemilik melihat peringatan agar memeriksa harga dan produk yang diubah sekitar waktu pemulihan.

## M19 — Pengaturan, Tutorial, Data

### FR-SET-01 Pengaturan toko
(BR-TOK-07, 08, BR-KMB-04, BR-STK-02)
- **AC1** Profil toko, jam buka, zona waktu, jam mulai hari buku; pajak opsional (mati bawaan); QRIS, rekening, e-wallet; cara hitung modal (bawaan beli terakhir); ambang selisih; pembulatan kembalian (aktif, kelipatan, pendapatan/biaya promosi); batas potongan kecil; daftar barang receh; batas kasbon bawaan; stok minus; batas retur; pembulatan harga massal; target margin; ambang notifikasi; grid 6/8; tema terang/gelap; ukuran huruf (Normal/Besar/Sangat besar).
- **AC2** Mengganti cara hitung modal menampilkan "Berlaku mulai hari ini. Laporan sebelumnya tidak berubah."

### FR-TUT-01 Tur dan data latihan
(BR-TUT-01..05)
- **AC1** Pembukaan pertama menampilkan tur dengan sorotan; "Lewati" selalu terlihat.
- **AC2** "Mulai latihan" masuk ke data latihan dengan pita "LATIHAN"; transaksi latihan tidak masuk laporan, tidak mengubah stok nyata, tidak disinkron.
- **AC3** Tantangan berurutan dengan tanda centang: tambah produk, jual, terima uang, catat kasbon, cetak struk.
- **AC4** Menu Bantuan berisi tutorial per modul dan panduan bergambar.
- **AC5** "Hapus data latihan" menghapus seluruh data latihan sekali ketuk.

### FR-DAT-01 Backup, ekspor, hapus akun
(BR-DAT-01, 03)
- **AC1** Pemilik "Ekspor semua data" → file Excel berisi produk, pelanggan, transaksi, kasbon, stok, buku kas.
- **AC2** Pemilik "Minta hapus akun" → permintaan masuk ke admin dengan konfirmasi ulang.
