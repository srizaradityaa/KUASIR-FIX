# Tech Stack dan Arsitektur
**Kasir Warung** · Status: Final · Desember 2026

---

## 1. Ringkasan Keputusan
| Lapisan | Pilihan | Alasan |
|---|---|---|
| Frontend | React 18 + TypeScript + Vite | Ekosistem besar, cocok untuk PWA, tipe data ketat untuk logika uang |
| Rute & navigasi | React Router 6 (riwayat browser, `createBrowserRouter`), path per layar sesuai UI-UX §3a | Tombol Kembali HP wajar, muat ulang aman, layar bisa dibuka langsung |
| Gaya & komponen | Tailwind CSS + komponen sendiri berbasis Radix UI | Token desain "Kontras tegas" mudah dikunci; aksesibilitas bawaan Radix |
| PWA & offline | vite-plugin-pwa (Workbox) | Service worker, cache aset, aplikasi dapat dipasang |
| Database lokal | IndexedDB melalui Dexie.js | Kueri cepat, transaksi atomik, cocok untuk ribuan barang dan transaksi |
| State & data | TanStack Query (data server) + Zustand (state kasir) | Pemisahan jelas data server vs keranjang |
| Validasi | Zod | Skema sama untuk form, antrean kirim, dan payload sinkron |
| Platform | PWA untuk **Chrome Android (HP utama)**, tablet & desktop didukung; iPhone sebisanya | Keputusan produk |
| Pencarian | MiniSearch di klien (fuzzy, prefix, kode singkat) | Toleran salah ketik, berjalan offline |
| Scan barcode | BarcodeDetector API, cadangan @zxing/browser; scanner eksternal mode keyboard | Kamera HP tanpa pustaka berat bila didukung |
| Cetak struk | Web Bluetooth (printer BLE) + ESC/POS 58/80 mm; cadangan `window.print()` dengan CSS thermal, atau aplikasi perantara cetak | Printer Bluetooth klasik tidak dapat diakses langsung dari browser |
| Ekspor PDF | pdfmake di klien | Laporan & kartu piutang tanpa server |
| Notifikasi | Web Push (VAPID) dari Supabase Edge Function | Notifikasi pemilik saat aplikasi tertutup |
| Ekspor/impor Excel | SheetJS (xlsx) di sisi klien | Ekspor laporan, impor produk |
| Backend (BaaS) | Supabase: Postgres, Auth, Row Level Security, RPC (fungsi Postgres), Edge Functions | Database relasional untuk data uang, keamanan per baris, tanpa server sendiri |
| Penyimpanan media | Cloudflare R2 | Murah, tanpa biaya keluar data |
| Fungsi edge Cloudflare | Cloudflare Workers | URL unggah R2 bertanda tangan, ping terjadwal |
| Hosting frontend | Cloudflare Pages, deploy otomatis dari GitHub | CDN global, gratis untuk uji coba |
| Repositori & CI | GitHub + GitHub Actions | Lint, uji, build di setiap pull request |
| Uji | Vitest, Testing Library, Playwright, pgTAP | Unit, komponen, end-to-end, aturan RLS |

## 2. Diagram Arsitektur

```mermaid
flowchart LR
  subgraph Perangkat["Tablet/HP (Chrome)"]
    UI[Aplikasi React PWA]
    SW[Service Worker]
    IDB[(IndexedDB / Dexie)]
    Q[Antrean kirim]
    UI --> IDB
    UI --> Q
    Q --> IDB
    SW -. cache aset .-> UI
  end
  subgraph CF["Cloudflare"]
    PAGES[Pages: aset statis]
    W1[Worker: media-sign]
    W2[Worker Cron: ping 2 hari]
    R2[(R2: media)]
  end
  subgraph SB["Supabase"]
    AUTH[Auth]
    PG[(Postgres + RLS)]
    RPC[RPC: sync_push / sync_pull]
    EF[Edge Functions: admin, undangan perangkat, langganan, notifikasi]
  end
  UI -->|HTTPS| PAGES
  Q -->|sync_push| RPC
  UI -->|sync_pull| RPC
  RPC --> PG
  UI --> AUTH
  UI --> EF
  EF --> PG
  UI -->|minta URL unggah| W1
  W1 -->|verifikasi JWT| AUTH
  UI -->|PUT file| R2
  W2 --> PG
  EF -->|Web Push| SW
```

## 3. Identitas dan Autentikasi
### 3.1 Jenis identitas
| Identitas | Cara login | Dipakai untuk |
|---|---|---|
| Admin | Email + password (Supabase Auth), MFA disarankan | Konsol admin |
| Pemilik | Email atau nama pengguna + password (Supabase Auth; tanpa SMS/OTP pada rilis pertama; reset lewat admin, BR-LOG-13) | Mendaftarkan perangkat, pengaturan, laporan dari perangkat mana pun |
| Kerabat (opsional) | Email/nomor HP + password, bila diberi akun oleh pemilik | Melihat laporan dari HP pribadi |
| **Perangkat** | Akun Supabase khusus perangkat, dibuat Edge Function saat undangan disetujui | Semua akses data dari HP/tablet warung |
| Anggota toko di perangkat | Ketuk foto + PIN 4 digit, diverifikasi **lokal** | Menandai siapa pelaku setiap catatan |

### 3.2 Alur pendaftaran perangkat (undangan)
1. Pemilik membuka "Tambah perangkat"; `device-invite-create` membuat kode 6 digit + token (15 menit), ditampilkan sebagai QR dan tautan WhatsApp.
2. HP baru membuka tautan/memindai QR/mengetik kode, memberi nama; `device-invite-request` mencatat permintaan.
3. Pemilik menyetujui (`device-invite-approve`); Edge Function membuat akun perangkat (`app_metadata: { role: 'device', toko_id, device_id }`) dan baris `devices`.
4. HP baru menerima sesi perangkat saat *polling*, lalu mengunduh data awal ke IndexedDB.
5. Pemulihan: pemilik login dengan password di perangkat baru (`device-register-owner`).
6. Pembatasan: percobaan kode salah dibatasi (BR-LOG-12); layar persetujuan menampilkan nama, jenis, dan waktu permintaan perangkat.

### 3.3 PIN dan offline
- Hash PIN (PBKDF2-SHA256, salt per anggota) disinkronkan ke perangkat toko; verifikasi dilakukan lokal sehingga berjalan offline.
- Setiap catatan membawa `member_id` pelaku dan, bila perlu, `approver_id`. Izin per anggota (`members.permissions`) disinkronkan ke perangkat agar tampilan dan persetujuan berjalan offline; server memeriksa ulang izin saat menerima. Izin khusus pemilik ditolak untuk anggota lain.
- Batas offline 7 hari (BR-OFF-10): perangkat menyimpan `last_server_contact`; jika lebih dari 7 hari, layar jualan dikunci hingga sinkron berhasil.
- Mencabut perangkat: `devices.revoked_at` diisi dan akun perangkat diblokir; RLS menolak semua akses perangkat tersebut.
- **Risiko PIN 4 digit (diterima):** hash PIN ada di semua perangkat toko, sehingga pengguna teknis dapat mencoba menebak PIN dari IndexedDB (10.000 kemungkinan × 210.000 iterasi). Dimitigasi dengan pencabutan perangkat, log aktivitas, dan **langkah PIN server** (BR-ROL-08) untuk aksi pemilik yang paling sensitif, yang diperiksa terhadap hash di server dengan kunci 5 menit. Aksi lain tetap memakai PIN lokal.

### 3.4 Row Level Security (prinsip)
- Setiap tabel toko memiliki kolom `toko_id`.
- Fungsi `auth_toko_id()` membaca `toko_id` dari JWT (perangkat) atau dari keanggotaan (`members.auth_user_id`) untuk pemilik/kerabat yang login dengan password.
- Kebijakan: baca/tulis hanya bila `toko_id = auth_toko_id()` dan perangkat tidak dicabut. Peran perangkat tidak diberi SELECT/INSERT/UPDATE langsung pada tabel; semua lewat RPC `SECURITY DEFINER`. Baca langsung (PostgREST) hanya untuk JWT password pemilik/kerabat. `owner_entries` hanya terbaca lewat `report_owner` (langkah PIN server).
- Penulisan transaksi hanya melalui RPC `sync_push` (SECURITY DEFINER) yang menjalankan validasi bisnis; tabel transaksi tidak dapat di-INSERT langsung oleh klien.
- Status toko terkunci (BR-TOK-04) diperiksa di `sync_push`: catatan yang dibuat sebelum waktu kunci tetap diterima, catatan baru ditolak.

### 3.5 Batas kepercayaan identitas anggota
- Server mengautentikasi **perangkat** (JWT perangkat), bukan anggota. PIN diverifikasi lokal, sehingga server mempercayai `member_id` yang dikirim perangkat terdaftar dan hanya memeriksa izin anggota itu, bukan keasliannya.
- Penyaringan izin di server (kolom selisih, modal dan laba, laporan, ekspor) melindungi dari anggota yang memakai aplikasi dengan identitasnya sendiri. Pengguna teknis yang memalsukan `member_id` di perangkat toko tidak dicegah. Risiko ini diterima agar kasir tetap berjalan offline dan sederhana.
- Mitigasi: log aktivitas mencatat `member_id` dan `device_id` pada setiap catatan, perangkat dapat dicabut seketika (BR-DEV), dan izin khusus pemilik (P) ditolak server untuk `member_id` non-pemilik.
- Perangkat menerima data sesuai gabungan izin anggota yang masuk di perangkat itu dalam 30 hari terakhir (`device_members`, BR-ROL-07), agar persetujuan dan tampilan berjalan offline; tampilan menyaring per anggota yang sedang masuk. Jadi NFR-SEC-10 menjamin penyaringan di server dan tampilan, bukan kerahasiaan data di perangkat terhadap pengguna teknis.

## 4. Strategi Offline-First
### 4.1 Prinsip
1. **Lokal dulu:** setiap tindakan ditulis ke IndexedDB dalam satu transaksi Dexie bersama entri antrean kirim. Layar membaca dari IndexedDB.
2. **Catatan tidak ditimpa:** penjualan, pergerakan stok, kasbon, uang keluar adalah catatan tambah-saja (append-only). Koreksi berupa catatan pembalik.
3. **ID dari perangkat:** semua ID adalah UUID v7 yang dibuat perangkat (urut waktu, aman dari bentrok).
4. **Server penentu akhir:** server menghitung ulang nilai turunan (uang seharusnya, selisih, harga modal, stok) dari catatan.
5. **Data master per kolom:** perubahan master dikirim sebagai catatan per kolom; kolom yang diterima server terakhir menang; nilai yang tertimpa disimpan di `master_changes` (BR-OFF-07). Tidak memakai CRDT.
6. **Waktu terkoreksi:** perangkat menyimpan `clock_offset_ms` dari `server_time` setiap sinkron dan memakai jam monotonik (`performance.now`) untuk mendeteksi jam yang diubah; `occurred_at = device_time + offset`. Urutan akuntansi = `server_seq`.
7. **Bilangan bulat:** uang rupiah, modal 1/100 rupiah, stok satuan terkecil; satu pustaka `money.ts`/`qty.ts` dipakai klien dan diuji dengan uji properti (fast-check).
8. **Tanda, bukan penolakan:** fakta uang yang sudah terjadi diterima dan diberi `review_flag`; penolakan hanya untuk kasus di BR-OFF-11.

### 4.2 Antrean kirim (outbox)
| Kolom | Isi |
|---|---|
| `id` | UUID entri antrean |
| `entity` | jenis catatan; nama sama dengan "Entitas kejadian" di Spesifikasi API §5.1 (`sale`, `customer_ledger`, `purchase`, `cash_entry`, `stock_count`, `stock_adjust`, `session_open`, `session_close`, `void`, …) atau `master` untuk perubahan satu kolom |
| `payload` | catatan lengkap beserta anak-anaknya (contoh: sale + items + payments) |
| `created_at` | waktu di perangkat |
| `attempts`, `last_error` | untuk percobaan ulang |

### 4.3 Siklus sinkron
1. Pemicu: kembali online, aplikasi dibuka, setiap 30 detik saat online, setelah transaksi selesai.
2. **Push:** kirim antrean urut `created_at` dalam batch ≤ 50 ke `sync_push`.
3. Server memasukkan setiap catatan dengan `INSERT … ON CONFLICT (id) DO NOTHING`, lalu mengembalikan status per ID: `accepted`, `duplicate` (dianggap sukses), atau `rejected` beserta alasan.
4. Perangkat menghapus entri antrean hanya untuk `accepted`/`duplicate` (BR-OFF-05). `rejected` dicatat di tabel server `sync_rejections` (Model data §13) agar pemilik dapat melihatnya di "Perlu perhatian" dari perangkat mana pun, ditindaklanjuti sesuai BR-OFF-14, dan tidak dikirim ulang otomatis. Perubahan di satu perangkat tampil di perangkat lain yang online paling lambat satu siklus sinkron (30 detik) setelah diterima server (NFR-PRF-11).
5. **Pull:** `sync_pull(cursor)` mengembalikan baris yang berubah sejak `cursor` (kolom `change_seq` bigint per toko dari `toko_counters` yang dikunci, Model data §1). Perangkat menyimpan cursor terakhir.
6. Kegagalan jaringan: percobaan ulang dengan jeda bertahap (2 s, 4 s, 8 s … maks 5 menit).

### 4.4 Anti data ganda — lapisan pengaman
- Kunci utama UUID dari perangkat + `ON CONFLICT DO NOTHING`.
- Satu proses sinkron aktif per perangkat (kunci di IndexedDB + Web Locks API) agar dua tab tidak mengirim bersamaan.
- Nomor struk unik per perangkat: `{kode_perangkat}-{urutan}` (contoh `A1-000123`), dengan indeks unik di server. Kode perangkat tidak pernah dipakai ulang (BR-LOG-14); bentrok dengan ID berbeda diberi akhiran `-R` dan ditandai, tidak ditolak (BR-OFF-15).
- Uji khusus: putus jaringan setelah server menerima tetapi sebelum perangkat menerima jawaban (Rencana pengujian TS-SYN).

### 4.5 Konflik dan aturan penyelesaian
| Situasi | Aturan |
|---|---|
| Dua perangkat menjual stok terakhir offline | Keduanya diterima; stok minus ditandai; bila stok minus dimatikan toko, tetap diterima dan ditandai (BR-STK-02) |
| Dua perangkat membuka sesi laci yang sama offline | Sesi kedua digabung ke sesi pertama (`merged`), transaksi tidak hilang (BR-LAC-11) |
| Harga berubah saat perangkat offline | Transaksi memakai harga snapshot di perangkat; harga master mengikuti perubahan terakhir yang diterima server |
| Data master diubah di dua perangkat | Per kolom, terakhir diterima menang; riwayat disimpan |
| Kasbon melampaui batas karena offline | Diterima, `over_limit` ditandai |
| FEFO saat offline | Perangkat memperkirakan batch; server mengalokasikan batch final saat menerima |
| Jam perangkat salah | Waktu terkoreksi; jam mundur → `clock_suspect`, pakai waktu diterima |
| Toko terkunci saat offline | Catatan sebelum waktu kunci diterima |

### 4.6 Pemulihan server dan kirim ulang
Bila database dipulihkan dari cadangan (RPO ≤ 24 jam), operator menaikkan `platform_state.restore_epoch` dan mengisi `restored_to`. Perangkat membaca `restore_epoch` dari `sync_pull`; bila berubah, perangkat mengirim ulang semua kejadian di store `facts` (60 hari) yang lebih baru dari `restored_to` lewat `sync_push`. Karena idempoten (`ON CONFLICT DO NOTHING`), kejadian yang sudah ada dijawab `duplicate`. Batas: perubahan data master dalam jendela pemulihan dapat hilang (antrean master dihapus setelah diterima), sehingga pemilik diminta memeriksa harga dan produk terbaru (BR-DAT-04).

## 5. Media (Cloudflare R2)
- Jenis media: foto barang, gambar QRIS statis, foto nota, foto anggota, logo toko, foto barang dicari, berkas impor produk.
- Alur: klien mengecilkan gambar (maks sisi 800 px, WebP, target ≤ 200 KB; batas keras server 1 MB, lihat Spesifikasi API §9) → minta URL ke Worker `media-sign` dengan JWT Supabase → Worker memverifikasi JWT dan `toko_id` → mengembalikan URL PUT bertanda tangan (5 menit) dengan kunci `toko/{toko_id}/{jenis}/{uuid}.webp` → klien mengunggah → kunci disimpan di catatan.
- Saat offline, foto disimpan sebagai Blob di IndexedDB dan diunggah saat sinkron.
- Tampilan: URL GET bertanda tangan atau domain publik R2 khusus aset non-sensitif (foto barang). Foto nota dan QRIS memakai URL bertanda tangan.

## 5a. Suara, Label, dan Barcode Toko
- **Suara kasir** memakai Web Speech API (`speechSynthesis`) dengan suara `id-ID` bawaan perangkat. Angka diubah menjadi kalimat terbilang di klien (fungsi `terbilang()` yang diuji). Di Android, suara Indonesia dari layanan teks-ke-ucapan perangkat dapat bekerja offline bila paket suaranya sudah diunduh.
- **Label harga rak** dicetak lewat jalur printer ESC/POS yang sama dengan struk. Barcode dicetak memakai perintah barcode bawaan printer (EAN-13/CODE128); bila printer tidak mendukung, barcode digambar sebagai bitmap.
- **Barcode toko** dibuat server (`rpc/barcode_generate`) agar unik per toko; formatnya EAN-13 `{awalan toko 4 digit}{urutan 8 digit}{digit cek}`; awalan toko (`store_barcode_prefix`) selalu diawali angka 2 (rentang internal) sehingga tidak bentrok dengan barcode pabrik.
- **Ekspor Excel** daftar kulakan dan laporan memakai pustaka SheetJS di klien.

## 5b. Data Latihan, Notifikasi, Cetak
- **Data latihan**: database Dexie terpisah `kasir_latihan` dengan data contoh; mode latihan memakai lapisan data yang sama tetapi antrean kirimnya dimatikan. Tidak ada tabel latihan di server.
- **Notifikasi**: anggota penerima (pemilik, atau kerabat bila diatur) mendaftarkan langganan Web Push dari perangkatnya; langganan disimpan per pasangan perangkat dan anggota (`push_subscriptions`). Edge Function `notify-dispatch` (pg_cron tiap 5 menit dan harian) hanya mengirim ke langganan milik anggota penerima. Teks push tidak memuat angka sensitif (selisih, laba, modal); rincian terbuka setelah anggota berizin masuk, karena perangkat dapat dipakai bergantian (NFR-SEC-10).
- **Cetak**: lapisan `printer` dengan dua jalur — BLE (Web Bluetooth GATT, ESC/POS) dan `window.print()` dengan lembar gaya 58/80 mm. Menu "Uji printer" menentukan jalur per perangkat.
- **iPhone**: aplikasi meminta "Tambahkan ke Layar Utama" dan meminta `navigator.storage.persist()`; layar utama menampilkan jumlah transaksi belum terkirim.
- **Pembungkus native** (Capacitor, khusus Android) hanya bila uji printer di toko sasaran gagal; kode web tidak ditulis ulang.

## 6. Tugas Terjadwal
| Tugas | Pelaksana | Jadwal |
|---|---|---|
| Ping Supabase (query `select 1` melalui RPC `health_ping`) | Cloudflare Worker Cron | Setiap 2 hari (`0 2 */2 * *`) |
| Pengingat jatuh tempo utang supplier (H-3) | Supabase pg_cron | Harian 07.00 waktu toko |
| Ubah status toko: aktif → tenggang → terkunci | Supabase pg_cron | Setiap jam |
| Ringkasan perangkat lama tidak sinkron | Supabase pg_cron | Harian |
| Menutup hak batal harga massal setelah 24 jam | Supabase pg_cron | Setiap jam |
| Notifikasi & ringkasan harian | Edge Function `notify-dispatch` via pg_cron | Tiap 5 menit + harian |
| Promo mulai/selesai, kasbon terlambat, kedaluwarsa dekat, snapshot target | Supabase pg_cron | Setiap jam |
| Backup harian database ke R2 (pg_dump terenkripsi) | GitHub Actions terjadwal | Harian 02.00 WIB |
| Hapus berkas ekspor di R2 yang lebih tua dari 24 jam (NFR-SEC-11) | Aturan lifecycle R2 pada prefiks `toko/*/export/` | Otomatis |

## 7. Langganan dan Pembayaran Paket
- Paket Gratis dan Manual tidak memerlukan payment gateway.
- Paket Langganan otomatis memerlukan payment gateway yang mendukung rekening penerima admin (contoh untuk Indonesia: Midtrans atau Xendit). Webhook diterima Edge Function `subscription-webhook`, yang memperpanjang `tokos.active_until`.
- Pemilihan gateway diputuskan paling lambat di akhir Fase 8 Roadmap agar webhook dapat dikerjakan di Fase 10.

## 8. Lingkungan
| Lingkungan | Frontend | Backend |
|---|---|---|
| Lokal | Vite dev server | Supabase CLI lokal |
| Staging | Cloudflare Pages preview per branch | Proyek Supabase staging |
| Produksi | Cloudflare Pages branch `main` | Proyek Supabase produksi |

Variabel lingkungan frontend hanya berisi URL Supabase dan anon key. Kunci service role, kunci R2, dan secret webhook disimpan di secret Edge Function/Worker.

## 9. Struktur Repositori
```
/apps/web            Aplikasi React PWA
  /src/features      kasir, bayar, laci, kas, pelanggan, kulakan, stok, titipan, ppob, laporan, target, dicari, cek-harga, tutorial, pengaturan, admin
  /src/db            skema Dexie, antrean kirim, sinkron
  /src/lib           uang (integer rupiah), terbilang, suara, satuan, printer (struk & label), barcode
/supabase
  /migrations        berkas SQL berversi
  /functions         device-invite-*, device-revoke, device-register-owner, admin-*, subscription-webhook, notify-dispatch, push-subscribe
  /tests             pgTAP (RLS, RPC)
/workers
  /media-sign        URL unggah R2
  /cron-ping         ping terjadwal
/doc                 dokumen ini (lihat doc/README.md untuk urutan prioritas dokumen)
```

## 10. Aturan Teknis Penting
- **Uang disimpan sebagai bilangan bulat rupiah** (`bigint`), tidak pernah float.
- **Jumlah barang** disimpan sebagai bilangan bulat satuan terkecil (gram, ml, pcs); harga modal 1/100 rupiah. Tidak ada float.
- Waktu disimpan UTC (`timestamptz`); tampilan mengikuti zona waktu toko.
- Semua perhitungan uang di klien dan server memakai fungsi yang sama dan diuji dengan kasus yang sama.
- Pustaka berat (SheetJS, pdfmake, @zxing/browser) dimuat malas (*lazy*) dan di-precache oleh service worker setelah pemasangan pertama sehingga tetap berjalan offline; ukurannya tidak dihitung pada batas unduhan awal NFR-PRF-07.
- **Rute (SPA).** Semua path di UI-UX §3a dilayani satu `index.html`. Cloudflare Pages memakai fallback SPA (`/* /index.html 200`), dan service worker menjawab navigasi path apa pun dari cache (*navigation fallback*) sehingga path terbuka saat offline.
- **Penjaga rute** (`beforeLoad`): cek sudah masuk, izin anggota, dan sesi laci terbuka; urutan alihan: `/masuk` → `/buka-laci` → layar tujuan. Layar hanya-online memeriksa koneksi dan langkah PIN server (BR-ROL-08).
- **Keranjang disimpan** di IndexedDB (bukan hanya memori Zustand) agar tahan Kembali dan muat ulang. Pindah ke `/kasir/bayar` memakai *push*; setelah SELESAI memakai *replace*.
- Parameter path hanya ID (`:pelangganId`, `:transaksiId`); tidak ada data uang, nama, PIN, atau token di URL.
- Font Archivo (berat 600–900) dihosting sendiri (woff2 subset Latin) dan masuk precache; tidak dimuat dari Google Fonts agar berjalan offline dan masuk anggaran NFR-PRF-07.

## 11. Batasan yang Diketahui
- Web Bluetooth tidak tersedia di Safari iOS/iPadOS dan hanya mendukung printer BLE; printer Bluetooth klasik memakai cetak browser/aplikasi perantara (BR-STR-01).
- Web Push di iPhone hanya untuk PWA yang dipasang di layar utama (iOS 16.4+).
- Kualitas dan ketersediaan suara Indonesia bergantung pada perangkat; beberapa tablet murah tidak memiliki suara `id-ID` sampai pengguna mengunduhnya.
- Paket gratis Supabase: tanpa backup otomatis, batas ukuran database, dan proyek dijeda bila tidak aktif; ping 2 hari mencegah jeda, dan backup wajib sebelum penggunaan sungguhan.
- Browser dapat menghapus penyimpanan lokal bila ruang perangkat sangat penuh; dimitigasi dengan permintaan persistent storage dan peringatan ruang penyimpanan.

- Toko sungguhan hanya berjalan di proyek Supabase berbayar (backup dan tanpa jeda proyek); paket Gratis hanya untuk staging dan uji (NFR-REL-07).

## 12. Matriks Kemampuan Offline
Satu-satunya daftar resmi tentang apa yang berjalan tanpa internet (BR-OFF-01, NFR-OFF-01). Klien menghitung sendiri angka perkiraan memakai satu modul rumus yang sama dengan server (NFR-MNT-05); server menentukan hasil akhir.

| Kemampuan | Offline | Catatan |
|---|---|---|
| Kasir: jual, semua metode bayar, kasbon, saldo, DP, tahan transaksi | Penuh | Kode QRIS tampil dari cache |
| Login, ganti penjaga, persetujuan PIN | Penuh | PIN lokal |
| Buka, serah terima, tutup laci; saldo laci perkiraan; selisih | Penuh | Angka final dihitung server |
| Produk, harga satuan, pelanggan, supplier: tambah dan ubah | Penuh | Konflik per kolom (§4.5) |
| Barang masuk, bayar supplier, retur supplier, pesanan supplier, daftar kulakan | Penuh | Daftar kulakan dihitung lokal |
| Stok: penyesuaian, opname (termasuk bergilir), kedaluwarsa | Penuh | Opname bergilir dipilih lokal |
| Persetujuan barang masuk pegawai | Penuh | Kejadian `purchase_review` |
| Persetujuan opname (`stock_count_approve`) | Online saja | RPC |
| Kas keluar/masuk, pindah laci, mencatat pos pemilik | Penuh (menulis) | Membaca pos pemilik online saja |
| Titipan (setoran, pratinjau), PPOB, tarik/transfer tunai, jasa | Penuh | |
| Retur dan pembatalan | Penuh | Server menjadi penentu sisa retur |
| Barang dicari: catat | Penuh | Penggabungan online saja |
| Cek harga, layar pelanggan, struk, cetak | Penuh | Struk WhatsApp butuh internet di HP |
| Laporan Hari ini, rekap pribadi, kas per laci | Sebagian | Dihitung lokal dari 60 hari, berlabel "perkiraan" |
| Laporan detail, ekspor Excel/PDF | Online saja | |
| Membaca pos pemilik, uang aman diambil, grafik modal | Online saja | Langkah PIN server |
| Harga massal, impor produk, cetak label dari data | Online saja | |
| Kelola anggota, PIN, izin, undangan, cabut perangkat | Online saja | Langkah PIN server |
| Catatan tertunda: lihat dan selesaikan | Online saja | Langkah PIN server |
| Ekspor semua data, anonimisasi, hapus akun | Online saja | Langkah PIN server |
| Notifikasi push, pembaruan aplikasi | Online saja | Pembaruan ditunda sampai aman (FR-SYN-05) |