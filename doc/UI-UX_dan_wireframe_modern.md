# UI/UX dan Wireframe — Kasir Warung (versi modern)
Status: Draf · Desember 2026

Dokumen desain antarmuka untuk paket dokumen versi modern. Acuan visual: prototipe statis `kuasir-main/frontend` (index.html, app.js) yang diberikan pemilik produk. Bagian bertanda **[Perluasan]** tidak ada di prototipe; dibuat dengan bahasa visual yang sama agar fitur di Spesifikasi_fungsional tetap tertampung.

Dokumen terkait: PRD.md, Spesifikasi_fungsional___acceptance_criteria.md (FR-xxx), Aturan_bisnis_dan_glosarium.md (BR-xxx), Dokumen_non-fungsional.md (NFR-AKS).

---

## 1. Prinsip
1. **Minimalis dan modern**: permukaan putih, latar abu-biru muda, satu warna aksen biru. Tanpa gradasi, tanpa bayangan tebal, tanpa ornamen.
2. **Kerapatan sedang untuk pengguna umum**: huruf 13–16 px, tidak dimaksudkan khusus untuk lansia. Skala sistem (zoom browser) tetap bisa dipakai.
3. **Satu layar kerja kasir**: cari + pilih barang di kiri, pesanan + pembayaran di kanan. Pembayaran tanpa pindah halaman.
4. **Navigasi tetap dan datar**: lima tujuan utama, selalu terlihat (rel samping di tablet/desktop, baris atas di HP).
5. **Tanpa build rumit untuk prototipe**: HTML + CSS variabel + JS modul; aturan di bawah tetap berlaku bila kerangka diganti React/Preact.
6. **Pesan singkat**: kesalahan dan konfirmasi lewat toast satu baris, bahasa sehari-hari (lihat §9).
7. Aksesibilitas dasar (NFR-AKS-04): kontras teks cukup, fokus keyboard terlihat, label pada setiap isian, dapat dipakai dengan keyboard dan pemindai barcode.

## 2. Token desain
### 2.1 Warna
| Token | Nilai | Pakai untuk |
|---|---|---|
| `--bg` | `#eef1f5` | latar halaman |
| `--surface` | `#ffffff` | kartu, kotak, kolom pesanan, isian |
| `--side` | `#c9e0fb` | rel samping, kepala tabel, area bayar |
| `--blue` | `#2370e6` | aksen utama: tombol utama, chip aktif, lencana jumlah, fokus |
| `--blue-d` | `#1a4fa8` | hover tombol utama, harga pada kartu |
| `--ink` | `#0f2d52` | teks utama, toast, lapisan modal (`#0f2d5299`) |
| `--muted` | `#6b7b90` | teks sekunder, label, petunjuk |
| `--line` | `#d7dfeb` | garis, batas kartu dan isian |
| `--red` | `#c0392b` | stok menipis, hapus, batal, selisih negatif, kesalahan |
| `--ok` | `#1e8e4e` | aksi sukses (Catat bayar) |
| `--gray` | `#8a96a8` | aksi netral (Lunas) |
| tag kategori | latar `#fde9c0`, teks `#7a5410` | label kategori pada kartu barang |
| placeholder foto | latar `#e2e7ee`, huruf `#aab4c2` | inisial barang bila belum ada foto |

Larangan: tidak menambah warna aksen baru; status hanya memakai merah, hijau, abu. **[Perluasan]** peringatan non-kritis (mis. data belum tersinkron) memakai amber `#fde9c0` dengan teks `#7a5410`, sama dengan tag.

Mode gelap: tidak ada di acuan. **[Perluasan, opsional]** bila dibuat, balik `--bg`/`--surface`/`--ink` dan pertahankan `--blue`; wajib lulus kontras NFR-AKS-04.

### 2.2 Tipografi
- Keluarga huruf: tumpukan sistem `system-ui, -apple-system, "Segoe UI", sans-serif`. Tidak ada font yang diunduh (cepat, jalan offline). Struk: `ui-monospace, Menlo, Consolas, monospace`.
- Skala:
  | Peran | Ukuran / berat |
  |---|---|
  | Judul halaman (`h2`) | bawaan h2, margin bawah 14 px |
  | Judul panel (Pesanan) | 16 px / 700 |
  | Total bayar | 26 px / 800 |
  | Harga pada kartu | 16 px / 800, `--blue-d` |
  | Nama barang pada kartu | 14 px / 700 |
  | Isi / baris pesanan | 14 px / 700 untuk nama dan subtotal |
  | Label isian, petunjuk, stok | 12–13 px / 400, `--muted` |
  | Tag kategori | 11 px / 700 |
  | Label rel samping | 12 px / 600 |
- Angka uang selalu format Indonesia `Rp65.000` (titik ribuan, tanpa desimal), rata kanan pada baris yang memuat jumlah.

### 2.3 Bentuk dan jarak
| Elemen | Aturan |
|---|---|
| Radius | isian/tombol 8 px; kotak/baris 10–12 px; kartu barang 14 px; kartu login 16 px; chip dan lencana penuh (999 px / lingkaran) |
| Garis | 1 px `--line`; kartu barang 2 px `--line`, 2 px `--blue` saat hover |
| Bayangan | hanya kartu login (`0 8px 30px #0f2d5214`); selainnya datar |
| Jarak | kelipatan 2 px; padding halaman 16–20 px; celah grid 12 px; celah baris 8 px |
| Fokus | kontur 2 px `--blue`, offset −1 px pada isian |
| Nonaktif | opasitas .55; kartu habis .45 dan tidak bisa diketuk |

### 2.4 Komponen
- **Tombol** (`.btn`): isian `--blue`, teks putih 14 px/700, padding 8×12, hover `--blue-d`. Varian: `sm` (padding 4×10), `ghost` (putih, garis 2 px biru, teks biru), `red` (tanpa latar, teks merah bergaris bawah, untuk aksi merusak), `gray`, `ok`, `block` (lebar penuh). Tombol Bayar: lebar penuh, padding 12, 15 px.
- **Isian**: lebar penuh, padding 8, garis `--line`, radius 8; saat salah/menipis garis `--red`.
- **Chip kategori**: pil putih bergaris `--line`, 13 px/600; aktif biru solid teks putih.
- **Kartu barang**: lihat §4.2.
- **Kotak** (`.box`): putih, garis `--line`, radius 12, padding 14, jarak bawah 10. Kotak transaksi batal: opasitas .55, jumlah dicoret.
- **Tabel**: kepala `--side`, sel padding 6×10, garis atas `--line`; isian di dalam sel (edit langsung).
- **Kartu statistik**: putih, garis `--line`, radius 12; label `--muted` kecil, nilai 22 px/800.
- **Toast**: pusat bawah (20 px dari dasar), latar `--ink`, teks putih 600, radius 10, maks 90% lebar; hilang sendiri.
- **Modal/Overlay** (struk, konfirmasi): lapisan `#0f2d5299`, panel putih radius 12, maks lebar 320 px, maks tinggi 92vh.
- **Konfirmasi tindakan merusak** (batalkan transaksi, hapus barang, tutup laci): dialog bawaan atau modal dengan dua tombol; tombol merusak berwarna merah, bukan biru.

## 3. Struktur dan navigasi
| Tujuan | Ikon (emoji bawaan, ganti set ikon bila perlu) | Peran |
|---|---|---|
| Kasir | 💳 | semua |
| Produk | 📦 | pemilik / izin kelola produk |
| Kasbon | 📝 | semua |
| Riwayat | 🕘 | semua |
| Laporan | 📊 | pemilik / izin laporan |
| Keluar | 🚪 | semua (di dasar rel) |

Menu yang tidak diizinkan **disembunyikan**, bukan dinonaktifkan (BR-ROL, FR-USR-03). Satu halaman aktif pada satu waktu; berpindah tidak memuat ulang. Halaman aktif ditandai latar putih pada tombol rel.

Perluasan tujuan (mengikuti FR yang sama; letakkan di bawah Laporan atau di menu "Lainnya"): Laci & kas, Stok masuk/opname, Pelanggan, Pembelian & supplier, Pengaturan. Tampilan yang muncul mengikuti peran dan izin (FR-USR-03).

### 3.1 Responsif
| Lebar | Tata letak |
|---|---|
| ≥ 821 px (tablet/desktop) | rel samping vertikal 92 px (logo 64 px di atas, tombol 80 px, Keluar di dasar); Kasir 2 kolom: grid barang fleksibel + kolom Pesanan 330 px |
| ≤ 820 px (HP) | rel menjadi baris atas yang membungkus (logo disembunyikan); kolom Pesanan turun ke bawah grid; formulir produk 2 kolom; halaman menggulir normal |
Tanpa lebar minimum selain 320 px. Hindari gulir horizontal pada halaman; hanya tabel Produk boleh digulir horizontal dalam kotaknya.

## 4. Wireframe
### 4.1 Masuk
```
        ┌──────────────────────┐
        │        [logo]        │
        │        Masuk         │
        │ Username             │
        │ [__________________] │
        │ Password             │
        │ [__________________] │
        │ [       Masuk      ] │
        │ (pesan galat merah)  │
        └──────────────────────┘
```
Kartu putih 340 px di tengah layar, latar `--bg`. Login dengan username + password. Galat ditampilkan di bawah tombol (13 px merah). Tombol nonaktif saat memproses. **[Perluasan]** pendaftaran perangkat/PIN mengikuti FR-LOG dan FR-USR; tampil sebagai langkah tambahan pada kartu yang sama.

### 4.2 Kasir (tablet/desktop)
```
┌──────┬───────────────────────────────────────┬────────────────────┐
│ logo │ [ Cari nama barang / scan barcode   ] │ Pesanan            │
│      │ (Semua)(Sembako)(Minuman)(Rokok)...    │────────────────────│
│ 💳   │ Ketuk kartu barang untuk menambahkan   │ Beras 5 kg Rp130rb │
│Kasir │ ┌────────┐ ┌────────┐ ┌────────┐       │ [−] 2 [+]   Hapus  │
│ 📦   │ │[tag] ② │ │[tag]   │ │[tag]   │       │                    │
│Produk│ │ foto   │ │ foto   │ │ foto   │       │                    │
│ 📝   │ │ Nama   │ │ Nama   │ │ Nama   │       │────────────────────│
│Kasbon│ │ Rp65rb │ │ Rp3,5rb│ │ Rp17rb │       │ 2 barang TOTAL BAYAR│
│ 🕘   │ │ Stok 12│ │ Stok 80│ │ Stok 2 │       │         Rp130.000  │
│Riwyt │ └────────┘ └────────┘ └────────┘       │ [Tunai          ▾] │
│ 📊   │                                         │ [  Bayar  ]        │
│Lapor │                                         │ Kosongkan pesanan  │
│ 🚪   │                                         │                    │
└──────┴───────────────────────────────────────┴────────────────────┘
```
Kiri: isian cari (fokus awal) → chip kategori → petunjuk → grid kartu (`repeat(auto-fill, minmax(150px, 1fr))`, gulir mandiri). Kanan: judul Pesanan, daftar baris (gulir mandiri), area bayar berlatar `--side` menempel di dasar kolom.

**Kartu barang** (putih, 2 px `--line`, radius 14, padding 10):
- Tag kategori kiri-atas di atas foto (amber, 11 px).
- Lencana jumlah kanan-atas: lingkaran biru 26 px, hanya bila barang ada di pesanan.
- Foto 88 px tinggi, radius 10; bila tidak ada foto: inisial 40 px/800 abu di atas `#e2e7ee`.
- Nama 14 px/700 (tinggi minimal dua baris), harga 16 px/800 biru tua, stok 12 px `--muted`; stok ≤ 3 → "Stok N" merah; stok 0 → "Habis", kartu pudar dan tidak dapat diketuk.
- Ketuk = tambah 1 ke pesanan; stok yang tersisa dihitung dari stok dikurangi isi pesanan; melebihi stok → toast "Stok … habis" / "Stok tidak cukup".

**Baris pesanan**: latar `--bg`, radius 10, padding 10. Baris atas: nama (kiri) dan subtotal (kanan), 14 px/700. Baris bawah: `[−] jumlah [+]` (tombol ghost kecil, jumlah 32 px tengah) dan "Hapus" merah di kanan. Jumlah menjadi 0 → baris hilang.

**Area bayar** (latar `--side`, padding 14): "N barang" kiri, label "TOTAL BAYAR" kanan; angka total 26 px/800 rata kanan; pilihan metode (Tunai / Simpan ke Kasbon); isian tambahan sesuai metode (4.3); tombol Bayar lebar penuh; tautan merah "Kosongkan pesanan".

Barcode: pemindai mengetik kode lalu Enter di isian cari → barang berkode sama (atau hasil pertama) langsung masuk pesanan, isian dikosongkan; tidak ketemu → toast "Barang tidak ditemukan".

### 4.3 Kasir — isian pembayaran
| Metode | Isian | Umpan balik |
|---|---|---|
| Tunai | "Uang diterima (kosongkan jika uang pas)", numerik | baris kecil: "Uang pas Rp…" bila kosong; "Kembalian: Rp…" bila cukup; "Kurang: Rp…" bila kurang |
| Simpan ke Kasbon | "Nama pelanggan" dengan saran dari pelanggan yang ada | wajib diisi; kosong → toast "Isi nama pelanggan dulu" |
Isian dipertahankan saat isi pesanan berubah dan dikosongkan saat pesanan kosong. Setelah berhasil: pesanan dikosongkan, struk (4.8) muncul. Pesanan kosong → toast "Pesanan masih kosong"; uang kurang → "Uang diterima kurang".
**[Perluasan]** metode lain (QRIS, transfer, campuran), potongan, receh, dan penimbangan mengikuti FR-BYR/FR-KSR dan memakai pola yang sama: satu pilihan metode + isian tambahan di area bayar.

### 4.4 Kasir (HP)
Urutan vertikal: baris navigasi (membungkus) → isian cari → chip → petunjuk → grid kartu 2 kolom → panel Pesanan (judul, baris, area bayar). Total dan tombol Bayar berada di dasar halaman. **[Perluasan, disarankan]** pada HP, area total + Bayar dibuat menempel di dasar layar agar tidak perlu menggulir.

### 4.5 Produk (pemilik)
```
Produk
┌─ Kode ─┬─ Nama ──────┬─ Kategori ─┬─ Harga ─┬─ Stok ─┬────────┐
│ [    ] │ [         ] │ [        ] │ [     ] │ [    ] │[Tambah]│   ← formulir (kotak)
└────────┴─────────────┴────────────┴─────────┴────────┴────────┘
[ Cari di daftar produk ]
┌ Kode │ Nama │ Kategori │ Harga │ Stok │       ┐  ← tabel; kepala --side
│ [..] │ [..] │ [..]     │ [..]  │ [..] │ Hapus │
└────────────────────────────────────────────────┘
Perubahan tersimpan otomatis saat kolom ditinggalkan. "Hapus" menyembunyikan barang; riwayat tetap utuh.
```
Formulir tambah: kolom `1fr 2fr 1fr 1fr 1fr auto` (HP: 2 kolom). Kategori berupa isian dengan daftar saran. Sel tabel adalah isian: berubah → simpan otomatis → toast "Tersimpan"; angka tidak valid → toast "Angka tidak valid" dan nilai dikembalikan; kosong → "Tidak boleh kosong". Stok ≤ 3 → isian bergaris merah. Validasi tambah: nama wajib, kategori wajib, harga bilangan bulat > 0, stok bilangan bulat ≥ 0 (toast pesan spesifik).

### 4.6 Kasbon
```
Kasbon (utang pelanggan)
Total belum lunas Rp… dari N pelanggan
┌────────────────────────────────────────────────────────────┐
│ Bu Sri                         [Jumlah bayar] [Catat bayar][Lunas]│
│ Belum lunas: Rp45.000                                         │
│ 12 Des: utang +20.000 · 10 Des: bayar −5.000                  │
└────────────────────────────────────────────────────────────┘
```
Daftar kotak, urut sisa terbesar. Kiri: nama (tebal), "Belum lunas" jumlah merah, tiga catatan terakhir 13 px `--muted`. Kanan: isian jumlah (150 px), "Catat bayar" (hijau), "Lunas" (abu). Validasi: jumlah > 0; melebihi sisa → toast "Jumlah melebihi sisa kasbon (Rp…)". Kosong → "Tidak ada kasbon yang belum lunas." **[Perluasan]** batas utang, jatuh tempo, pengingat tagih, dan saldo pelanggan (FR-KSB) ditambahkan sebagai baris/penanda pada kotak yang sama.

### 4.7 Riwayat
```
Riwayat transaksi
[Tanggal ▾]   N transaksi, total Rp…
┌─────────────────────────────────────────────────────────┐
│ 12 Des 10.31 · #128 · Tunai                    Rp130.000 │
│ Beras 5 kg x2, Gula 1 kg x1                              │
│ [Struk]  Batalkan transaksi (merah, pemilik)             │
└─────────────────────────────────────────────────────────┘
```
Satu kotak per transaksi. Transaksi dibatalkan: kotak pudar, jumlah dicoret, label "DIBATALKAN" merah, tanpa tombol. "Batalkan transaksi" hanya pemilik, dengan konfirmasi; stok dan kasbon dikembalikan. Kosong → "Tidak ada transaksi pada tanggal ini."

### 4.8 Struk
Modal 320 px: nama toko tebal tengah; tanggal + nomor; garis putus-putus; tiap barang (nama; baris `qty x harga … subtotal`); garis; **TOTAL** tebal; tunai (diterima + kembali) atau "KASBON … nama"; garis; "Terima kasih". Tombol Cetak (biru) dan Tutup (ghost); Esc menutup. Cetak memakai `window.print()` dengan CSS cetak yang hanya menampilkan struk, margin 4 mm. **[Perluasan]** lebar 58/80 mm, cetak Bluetooth, dan berbagi ke WhatsApp mengikuti FR-STR.

### 4.9 Laporan (pemilik)
```
Laporan
[Dari ▾] [Sampai ▾]
┌ Omzet ┐ ┌ Transaksi ┐ ┌ Penjualan tunai ┐ ┌ Dijual via kasbon ┐ ┌ Dibatalkan ┐ ┌ Piutang kasbon ┐
┌ 5 barang terlaris ─ 1. Nama: n terjual (Rp…) ┐
┌ Stok menipis (3 atau kurang) ─ Nama: sisa n ┐
┌ Unduh data (CSV) ─ [Penjualan] [Produk & stok] [Kasbon] ┐ (tombol ghost)
```
Kartu statistik grid `repeat(auto-fill, minmax(190px, 1fr))`. Rentang terbalik → toast. CSV memakai pemisah titik koma agar Excel Indonesia membukanya rapi. **[Perluasan]** laba, uang aman diambil, dan grafik sederhana (garis/batang satu warna `--blue`) mengikuti FR-LAP; tidak ada kartu/grafik lain tanpa kebutuhan.

## 5. **[Perluasan]** Layar tambahan
Mengikuti pola komponen §2.4; tidak didefinisikan ulang.
| Layar | Pola |
|---|---|
| Buka/tutup laci | kotak di halaman Laci: isian modal awal/jumlah dihitung, ringkasan selisih; tutup laci dengan konfirmasi |
| Stok masuk / opname | tabel mirip Produk, isian jumlah, tombol Simpan |
| Pembelian & supplier | daftar kotak + formulir seperti Produk |
| Pelanggan | daftar kotak seperti Kasbon |
| Pengaturan & anggota | kotak berisi isian label di atas; daftar anggota sebagai tabel |
| Cek harga | isian cari besar, hasil satu kartu barang |
| Admin platform | halaman terpisah, gaya sama, daftar kotak toko |

## 6. Status, pesan, dan umpan balik
| Situasi | Tampilan |
|---|---|
| Berhasil | toast singkat ("Barang ditambahkan", "Tersimpan", "Pembayaran Rp… dari … dicatat") |
| Gagal validasi | toast satu baris menyebut sebabnya; isian bergaris merah bila relevan |
| Kesalahan server | toast pesan ramah dari `pesan(error)`; data dimuat ulang bila perlu |
| Memproses | tombol nonaktif (opasitas .55, kursor menunggu); tanpa spinner penuh layar |
| Kosong | teks `--muted` satu kalimat yang menyuruh langkah berikutnya |
| Offline **[Perluasan]** | pita amber tipis di atas konten: "Offline — transaksi disimpan di HP ini"; saat tersinkron: toast "Tersinkron" (FR-OFF/FR-SYN) |
| Tindakan merusak | konfirmasi dengan tombol merah |
Data disegarkan saat tab kembali aktif dan tiap 2 menit selama pengguna tidak mengetik (di acuan); tidak mengganggu isian yang sedang diketik.

## 7. Interaksi dan pintasan
- Fokus awal Kasir pada isian cari; Enter = tambah (pemindai barcode).
- Esc menutup struk/modal. **[Perluasan]** pintasan desktop F2/F4/F9 mengikuti BR-DEV-05.
- Ketuk kartu = tambah 1; tidak ada gestur geser/tekan lama wajib.
- Jumlah diubah dengan [−]/[+] atau, **[Perluasan]**, mengetik langsung.

## 8. Aset
- Logo: `assets/logo.png` (dari prototipe). Rel samping 64 px; kartu login 120 px; favicon sama.
- Ikon: emoji bawaan pada prototipe; boleh diganti satu set ikon garis konsisten, ukuran 20 px.
- Foto barang: opsional; ditampilkan 88 px tinggi, `object-fit: cover`.

## 9. Gaya bahasa
Bahasa Indonesia sehari-hari, kalimat pendek, kata kerja di depan: "Catat bayar", "Kosongkan pesanan", "Batalkan transaksi". Istilah: **Pesanan** (isi keranjang), **Kasbon**, **Struk**, **Stok**, **Omzet**. Hindari istilah teknis (sinkron, token, ID) pada pesan untuk pengguna.

## 10. Kriteria penerimaan desain
| Kode | Kriteria |
|---|---|
| UX-01 | Seluruh warna, ukuran, dan radius mengikuti §2; tidak ada nilai di luar token. |
| UX-02 | Kasir dapat menyelesaikan transaksi tunai dari satu layar tanpa berpindah halaman. |
| UX-03 | Pada lebar 320–820 px tidak ada gulir horizontal pada halaman (selain tabel Produk). |
| UX-04 | Menu yang tidak diizinkan tidak terlihat; peran kasir tidak melihat Produk dan Laporan. |
| UX-05 | Setiap isian punya label atau placeholder jelas dan dapat dijangkau keyboard; fokus terlihat. |
| UX-06 | Aksi merusak selalu berwarna merah dan meminta konfirmasi. |
| UX-07 | Kontras teks terhadap latar memenuhi NFR-AKS-04. |
| UX-08 | Struk tercetak hanya memuat isi struk (tanpa navigasi). |
| UX-09 | Stok ≤ 3 selalu bertanda merah; stok 0 diberi label "Habis". Dapat tidaknya dijual mengikuti BR-STK-02 (stok minus). |
