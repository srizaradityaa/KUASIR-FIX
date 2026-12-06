# Aturan Bisnis dan Glosarium
**Aplikasi Kasir Web untuk Warung Sembako/Kelontong (Ramah Lansia)**
Dokumen ini adalah satu-satunya sumber aturan bisnis dan istilah produk. Gaya visual: **Kontras tegas**.
Status: Final.
Dokumen terkait: README.md (urutan prioritas dokumen), PRD.md, Spesifikasi_fungsional___acceptance_criteria.md, Model_data.md, Spesifikasi_API.md, UI-UX_dan_wireframe.md, Tech_stack_dan_arsitektur.md, Dokumen_non-fungsional.md, Roadmap_implementasi.md, Milestone.md, Rencana_pengujian.md.

---

## 1. Ringkasan
Aplikasi kasir berbasis web (PWA) untuk warung sembako/kelontong dengan pengguna utama lansia dan keluarga. Perangkat utama **HP Android**; tablet didukung penuh. Aplikasi tetap bisa dipakai saat jaringan terputus dan menyinkronkan data otomatis tanpa data ganda. Satu platform melayani banyak toko; setiap toko dikelola pemiliknya bersama kerabat, pegawai, dan pembantu.

### Prinsip produk
- **Tanpa pelatihan.** Orang yang pertama kali memakai bisa bertransaksi dalam kurang dari 1 menit.
- **Cepat.** Tunai uang pas maksimal 3 ketukan; tunai dengan kembalian maksimal 5 ketukan.
- **Offline-first.** Internet putus tidak menghentikan penjualan.
- **Kasbon adalah fitur utama**, bukan tambahan.
- **Laba nyata**, bukan hanya omzet.
- **Satu orang boleh merangkap semua peran.**
- **Ramah lansia**: huruf besar, kontras tinggi, tanpa gerakan geser atau tekan lama yang wajib.

## 2. Glosarium

| Istilah | Arti |
|---|---|
| **Admin** | Pengelola platform. Membuat akun pemilik (sekaligus toko baru) dan mengatur paket tiap toko. |
| **Toko** | Satu warung. Satu pemilik, banyak anggota, banyak perangkat, satu stok bersama. |
| **Anggota** | Orang yang memakai aplikasi di sebuah toko. Setiap anggota punya peran dan izin. |
| **Peran** | Kumpulan izin bawaan: **Pemilik**, **Kerabat**, **Pegawai**, **Pembantu**. Izin dapat diubah per anggota. |
| **Pemilik** | Penanggung jawab toko. Semua izin. |
| **Kerabat** | Keluarga pemilik (pasangan, anak) yang ikut mengelola. Bawaan memakai laci bersama. |
| **Pegawai** | Karyawan bergaji yang menjaga warung. Bawaan memakai laci pribadi. |
| **Pembantu** | Orang yang hanya membantu melayani (contoh: anak kecil, asisten rumah). Kasir terbatas, memakai laci bersama. |
| **Izin** | Hak melakukan aksi tertentu (contoh: ubah harga, beri diskon, lihat laba). |
| **Persetujuan PIN** | Aksi sensitif yang dilanjutkan setelah anggota berizin memasukkan PIN-nya di perangkat yang sama. |
| **Mode sederhana / lengkap** | Mode tampilan per anggota. Sederhana: grid besar, keranjang, Bayar, struk; menu lain di balik tombol "Lainnya". Bukan peran. |
| **Laci** | Catatan uang tunai yang terhubung ke satu kotak uang fisik. Laci milik **toko**, bukan milik kasir. |
| **Laci bersama** | Laci yang dipakai beberapa anggota sekaligus dari beberapa perangkat. Toko boleh punya lebih dari satu (contoh: depan dan belakang). |
| **Laci pribadi** | Laci milik satu pegawai dengan kotak uang fisik sendiri. |
| **Sesi laci (shift)** | Rentang waktu dari laci dibuka (modal awal) sampai ditutup (hitung uang). Shift = sesi laci; tidak ada shift per orang. |
| **Serah terima** | Hitung uang di tengah sesi laci bersama saat penjaga berganti; membagi laporan sesi menjadi segmen. |
| **Uang seharusnya** | Modal awal + semua uang tunai masuk − semua uang tunai keluar selama sesi. |
| **Saldo laci perkiraan** | Uang seharusnya yang tampil saat belum semua perangkat tersinkron. |
| **Uang terhitung** | Uang yang dihitung dan diketik saat serah terima atau menutup sesi. |
| **Selisih** | Uang terhitung − uang seharusnya. Positif = lebih, negatif = kurang. |
| **Tutup buta** | Menutup sesi tanpa melihat uang seharusnya. |
| **Pecahan receh** | Jumlah lembar/keping per pecahan (Rp500, Rp1.000, Rp2.000, dst.) di laci. |
| **Buku kas** | Satu catatan untuk semua uang masuk/keluar laci di luar penjualan, dibedakan dengan kategori. |
| **Pos pemilik** | Catatan uang pribadi pemilik terhadap usaha: gaji pemilik, pengambilan pribadi, konsumsi barang sendiri, setoran modal, pinjaman pribadi ke usaha. |
| **Buku pelanggan** | Catatan debit/kredit per pelanggan: kasbon, saldo pelanggan, dan deposit wadah. |
| **Kasbon** | Utang belanja pelanggan kepada toko. |
| **Saldo pelanggan** | Uang milik pelanggan yang dititipkan di toko (lebih bayar, sisa kembalian, prabayar) dan dipakai di belanja berikutnya. |
| **Deposit wadah** | Uang jaminan pelanggan untuk tabung gas, galon, atau krat yang dibawa pulang; dikembalikan saat wadah kembali. |
| **Umur piutang** | Pengelompokan kasbon menurut lama: 0–7 hari, 8–30 hari, lebih dari 30 hari. |
| **Pemutihan** | Penghapusan sisa kasbon dengan izin dan alasan. |
| **Barang receh** | Barang murah pilihan pemilik untuk mengganti kembalian receh. |
| **Pembulatan kembalian** | Sisa kembalian receh yang tidak diberikan (diikhlaskan pembeli), tercatat sebagai baris tersendiri. |
| **Potongan kecil** | Kekurangan bayar kecil yang diikhlaskan kasir. |
| **Tipe pelanggan** | Umum, Langganan, atau Reseller (warung lain); menentukan daftar harga. |
| **Harga khusus pelanggan** | Harga satu barang untuk satu pelanggan tertentu. |
| **Harga promo** | Harga dengan tanggal mulai dan selesai otomatis. |
| **Satuan dasar** | Satuan terkecil penyimpanan stok: pcs, batang, gram, mililiter. |
| **Harga modal** | Biaya per satuan dasar, untuk menghitung laba. |
| **Barang masuk / kulakan** | Pencatatan barang yang dibeli dari supplier atau grosir. |
| **Daftar kulakan** | Daftar belanja otomatis dari barang di bawah stok minimum. |
| **Batch kedaluwarsa** | Sekelompok barang masuk dengan tanggal kedaluwarsa yang sama, untuk barang yang dilacak kedaluwarsanya. |
| **FEFO** | First Expired, First Out: barang yang paling cepat kedaluwarsa dijual lebih dulu. |
| **Barang titipan** | Barang milik penitip (gorengan, kue, sayur) yang dijual toko; toko menyetor hasil penjualannya. |
| **Penitip** | Orang yang menitipkan barang. |
| **Produk layanan (PPOB)** | Pulsa, paket data, token listrik, tagihan, top up e-wallet, dicatat manual tanpa stok. |
| **Saldo PPOB** | Saldo deposit toko di penyedia PPOB, dicatat manual. |
| **Jasa** | Produk tanpa stok (fotokopi, cetak, tarik/transfer tunai). |
| **Barang isi ulang / wadah** | Gas LPG dan galon; wadah (tabung/galon kosong) dicatat terpisah dari isi penuh. |
| **Retur** | Pengembalian barang oleh pembeli (retur penjualan) atau ke supplier (retur pembelian). |
| **Pembatalan (void)** | Membatalkan seluruh transaksi; catatan asli tetap tersimpan. |
| **Barang dicari tidak ada** | Catatan permintaan pembeli atas barang yang tidak dijual atau sedang kosong. |
| **Mode cek harga** | Layar tanpa keranjang untuk melihat harga dan stok. |
| **Data latihan** | Data tutorial yang terpisah total dari data nyata. |
| **Hari buku** | Hari pembukuan toko; dapat dimulai di jam tertentu agar warung yang tutup lewat tengah malam tidak terpotong dua hari. |
| **Perangkat terdaftar** | HP/tablet yang sudah disetujui pemilik untuk tokonya. |
| **Antrean kirim** | Data yang dibuat saat offline dan menunggu dikirim ke server. |
| **Masa tenggang** | 7 hari setelah masa aktif toko habis; aplikasi berjalan dengan peringatan. |
| **Langkah PIN server** | Aksi sensitif milik pemilik yang hanya dapat dilakukan saat online: PIN pemilik diperiksa oleh server, bukan hanya oleh perangkat (BR-ROL-08). |
| **Perlu ditinjau** | Tanda pada catatan keuangan yang diterima server tetapi perlu dilihat pemilik (penyetuju tidak sah, sesi digabung, jam berubah, nomor struk bentrok). Catatan tetap berlaku (BR-OFF-11). |
| **Catatan tertunda** | Catatan yang ditolak server dan belum diselesaikan pemilik (BR-OFF-11, BR-OFF-14). |
| **Kas tunai di laci** | Jumlah saldo laci perkiraan semua laci yang sedang terbuka (BR-PMK-08). |

## 3. Peran dan Izin
### 3.1 Peran platform
- **BR-ROL-01** **Admin** membuat toko + akun pemilik, mengatur paket dan masa aktif. Admin tidak melihat data transaksi kecuali pemilik menyalakan "Izinkan akses dukungan".

### 3.2 Peran toko dan izin bawaan
- **BR-ROL-02** Peran adalah **preset izin**. Pemilik dapat mengubah izin per anggota. Izin bertanda (P) hanya dapat dimiliki Pemilik.
- **BR-ROL-03** Satu orang dapat memegang satu peran; pemilik dapat merangkap semua tugas.

| Izin | Kunci izin | Pemilik | Kerabat | Pegawai | Pembantu |
|---|---|---|---|---|---|
| Berjualan, terima pembayaran, kasbon di bawah batas, terima pembayaran kasbon, jual PPOB/jasa/barang titipan | `sell` | ✔ | ✔ | ✔ | ✔ |
| Tarik tunai dan transfer tunai | `cash_service` | ✔ | ✔ | ✔ | – |
| Kasbon di atas batas / menyetujuinya | `kasbon_over_limit` | ✔ | ✔ | Butuh persetujuan | Butuh persetujuan |
| Ubah harga manual di kasir | `price_override` | ✔ | ✔ | – | – |
| Beri diskon | `discount` | ✔ | ✔ | – | – |
| Potongan kecil (ikhlaskan kurang bayar) | `small_discount` | ✔ | ✔ | ✔ (≤ batas receh) | – |
| Batalkan transaksi / retur penjualan | `void_return` | ✔ | ✔ | Butuh persetujuan | Butuh persetujuan |
| Kelola barang, harga, harga massal, label | `manage_products` | ✔ | ✔ | – | – |
| Daftarkan barang baru dari barcode tak dikenal | `register_barcode` | ✔ | ✔ | – | – |
| Barang masuk (kulakan) | `purchase` | ✔ | ✔ | ✔ (harga menunggu persetujuan) | – |
| Setujui barang masuk & opname | `approve_purchase_count` | ✔ | ✔ | – | – |
| Ubah stok / penyesuaian langsung | `adjust_stock` | ✔ | ✔ | – | – |
| Stok opname | `stock_count` | ✔ | ✔ | ✔ (hitung buta) | – |
| Kas keluar harian (es batu, kurir, bayar sales) | `cash_out_daily` | ✔ | ✔ | ✔ | – |
| Pengeluaran operasional berkategori | `cash_out_operational` | ✔ | ✔ | – | – |
| Tambah uang / pindah uang antar laci | `cash_in_transfer` | ✔ | ✔ | Tambah uang butuh persetujuan | – |
| Pos pemilik (P): pengambilan pribadi, gaji, setoran modal, konsumsi sendiri | `owner_entries` | ✔ | – | – | – |
| Hapus/putihkan kasbon (P) | `writeoff_kasbon` | ✔ | – | – | – |
| Lihat harga modal & laba | `see_cost_profit` | ✔ | ✔ | – | – |
| Lihat semua laporan, ekspor Excel/PDF | `see_reports_export` | ✔ | ✔ | – | – |
| Lihat selisih laci & stok | `see_selisih` | ✔ | ✔ | Bila diizinkan per orang | Bila diizinkan per orang |
| Lihat rekap pribadi (penjualan sendiri) | `see_own_recap` | ✔ | ✔ | ✔ | Bila diizinkan |
| Kelola penitip, setoran titipan, saldo PPOB | `manage_consignment_ppob` | ✔ | ✔ | – | – |
| Kelola anggota, perangkat, pengaturan (P) | `manage_members_settings` | ✔ | – | – | – |
| Lihat log aktivitas | `see_activity_log` | ✔ | – | – | – |

- **BR-ROL-04** Persetujuan PIN dapat diberikan oleh anggota yang memiliki izin terkait. Persetujuan tercatat dengan nama penyetuju.
- **BR-ROL-05** Mode tampilan (sederhana/lengkap) diatur terpisah dari peran. Bawaan: **mode sederhana** untuk semua anggota baru, termasuk Pemilik (pengguna utama adalah lansia); Pemilik dan Kerabat dapat pindah ke mode lengkap dengan satu ketuk.
- **BR-ROL-06** Kolom "Kunci izin" pada tabel di atas adalah kunci di `members.permissions`. Istilah "anggota berizin" di dokumen lain berarti anggota yang memiliki kunci berikut: persetujuan PIN → kunci izin terkait aksi (BR-ROL-04); daftarkan barcode tak dikenal → `register_barcode`; batalkan/retur → `void_return`; lihat modal dan laba (termasuk di Cek Harga) → `see_cost_profit`; kunci atau keluar dari mode Cek Harga → `manage_products`; lihat saldo laci perkiraan dan selisih → `see_selisih`. "Bayar supplier/sales" memakai `cash_out_daily`; "kulakan dan pesanan ke supplier" memakai `purchase`. Kunci `cash_service` untuk tarik dan transfer tunai (BR-PPB-08); kunci `sell` mencakup semua baris berjualan di tabel (jual, terima pembayaran kasbon, PPOB, jasa, titipan).
- **BR-ROL-07** **Data di perangkat bersama.** Perangkat menyimpan data sesuai gabungan izin anggota yang masuk di perangkat itu dalam 30 hari terakhir (`device_members`); tampilan tetap disaring per anggota yang sedang masuk. Data pos pemilik tidak pernah dikirim ke perangkat (BR-PMK-01). Ini batas yang diterima secara sadar (Tech_stack 3.5), bukan jaminan kerahasiaan terhadap pengguna teknis yang menguasai perangkat.
- **BR-ROL-08** **Langkah PIN server.** Aksi pemilik berikut hanya dapat dilakukan saat online dengan PIN pemilik yang diperiksa server: melihat pos pemilik dan laporan pemilik, ekspor semua data, kelola anggota dan PIN, anonimisasi pelanggan, dan menyelesaikan catatan tertunda. PIN salah 5 kali mengunci langkah ini 5 menit di server.
- **BR-ROL-09** **Anggota di bawah 18 tahun** ditandai (`is_minor`). Foto anggota tersebut hanya boleh diunggah bila pemilik mencatat persetujuan orang tua/wali. Anggota di bawah umur tidak dapat diberi izin `cash_service`.

## 4. Toko dan Paket
- **BR-TOK-01** Membuat akun pemilik sama dengan membuat satu toko baru.
- **BR-TOK-02** Paket per toko: **Gratis**, **Langganan otomatis** (bulanan lewat payment gateway), atau **Manual** (admin mengatur masa aktif setelah dibayar).
- **BR-TOK-03** Masa aktif habis → **masa tenggang 7 hari** dengan peringatan di setiap layar.
- **BR-TOK-04** Setelah masa tenggang, toko **terkunci total**; pemilik tetap bisa login melihat cara perpanjangan.
- **BR-TOK-05** Data **tidak pernah dihapus** karena masa aktif habis; transaksi offline yang dibuat sebelum terkunci tetap diterima. Batas "sebelum terkunci": waktu kejadian terkoreksi lebih awal dari waktu kunci, atau perangkat belum berkontak dengan server sejak sebelum waktu kunci; jam perangkat yang salah tidak menyebabkan penolakan.
- **BR-TOK-06** Diperpanjang → semua fitur langsung terbuka.
- **BR-TOK-07** Profil toko: nama, alamat, telepon, logo, jam buka, zona waktu, **jam mulai hari buku** (bawaan 04.00).
- **BR-TOK-08** Pajak (PPN) opsional, **mati secara bawaan**. Bila dinyalakan, harga jual dianggap sudah termasuk pajak dan nilai pajak ditampilkan di struk: pajak = total × tarif ÷ (100% + tarif), dibulatkan ke rupiah; total yang dibayar tidak bertambah.

## 5. Perangkat dan Login
- **BR-LOG-01** Perangkat didaftarkan dengan **undangan**: pemilik menampilkan kode/QR atau mengirim tautan lewat WhatsApp; perangkat baru membuka tautan/memindai QR, lalu pemilik menyetujui. Tidak ada pendaftaran email untuk anggota.
- **BR-LOG-02** Di perangkat terdaftar, anggota masuk dengan **ketuk foto/nama lalu PIN 4 digit**. Satu HP boleh dipakai bergantian dengan ganti orang lewat PIN.
- **BR-LOG-03** Login PIN berfungsi saat offline.
- **BR-LOG-04** PIN tidak pernah disimpan dalam bentuk asli.
- **BR-LOG-05** Salah PIN 5 kali → anggota terkunci di perangkat itu 5 menit.
- **BR-LOG-06** Pemilik dapat **mencabut perangkat** (HP hilang/anggota keluar); data lokalnya dihapus setelah antrean terkirim.
- **BR-LOG-07** PIN tidak boleh 0000, 1111, 1234, dan tidak boleh sama dengan anggota lain di toko. Pemeriksaan kesamaan dilakukan server saat PIN disetel dan pesan galatnya tidak menyebut pemilik PIN lain (BR-LOG-11).
- **BR-LOG-08** Kembali ke layar pilih foto setelah 10 menit tanpa sentuhan (dapat diatur/dimatikan).
- **BR-LOG-09** Pemilik memiliki akun password untuk memulihkan toko di perangkat baru; kerabat dapat diberi akun password opsional.
- **BR-LOG-10** **Pulihkan ke perangkat baru**: pemilik login di perangkat baru, mendaftarkannya, dan semua data toko diunduh dari server.
- **BR-LOG-11** **Ganti dan setel ulang PIN.** Pemilik dapat mengganti PIN anggota mana pun kapan saja (online, langkah PIN server); anggota dapat mengganti PIN sendiri dengan memasukkan PIN lama (online). Pemilik yang lupa PIN masuk dengan password lalu menyetel PIN baru.
- **BR-LOG-12** **Pembatasan kode undangan.** Maksimal 5 percobaan kode salah per perangkat dan 20 per toko dalam 15 menit; kode berlaku sekali pakai. Layar persetujuan pemilik menampilkan nama perangkat, jenis, dan waktu permintaan dengan kalimat "Setujui hanya bila HP ini ada di depan Anda."
- **BR-LOG-13** **Pemulihan password pemilik.** Password disetel ulang oleh admin setelah verifikasi manual, atau lewat tautan email bila pemilik mengisi email. SMS/OTP tidak dipakai pada rilis pertama.
- **BR-LOG-14** **Kode perangkat** (A1, A2, ...) unik seumur toko dan tidak pernah dipakai ulang, termasuk setelah perangkat dicabut atau dipulihkan (perangkat baru = kode baru).

## 6. Laci
- **BR-LAC-01** Toko memiliki minimal satu **laci bersama**; pemilik dapat menambah laci bersama lain.
- **BR-LAC-02** Pegawai bawaan memiliki **laci pribadi**. Pemilik dapat mengatur per anggota apakah memakai laci bersama atau laci pribadi.
- **BR-LAC-03** **Satu laci bersama, banyak perangkat**: beberapa anggota boleh berjualan dari HP masing-masing ke laci bersama yang sama. Setiap transaksi mencatat **siapa yang melayani dan di perangkat mana**.
- **BR-LAC-04** Saat masuk, perangkat terhubung ke laci sesuai pengaturan anggota (laci bersama terpilih atau laci pribadinya). Kasir tidak memilih laci per transaksi.
- **BR-LAC-05** Satu laci hanya memiliki **satu sesi terbuka**. Modal awal dan hitung akhir dilakukan untuk laci, siapa pun yang menjaga.
- **BR-LAC-06** Laci pribadi hanya dipakai pemiliknya, di satu perangkat pada satu waktu.
- **BR-LAC-07** **Saldo laci perkiraan** tampil di semua perangkat yang memakai laci tersebut, dengan penanda "menunggu sinkronisasi" bila ada perangkat yang belum mengirim data.
- **BR-LAC-08** **Serah terima** (opsional, ringan): saat penjaga berganti, hitung uang cepat atau tekan "Lanjut tanpa hitung". Bila dihitung, selisih dicatat untuk segmen tersebut. Anggota tanpa izin `see_selisih` menghitung buta (BR-SEL-02); "Lanjut tanpa hitung" hanya tersedia untuk anggota ber-`see_selisih` atau dengan persetujuan PIN anggota berizin.
- **BR-LAC-09** Stok tetap satu milik toko, dipakai semua laci.
- **BR-LAC-10** Penerimaan non-tunai (QRIS, transfer, e-wallet) dicatat ke sesi tetapi **tidak** menambah uang seharusnya.
- **BR-LAC-11** Bila dua perangkat sama-sama membuka sesi untuk laci yang sama saat offline, server memakai sesi yang diterima pertama; transaksi dari sesi kedua **dipindahkan otomatis** ke sesi pertama dan ditandai untuk dicek pemilik. Tidak ada transaksi yang ditolak atau hilang.
- **BR-LAC-12** Laci bersama yang belum ditutup sampai jam mulai hari buku berikutnya diingatkan saat aplikasi dibuka.
- **BR-LAC-13** **Pecahan receh** dapat dihitung saat buka dan tutup laci (opsional). Bila perkiraan uang Rp500–Rp2.000 di bawah batas yang diatur pemilik, kasir diingatkan "Receh hampir habis".

## 7. Selisih
- **BR-SEL-01** Selisih dihitung sistem saat sesi ditutup dan saat serah terima yang dihitung.
- **BR-SEL-02** Anggota yang tidak memiliki izin `see_selisih` menutup laci (pribadi maupun bersama) atau menghitung saat serah terima dengan **hitung buta**: ia menghitung uang tanpa melihat uang seharusnya dan selisih; yang berizin melihatnya setelah menghitung.
- **BR-SEL-03** Izin melihat selisih diatur **per anggota**; bawaan hanya Pemilik dan Kerabat.
- **BR-SEL-04** Selisih laci bersama dihitung di **tingkat laci/segmen**, bukan per orang, agar keluarga tidak saling menyalahkan. Rekap penjualan per orang tetap tersedia.
- **BR-SEL-05** Selisih ≥ ambang (bawaan Rp5.000) → notifikasi pemilik.
- **BR-SEL-06** Pembulatan kembalian, barang pengganti receh, potongan kecil, dan saldo pelanggan sudah diperhitungkan dalam uang seharusnya.

## 8. Transaksi dan Pembayaran
- **BR-TRX-01** Barang ditambahkan lewat **scan barcode** (kamera/scanner), **ketik** nama atau **kode singkat** (pencarian toleran salah ketik), atau **grid favorit** (6 kotak bawaan, 8 opsional) dengan foto atau warna + inisial.
- **BR-TRX-02** Metode bayar: **Tunai**, **QRIS statis**, **Transfer bank/e-wallet**, **Kasbon**, **Saldo pelanggan**, dan **campuran**.
- **BR-TRX-03** Tombol cepat tunai: Uang Pas, Rp2.000, Rp5.000, Rp10.000, Rp20.000, Rp50.000, Rp100.000.
- **BR-TRX-04** **QRIS statis**: QR toko tampil besar beserta **nominal huruf besar**; kasir memeriksa notifikasi aplikasi merchant lalu menekan "Sudah diterima". Transaksi mencatat siapa yang mengonfirmasi dan catatan referensi opsional.
- **BR-TRX-05** **Rekonsiliasi QRIS harian**: pemilik memasukkan total masuk dari aplikasi merchant; selisih terhadap catatan aplikasi ditandai.
- **BR-TRX-06** Kembalian tampil sebagai angka terbesar di layar bayar.
- **BR-TRX-07** **Tahan transaksi** (hold) dan lanjutkan; boleh beberapa transaksi tertahan sekaligus, masing-masing diberi nama/nomor.
- **BR-TRX-08** **Pesanan dengan uang muka (DP)**: transaksi tertahan dapat menerima DP (masuk laci saat diterima); sisa dibayar saat barang diambil. Harga barang dikunci saat pesanan dibuat dan dipakai saat pelunasan. Stok berkurang dan omzet dicatat saat pesanan diselesaikan (hari buku penyelesaian); DP hanya menambah uang di laci saat diterima dan dipakai sebagai pembayaran `dp` pada penyelesaian sehingga tidak dihitung dua kali. Pesanan yang dibatalkan mengembalikan DP (tunai dari laci aktif atau ke saldo pelanggan) tanpa mengubah stok.
- **BR-TRX-09** **Item bebas** ("barang lain"): nama dan harga diketik cepat, tanpa stok, harga modal 0 kecuali diisi.
- **BR-TRX-10** **Ubah harga manual** dan **diskon** (per item atau total, nominal atau persen) memerlukan izin. Diskon persen dihitung per baris dan dibulatkan ke rupiah; diskon total dibagi ke baris sebanding nilainya, sisa pembulatan dibebankan ke baris terbesar, sehingga jumlah baris = total.
- **BR-TRX-11** **Catatan transaksi** dan **nama pembeli cepat** (contoh "Bu Siti") dapat diisi tanpa membuat pelanggan.
- **BR-TRX-12** **Ulangi pesanan terakhir** pelanggan langganan mengisi keranjang dengan isi transaksi terakhirnya.
- **BR-TRX-13** **Bayar kasbon lama sekaligus** saat belanja baru dalam satu layar bayar. Total yang harus dibayar = belanja + kasbon yang dilunasi; uang tunai yang diterima mencakup keduanya dan dihitung satu kali pada uang seharusnya laci.
- **BR-TRX-14** Harga di transaksi adalah **salinan saat transaksi** (snapshot); perubahan harga kemudian tidak mengubah transaksi lama.
- **BR-TRX-15** Nomor struk `{kode perangkat}-{urutan}` (contoh A1-000123), unik saat offline.
- **BR-TRX-16** Transaksi tidak pernah dihapus; koreksi melalui pembatalan, retur, atau penyesuaian.
- **BR-TRX-17** Setiap transaksi mencatat toko, laci, sesi, perangkat, pengguna, waktu kejadian, dan waktu diterima server.
- **BR-TRX-18** Pembulatan harga total transaksi **tidak dipakai**; harga warung sudah bulat per barang.
- **BR-TRX-19** **Invarian tunai penjualan** (Model_data 14.1): uang tunai bersih yang diterima sebuah transaksi (`cash_received − change_given`) sama dengan jumlah pembayaran tunainya ditambah kasbon yang dibayar tunai di layar bayar yang sama. Transaksi yang melanggarnya ditolak sebagai galat klien (`INVARIANT_VIOLATION`), tidak dibulatkan diam-diam.

## 9. Kembalian Receh
Contoh: total Rp24.500, dibayar Rp30.000, kembalian Rp5.500.
- **BR-KMB-01** Setelah uang diterima diketik, bila kembalian mengandung receh (di bawah kelipatan pembulatan kembalian, bawaan Rp1.000; pilihan Rp500/Rp1.000. Contoh: kembalian Rp5.500 dengan kelipatan Rp1.000 mengandung receh Rp500; dengan kelipatan Rp500 tidak ada receh sehingga pilihan tidak muncul), muncul pilihan:
  1. **Kembalian pas** (Rp5.500).
  2. **Dibulatkan** (Rp5.000); Rp500 dicatat sebagai **pembulatan kembalian**.
  3. **Rp5.000 + barang pengganti** dari daftar barang receh.
  4. **Simpan sebagai saldo** pelanggan (bila pelanggan dipilih).
- **BR-KMB-02** Barang pengganti ditambahkan ke nota sebagai penjualan dan stoknya berkurang. Bila harganya tidak persis sama dengan sisa, sistem menghitung kekurangan/kelebihan dan menyesuaikan kembalian.
- **BR-KMB-03** Pilihan otomatis terpilih sesuai **preferensi pelanggan** ("mau receh"/"tidak mau receh") atau bawaan toko, sehingga tidak menambah ketukan.
- **BR-KMB-04** Pengaturan toko: pembulatan kembalian aktif/tidak, kelipatan, dan pencatatan pembulatan sebagai **pendapatan lain** atau **biaya promosi** (bawaan: pendapatan lain).
- **BR-KMB-05** **Potongan kecil**: bila pembeli kurang bayar sedikit (≤ batas, bawaan Rp1.000) dan diikhlaskan, dicatat sebagai potongan dengan alasan "diikhlaskan", bukan kasbon.
- **BR-KMB-06** Pembulatan dan potongan selalu tercatat sebagai baris tersendiri dan tidak pernah dihapus diam-diam.
- **BR-KMB-07** Pemilik menentukan daftar barang receh; aplikasi menyarankan barang dengan harga jual ≤ Rp1.000.

## 10. Kasbon dan Buku Pelanggan
- **BR-KAS-01** Semua peran boleh mencatat kasbon selama saldo kasbon pelanggan **di bawah batas** (per pelanggan, bawaan dari pengaturan toko).
- **BR-KAS-02** Melewati batas: peringatan; anggota tanpa izin memerlukan persetujuan PIN.
- **BR-KAS-03** Pelanggan cepat dibuat hanya dengan nama.
- **BR-KAS-04** Pembayaran kasbon dapat diterima **siapa pun yang sedang jaga**; tunai masuk ke **laci sesi aktif** penerima.
- **BR-KAS-05** Bayar **sebagian** atau lunas, dengan bukti (struk/foto opsional).
- **BR-KAS-06** Pembayaran sebagian melunasi **utang tertua lebih dulu (FIFO)**, kecuali kasir memilih utang tertentu.
- **BR-KAS-07** Kasbon dapat diberi **jatuh tempo** (bawaan: tanpa jatuh tempo; pilihan cepat 7/14/30 hari); lewat jatuh tempo ditandai "Terlambat".
- **BR-KAS-08** Setiap kasbon mencatat tanggal, isi belanjaan, jumlah, sisa, pemberi, penerima tiap pembayaran, dan laci.
- **BR-KAS-09** **Pemutihan** sisa kasbon hanya oleh Pemilik, dengan alasan; dicatat sebagai kerugian piutang.
- **BR-KAS-10** Daftar pelanggan berutang dapat diurutkan dari terbesar atau terlama; ringkasan total piutang dan **umur piutang**.
- **BR-KAS-11** **Kartu piutang** dan **pengingat tagih** dikirim lewat tombol WhatsApp (pesan siap kirim); **nota tagihan** dapat dicetak.
- **BR-KAS-12** **Saldo pelanggan** bertambah dari lebih bayar, sisa kembalian, atau setoran prabayar; dipakai otomatis sebagai pilihan bayar di belanja berikutnya. Bila pelanggan juga punya kasbon, aplikasi menawarkan saling potong.
- **BR-KAS-13** Saldo pelanggan dapat dicairkan tunai dari laci aktif (dengan izin berjualan) dan tercatat di buku pelanggan.
- **BR-KAS-14** **Deposit wadah** (tabung/galon/krat) tercatat di buku pelanggan dan dikembalikan saat wadah kembali.
- **BR-KAS-15** Buku pelanggan adalah satu catatan debit/kredit; saldo kasbon, saldo pelanggan, dan deposit dihitung terpisah per jenis.

## 11. Pelanggan
- **BR-PLG-01** Data: nama panggilan (wajib), telepon, alamat singkat, catatan, tipe pelanggan, preferensi receh, tanggal lahir/hari spesial (opsional).
- **BR-PLG-02** Riwayat belanja, barang yang sering dibeli, total belanja, total kasbon, saldo, dan deposit per pelanggan.
- **BR-PLG-03** Nomor telepon dinormalkan ke format internasional (08xx → 628xx) untuk tautan WhatsApp.
- **BR-PLG-04** Pengingat hari spesial (opsional) tampil di "Hari ini" dengan tombol ucapan WhatsApp.
- **BR-PLG-05** **Anonimisasi** (permintaan hapus data pribadi, UU PDP): pemilik dapat menganonimkan pelanggan. Nama menjadi "Pelanggan dihapus"; telepon, alamat, catatan, hari spesial, dan preferensi dikosongkan. Riwayat transaksi, kasbon, saldo, dan deposit tetap karena catatan keuangan bersifat tambah-saja; pelanggan tidak muncul lagi di pencarian. Pembersihan juga berlaku pada salinan nama, telepon, alamat, dan catatan pelanggan itu di `master_changes`, `audit_log`, `unmet_request_events` serta `sales.buyer_name` dan `sales.note` yang terhubung ke pelanggan tersebut; nilai lama tidak disimpan. Ini satu-satunya pengecualian atas sifat tambah-saja, dilakukan server dan dicatat tanpa nilai lama. Nama pembeli cepat yang tidak terhubung ke pelanggan tidak ikut dibersihkan. Salinan di perangkat diperbarui saat sinkron.

## 12. Produk
- **BR-PRD-01** Data: nama, kode singkat, kategori & sub-kategori (urutan manual), merek, foto, deskripsi singkat, tag (promo, titipan, musiman), status aktif.
- **BR-PRD-02** Barang dengan/tanpa barcode; **banyak barcode per produk**; barcode toko untuk barang tanpa barcode.
- **BR-PRD-03** **Duplikasi produk** untuk varian cepat.
- **BR-PRD-04** **Arsipkan** produk tanpa menghapus riwayat; produk arsip tidak tampil di kasir.
- **BR-PRD-05** **Impor/ekspor** produk dari/ke Excel/CSV, dengan pratinjau dan laporan baris gagal.
- **BR-PRD-06** Stok minimum, stok target, favorit, barang receh, lokasi rak.
- **BR-PRD-07** Barcode tak dikenal: anggota berizin mendaftarkan langsung; lainnya diarahkan cari manual atau "Catat sebagai barang dicari".
- **BR-PRD-08** Jenis produk: **barang stok**, **barang titipan**, **barang isi ulang**, **wadah**, **jasa** (tanpa stok), **layanan PPOB** (tanpa stok).

## 13. Satuan dan Konversi
- **BR-SAT-01** Satuan dasar per produk dan satuan di atasnya dengan faktor konversi (contoh: 1 slop = 10 bungkus = 120 batang, dengan 1 bungkus = 12 batang).
- **BR-SAT-02** Stok disimpan sebagai **bilangan bulat dalam satuan terkecil** (pcs, batang, gram, mililiter); tampilan memakai satuan yang nyaman ("3 dus 5 pcs", "2,5 kg").
- **BR-SAT-03** Harga jual dan harga beli terpisah per satuan.
- **BR-SAT-04** Barang timbang: kasir mengetik berat atau nominal rupiah; tombol cepat sesuai **langkah ketukan** produk (bawaan 0,25 kg). Total baris = jumlah gram × harga per kg ÷ 1.000, **dibulatkan ke rupiah terdekat sekali per baris**. Bila kasir mengetik nominal rupiah, total baris = nominal itu dan berat = nominal × 1.000 ÷ harga per kg, dibulatkan ke gram terdekat (contoh: Rp10.000 pada Rp14.000/kg → 714 g, total Rp10.000).

## 14. Harga
- **BR-HRG-01** **Harga eceran** per satuan (bawaan).
- **BR-HRG-02** **Harga grosir bertingkat** per satuan berdasarkan jumlah beli.
- **BR-HRG-03** **Daftar harga per tipe pelanggan** (Umum, Langganan, Reseller), masing-masing boleh punya tingkat grosir.
- **BR-HRG-04** **Harga khusus per pelanggan** untuk barang tertentu.
- **BR-HRG-05** **Harga promo berjangka** dengan mulai dan selesai otomatis.
- **BR-HRG-06** Urutan penentuan harga: (1) harga khusus pelanggan bila ada; bila tidak, (2) harga **terendah** di antara promo aktif, daftar harga tipe pelanggan (dengan tingkatnya), dan harga eceran (dengan tingkatnya).
- **BR-HRG-07** **Ubah harga massal**: per kategori, supplier, pencarian, atau centang; naik/turun Rupiah atau persen atau tetapkan; dibulatkan ke atas ke kelipatan (Rp50/Rp100/Rp500); pratinjau lama → baru; dapat dibatalkan 24 jam; menawarkan cetak label.
- **BR-HRG-08** **Riwayat perubahan** harga jual dan harga beli per produk.
- **BR-HRG-09** **Peringatan** bila harga jual di bawah harga modal.
- **BR-HRG-10** **Rekomendasi harga jual** dari target margin (contoh: modal Rp2.000, margin 15% → saran Rp2.400 setelah dibulatkan Rp100). Rumus: harga = modal ÷ (1 − margin), dibulatkan ke atas ke kelipatan pembulatan; margin = (harga − modal) ÷ harga (Rp2.000 ÷ 0,85 = Rp2.352,94 → Rp2.400).

## 15. Harga Modal
- **BR-HPP-01** Cara hitung harga modal bawaan: **harga beli terakhir**.
- **BR-HPP-02** Pemilik dapat mengganti ke **rata-rata tertimbang**; berlaku mulai tanggal diganti, laporan lama tidak berubah.
- **BR-HPP-03** Harga modal per satuan dasar disimpan dengan presisi **1/100 rupiah** (contoh Rp25.000 per 12 pcs = Rp2.083,33/pcs) dan baru dibulatkan di tampilan.
- **BR-HPP-04** Laba baris = total baris − jumlah satuan dasar × harga modal yang berlaku saat transaksi.
- **BR-HPP-05** Diskon dan ongkir pembelian dibagi ke barang sebanding nilainya dan masuk ke harga modal.
- **BR-HPP-06** **Modal yang berlaku saat transaksi.** Metode beli terakhir: modal dengan waktu berlaku (waktu kejadian barang masuk final) terakhir yang tidak lebih baru dari waktu kejadian penjualan. Metode rata-rata: modal rata-rata menurut urutan akuntansi server (`server_seq`) saat penjualan diterima. Nilai disimpan di baris penjualan dan tidak berubah lagi.
- **BR-HPP-07** **Tanpa penghitungan ulang.** Koreksi atau penolakan harga beli hanya memengaruhi modal dan stok untuk penjualan sesudahnya; laba penjualan yang sudah tercatat tidak dihitung ulang (konsisten dengan BR-HPP-02).

## 16. Barang Masuk dan Supplier
- **BR-BMS-01** Data supplier: nama, kontak, nama sales yang biasa datang, hari kunjungan.
- **BR-BMS-02** Barang masuk mencatat supplier, barang, satuan, jumlah, harga beli, diskon, ongkir, foto nota; **lunas** atau **tempo**.
- **BR-BMS-03** Barang masuk oleh Pemilik/Kerabat langsung berlaku. Oleh Pegawai: stok langsung bertambah, harga beli menunggu persetujuan; ditolak/dikoreksi → stok dan modal disesuaikan.
- **BR-BMS-04** **Terima parsial**: pesanan ke supplier dapat diterima bertahap; sisa tetap terbuka.
- **BR-BMS-05** Harga beli otomatis memperbarui harga modal (sesuai cara hitung) dan margin; bila margin turun di bawah target, barang ditandai untuk ditinjau harganya.
- **BR-BMS-06** **Riwayat harga beli per supplier** untuk membandingkan.
- **BR-BMS-07** **Utang supplier**: jatuh tempo, bayar sebagian, riwayat, pengingat H-3.
- **BR-BMS-08** Pembayaran supplier dari laci aktif, dari luar laci, atau gabungan. Bila laci kurang, Pemilik dapat menambah dari uang pribadi, tercatat sebagai **pinjaman pribadi ke usaha** di pos pemilik. Pegawai tidak dapat memakai uang pribadi pemilik; sisanya tetap utang.
- **BR-BMS-09** **Retur ke supplier** (rusak/kedaluwarsa) mengurangi stok dan menjadi **klaim**: potong utang, uang kembali, atau tukar barang.
- **BR-BMS-10** **Pesanan ke supplier** dapat dikirim lewat tombol WhatsApp atau dicetak.
- **BR-BMS-11** **Sales kanvas**: tukar barang kedaluwarsa dengan barang baru dicatat sebagai retur + barang masuk bernilai nol selisih; barang titipan sales mengikuti aturan barang titipan.

## 17. Stok
- **BR-STK-01** Setiap perubahan stok tercatat sebagai **mutasi** (siapa, kapan, kenapa); stok dihitung dari mutasi.
- **BR-STK-02** **Stok minus** bawaan diizinkan; barang ditandai dan masuk daftar koreksi. Pemilik dapat mematikannya; bila mati, penjualan barang berstok 0 memerlukan persetujuan PIN.
- **BR-STK-03** **Penyesuaian stok** dengan alasan: rusak, hilang, kedaluwarsa, **dikonsumsi sendiri**. Dikonsumsi sendiri dicatat sebagai **konsumsi barang sendiri** di pos pemilik senilai harga modal, bukan stok hilang. Barang rusak, hilang, dan kedaluwarsa yang dibuang dicatat sebagai **kerugian** sebesar harga modalnya.
- **BR-STK-04** **Stok opname** per kategori atau **bergilir** (beberapa barang per hari, dipilih otomatis dari yang paling lama tidak dihitung dan yang bertanda mencurigakan); toko tetap berjualan; selisih dihitung terhadap stok pada saat barang dihitung.
- **BR-STK-05** Pegawai menghitung buta; hasil opname pegawai berlaku setelah disetujui.
- **BR-STK-06** **Kedaluwarsa** dilacak untuk barang yang ditandai "lacak kedaluwarsa" (contoh susu, roti, mi instan). Barang masuk barang tersebut mencatat tanggal kedaluwarsa per batch. Penjualan mengurangi batch paling cepat kedaluwarsa (**FEFO**). Pengingat bawaan H-7.
- **BR-STK-07** **Daftar kulakan otomatis** dari stok ≤ minimum, saran = stok target − stok (bawaan target 2 × minimum), dibulatkan ke satuan beli terakhir, dikelompokkan per supplier; dapat dicetak, diunduh, dikirim lewat WhatsApp, atau dijadikan barang masuk.
- **BR-STK-08** **Selisih stok mencurigakan**: barang ditandai bila terpenuhi salah satu **tanda**: (T1) selisih negatif di ≥ 2 dari 3 opname terakhir; (T2) nilai selisih negatif pada satu opname ≥ ambang (bawaan Rp20.000). Tingkat: **rendah** = tepat satu tanda; **sedang** = T1 dan T2 terpenuhi bersamaan; **tinggi** = selisih negatif di 3 dari 3 opname terakhir dan total nilai selisihnya ≥ ambang.
- **BR-STK-09** Tanda bersifat **saran, bukan tuduhan**: aplikasi menampilkan kemungkinan penyebab netral (salah satuan/konversi, barang titipan tercampur, konsumsi sendiri tidak dicatat, barang rusak tidak dicatat, salah input kulakan, kehilangan) dan saran tindakan. Rincian per penjaga hanya terlihat Pemilik.

## 18. Barang Isi Ulang dan Wadah
- **BR-ISI-01** Barang isi ulang dihubungkan ke barang wadah; punya harga isi dan harga wadah.
- **BR-ISI-02** Penjualan: **Tukar isi** (isi −1, wadah kosong +1, bayar isi), **Beli baru** (isi −1, bayar isi + wadah), atau **Pinjam dengan deposit** (isi −1, bayar isi + deposit; deposit dicatat di buku pelanggan).
- **BR-ISI-03** Wadah kembali dari pinjaman → wadah kosong +1, deposit dikembalikan (tunai dari laci aktif atau ke saldo pelanggan).
- **BR-ISI-04** Kulakan ke agen mencatat isi penuh diterima dan wadah kosong diserahkan.
- **BR-ISI-05** Laporan: isi penuh, wadah kosong, wadah dipinjam pelanggan, total wadah milik toko.

## 19. Barang Titipan (Konsinyasi)
- **BR-TTP-01** Barang titipan dihubungkan ke **penitip** dan memiliki harga jual dan **harga setor** per satuan.
- **BR-TTP-02** **Barang masuk titipan** dicatat per penitip; barang titipan bukan milik toko dan tidak masuk nilai persediaan toko.
- **BR-TTP-03** **Setoran**: saat penitip datang, kasir menghitung sisa; sistem menghitung terjual = masuk − sisa (dibandingkan dengan penjualan tercatat) dan **setoran = terjual × harga setor**. Selisih antara terjual hitungan dan tercatat ditampilkan.
- **BR-TTP-04** Setoran dibayar dari laci aktif (buku kas kategori "setoran titipan") atau luar laci. Sisa dapat **diretur** ke penitip atau dilanjutkan.
- **BR-TTP-05** Laba titipan = harga jual − harga setor. Laporan per penitip.

## 20. Produk Layanan (PPOB) dan Jasa
- **BR-PPB-01** PPOB **hanya pencatatan**, tanpa integrasi ke penyedia. Pulsa, paket data, token, tagihan (PLN, air, BPJS, internet), top up e-wallet dicatat sebagai produk layanan dengan harga jual dan harga beli.
- **BR-PPB-02** Nominal dapat diketik saat transaksi untuk layanan bernominal bebas (contoh tagihan); harga jual = nominal + biaya admin toko. Untuk layanan bernominal bebas, harga beli = nominal sehingga saldo PPOB berkurang sebesar nominal dan biaya admin toko menjadi laba; layanan bernominal tetap (mis. pulsa) memakai harga beli yang diatur pada produk.
- **BR-PPB-03** Nomor pelanggan/token bersifat opsional dan dicetak di struk bila diisi.
- **BR-PPB-04** **Saldo PPOB** per penyedia: isi saldo menambah (dari laci = buku kas, atau dari luar laci), setiap penjualan layanan mengurangi sebesar harga beli. Peringatan saldo rendah (ambang per penyedia).
- **BR-PPB-05** **Tarik tunai**: pelanggan mentransfer ke rekening toko sebesar X; toko memberi tunai X − biaya admin (atau X, dengan admin dibayar tunai terpisah). Laci berkurang sebesar tunai yang diberikan (X − admin; pada varian admin dibayar tunai terpisah, selisih bersihnya sama); pendapatan = biaya admin, dicatat sebagai pendapatan lain, bukan omzet. Dicatat dari layar jasa sendiri (`cash_services`).
- **BR-PPB-06** **Transfer tunai**: pelanggan membayar tunai X + biaya admin; toko mentransfer X dari rekening toko. Laci bertambah X + admin; pendapatan = biaya admin, dicatat sebagai pendapatan lain, bukan omzet.
- **BR-PPB-07** **Jasa** (fotokopi, cetak) dijual sebagai produk tanpa stok.
- **BR-PPB-08** Tarik tunai dan transfer tunai memerlukan izin `cash_service`; anggota tanpa izin tidak melihat menu Jasa tunai.

## 21. Buku Kas (Uang Masuk dan Keluar Laci)
- **BR-KAS-K01** Semua uang masuk/keluar laci di luar penjualan dicatat di **buku kas** dengan kategori, nominal, keterangan, dan pencatat.
- **BR-KAS-K02** Kategori keluar: **kas keluar harian** (es batu, kurir, belanja kecil), **bayar supplier/sales**, **pengeluaran operasional** (listrik, sewa, gaji pegawai, plastik, kardus, lainnya; kategori dapat ditambah), **setoran titipan**, **isi saldo PPOB**, **pindah ke laci lain**, **pengambilan pemilik**.
- **BR-KAS-K03** Kategori masuk: **tambah uang/modal receh**, **pindah dari laci lain**, **setoran modal pemilik**, **kas masuk lain**.
- **BR-KAS-K04** Izin mengikuti bagian 3. Tambah uang oleh Pegawai memerlukan persetujuan agar tidak menutupi kekurangan.
- **BR-KAS-K05** Tukar receh dengan pihak luar tidak mengubah jumlah uang dan tidak perlu dicatat.
- **BR-KAS-K06** Pindah antar laci tercatat sebagai pasangan keluar/masuk dengan satu nomor pemindahan.
- **BR-KAS-K07** Foto nota dapat dilampirkan.
- **BR-KAS-K08** **Laba rugi sederhana** = laba kotor − pengeluaran operasional − kerugian (barang dibuang, pemutihan) + pendapatan lain (pembulatan kembalian, biaya admin jasa dan tarik/transfer tunai) − potongan kecil − biaya promosi (BR-KMB-04, bila akun pembulatan dipilih "biaya promosi"). Rumus rinci dan pengurangan pajak ada di Model_data bagian 14; pajak hanya informasi di struk dan laporan, tidak dikurangkan dari omzet maupun laba (keputusan pemilik produk, 4 Desember 2026; lihat README.md).

## 22. Pos Pemilik (Pemisah Uang Pribadi dan Usaha)
- **BR-PMK-01** Hanya Pemilik yang dapat mencatat dan melihat pos pemilik.
- **BR-PMK-02** Jenis: **gaji pemilik**, **pengambilan pribadi**, **konsumsi barang sendiri** (dinilai harga modal), **setoran modal**, **pinjaman pribadi ke usaha** dan pengembaliannya.
- **BR-PMK-03** Pengambilan dari laci tercatat sekaligus di buku kas laci dan di pos pemilik. Bila diambil dari laci pegawai, Pemilik memasukkan PIN di perangkat itu, dan rekap pegawai menampilkan "Diambil pemilik", sehingga tidak menjadi selisih pegawai.
- **BR-PMK-04** Pengambilan pribadi dan gaji pemilik **bukan biaya operasional** dan tidak mengurangi laba rugi.
- **BR-PMK-05** Laporan **"Uang yang aman diambil"** = laba bersih bulan berjalan − utang supplier jatuh tempo sampai akhir bulan − perkiraan kebutuhan kulakan (nilai daftar kulakan saat ini) − pengambilan bulan ini; tidak pernah ditampilkan negatif (minimal Rp0, dengan keterangan). **Pengambilan** di rumus ini = pengambilan pribadi + gaji pemilik; konsumsi barang sendiri tidak ikut dan ditampilkan terpisah.
- **BR-PMK-06** **Peringatan lembut** bila total pengambilan (pribadi + gaji pemilik) bulan ini melebihi laba bersih bulan ini: "Pengambilan bulan ini lebih besar dari laba. Modal usaha mulai berkurang."
- **BR-PMK-07** **Grafik modal usaha** per bulan: setoran modal + laba bersih − pengambilan & gaji pemilik, kumulatif.
- **BR-PMK-08** Di bawah angka "Uang yang aman diambil" selalu tampil dua pembanding: **Kas tunai di laci** dan **Kasbon belum tertagih**. Bila aman diambil lebih besar dari kas tunai di laci, tampil keterangan "Sebagian untung ada di kasbon atau rekening, bukan di laci". Angka tidak dipotong otomatis karena saldo rekening toko tidak dicatat aplikasi.

## 23. Retur Penjualan dan Pembatalan
- **BR-RTR-01** Retur dipilih dari riwayat: barang dan jumlah, tidak melebihi sisa yang belum diretur.
- **BR-RTR-02** Retur dan pembatalan memerlukan izin atau persetujuan PIN, dengan alasan wajib.
- **BR-RTR-03** Batas waktu retur bawaan 7 hari; anggota berizin dapat melanjutkan di luar batas.
- **BR-RTR-04** Nilai retur memakai harga yang dibayar pada transaksi asli (setelah diskon); harga grosir tidak dihitung ulang.
- **BR-RTR-05** Pengembalian uang: mengurangi kasbon lebih dulu, lalu tunai dari laci aktif atau ke **saldo pelanggan** (pilihan pembeli); QRIS/transfer dikembalikan di luar laci.
- **BR-RTR-06** Kondisi: kembali ke rak (stok +) atau rusak (stok + lalu dibuang sebagai kerugian).
- **BR-RTR-07** Tukar barang = retur + transaksi baru.
- **BR-RTR-08** Barang pengganti receh, pembulatan, dan potongan kecil tidak ikut diretur.
- **BR-VOD-01** Pembatalan seluruh transaksi membuat catatan pembalik untuk stok, uang laci, kasbon, saldo pelanggan, dan deposit. Transaksi asli tetap ada dengan label "Dibatalkan".

## 24. Laporan
- **BR-LAP-01** **Ringkasan harian satu layar** ("Hari ini"): omzet, laba, kas di laci, kasbon baru, barang menipis, kemajuan target, peringatan.
- **BR-LAP-02** Penjualan & laba: harian/mingguan/bulanan, per produk, per kategori, **per jam**, **per kasir**, per metode bayar; **margin** per produk dan kategori; produk terlaris dan **lambat laku (stok mati)**.
- **BR-LAP-03** Laci & kas: per sesi/segmen/laci, selisih, buku kas, pembatalan, retur, pembulatan, potongan kecil, rekonsiliasi QRIS.
- **BR-LAP-04** Stok: stok saat ini, **nilai persediaan**, menipis, minus, kedaluwarsa dekat, dibuang, retur, opname, tanda selisih mencurigakan, wadah.
- **BR-LAP-05** Piutang & utang beserta **umurnya**; saldo pelanggan dan deposit wadah.
- **BR-LAP-06** Titipan per penitip; PPOB per penyedia dan saldonya.
- **BR-LAP-07** **Laba rugi sederhana** dan **pos pemilik** (khusus Pemilik).
- **BR-LAP-08** Pembulatan kembalian per hari/bulan, barang pengganti receh terbanyak, pengaruhnya ke margin.
- **BR-LAP-09** Barang dicari tidak ada (peringkat dan perkiraan omzet hilang); pencapaian target.
- **BR-LAP-10** Ekspor **Excel** dan **PDF**.
- **BR-LAP-11** Rekap pribadi per orang; Pegawai/Pembantu tidak melihat laba, harga modal, atau selisih kecuali diizinkan.
- **BR-LAP-12** Laporan mengikuti **hari buku** toko dan menampilkan keterangan bila ada perangkat yang belum sinkron.

## 25. Barang Dicari Tapi Tidak Ada
- **BR-DCR-01** Tombol satu ketuk di kasir: "Barang dicari tidak ada". Isian: nama (ketik bebas atau pilih produk yang stoknya habis), jumlah, foto opsional, nama pelanggan opsional.
- **BR-DCR-02** Saat mengetik, aplikasi menyarankan catatan sebelumnya; **penggabungan dilakukan manual** (tidak ada pencocokan otomatis).
- **BR-DCR-03** Frekuensi dihitung; peringkat 7, 30, dan 90 hari.
- **BR-DCR-04** Status: baru, dipertimbangkan, sudah tersedia, ditolak.
- **BR-DCR-05** Satu ketuk jadikan **produk baru** atau masukkan ke **daftar kulakan**.
- **BR-DCR-06** Permintaan atas produk yang ada di katalog tetapi stoknya habis dihitung sebagai **penjualan hilang**; perkiraan omzet hilang = jumlah dicari × harga jual. Untuk barang di luar katalog, perkiraan memakai harga yang diisi (opsional).
- **BR-DCR-07** Saat status "sudah tersedia", aplikasi menampilkan tombol WhatsApp ke pelanggan yang meminta.
- **BR-DCR-08** Laporan mingguan: perkiraan omzet hilang dan barang paling layak dikulak.

## 26. Mode Cek Harga
- **BR-CEK-01** Layar tanpa keranjang: scan atau ketik; menampilkan harga di semua satuan, tingkat grosir, harga sesuai tipe pelanggan, stok, dan lokasi rak.
- **BR-CEK-02** Tidak membuat transaksi dan tidak mengubah stok.
- **BR-CEK-03** Harga beli dan margin hanya untuk anggota berizin.
- **BR-CEK-04** Tombol "Tambah ke keranjang".
- **BR-CEK-05** **Layar pelanggan**: perangkat dapat dikunci dalam mode cek harga tampilan besar (tablet di rak/pintu) tanpa akses menu; keluar dengan PIN anggota berizin.
- **BR-CEK-06** Pencarian tanpa hasil menawarkan "Catat sebagai barang dicari tidak ada".

## 27. Target Harian dan Bulanan
- **BR-TGT-01** Target omzet, laba kotor, dan jumlah transaksi per hari dan per bulan; dapat dimatikan.
- **BR-TGT-02** Saran target otomatis dari rata-rata hari yang sama pada 4 minggu sebelumnya.
- **BR-TGT-03** Target berbeda untuk hari biasa, akhir pekan, dan musim ramai (rentang tanggal).
- **BR-TGT-04** Indikator kemajuan di layar utama: hijau (≥ 100%), kuning (70–99%), merah (< 70%), selalu disertai teks persentase. Persentase dibulatkan ke bawah (contoh: 2.450.000 ÷ 2.000.000 = 122,5% → "122%").
- **BR-TGT-05** Ringkasan akhir hari: tercapai/belum dan selisihnya, dengan bahasa penyemangat yang tidak menekan.
- **BR-TGT-06** Target laba hanya terlihat anggota yang boleh melihat laba.

## 28. Mode Sederhana dan Tutorial
- **BR-MOD-01** Mode sederhana: grid favorit besar, keranjang, tombol Bayar, struk; menu lain di balik "Lainnya". Beranda mode sederhana memuat paling banyak 5 tombol: JUAL, KASBON & SALDO, BARANG MASUK, CEK HARGA, TUTUP LACI (UI-UX prinsip 8). Di atas tombol tampil kartu ringkasan (bukan tombol): untung hari ini dan uang aman diambil bagi anggota yang boleh melihat laba, atau penjualan hari ini bagi yang lain. Huruf dan tombol lebih besar.
- **BR-MOD-02** Diatur per anggota; satu ketuk pindah ke mode lengkap (bila diizinkan pemilik).
- **BR-MOD-03** Di layar kasir, diskon, ubah harga, ganti satuan, dan tahan transaksi berada di menu "⋯" pada item/keranjang (tanpa tekan lama).
- **BR-TUT-01** Tur pertama dengan sorotan langkah demi langkah saat aplikasi pertama dibuka; tombol "Lewati" selalu ada.
- **BR-TUT-02** **Data latihan** terpisah total: transaksi latihan tidak masuk laporan, tidak mengubah stok, tidak disinkron ke data nyata, ditandai pita "LATIHAN".
- **BR-TUT-03** Tantangan berurutan: tambah produk, jual, terima uang, catat kasbon, cetak struk.
- **BR-TUT-04** Tutorial per modul dapat diulang dari menu Bantuan; panduan bergambar/video pendek untuk fitur sulit.
- **BR-TUT-05** Data latihan dapat dihapus sekali ketuk.

## 29. Suara Kasir dan Label Harga
- **BR-SRA-01** Aplikasi dapat mengucapkan total dan kembalian dalam bahasa Indonesia; diatur per perangkat.
- **BR-SRA-02** Tanpa suara Indonesia di perangkat, tampil panduan; transaksi tetap berjalan.
- **BR-LBL-01** Label harga rak dicetak di printer struk: nama, harga per satuan, harga grosir, barcode (barcode toko untuk barang tanpa barcode).

## 30. Struk, Cetak, dan WhatsApp
- **BR-STR-01** Printer thermal **58 mm dan 80 mm** lewat Bluetooth (BLE) di Chrome Android; printer Bluetooth klasik dan USB lewat **cetak dari browser** atau aplikasi perantara cetak.
- **BR-STR-02** Sebelum toko memakai fitur cetak, printer diuji (BLE atau klasik) dari menu Pengaturan > Printer > Uji printer.
- **BR-STR-03** **Template struk**: nama toko, alamat, logo, kalimat penutup, tampil/sembunyikan kasir dan pelanggan.
- **BR-STR-04** **Struk digital**: teks lewat tombol WhatsApp, atau gambar lewat menu bagikan perangkat.
- **BR-STR-05** Cetak ulang struk; cetak nota tagihan kasbon, daftar kulakan, label harga.
- **BR-WA-01** WhatsApp **hanya lewat tautan wa.me**: aplikasi menyiapkan pesan, pengguna menekan kirim sendiri. Tidak ada pengiriman otomatis.
- **BR-WA-02** Dipakai untuk: struk, pengingat tagih, kartu piutang, kabar barang dicari tersedia, pesanan ke supplier, undangan perangkat, ucapan hari spesial.

## 31. Notifikasi
- **BR-NTF-01** Notifikasi aplikasi ke Pemilik (dan Kerabat bila diatur): transaksi bernilai besar (ambang), kasbon baru, selisih kas besar, pembatalan/retur, stok menipis, kedaluwarsa dekat, kasbon jatuh tempo/terlambat, utang supplier jatuh tempo, saldo PPOB rendah, selisih rekonsiliasi QRIS, catatan tertunda atau "Perlu ditinjau" baru, ringkasan harian.
- **BR-NTF-02** Setiap jenis notifikasi dapat dinyalakan/dimatikan.

## 32. Offline dan Sinkronisasi
- **BR-OFF-01** Semua fitur kasir berjalan tanpa internet. Pengecualian (online saja) tercantum di matriks Tech_stack bagian 12.
- **BR-OFF-02** **Fakta transaksi** (penjualan, pembayaran, mutasi stok, buku kas, buku pelanggan, pos pemilik) disimpan sebagai **kejadian tambah-saja**; koreksi lewat kejadian pembalik.
- **BR-OFF-03** Setiap kejadian punya **ID unik dari perangkat**, ID perangkat, dan ID pengguna.
- **BR-OFF-04** Server hanya menyimpan ID yang belum ada; kiriman ulang **tidak menghasilkan data ganda**.
- **BR-OFF-05** Antrean dihapus hanya setelah server mengonfirmasi.
- **BR-OFF-06** Sinkron otomatis saat online.
- **BR-OFF-07** **Data master** (produk, harga, pelanggan, pengaturan) dapat diubah **offline**; konflik diselesaikan **per kolom**: perubahan terakhir yang diterima server menang, dan riwayat perubahan disimpan.
- **BR-OFF-08** Stok minus dan batas kasbon yang terlampaui karena offline tetap sah dan ditandai saat sinkron.
- **BR-OFF-09** **Urutan akuntansi** ditentukan server saat menerima. Jam perangkat tidak dipercaya mentah: perangkat menyimpan selisih jamnya terhadap server dari kontak terakhir dan memakai **waktu terkoreksi** untuk hari buku. Bila jam perangkat terdeteksi diubah, server memakai waktu diterima dan menandai transaksi.
- **BR-OFF-10** Perangkat boleh offline maksimal **7 hari**.
- **BR-OFF-11** Catatan yang ditolak server tampil di menu "Perlu perhatian" sebagai **catatan tertunda**. Server hanya menolak: perangkat dicabut; toko terkunci untuk catatan yang dibuat setelah perangkat tahu toko terkunci (BR-TOK-05); struktur tidak valid atau melanggar invarian (BR-TRX-19); izin khusus pemilik dipakai non-pemilik. Fakta uang yang sudah terjadi di dunia nyata tidak ditolak karena penyetuju atau izin tidak sah, jam salah, sesi ganda, atau nomor struk bentrok: catatan **diterima dan diberi tanda "Perlu ditinjau"** beserta alasannya.
- **BR-OFF-12** Status koneksi dan jumlah antrean selalu tampil sebagai tulisan.
- **BR-OFF-13** Saldo laci, stok, dan kasbon di perangkat lain diperbarui hampir seketika saat online: paling lambat satu siklus sinkron, 30 detik setelah diterima server (NFR-PRF-11).
- **BR-OFF-14** **Penyelesaian catatan tertunda** hanya oleh Pemilik (langkah PIN server): (a) **Terima apa adanya** (melewati validasi, tercatat di log), (b) **Perbaiki dan kirim ulang** (klien membuat catatan baru yang merujuk catatan lama), atau (c) **Buang dengan alasan**. Catatan tertunda bernilai tunai tampil sebagai baris "Catatan tertunda Rp..." di laporan laci dan ikut menjelaskan selisih sampai diselesaikan.
- **BR-OFF-15** Nomor struk bentrok dengan ID berbeda tidak ditolak: server menambahkan akhiran `-R` dan menandai "Perlu ditinjau".

## 33. Perangkat dan Platform
- **BR-DEV-01** Perangkat utama **HP Android** (Chrome); tablet Android didukung penuh dengan tata letak lebar.
- **BR-DEV-02** Aplikasi dipasang sebagai **PWA** dari Chrome.
- **BR-DEV-03** iPhone **didukung sebisanya** (kasir dasar dan struk digital, tanpa cetak Bluetooth langsung) dan harus dipasang ke layar utama agar data tidak terhapus.
- **BR-DEV-04** Pembungkus aplikasi native (khusus Android) hanya dipertimbangkan bila uji printer gagal atau ada kebutuhan yang tidak bisa dipenuhi PWA.
- **BR-DEV-05** Pintasan keyboard di desktop (F2 cari, F4 tahan, F9 bayar, Esc batal); mode layar penuh; mode satu tangan di HP.

## 34. Keamanan dan Data
- **BR-DAT-01** **Backup otomatis** harian ke cloud; **ekspor manual** semua data ke Excel oleh Pemilik.
- **BR-DAT-02** **Log aktivitas**: siapa mengubah apa dan kapan, dapat dilihat Pemilik.
- **BR-DAT-03** **Hapus data akun** atas permintaan Pemilik melalui admin, setelah masa simpan yang diwajibkan hukum (usulan 10 tahun untuk pembukuan; perlu dikonfirmasi penasihat hukum/pajak sebelum dipakai).
- **BR-DAT-04** **Pemulihan server dan kirim ulang.** Bila database dipulihkan dari cadangan, operator menaikkan `restore_epoch`; perangkat yang melihat nilai baru mengirim ulang kejadian lokal 60 hari terakhir yang lebih baru dari titik pemulihan. Aman karena idempoten (BR-OFF-04). Perubahan data master dalam jendela pemulihan dapat hilang dan pemilik diminta memeriksa harga/produk terbaru.

## 35. Di Luar Lingkup Rilis Pertama
- Integrasi API penyedia PPOB.
- Timbangan digital dan scanner khusus di luar mode keyboard.
- Katalog produk bawaan untuk merek umum.
- Multi-toko/cabang dalam satu akun.
- Promo lanjutan dan poin pelanggan.
- Saran restok pintar dari riwayat penjualan.
- Integrasi marketplace grosir.
- Analisis barang sering dibeli bersamaan, saran paket hemat dan tata rak, serta pengingat "biasanya juga beli".
- Pengiriman WhatsApp otomatis dan QRIS dinamis.
- Pesanan antar.
