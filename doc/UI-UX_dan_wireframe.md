# UI/UX dan Wireframe
**Kasir Warung** · Status: Final · Desember 2026

Arah visual terpilih: **Kontras tegas**. Berkas mockup visual awal ("Kasir Warung - Kontras tegas", "Bayar & kembalian", "Kembalian receh", "Kasir (HP)") tidak ada di repositori ini. Yang mengikat adalah token, aturan, dan wireframe di dokumen ini; bila mockup ditemukan kembali dan berbeda, dokumen ini yang berlaku.

> **Perubahan 2026-12-08 (permintaan pengguna):** palet warna di §2.1 diganti **MENYELURUH** ke **"Biru pastel + abu-abu, minimalis-modern"** -- menggantikan hex "Kontras tegas" lama di SELURUH layar, lama maupun baru. Tata letak, ukuran target sentuh, skala huruf, dan 10 prinsip di §1 TETAP berlaku tanpa perubahan (itu syarat aksesibilitas lansia, bukan soal warna). Ditambahkan syarat **active/pressed state**: setiap tombol wajib terlihat "masuk ke dalam" (translasi 1px + skala 0,98) dan warnanya menggelap (brightness 0,90) saat ditekan/diklik. Revisi kedua (hari sama, acuan tangkapan layar pengguna) menambah **§2.1b Pola komponen kartu** mengikat utk layar kasir/produk Fase 2: kartu putih bertepi biru 2px, foto produk asli (bukan lagi inisial huruf -- inisial hanya placeholder sementara belum ada foto), chip kategori berwarna pastel, lencana jumlah bulat, dan bar total bayar berisi biru pastel.

> **Revisi 3 (acuan tangkapan layar pengguna, MENGIKAT):** seluruh tampilan harus berwarna **biru pastel terang + abu-abu muda + putih**. **Dilarang** panel/tombol/bilah berisi biru navy atau biru tua; biru tua hanya boleh untuk teks angka uang. Rincian di §2.1d.

> **Revisi 4:** ditambah §3a *Path (Rute) Layar*. Tidak ada perubahan warna, tata letak, atau wireframe.

**Perangkat utama: HP Android portrait (393 × 764).** Tablet dan desktop memakai tata letak yang sama dengan ruang lebih luas. Wireframe tablet di bawah tetap berlaku untuk tablet.

---

## 1. Prinsip Desain untuk Lansia
1. **Satu layar, satu tugas.** Layar kasir hanya untuk menjual; fitur lain di menu terpisah.
2. **Besar dan tegas.** Huruf besar tebal, tepi tebal, kontras maksimal (NFR-AKS-01 s.d. 03).
3. **Ketuk saja.** Semua tindakan bisa dengan ketuk; geser (hapus baris, pindah halaman grid) dan tekan lama hanya jalan pintas, selalu ada tombol ◀ ▶ dan ikon hapus.
4. **Angka uang paling menonjol.** Total dan kembalian adalah elemen terbesar di layarnya.
5. **Selalu tahu keadaan.** Nama kasir, laci, dan status koneksi selalu tertulis.
6. **Aman dari salah ketuk.** Tindakan yang menghapus atau mengubah uang meminta konfirmasi; tombol berbahaya dipisah jauh dari tombol utama.
7. **Bahasa warung.** "Uang Pas", "Kasbon", "Laci", "Tutup laci"; tanpa istilah teknis.
8. **Dua mode.** Mode Sederhana (bawaan untuk lansia & penjaga baru) menampilkan maksimal 5 tombol: JUAL, KASBON & SALDO, BARANG MASUK, CEK HARGA, TUTUP LACI. Mode Lengkap menampilkan semua menu sesuai izin.
9. **Satu tangan.** Di HP, tombol utama di sepertiga bawah layar.
10. **Tidak monoton.** Warna strip kategori memberi irama visual tanpa mengurangi keterbacaan.

## 2. Token Desain (Biru pastel + abu-abu, minimalis-modern)
### 2.1 Warna
| Token | Hex | Pemakaian |
|---|---|---|
| `bg` | #EEF0F3 | Kanvas halaman: abu netral lembut |
| `surface` | #FFFFFF | Kartu produk, item nav aktif, tombol bawaan |
| `surface-tint` | #BBD9F3 | Panel terisi biru pastel: nav samping, bar total bayar, pil kategori terpilih |
| `surface-alt` | #E7ECF4 | Panel sekunder (layar lama sblm revisi kartu) |
| `line` | #D6DEEA | Tepi netral: input, pemisah baris |
| `accent` (alias lama: `navy`; BUKAN dipakai sbg warna isian panel) | #2F6FBE | Tepi kartu 2px, ikon, teks nav aktif, tombol bertepi biru |
| `ink` | #1A2230 | Teks umum |
| `money` | #15294D | Angka uang (harga, total) -- teks biru tua tegas + tebal (hanya untuk TEKS angka, tidak pernah untuk isian panel/tombol), paling menonjol (prinsip §1.4) |
| `go` | #4FCB89 | Tombol BAYAR, SELESAI (hijau pastel, teks `ink`) |
| `warn` | #FFC94D | Status OFFLINE, angka kembalian (kuning pastel, teks `ink`) |
| `danger` | #E2574C | Isian tombol hapus/batalkan (merah pastel, teks putih) |
| `danger-text` | #B3261E | Tautan destruktif di atas permukaan terang (mis. "Hapus" di baris keranjang) |
| `muted` | #6B7280 | Teks bantu (hanya ≥ 18 px) |

**Active/pressed state (wajib, semua tombol):** saat ditekan/diklik, tombol bertransformasi `translateY(1px) scale(0.98)` (terlihat masuk ke dalam) dan `filter: brightness(0.90)` (warna menggelap), transisi ≤ 100ms. Tombol nonaktif: `grayscale(0.4) opacity(0.6)`, tanpa efek tekan.

**Tema gelap** (opsional): `bg` #171B24, `surface` #20242E, `surface-tint` #27395C, `surface-alt` #262C3A, `line` #333A4A, `accent` #6FA3E0, `ink` #EEF1F6, `money` #CFE0FF; kontras tetap dijaga tinggi untuk angka uang (teks besar/tebal di atas permukaan solid, bukan rasio 7:1 literal "Kontras tegas" lama, tapi tujuannya sama: tetap terbaca jelas bagi lansia).

### 2.1a Pil kategori (filter di atas daftar produk)
Pil putih bertepi abu netral bawaan; pil **terpilih** berisi `surface-tint` (biru pastel), tepi & teks `accent`. Contoh: "Semua" (terpilih), "Sembako", "Mie & Instan", "Minuman", "Bumbu", "Rokok", "Sabun".

### 2.1b Pola kartu produk (mengikat utk Fase 2 -- kasir/produk)
Kartu: putih, tepi 2px `accent`, sudut 14px (`radius`), padding 12px. Isi dari atas ke bawah:
1. Baris atas: **chip kategori** (kiri, pastel, lihat tabel di bawah) + **lencana jumlah** bulat (kanan, muncul hanya bila barang itu sudah di keranjang; isi `surface-tint`, tepi `accent`, angka `money`, tebal).
2. **Foto produk** persegi (rasio 1:1), objek `cover`. **Pemilik dapat mengunggah foto produk sungguhan** (FR-PRD-01 sudah mencakup field foto); bila belum ada foto, tampilkan inisial huruf pertama nama barang di atas latar `surface-alt` sbg placeholder sementara -- BUKAN tampilan akhir yang diinginkan, gambar asli dipakai begitu tersedia.
3. Nama barang (tebal).
4. **Harga** (`money`, besar, tebal -- prinsip §1.4 "angka uang paling menonjol").
5. "Stok N" (`muted`, kecil).

Chip kategori -- satu warna tetap per kategori, dipilih pemilik dari palet pastel berikut (menggantikan "palet 10 warna" strip lama dgn versi chip berlabel teks, lebih jelas bagi lansia drpd strip warna polos):
| Nama | Chip bg | Chip teks | Contoh pemakaian |
|---|---|---|---|
| Amber | #F6D37A | #7A4B00 | Sembako |
| Peach | #F7C9A8 | #7A3B12 | Mie & Instan |
| Teal | #A9DDE0 | #0B4A57 | Minuman |
| Rose | #F6CFD6 | #7A1F33 | Bumbu |
| Violet | #D9CDEF | #3E2466 | Rokok |
| Mint | #C7EAD2 | #1F5C33 | Sabun |
| Sky | #CFE3F7 | #163A64 | Kategori lain (bawaan) |
| Sand | #EAD9B8 | #5C4420 | Kategori lain |

### 2.1c Keranjang & bar total bayar
Baris keranjang: nama + harga di kanan, penghitung **-/+** (tombol persegi membulat 40px; `-` bertepi `accent` isi `surface`, `+` bertepi `accent` isi `surface-tint`), tautan **"Hapus"** warna `danger-text` bergaris bawah di ujung kanan.
Bar total bayar: panel isi `surface-tint`, judul "TOTAL BAYAR" + pil putih jumlah barang di kanan atas, angka total `money` paling besar di layar itu, tombol aksi di bawahnya bertepi `accent` isi `surface` (mis. "Simpan ke Kasbon") atau isi `go` utk "BAYAR".

### 2.1d Acuan tampilan kasir (tablet/desktop) -- mengikat
1. **Menu samping kiri** lebar ±90px, isi `surface-tint` (biru pastel). Item: Kasir, Produk, Kasbon, Riwayat, Laporan (ikon garis + label 16px). Item aktif = kotak putih membulat, teks `ink` tebal. Di HP menu ini menjadi bilah bawah/ tombol Menu.
2. **Kanvas tengah** `bg` abu muda. Baris atas: pil kategori ("Semua" terpilih = isi `surface-tint`, tepi `accent`). Di bawahnya teks bantu `muted`: "Ketuk kartu barang untuk menambahkannya ke pesanan".
3. **Kartu barang**: putih, tepi 2px `line` (abu) bila belum dipilih. **Bila sudah di keranjang**: isi biru sangat muda (#E6F0FA / gelap #2A3550), tepi 2px `accent`, lencana jumlah bulat `surface-tint`. Foto/inisial di kotak abu `surface-alt`, huruf inisial abu `#A8B0BC`.
4. **Keranjang (kanan)**: kolom abu `bg`-gelap sedikit (#E9ECF0); tiap baris kartu abu lembut (bukan putih tebal), nama + harga tebal, `-` (putih tepi biru), `+` (`surface-tint` tepi biru), "Hapus" `danger-text` bergaris bawah.
5. **Bar total bayar**: isi `surface-tint`, judul "TOTAL BAYAR" + pil putih "N barang". Awalan **"Rp"** berwarna amber tua `#7A4B00` ukuran sedang; angka total `money` sangat besar. Tombol di bawahnya putih bertepi biru tua tipis ("Simpan ke Kasbon"), tombol BAYAR hijau pastel `go`.
6. Tidak ada elemen berisi navy/hitam di layar manapun.

### 2.2 Tipografi
- Huruf: **Archivo** (dihosting sendiri, woff2 subset Latin, masuk precache), berat 600–900.
| Peran | Ukuran / berat |
|---|---|
| Angka total & kembalian | HP 48–72 px · tablet 56–96 px / 900 |
| Harga di kotak barang | HP 22–24 px · tablet 26–28 px / 800 |
| Nama barang | 22–24 px / 700 |
| Tombol utama | 28–32 px / 900, huruf kapital |
| Teks isi | HP 18 px · tablet 20 px / 600 |

Skala huruf pengguna: Normal 0,9× · **Besar 1× (bawaan)** · Sangat besar 1,2×.

### 2.3 Bentuk dan ukuran
- Radius 14 px; tepi 3 px warna `line` pada kotak barang, input, dan tombol sekunder.
- Kotak barang: strip warna kategori 10 px di sisi kiri.
- Target sentuh ≥ 56 px; tombol utama tinggi ≥ 64 px di HP, 72 px di tablet.
- Jarak dasar 8 px; jarak antar kotak 12–16 px.

### 2.4 Umpan balik
- Bunyi bip berhasil / bunyi rendah gagal dan getar singkat (dapat dimatikan).
- Kotak barang berkedip tepi `go` 300 ms saat ditambahkan.
- Toast besar di bawah layar 3 detik untuk "Tersimpan", tanpa menutup tombol utama.

## 3. Peta Layar

```mermaid
flowchart TD
  A[Pilih foto anggota] --> B[PIN]
  B --> H[Beranda: Sederhana / Lengkap]
  H --> C{Sesi laci terbuka?}
  C -- Belum --> D[Buka laci / gabung laci bersama]
  C -- Sudah --> E[Kasir]
  D --> E
  E --> F[Bayar]
  F --> G[Kembalian receh / potongan kecil / ke saldo]
  F --> F2[QRIS · Transfer · Kasbon · Saldo · Campuran]
  G --> J[Selesai + struk / WhatsApp]
  F2 --> J
  E --> E2[Tahan transaksi · Pesanan DP · Item bebas]
  H --> K[Buku pelanggan: kasbon · saldo · deposit]
  H --> CH[Cek harga]
  H --> L[Barang masuk · Pesanan supplier · Retur supplier]
  H --> T[Daftar kulakan]
  H --> O[Stok · opname bergilir · kedaluwarsa · barang mencurigakan]
  H --> KS[Buku kas: keluar · masuk · pindah · operasional]
  H --> TT[Titipan · PPOB]
  H --> BD[Barang dicari]
  H --> P[Riwayat · batal · retur]
  H --> Q[Serah terima / tutup laci]
  H --> R[Hari ini · laporan · target]
  H --> PM[Pos pemilik & uang aman diambil]
  H --> S[Pengaturan · anggota & izin · perangkat · cadangan]
  H --> TU[Tutorial & data latihan]
  H --> PP[Perlu perhatian: catatan tertunda]
```

Menu hanya menampilkan item sesuai izin anggota (Aturan bisnis BR-ROL).

## 3a. Path (Rute) Layar
Setiap layar di peta §3 punya alamat sendiri (*path*) supaya tombol Kembali HP, muat ulang, dan pintasan layar utama bekerja wajar. Semua path berada di bawah satu domain toko; hanya layar Kasir dan Bayar yang wajib dihafal pengguna, sisanya dibuka lewat menu.

| Path | Layar | Menu samping | Syarat |
|---|---|---|---|
| `/masuk` | Pilih foto anggota | – | Perangkat terdaftar |
| `/masuk/pin` | PIN | – | Foto sudah dipilih |
| `/` | Beranda (Sederhana / Lengkap) | – | Sudah masuk |
| `/buka-laci` | Buka laci / gabung laci bersama | – | Sesi laci belum ada |
| `/kasir` | Kasir (grid + keranjang) | **Kasir** | Sesi laci terbuka, izin `sell` |
| `/kasir/keranjang` | Keranjang layar penuh (HP saja; di tablet kembali ke `/kasir`) | **Kasir** | Keranjang tidak kosong |
| `/kasir/bayar` | Bayar & kembalian | **Kasir** | Keranjang tidak kosong |
| `/kasir/bayar/receh` | Kembalian receh | **Kasir** | Kembalian punya receh < Rp1.000 |
| `/kasir/tahan` | Transaksi ditahan, pesanan DP | **Kasir** | Izin `sell` |
| `/produk` | Daftar produk, ubah harga massal, label | **Produk** | Izin `manage_products` |
| `/kasbon` | Buku pelanggan | **Kasbon** | Izin `sell` |
| `/kasbon/:pelangganId` | Detail pelanggan: kasbon, saldo, deposit | **Kasbon** | Izin `sell` |
| `/riwayat` | Riwayat transaksi | **Riwayat** | Izin `see_own_recap` atau lebih |
| `/riwayat/:transaksiId/retur` | Retur penjualan | **Riwayat** | Izin `void_return` atau persetujuan PIN |
| `/laporan` | Hari ini, laporan, target | **Laporan** | Izin `see_reports_export` atau `see_own_recap` |
| `/cek-harga` | Cek harga (layar pelanggan) | – | Dapat dikunci (§4.19) |
| `/barang-masuk` | Barang masuk, pesanan & retur supplier | – | Izin `purchase` |
| `/kulakan` | Daftar kulakan | – | Izin `purchase` |
| `/stok` | Stok, opname, kedaluwarsa | – | Izin `stock_count` |
| `/kas` | Buku kas & uang laci | – | Izin `cash_out_daily` atau lebih |
| `/titipan`, `/ppob`, `/jasa` | Titipan, PPOB, jasa tunai | – | Izin terkait |
| `/barang-dicari` | Barang dicari | – | Izin `sell` |
| `/serah-terima` | Serah terima laci | – | Sesi laci terbuka |
| `/tutup-laci` | Tutup laci (tutup buta) | – | Sesi laci terbuka |
| `/pos-pemilik` | Pos pemilik & uang aman diambil | – | Pemilik, **online**, PIN server |
| `/perlu-perhatian` | Catatan tertunda | – | Pemilik, **online**, PIN server |
| `/pengaturan` | Pengaturan, anggota, perangkat, cadangan | – | Izin `manage_members_settings` |
| `/latihan` | Tutorial & data latihan | – | Sudah masuk |

**Aturan path (mengikat):**
1. **Tombol Kembali HP** selalu mundur satu layar di tabel ini, tidak pernah keluar aplikasi saat transaksi berjalan. Dari `/kasir` Kembali menuju `/` (bukan menutup aplikasi).
2. **Keranjang tidak hilang** saat Kembali atau muat ulang: isinya disimpan di perangkat. `/kasir/bayar` dengan keranjang kosong langsung dialihkan ke `/kasir`.
3. **Belum masuk** → semua path dialihkan ke `/masuk`. **Tanpa izin** → layar "Tidak diizinkan" besar dengan tombol ke `/`. **Sesi laci belum dibuka** → `/kasir` dialihkan ke `/buka-laci`.
4. **Layar hanya-online** (`/pos-pemilik`, `/perlu-perhatian`) saat offline menampilkan pesan "Perlu internet", bukan halaman rusak.
5. **Layar Bayar tidak boleh dibuka dua kali** untuk keranjang yang sama: setelah SELESAI, Kembali tidak membuka `/kasir/bayar` lagi (riwayat navigasi diganti, bukan ditumpuk).
6. Path tidak memuat data uang atau nama pelanggan selain ID; tidak ada PIN atau token di path.
7. Semua path tetap terbuka saat offline (aplikasi dimuat dari cache); tampilan **menu samping** mengikuti kolom di atas dan, di HP, jadi tombol Menu.
8. Path memakai huruf kecil, kata dipisah tanda hubung, bahasa warung (sama dengan §1.7).

## 4. Wireframe Layar Utama

### 4.1 Login — pilih foto (tablet)
```
┌──────────────────────────────────────────────────────────────┐
│ Warung Bu Sri                        OFFLINE · 0 menunggu    │
│                                                              │
│                  Siapa yang jaga sekarang?                   │
│   ┌────────┐  ┌────────┐  ┌────────┐  ┌────────┐             │
│   │ [foto] │  │ [foto] │  │ [foto] │  │ [foto] │             │
│   │  Sri   │  │ Harjo  │  │  Rina  │  │ Darto  │             │
│   └────────┘  └────────┘  └────────┘  └────────┘             │
└──────────────────────────────────────────────────────────────┘
```
Lalu layar PIN: foto besar, 4 titik PIN, papan angka 3×4 tombol 88 px, tombol "Bukan saya".

### 4.2 Kasir (tablet, landscape) — wireframe acuan (gaya biru pastel, BUKAN navy)
```
┌───────────────────────────────────────────┬──────────────────────┐
│ Warung Bu Sri   [foto] Darto · Laci Darto │ OFFLINE · 3 menunggu │
├───────────────────────────────────────────┼──────────────────────┤
│ [ Ketik nama barang…            ] [SCAN]  │ KERANJANG            │
│ (Favorit)(Beras)(Minyak)(Gula)(Mie)(Rokok)│ Minyak Goreng 1 L    │
│ ┌─────────┐┌─────────┐┌─────────┐         │  [−] 1 [+] Rp18.000  │
│ │▌Beras 5kg││▌Minyak 1L││▌Gula 1kg│        │ Indomie Goreng       │
│ │ Rp72.000 ││ Rp18.000 ││ Rp17.500│        │  [−] 5 [+] Rp17.500  │
│ └─────────┘└─────────┘└─────────┘         │ Gula Pasir 1 kg      │
│ ┌─────────┐┌─────────┐┌─────────┐         │  [−] 1 [+] Rp17.500  │
│ │▌Indomie ││▌Telur 1kg││▌Rokok   │         │ Batalkan semua       │
│ │ Rp3.500 ││ Rp28.000 ││ Rp2.000 │         │ TOTAL                │
│ └─────────┘└─────────┘└─────────┘         │ Rp53.000             │
│            [ ◀ ]   1 / 4   [ ▶ ]          │ [      BAYAR       ] │
└───────────────────────────────────────────┴──────────────────────┘
  kiri 60% putih                               kanan 40% keranjang abu lembut + bar total biru pastel
```
Tombol MENU (ikon + tulisan "Menu") di bilah atas kiri.

### 4.3 Bayar & kembalian (tablet)
```
┌────────────────────────────────────────────────────────────────┐
│ [◀ Kembali]                               TOTAL Rp24.500       │
│ (TUNAI) (QRIS) (Transfer) (Kasbon) (Gabungan)                  │
├──────────────────────────────────┬─────────────────────────────┤
│ Uang diterima                    │ KEMBALIAN                   │
│ [        Rp30.000        ]       │ Rp5.500   (kuning, raksasa) │
│ [Uang Pas][20rb][50rb][100rb]    │                             │
│ [7][8][9]                        │ [        SELESAI          ] │
│ [4][5][6]                        │ [  SELESAI + CETAK STRUK  ] │
│ [1][2][3]                        │                             │
│ [000][0][⌫]                      │                             │
└──────────────────────────────────┴─────────────────────────────┘
```

Sketsa di atas hanya menampilkan sebagian tombol uang cepat; semua pecahan BR-TRX-03 tersedia dalam dua baris.

### 4.4 Kembalian receh
```
┌────────────────────────────────────────────────────────────────┐
│ [◀]  TOTAL Rp24.500 · Uang Rp30.000                            │
├───────────────────────────────┬────────────────────────────────┤
│ KEMBALIAN Rp5.500             │ Barang receh                   │
│ Receh Rp500 mau diapakan?     │ [Permen 500][Masako 500]       │
│ [Kembalian pas]               │ [Royco 500] [Kerupuk 1.000]    │
│ [Dibulatkan]                  │ Permen x1  [−][+]  Rp500       │
│ [+ barang pengganti] ✓        │ Kembalian baru  Rp5.000        │
│ [Simpan ke saldo]             │                                │
├───────────────────────────────┴────────────────────────────────┤
│ [                         SELESAI                            ] │
└────────────────────────────────────────────────────────────────┘
```

### 4.5 Kasir (HP, portrait)
```
┌──────────────────────────┐
│ Warung Bu Sri  OFFLINE   │
│ [Ketik nama…]   [SCAN]   │
│ (Favorit)(Beras)(Minyak) │
│ ┌──────────┐┌──────────┐ │
│ │▌Beras 5kg││▌Minyak 1L│ │
│ └──────────┘└──────────┘ │
│ ┌──────────┐┌──────────┐ │
│ │▌Gula 1kg ││▌Indomie  │ │
│ └──────────┘└──────────┘ │
│ ┌──────────┐┌──────────┐ │
│ │▌Telur 1kg││▌Rokok    │ │
│ └──────────┘└──────────┘ │
│   [◀]   1 / 4   [▶]      │
├──────────────────────────┤
│ 7 barang · Rp53.000 [BAYAR]│  ← bar biru pastel menempel
└──────────────────────────┘
```
Mengetuk ringkasan membuka keranjang layar penuh. Grid HP selalu 2 kolom × 3 baris (6 kotak); pengaturan 8 kotak berlaku di tablet.

### 4.6 Tutup laci (tutup buta)
```
┌────────────────────────────────────────────────────────────┐
│ Tutup laci · Laci Darto                                    │
│ Hitung semua uang di laci, lalu isi jumlahnya.             │
│ Rp100.000 [−] 2 [+]     Rp10.000 [−] 5 [+]                 │
│ Rp50.000  [−] 3 [+]     Rp5.000  [−] 4 [+]                 │
│ Rp20.000  [−] 6 [+]     Rp2.000/1.000/koin  [ Rp7.500 ]    │
│ TOTAL DIHITUNG  Rp547.500                                  │
│ [              TUTUP LACI               ]                  │
└────────────────────────────────────────────────────────────┘
→ "Laci ditutup. 42 transaksi · Penjualan Rp1.235.000"
Berlaku untuk laci pribadi maupun bersama bagi anggota tanpa izin lihat selisih (BR-SEL-02).
   (tanpa uang seharusnya/selisih, kecuali diizinkan)
```

### 4.7 Hari ini (pemilik/kerabat)
```
┌────────────────────────────────────────────────────────────┐
│ Hari ini · Selasa, 1 Des 2026                              │
│ [ OMZET Rp2.450.000 ] [ UNTUNG Rp412.000 ] [ KASBON +Rp85rb ]│
│ Uang di laci: Laci Bersama Rp1.020.000 · Laci Darto Rp547.500│
│ PERLU DICEK                                                │
│ ⚠ Laci Darto kurang Rp7.000                                │
│ ⚠ 2 barang masuk menunggu persetujuan                      │
│ ⚠ Gula Pasir stok minus (−2 kg)                            │
│ ⚠ Utang ke CV Sumber Rejeki jatuh tempo 3 hari lagi        │
│ [Laporan lengkap]                                          │
└────────────────────────────────────────────────────────────┘
```

### 4.8 Persetujuan PIN (pop-up)
Judul "Perlu persetujuan pemilik/kerabat", alasan (contoh "Kasbon Bu Ani melewati batas Rp200.000"), foto penyetuju yang boleh, papan PIN, tombol "Batal". Dipakai untuk kasbon di atas batas dan pembatalan oleh pegawai.

### 4.9 Barang isi ulang di keranjang
```
│ Gas LPG 3 kg                         │
│ [ TUKAR ISI  Rp22.000 ] [ BELI BARU ] │   ← dua tombol besar, Tukar isi terpilih
│  [−] 1 [+]                Rp22.000    │
```

### 4.10 Retur barang (dari riwayat)
```
┌────────────────────────────────────────────────────────────────┐
│ [◀] Retur · Struk A1-000123 · 1 Des 10.12                      │
├──────────────────────────────────────┬─────────────────────────┤
│ Indomie Goreng   terjual 5           │ DIKEMBALIKAN            │
│   Retur [−] 1 [+]  (Kembali ke rak)(Rusak)                     │
│ Minyak 1 L       terjual 1           │ Rp3.500                 │
│   Retur [−] 0 [+]                    │ dari laci ini           │
│ Alasan: (Rusak)(Salah beli)(Kedaluwarsa)(Lainnya)              │
│                                      │ [   SIMPAN RETUR     ]  │
└──────────────────────────────────────┴─────────────────────────┘
```

### 4.11 Daftar kulakan
```
┌────────────────────────────────────────────────────────────────┐
│ Daftar kulakan · 12 barang          [Cetak] [Excel] [+ Tambah] │
│ ── CV Sumber Rejeki ─────────────────────────────────────────  │
│ [✓] Gula pasir   stok 4 kg   beli [−] 1 [+] karung             │
│ [✓] Minyak 1 L   stok 3      beli [−] 2 [+] dus                │
│ ── Belum ada supplier ───────────────────────────────────────  │
│ [ ] Kerupuk      stok 2      beli [−] 10 [+] pcs               │
│                              [ JADIKAN BARANG MASUK ]          │
└────────────────────────────────────────────────────────────────┘
```

### 4.12 Ubah harga massal
```
┌────────────────────────────────────────────────────────────────┐
│ Ubah harga · Kategori: Rokok (5 barang)                        │
│ Cara: (Naik Rp)(Turun Rp)(Naik %)(Turun %)(Tetapkan)           │
│ Nilai [ Rp1.000 ]   Bulatkan ke (Rp50)(Rp100)(Rp500)           │
│ ───────────────────────────────────────────────────────────── │
│ Sampoerna bungkus   Rp32.000 → Rp33.000                        │
│ Sampoerna batang    Rp2.700  → Rp2.800                         │
│ Gudang Garam bks    Rp25.000 → Rp26.000                        │
│ Surya 12 bks        Rp24.000 → Rp23.900  ⚠ Di bawah modal      │
│                                  [ SIMPAN HARGA BARU ]         │
└────────────────────────────────────────────────────────────────┘
```
Contoh baris "Di bawah modal" hanya untuk mode turun; tanda selalu berupa ikon + tulisan merah, tidak hanya warna.

### 4.13 Uang keluar dan masuk laci (pemilik/kerabat)
Satu layar "Uang laci" dengan tombol sesuai izin: **Kas keluar harian**, **Bayar supplier/sales**, **Pengeluaran warung**, **Ambil untuk pribadi**, **Tambah uang**, dan **Pindah ke laci lain**. Pegawai hanya melihat Kas keluar harian, Bayar supplier/sales, dan Tambah uang (dengan PIN).

### 4.14 Suara kasir
Di Pengaturan perangkat: sakelar besar "Suara sebut total & kembalian", pilihan kecepatan (Pelan/Normal), tombol "Coba suara" yang mengucapkan "Total dua puluh empat ribu lima ratus rupiah". Saat suara aktif, bilah atas kasir menampilkan ikon speaker berlabel "Suara".

### 4.15 Label harga rak (58 mm)
```
┌──────────────────────────┐
│ INDOMIE GORENG           │
│ Rp3.500 /pcs             │  ← harga huruf terbesar
│ 10+ Rp3.300              │
│ ║▌║║▌▌║▌║║▌║▌▌║▌║║▌▌║▌║║  │
│ 2041700000158            │
└──────────────────────────┘
```

### 4.16 Beranda Mode Sederhana (HP)
```
┌──────────────────────────┐
│ [foto] Bu Sri    ONLINE  │
│ Laci Utama · dibuka 06.10│
│ Untung hari ini Rp412.000│
│ Aman diambil Rp1.250.000 │
│ ┌──────────────────────┐ │
│ │        JUAL          │ │  hijau, tinggi 120
│ └──────────────────────┘ │
│ ┌──────────┐┌──────────┐ │
│ │ KASBON & ││ BARANG   │ │
│ │ SALDO    ││ MASUK    │ │
│ └──────────┘└──────────┘ │
│ ┌──────────┐┌──────────┐ │
│ │ CEK HARGA││ TUTUP    │ │
│ │          ││ LACI     │ │
│ └──────────┘└──────────┘ │
│ [Ganti penjaga]  [ ? ]   │
└──────────────────────────┘
```

Dua baris di bawah nama adalah kartu ringkasan, bukan tombol. Anggota tanpa izin lihat laba melihat "Penjualan hari ini" sebagai gantinya (BR-MOD-01).

### 4.17 Bayar (HP)
```
┌──────────────────────────┐
│ ← Bayar        Bu Siti ▾ │  pelanggan opsional
│ TOTAL                    │
│ Rp24.500                 │  56 px
│ [Uang pas][2rb][5rb]     │
│ [10rb][20rb][50rb]       │
│ [100rb][Ketik] Saran:25rb│
│ Tunai Rp30.000           │
│ ┌──────────────────────┐ │
│ │ KEMBALIAN Rp5.500    │ │  panel biru pastel, angka kuning
│ └──────────────────────┘ │
│ [QRIS][Transfer][Kasbon] │
│ [Saldo Rp12.000]         │
│ ┌──────────────────────┐ │
│ │       SELESAI        │ │
│ └──────────────────────┘ │
└──────────────────────────┘
```
Bila kembalian mengandung receh di bawah Rp1.000 → layar Kembalian receh (4.4) dengan pilihan tambahan "Masukkan ke saldo pelanggan" bila pelanggan dipilih. Bila total butuh potongan kecil, tombol "Potong Rp500" tampil untuk anggota berizin.

### 4.18 Buku pelanggan
```
┌──────────────────────────┐
│ ← Bu Siti   0812xxxx [WA]│
│ KASBON   Rp85.000 (12 hr)│  merah bila lewat jatuh tempo
│ SALDO    Rp12.000        │
│ DEPOSIT  1 galon Rp40rb  │
│ [TERIMA BAYAR][TAMBAH SALDO]│
│ Riwayat                  │
│ 01/12 Utang  Rp35.000 Darto│
│ 28/11 Bayar  Rp50.000 Sri│
│ [Kartu piutang PDF] [Kirim pengingat WA] │
└──────────────────────────┘
```

### 4.19 Cek harga (mode layar pelanggan)
```
┌──────────────────────────┐
│     ARAHKAN BARCODE      │
│      [ kamera / scan ]   │
│ Minyak Goreng 1 L        │
│ Rp18.000                 │  72 px
│ Beli 2: Rp17.500/pcs     │
│ (tanpa stok & modal)     │
└──────────────────────────┘
```
Perangkat yang dikunci di mode ini hanya bisa keluar dengan PIN anggota berizin.

### 4.20 Serah terima laci bersama
```
┌──────────────────────────┐
│ Serah terima · Laci Utama│
│ Dari: Sri   Ke: Rina     │
│ Hitung uang laci sekarang│
│ [ Rp 1.020.000        ]  │
│ (pecahan opsional)       │
│ [   SERAHKAN LACI   ]    │
│ [Lewati hitung]          │  hanya bila diizinkan
└──────────────────────────┘
```
Laci tetap terbuka; perangkat lain yang tergabung tetap berjualan. Anggota tanpa izin lihat selisih menghitung buta (uang seharusnya tidak tampil); "Lewati hitung" hanya untuk anggota ber-`see_selisih` atau dengan persetujuan PIN (BR-LAC-08).

### 4.21 Barang dicari
```
┌──────────────────────────┐
│ Pembeli cari barang yang │
│ tidak ada?               │
│ [ Ketik nama / pilih ]   │
│ [-] 1 [+]   [foto]       │
│ Pembeli (opsional) ▾     │
│ [      CATAT       ]     │
└──────────────────────────┘
```
Juga tersedia dari hasil pencarian kosong di kasir: tombol "Catat barang dicari".

### 4.22 Pos pemilik (pemilik saja)
```
┌──────────────────────────┐
│ Pos Pemilik · Des 2026   │
│ UANG AMAN DIAMBIL        │
│ Rp1.250.000              │
│ Laba bersih   Rp3.100.000│
│ Diambil       Rp1.000.000│
│ Utang jatuh tempo Rp600rb│
│ Kulakan rencana  Rp250rb │
│ [Ambil uang][Setor modal]│
│ Grafik modal usaha ▁▃▅▆  │
└──────────────────────────┘
```

Di bawah angka aman diambil tampil "Kas tunai di laci Rp..." dan "Kasbon belum tertagih Rp..."; bila aman diambil lebih besar dari kas tunai di laci, tampil "Sebagian untung ada di kasbon atau rekening, bukan di laci" (BR-PMK-08). Layar ini hanya online dan meminta PIN pemilik (langkah PIN server).

### 4.23 Tutorial & data latihan
- Pita oranye permanen "MODE LATIHAN – tidak tersimpan" di atas setiap layar; struk bertanda "LATIHAN".
- Tutorial interaktif 7 langkah (jual, bayar, kembalian, kasbon, barang masuk, cek harga, tutup laci) dengan sorotan elemen.
- Tombol "Keluar latihan" selalu terlihat.

### 4.24 Layar jasa tunai (tarik dan transfer tunai)
Menu "Jasa" → "Tarik tunai" atau "Transfer tunai" (FR-PPB-02, BR-PPB-05/06). Bukan bagian keranjang.
- Kolom besar: nominal, biaya admin (bawaan dari pengaturan), pilihan "Admin dipotong dari uang" atau "Admin dibayar tunai".
- Ringkasan sebelum simpan: "Laci −Rp95.000 · Rekening toko +Rp100.000 · Pendapatan admin Rp5.000".
- Tombol SIMPAN sebesar tombol SELESAI di kasir; setelah tersimpan muncul "Tersimpan" dan kembali ke menu Jasa.
- Hanya anggota berizin `cash_service` yang melihat menu ini; pendapatan admin tampil di laporan sebagai "pendapatan lain", bukan omzet.

### 4.25 Pesanan DP dan bayar kasbon lama di layar bayar
- Layar bayar (4.3 dan 4.17) memiliki baris tambahan "Sekalian bayar kasbon Rp… (pilih utang)" bila pelanggan dipilih dan punya kasbon (FR-BYR-06 AC5). Baris ini menambah "Total yang harus dibayar" dan tidak dihitung dua kali pada uang seharusnya laci.
- Pada pesanan DP yang diselesaikan, layar bayar menampilkan baris "DP diterima −Rp…" sebelum "Sisa tagihan"; DP terpakai sebagai pembayaran `dp` (FR-KSR-04 AC4).
- Tombol uang cepat (BR-TRX-03) tetap pecahan 2rb sampai 100rb; satu chip "Saran" dinamis (pembulatan ke atas dari total) tampil terpisah dan bukan pengganti pecahan.
- Bila pajak dinyalakan, baris "Termasuk pajak Rp…" tampil di bawah total; angka total tidak berubah (FR-KSR-08 AC4).

### 4.26 Perlu perhatian (pemilik)
Daftar catatan tertunda dan catatan "Perlu ditinjau". Tiap baris memuat jenis, nominal, perangkat, waktu, dan alasan. Tiga tombol besar per baris: **Terima apa adanya**, **Perbaiki dan kirim ulang**, **Buang dengan alasan** (BR-OFF-14). Hanya online dan meminta PIN pemilik (langkah PIN server).

## 5. Status dan Pesan
| Situasi | Tampilan |
|---|---|
| Online, semua terkirim | Pill putih tepi abu "ONLINE · Semua data terkirim" |
| Mengirim | Pill biru pastel "ONLINE · Mengirim 5 data…" |
| Offline | Pill kuning "OFFLINE · 3 transaksi menunggu kirim" |
| Offline ≥ 5 hari | Pita kuning penuh lebar "Sambungkan internet dalam 2 hari" |
| Masa tenggang | Pita kuning "Masa aktif habis. Toko terkunci dalam 4 hari." |
| Toko terkunci | Layar penuh dengan penjelasan dan kontak admin |
| Stok habis | Label "Stok habis" di kotak barang, tetap bisa dijual |
| Struk gagal | Toast "Struk belum tercetak" + tombol "Cetak ulang" |
| Laci bersama dipakai beberapa HP | Pill "Laci Utama · 3 HP" di bilah atas |
| Perubahan master tertimpa | Notifikasi pemilik "Harga Minyak diubah Rina, lalu Sri" dengan tautan riwayat |
| Jam HP salah | Pita kuning "Jam HP tidak sesuai. Waktu transaksi memakai jam server." |
| Saldo PPOB menipis | Toast + notifikasi pemilik |
| Data kosong | Contoh: "Belum ada kasbon. Kasbon muncul di sini saat pembeli berutang." |
| Catatan tertunda | Pita kuning "2 catatan perlu perhatian" di Hari ini; ketuk membuka layar 4.26 |
| Perlu ditinjau | Label "Perlu ditinjau" pada transaksi dan laporan laci |

## 6. Responsif
| Perangkat | Kanvas acuan | Tata letak |
|---|---|---|
| **HP portrait (utama)** | 393 × 764 | Grid 2 kolom × 3 baris (6), bar keranjang bawah, mode satu tangan |
| Tablet portrait | 744 × 1133 | Grid 6 atau 8 kotak (2 kolom × 3 atau 4 baris), keranjang ringkas bawah |
| Tablet landscape | 1133 × 744 | Grid 60% + keranjang 40%, grid 6/8 |
| Desktop | 1280 × 832 | Seperti tablet landscape, lebar maksimum 1280 px |

## 7. Panduan Pertama Kali
- Saat pertama login, anggota ditawari "Coba dulu dengan data latihan" atau "Langsung mulai".
- Tutorial interaktif (4.23) dapat dibuka lagi dari Menu → Bantuan; setiap layar punya tombol "?" berisi penjelasan singkat bergambar.
