# Temuan Audit (Fase 0 + Fase 1)

Catatan hidup. Setiap audit fase menambah temuan baru di bawah. **Semua temuan di sini
DITUNDA** -- baru dikerjakan setelah SELURUH fase selesai dibangun dan diaudit (instruksi
pengguna, 2026-12-08). Jangan hapus baris; tandai status saat dikerjakan.

Status: `terbuka` | `dikerjakan` | `tidak-relevan` (dgn alasan)

## Audit #1 -- Fase 0 + Fase 1 (MS-0.1..MS-1.7), 2026-12-08

Dilakukan agent independen (general-purpose, belum lihat histori kerja). Ringkasan status
milestone: MS-0.1 partial, 0.2 lengkap, 0.3 partial, 0.4 partial, 1.1 lengkap, 1.2 partial,
1.3 lengkap, 1.4 partial, 1.5 partial, 1.6 partial, 1.7 partial.

| # | Severity | Status | Ringkasan | Rujukan doc | Lokasi |
|---|---|---|---|---|---|
| 1 | High | terbuka | Service worker (`apps/web/sw.js`) hanya precache file same-origin; modul CDN (Preact/htm/Dexie/supabase-js dari esm.sh) tak ter-cache -- offline cold-load bisa gagal total render. | MS-0.1/MS-0.4 syarat lulus (PWA kosong terbuka offline) | apps/web/sw.js |
| 2 | High | terbuka | `revokeDevice()` (devices.js) dan `recoverAsOwner()` (pairing.js) sudah ada di backend+client lib tapi TAK PERNAH dipanggil dari UI manapun -- FR-LOG-04 (cabut/pulihkan perangkat) tak bisa dilakukan lewat app sungguhan. | FR-LOG-04 AC1/AC2 | apps/web/src/main.js (tak ada pemanggil) |
| 3 | Medium | terbuka | FR-USR-02 "Persetujuan PIN" (modal approval saat anggota tak berizin coba aksi) -- nol implementasi, cuma komentar di auth.js. | FR-USR-02 AC1/AC2, MS-1.5 syarat lulus | apps/web/src/auth.js (komentar saja) |
| 4 | Medium | terbuka | FR-USR-03 AC2: mode sederhana tak menyembunyikan menu admin -- tombol Anggota/Perangkat gated oleh permission, bukan `view_mode`. | FR-USR-03 AC2 | apps/web/src/main.js (Home()) |
| 5 | Medium | terbuka | `qr_payload`/`wa_url` sudah dikembalikan device-invite-create tapi dibuang client; DevicesScreen cuma tampilkan kode teks. Layar approval tak tampilkan jenis perangkat/waktu/peringatan wajib. | FR-LOG-01 AC1/AC5, BR-LOG-12 | apps/web/src/main.js (DevicesScreen) |
| 6 | Medium | terbuka | `devices.code` pakai hex random (`authUser.user.id.slice(0,8)`), bukan skema sekuensial "A1, A2, ..." per toko. | BR-LOG-14, FR-LOG-01 AC3 | supabase/functions/device-invite-approve, device-register-owner |
| 7 | Medium | terbuka | Konflik dokumen: Model_data.md §4.1 tandai `see_activity_log` sbg (P), Aturan_bisnis_dan_glosarium.md §3.2 tidak. Kode (roles.mjs, migrasi 0028) ikut bacaan yang longgar tanpa menandai konfliknya -- perlu keputusan produk. | Model_data.md §4.1 vs Aturan_bisnis §3.2 | packages/shared/roles.mjs (OWNER_ONLY_KEYS) |
| 8 | Low | terbuka | Tak ada pesan "aksi ini perlu internet" saat aksi langkah-PIN dicoba offline -- cuma error jaringan mentah. | MS-1.6 syarat lulus | apps/web/src/main.js (semua alur prompt() PIN) |
| 9 | Low | terbuka | Fingerprint rate-limit pakai header `x-forwarded-for` (bisa dipalsukan client) sebelum `cf-connecting-ip`. Cap 20/toko tetap jadi backstop. | BR-LOG-12 | supabase/functions/device-invite-request/index.ts |
| 10 | Low | terbuka | Filter log aktivitas (per anggota/jenis aksi/tanggal) belum ada di `activity_log_list` atau UI -- cuma limit jumlah baris. | FR-USR-04 AC1 | supabase/migrations/0028..., apps/web/src/main.js (MembersScreen) |
| 11 | Low/nit | terbuka | Pesan error register toko tak persis "Login sudah terdaftar" -- muncul pesan generik Supabase auth. | FR-ADM-01 AC2 (nama FR perlu dicek ulang) | supabase/functions/admin-create-toko |

### Sudah dikonfirmasi bersih (tidak perlu tindakan)
- PBKDF2-SHA256 210.000 iterasi satu-satunya jalur hash PIN; bcrypt/crypt()/gen_salt lama sudah tergantikan total di skema final.
- Bug `search_path` mengecualikan `extensions` tidak berulang di fungsi lain selain yang sudah diperbaiki (0029).
- Model auth KP-06 (device-JWT + PIN step-up, password hanya utk BR-LOG-10) konsisten di semua RPC/Edge Function.
- RLS menolak device baca tabel sensitif langsung lewat PostgREST (NFR-SEC-10/14/TS-SEC-07).
- Preset peran (`roles.mjs`) cocok persis dgn tabel §3.2 utk 4 peran.
- 26 unit test `packages/shared/*.test.mjs` lolos semua.

### Gap yang SUDAH diketahui sebelumnya (bukan temuan baru, dicatat utk kelengkapan)
- FR-LOG-03 AC3 (laci pribadi & gerbang jualan) ditunda ke MS-4.1.
- FR-USR-04 AC4 (kartu ringkasan beranda mode sederhana) ditunda ke MS-2.x.
- UI PIN pakai `prompt()` bukan modal (DevicesScreen/MembersScreen) -- shortcut UX diketahui.
- Migrasi 0016-0019 (edge function lama) belum di-backfill ke repo lokal.
- `platform_admins`/toko sungguhan belum ada -- semua pengujian lewat data seed/SQL transaksi rollback, belum end-to-end lewat app nyata.

---

# Temuan Audit — Fase 2 (MS-2.1..MS-2.6), 2026-12-09

Dilakukan agent independen (general-purpose, audit-only, tidak mengubah kode). Ringkasan status milestone: MS-2.1 partial (FR-PRD-08 tak terpasang di UI), MS-2.2 lengkap, MS-2.3 lengkap, MS-2.4 partial (beberapa AC meleset), MS-2.5 partial (suara SELESAI salah), MS-2.6 berisiko gagal total (lihat #12).

| # | Severity | Status | Ringkasan | Rujukan doc | Lokasi |
|---|---|---|---|---|---|
| 12 | High | terbuka | `saveSale()` membungkus `db.transaction('rw', db.sales, db.sale_items, db.sale_payments, db.master_products, db.meta, ...)` TANPA menyertakan tabel `db.outbox`, padahal di dalamnya `enqueueOutbox()` dipanggil 3x (menulis ke `db.outbox`). Dexie menolak akses tabel yang tak terdaftar dalam scope transaksi aktif ("table not part of transaction") -- setiap `saveSale()` berpotensi melempar exception dan transaksi SELESAI gagal total, bertentangan langsung dengan syarat "satu langkah atomik". Tidak ada `sales.test.mjs` sama sekali sehingga bug ini tak tertangkap. | FR-KSR-08 AC1; MS-2.6 syarat lulus | apps/web/src/sales.js:58-110 |
| 13 | High | terbuka | FR-PRD-08 (Barcode tak dikenal) AC1/AC2 nol implementasi di UI. `recordUnmetRequest()` ada di products.js dan izin `register_barcode` ada di roles.mjs, tapi keduanya tak pernah dipanggil/dicek di manapun. `onScanOrSearch()` di CashierScreen diam saja bila barcode tak ketemu dan pencarian nama tak menghasilkan 1 hasil persis -- tak ada dialog "Barang belum terdaftar"+"Daftarkan sekarang" (anggota berizin) maupun "Cari manual"/"Catat sebagai barang dicari" (anggota lain). Ini persis demo wajib MS-2.1: "scan barcode tak dikenal menawarkan tambah produk". | FR-PRD-08 AC1/AC2 (BR-PRD-07); MS-2.1 demo & syarat lulus | apps/web/src/main.js (CashierScreen, `onScanOrSearch`, tak ada pemanggil `recordUnmetRequest`) |
| 14 | High | terbuka | Form edit produk (ProductsScreen) hanya mengekspos nama, kategori, kode singkat, barcode, satuan dasar, harga, timbang, favorit. Field wajib AC1 lain yg sudah didukung skema (`kind`/jenis, `merek`, `deskripsi`, `tags`, `min_stock`/`target_stock`, `shelf_location`, `is_receh_item`, `track_expiry`) TIDAK punya input sama sekali -- tak bisa diisi pengguna lewat app nyata. | FR-PRD-01 AC1 | apps/web/src/main.js:450-484 (ProductsScreen edit form) |
| 15 | High | terbuka | `sale_items` di Model_data §7.2 punya kolom `approver_id` khusus utk mencatat siapa yg menyetujui ubah harga/diskon (BR-TRX-10). `requestApproval()` di main.js memverifikasi PIN approver tapi HANYA mengembalikan boolean -- identitas approver dibuang, tak pernah disisipkan ke baris cart maupun ke `sale_items` yg disimpan `saveSale()`. Jejak audit utk override harga/diskon manual tak tersimpan sama sekali. | FR-KSR-02 AC2 (BR-TRX-10); Model_data §7.2 `approver_id` | apps/web/src/main.js:593-605 (`requestApproval`), apps/web/src/sales.js:71-76 (items.push, tak ada `approver_id`) |
| 16 | Medium | terbuka | Tombol -/+ jumlah di keranjang (`.qty-stepper button`) berukuran `min-height:40px; min-width:40px` -- melanggar langsung angka eksplisit AC "minimal 56 px", padahal token `--touch-min:56px` sudah ada & dipakai konsisten di elemen lain. | FR-KSR-02 AC1 | apps/web/src/style.css:128 |
| 17 | Medium | terbuka | Tabel Dexie `held_carts` (Model_data §7.5, dibuat di db.js versi 3) tak pernah dibaca/ditulis di manapun. Fitur "Tahan [F4]" (`holdCart`/`resumeHeld`) hanya menyimpan keranjang di state React komponen -- hilang saat refresh/navigasi/tutup tab, bertentangan dgn BR-TRX-07 "transaksi tertahan tersimpan di perangkat". | FR-KSR-02 AC3 (BR-TRX-07); Model_data §7.5 | apps/web/src/main.js:737-748 (`holdCart`, `resumeHeld`); apps/web/src/db.js:30 (tabel tak terpakai) |
| 18 | Medium | terbuka | Suara saat SELESAI salah: `selesai()` memanggil `speakTotal()` (mengucapkan "Total ... rupiah") -- sama persis dgn suara tombol TOTAL/BAYAR. `ucapkanKembalian()` dari terbilang.mjs (sudah benar & teruji, harus bilang "Terima kasih" krn MS-2.6 selalu uang pas) diimpor pun tidak, tak pernah dipanggil. | FR-KSR-07 AC1 | apps/web/src/main.js:759 (`selesai`), :769-773 (`speakTotal`); tak ada pemanggilan `ucapkanKembalian` |
| 19 | Medium | terbuka | Grid favorit kasir selalu 2 kolom x `PAGE_SIZE=6` hard-code, tak ada varian tablet "6 atau 8 kotak sesuai pengaturan/ukuran layar". | FR-KSR-01 AC3 | apps/web/src/main.js:639, 830 |
| 20 | Medium | terbuka | Label "Stok habis" (AC4) tak pernah dirender di grid kasir (grid card hanya foto+nama, tak ada indikator stok/label); gerbang persetujuan stok negatif (`adjust_stock`) dilewati total utk produk timbang (`!product.is_weighed && ...`) terlepas dari status `allow_negative_stock`. | FR-KSR-01 AC4 (BR-STK-02) | apps/web/src/main.js:655-660 (`addToCart`), :830-836 (grid, tak ada label) |
| 21 | Medium | terbuka | Skema lokal `master_product_barcodes` menyimpan field `product_id` yg tak ada di Model_data §6.7 (`barcode\|toko_id\|unit_id\|is_store_generated`); `findByBarcode()` lalu mengabaikan `unit_id` sepenuhnya dan selalu me-resolve ke produk dasar -- barcode yg sengaja didaftarkan utk satuan tertentu (mis. barcode khusus "slop") tak bisa memilih satuan itu saat discan. | FR-PRD-08 AC1; Model_data §6.7; FR-KSR-01 AC1 | apps/web/src/products.js:108-113 (`upsertProduct` barcode row), :281-285 (`findByBarcode`) |
| 22 | Low | terbuka | `sales.js` menghitung ulang rumus baris timbang secara manual (`Math.round((row.qty*row.unit_price)/1000)`) alih-alih memakai `weighedLineTotal()` dari money.mjs yg sudah teruji -- duplikasi logika uang yg bisa drift diam-diam dari rumus acuan. | BR-SAT-04 | apps/web/src/sales.js:64 |
| 23 | Low | terbuka | Menu "..." level-keranjang (AC3) di spec berisi satu menu gabungan (diskon total, catatan&nama pembeli, tahan, batalkan semua); implementasi memecahnya jadi tombol-tombol lepas yg selalu tampil, dan "..." di header keranjang hanya membuka catatan/nama pembeli. Fungsional ada semua, tapi struktur UI menyimpang dari deskripsi AC. | FR-KSR-02 AC3 | apps/web/src/main.js:854-856, 892-896 |
| 24 | Low | terbuka | Contoh angka literal di dokumen tak punya assert langsung: FR-PRD-03 AC4 (Rp10.000 @ Rp14.000/kg -> 714 g) dan FR-KSR-02 AC4 (diskon Rp1.000 atas baris Rp10.000/Rp5.000 -> 667/333) -- rumusnya benar (diverifikasi manual) tapi `money.test.mjs` hanya menguji angka lain yg mirip, bukan contoh persis dari dokumen. | FR-PRD-03 AC4; FR-KSR-02 AC4 | packages/shared/money.test.mjs |
| 25 | Low | terbuka | Tak ada `sales.test.mjs` sama sekali utk `saveSale()` -- satu-satunya fungsi yg menggabungkan mutasi stok, snapshot harga, dan tulis-banyak-tabel atomik (logika non-trivial) di seluruh Fase 2, sekaligus akan menangkap temuan #12 bila ada. | FR-KSR-08 (uji wajib TS-KSR-11) | apps/web/src/sales.js (tak ada file test) |

### Sudah diakui sbg shortcut di kode (bukan temuan baru -- hanya dicatat utk kelengkapan)
- `sales.js` (`getDeviceCode`): kode perangkat shortcut 2-huruf dari `device_id` -- sudah tercatat sbg Temuan #6 (Fase 0/1), hanya dipakai lagi di sini.
- `sales.js:90`: `tax_amount` dikunci 0 krn toggle pajak Pengaturan (BR-TOK-08) belum ada -- relevan ke FR-KSR-08 AC4 yg jadi belum teruji/tercakup penuh.
- `main.js` (`requestApproval`): verifikasi PIN approver tanpa kunci 5x-gagal -- shortcut diketahui.

### Sudah dikonfirmasi bersih (tidak perlu tindakan)
- `packages/shared/pricing.mjs`: urutan prioritas BR-HRG-06 persis benar, semua AC1-5 FR-PRD-04 teruji dgn angka contoh dokumen.
- `packages/shared/money.mjs`: `formatStock`, `quickWeighSteps`, `weighedLineTotal`, `averageCostC100`, `allocateProportional` -- rumus dan pembulatan benar, teruji dgn contoh dokumen.
- `packages/shared/search.mjs`: cocok persis contoh dokumen ("indomei"->Indomie, kode singkat exact tak toleran).
- `packages/shared/terbilang.mjs`: konversi angka->kata benar dan teruji luas; pemanggilannya di main.js yg tak lengkap (lihat #18).
- `products.js`: CRUD kategori/produk/satuan/tier/promo/harga-khusus konsisten dgn izin `manage_products`; `upsertProduct`/`duplicateProduct`/`setArchived` memenuhi AC1-4 FR-PRD-01 dari sisi data model & permission gating.
- Penguncian harga per baris (BR-TRX-14, snapshot di `sale_items`) sudah benar secara struktural di `saveSale()` (terlepas dari bug #12).
- Invarian tunai (BR-TRX-19) terpenuhi utk lingkup MS-2.6 (uang pas saja).

Catatan: temuan Fase 0+1 #6 (kode perangkat) dan #3-gaya (modal persetujuan PIN) muncul lagi bentuk barunya di kode Fase 2 -- tidak dihitung sbg temuan baru, hanya konteks.

---

# Temuan tambahan (verifikasi deploy manual), 2026-12-10

| # | Severity | Status | Ringkasan | Rujukan doc | Lokasi |
|---|---|---|---|---|---|
| 26 | Low | terbuka | Tak ada tombol "Reset/lepas perangkat ini" di UI -- sekali pilih "Lewati (mode latihan)" atau selesai pairing, `dev_skip_pairing`/sesi tersimpan permanen di IndexedDB; satu-satunya cara kembali ke PairingScreen adalah hapus data situs manual lewat DevTools (`wipeLocalData()` sudah ada di db.js tapi tak dipanggil dari UI manapun). | FR-LOG-04 (terkait temuan #2, cabut/pulihkan perangkat jg tak ada di UI) | apps/web/src/db.js:75 (`wipeLocalData`, tak terpakai); apps/web/src/main.js (tak ada pemanggil) |

---

# Temuan Fase 3 (MS-3.1-3.6), 2026-12-12

Verifikasi dilakukan dgn baca ulang kode + migrasi dari awal (bukan hanya percaya ringkasan sesi sebelumnya), diff definisi fungsi LIVE di Supabase vs file migrasi lokal (cocok persis, tak ada drift), dan telusur alur data klien->server utk tiap AC yg diklaim lulus saat build.

| # | Severity | Status | Ringkasan | Rujukan doc | Lokasi |
|---|---|---|---|---|---|
| 27 | High | terbuka | Deteksi `jam_berubah` (AC2 FR-SYN-04) tak bekerja utk kasus nyata yg justru jadi demo wajibnya (TS-SYN-13: jam dimundurkan lalu jual lalu sinkron). `clock_offset_ms` yg dikirim klien tiap `sync_push` dibaca dari meta `clock_offset_ms` yg HANYA ditulis ulang oleh `recordServerTime()` SETELAH respons sync_push sebelumnya tiba -- nilai itu beku sejak kontak sukses terakhir. Server membandingkan `v_dev.clock_offset_ms` (kolom `devices`, ditulis dari parameter request ronde SEBELUMNYA) dgn `p_new_clock_offset_ms` (parameter request ronde INI) -- pada skenario offline->ubah jam->jual->sinkron, KEDUA nilai itu sama persis (sama-sama nilai beku dari sebelum jam diubah, krn tak ada kontak server di antaranya utk mengukur ulang), sehingga selisihnya 0 dan `jam_berubah` TAK PERNAH terpasang pada transaksi yg justru bermasalah; occurred_at/business_date-nya ikut salah tanpa tertandai. Verifikasi MS-3.4 sebelumnya "lulus" krn diuji dgn mengirim `p_old_clock_offset_ms`/`p_new_clock_offset_ms` beda scara manual langsung sbg argumen SQL -- bukan lewat alur klien nyata (sync.js), jadi tak mewakili kondisi sesungguhnya. | FR-SYN-04 AC2 (BR-OFF-09); TS-SYN-13 | apps/web/src/sync.js:47-53 (`clock_offset_ms` yg dikirim), apps/web/src/db.js:59-66 (`recordServerTime`), supabase/migrations/0036 (`apply_sale_event` deteksi jam_berubah) |
| 28 | High | terbuka | Daftar putih tabel yg benar-benar diterapkan generic-apply di `sync_push` (`products, categories, members, devices, drawers, customers, suppliers, consignors, ppob_providers, expense_categories, toko_settings, product_units, price_tiers`) TAK mencakup 5 dari 9 entitas yg dipanggil `queueMaster()` di `products.js`: `price_lists`, `product_barcodes`, `promo_prices`, `customer_prices`, `unmet_requests`. Perubahan lapangan offline utk kelimanya tercatat ke `master_changes` tapi TAK PERNAH ditulis ke tabel aslinya -- namun kolom `master_changes.applied` di-hardcode `true` tanpa syarat (tak pernah dicek apakah cabang generic-apply benar jalan), dan klien menghapus catatan dari outbox sbg sukses ('accepted'). Hasilnya: pemilik ubah daftar harga/barcode/harga khusus pelanggan/promo saat offline, sinkron "berhasil" tanpa galat, tapi perubahan hilang diam-diam di server. | FR-SYN-03 AC1/AC2 (BR-OFF-07); Model_data §6 (price_lists dkk) | supabase/migrations/0037 (whitelist array di `sync_push`, baris master-branch); apps/web/src/products.js (`upsertPriceList`, `upsertPromoPrice`, `upsertCustomerPrice`, `recordUnmetRequest`, barcode row di `upsertProduct`) |
| 29 | Low | terbuka | Gerbang "aman utk update" (FR-SYN-05 AC1) didekati sbg `pending===0 && !showCashier` (bukan di layar Kasir) -- bukan cek eksplisit keranjang kosong/`held_carts` kosong. Ini sudah dikomentari sbg keputusan sengaja (satu2nya tempat keranjang/transaksi tertahan bisa "sedang dibuka" adalah layar Kasir), tapi tak memverifikasi `held_carts` benar2 kosong -- kalau suatu saat ada layar lain yg bisa tahan transaksi, gerbang ini tak lagi cukup. | FR-SYN-05 AC1; TS-SYN-08 | apps/web/src/main.js (`safeToUpdateRef`, efek dekat baris 1000) |
| 30 | Low | terbuka | Listener `controllerchange` di main.js (`location.reload()`) jg terpicu pada aktivasi SW PERTAMA KALI (tak ada controller sebelumnya, mis. pengunjung baru yg tab-nya masih terbuka saat instalasi selesai) -- bukan cuma saat update versi baru. Efeknya cuma reload tambahan yg tak perlu (tak merusak data), tapi menyimpang dari niat "reload hanya setelah update tertunda diterapkan". | FR-SYN-05 AC1 | apps/web/src/main.js (listener `controllerchange`) |
| 31 | Low | terbuka | `ReviewScreen` ("Perlu perhatian") hanya dimunculkan ke `member.role==='pemilik'` di Beranda, padahal RPC server `list_sync_rejections` (0032) scr eksplisit juga mengizinkan anggota berizin `see_activity_log` (bukan cuma pemilik) memanggilnya. Manajer berizin itu tak bisa membuka layarnya dari UI sama sekali (menyelesaikan tetap owner-only per BR-OFF-14, itu benar). | BR-OFF-14; supabase/migrations/0032 (`list_sync_rejections`, cek `v_actor.role='pemilik' or see_activity_log`) | apps/web/src/main.js (tombol "Perlu perhatian" di `Home`, gate `member.role==='pemilik'`) |

### Sudah dikonfirmasi bersih (tidak perlu tindakan)
- `sync.js`/`sales.js` batching, idempotensi (dedup by id, `exists` check sblm insert), Web Locks antar-tab, dan backoff bertahap (MS-3.1, FR-SYN-02 AC1/AC3/AC5/AC6) -- diuji live & sesuai.
- `sync_pull` penyaringan kolom (`see_cost_profit`->`sale_items.cost_c100`, `see_selisih`->`drawer_sessions/drawer_segments`) via union izin `device_members` 30 hari (MS-3.2, FR-SYN-06 AC1) -- diuji live dgn JWT device nyata, hasil benar.
- Resolusi konflik kolom-sama/kolom-beda (AC1/AC2 FR-SYN-03) utk entitas yg MEMANG masuk whitelist (`products`, `product_units`, dst) -- diuji live, benar (lihat #28 utk entitas yg TAK masuk whitelist).
- Pengecualian TOKO_LOCKED utk perangkat yg blm kontak sejak toko dikunci (BR-TOK-05/BR-OFF-11, TS-SYN-17) -- diuji live, 2 arah (diterima vs tetap ditolak) benar.
- Kirim ulang pasca `restore_epoch` naik (FR-SYN-07 AC1) -- alur deteksi+kirim ulang benar scr struktur utk entitas `sale` (satu2nya yg py tabel lokal); idempotensi via dedup id server sudah benar.
- Rantai `rejected` -> `sync_rejections` -> `list_sync_rejections` -> `resolve_sync_rejection` (MS-3.6) tersambung benar scr struktur; jalur `resolve` dgn PIN asli belum diuji ulang sesi ini (lihat catatan risiko turn sebelumnya) tapi tak ada perubahan kode di `resolve_sync_rejection` itu sendiri sesi ini.
