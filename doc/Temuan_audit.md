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
| 1 | High | dikerjakan (2026-12-12) | ~~Service worker hanya precache file same-origin, modul CDN tak ter-cache~~ -- ternyata lebih parah: sejak pindah ke build Vite, `SHELL` sw.js masih precache `./src/*.js` yg SUDAH TAK ADA (bundel skr `assets/index-HASH.js`) -> `addAll()` 404 -> install SW gagal total. Diperbaiki: `SHELL` cuma file bernama tetap (html/manifest/icon); bundel ter-cache otomatis lwt handler fetch runtime yg sudah ada. | MS-0.1/MS-0.4 syarat lulus (PWA kosong terbuka offline) | apps/web/public/sw.js |
| 2 | High | dikerjakan (2026-12-13) | Ditambah RPC `device_list` (migrasi 0040, step-up PIN sprt `device_revoke`) + `listDevices()` di devices.js. DevicesScreen skr tampilkan daftar perangkat + tombol "Cabut" (`revokeDevice`). PairingScreen tambah tombol "Pulihkan sbg pemilik" (`recoverAsOwner`, login email+password). | FR-LOG-04 AC1/AC2 | supabase/migrations/0040_device_list_rpc.sql; apps/web/src/devices.js (`listDevices`); apps/web/src/main.js (`DevicesScreen`, `PairingScreen`) |
| 3 | Medium | dikerjakan sebagian (2026-12-13) | `requestApproval()` (main.js, dibangun Fase 2) scr fungsional sudah memenuhi AC1/AC2: anggota tak berizin diminta nama+PIN anggota berwenang, PIN salah/batal menghentikan aksi tanpa ubah data, dan skr (#15) approver tercatat. shortcut: popup pakai `prompt()` teks berantai, bukan modal dgn foto anggota berwenang spt disebut AC1 -- polish UI menyusul kalau diminta. | FR-USR-02 AC1/AC2, MS-1.5 syarat lulus | apps/web/src/main.js (`requestApproval`) |
| 4 | Medium | dikerjakan (2026-12-13) | Tombol Produk/Anggota/Perangkat/Perlu-perhatian di Beranda skr digerbang jg oleh `member.view_mode==='lengkap'` (bukan cuma permission) -- tersembunyi total di mode sederhana sesuai AC2. | FR-USR-03 AC2 | apps/web/src/main.js (`Home`) |
| 5 | Medium | dikerjakan sebagian (2026-12-13) | DevicesScreen skr tampilkan `code.url` & tautan "Bagikan via WhatsApp" (`code.wa_url`), bukan cuma kode teks; daftar permintaan skr tampilkan waktu `requested_at`. shortcut: `qr_payload` (data QR mentah) blm dirender jadi gambar QR (perlu pustaka QR, instalasi paket nonaktif sesi ini) -- tautan `url` sudah cukup utk dibuka manual; jenis perangkat (platform) blm dikembalikan RPC `listRequested`, perlu tambah kolom di `device_invites_list_requested` kalau mau ditampilkan. | FR-LOG-01 AC1/AC5, BR-LOG-12 | apps/web/src/main.js (`DevicesScreen`) |
| 6 | Medium | dikerjakan (2026-12-13) | Ditambah RPC `next_device_code` (migrasi 0041, kolom `toko_counters.device_code_seq`) -- skema A1..Z9 (234 kode), tak pernah dipakai ulang (counter monoton, tak turun meski dicabut). `device-invite-approve`/`device-register-owner` dipanggil ulang. shortcut: >234 perangkat/toko perlu skema 2-huruf tambahan. | BR-LOG-14, FR-LOG-01 AC3 | supabase/migrations/0041_device_code_sequential.sql; supabase/functions/device-invite-approve, device-register-owner |
| 7 | Medium | dikerjakan sebagian (2026-12-13) | Konflik kini ditandai eksplisit lewat komentar di `OWNER_ONLY_KEYS` (roles.mjs), menunjuk ke rasionalnya di migrasi 0028, dan menyebut semua RPC yg perlu disinkronkan (`activity_log_list`, `list_sync_rejections`, `device_list`) kalau pemilik memilih bacaan ketat. Keputusan produk final blm diambil -- tetap `terbuka` scr substansi, tapi konflik tak lagi diam2 diikuti tanpa jejak. | Model_data.md §4.1 vs Aturan_bisnis §3.2 | packages/shared/roles.mjs (`OWNER_ONLY_KEYS`) |
| 8 | Low | dikerjakan (2026-12-13) | Ditambah `requireOnline()` -- dicek sblm tiap prompt PIN yg menuju RPC server (device_list/revoke/invite, saveMember/resetPin/loadLog, resolveRejection, changePin saya). `requestApproval` (verifikasi lokal, offline-capable by design) sengaja tak disentuh. | MS-1.6 syarat lulus | apps/web/src/main.js (`requireOnline`, dipanggil di tiap handler langkah-PIN server) |
| 9 | Low | dikerjakan (2026-12-13) | Urutan dibalik: `cf-connecting-ip` (diisi edge Cloudflare, tak bisa dipalsukan) dicek dulu, baru `x-forwarded-for`. | BR-LOG-12 | supabase/functions/device-invite-request/index.ts |
| 10 | Low | dikerjakan (2026-12-13) | `activity_log_list` diperluas (overload 7-arg, migrasi 0042): `p_member_id`, `p_action`, `p_since`, `p_until`. MembersScreen tambah filter anggota (dropdown)/jenis aksi (teks)/tanggal (dari-sampai) di atas "Muat log". | FR-USR-04 AC1 | supabase/migrations/0042_activity_log_list_filters.sql; apps/web/src/members.js (`listActivityLog`); apps/web/src/main.js (MembersScreen) |
| 11 | Low/nit | dikerjakan (2026-12-13) | Deteksi `authErr.code==='email_exists'` / pesan "already registered" -> balas persis "Login sudah terdaftar". | FR-ADM-01 AC2 (nama FR perlu dicek ulang) | supabase/functions/admin-create-toko |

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
| 12 | High | dikerjakan (sebelumnya, di MS-3.1) | `db.outbox` sudah ditambahkan ke scope `db.transaction('rw', ...)` saat membangun MS-3.1 (dibutuhkan `kickSync`); entri ini tertinggal tak ditandai lulus. Dikonfirmasi ulang di audit 2026-12-12: `sales.js:59` sudah menyertakan `db.outbox`. | FR-KSR-08 AC1; MS-2.6 syarat lulus | apps/web/src/sales.js:59 |
| 13 | High | dikerjakan (2026-12-13) | Ditambah `handleUnknownBarcode()` di CashierScreen: barcode/nama tak ketemu -> anggota berizin `register_barcode` (atau pemilik) ditawari daftarkan langsung (nama+harga, tambah ke keranjang); anggota lain ditawari catat sbg "barang dicari" (`recordUnmetRequest`). Lanjutan (2026-12-14): `sync_push` kini menangani entity `unmet_request_events` (migrasi 0043); event membawa `request:{nama,est_price}` dan server membuat baris `unmet_requests` bila belum ada. Diuji live (rollback): accepted, duplicate, event ke-2 memakai request yg sama. | FR-PRD-08 AC1/AC2 (BR-PRD-07); MS-2.1 demo & syarat lulus | apps/web/src/main.js (`handleUnknownBarcode`, `onScanOrSearch`) |
| 14 | High | dikerjakan (2026-12-13) | Ditambah input utk semua field yg sblmnya tak terekspos: `kind` (select 6 jenis), `merek`, `deskripsi` (textarea), `tags` (teks pisah-koma <-> array), `shelf_location`, `min_stock`/`target_stock` (sudah ada, posisi dirapikan), `is_receh_item`, `track_expiry` (checkbox). `save()`/`openEdit()` dirapikan utk konversi `tags` array<->string. | FR-PRD-01 AC1 | apps/web/src/main.js (`ProductsScreen` edit form, `save`, `openEdit`) |
| 15 | High | dikerjakan (2026-12-13) | `requestApproval()` skr kembalikan id approver (bukan boolean); `changePrice`/`discountItem` simpan ke `row.approver_id`; `saveSale()` sisipkan ke `sale_items.approver_id`. Server (`apply_sale_event`) sudah baca field ini sejak awal (cek `penyetuju_tidak_sah`), tinggal diisi dari klien. | FR-KSR-02 AC2 (BR-TRX-10); Model_data §7.2 `approver_id` | apps/web/src/main.js (`requestApproval`, `changePrice`, `discountItem`); apps/web/src/sales.js (`items.push`) |
| 16 | Medium | dikerjakan (2026-12-13) | `.qty-stepper button` skr pakai `var(--touch-min)` (56px), bukan `40px` hard-code. | FR-KSR-02 AC1 | apps/web/src/style.css |
| 17 | Medium | dikerjakan (2026-12-13) | `holdCart`/`resumeHeld` skr baca/tulis `db.held_carts` (bukan cuma state React) -- dimuat ulang saat CashierScreen mount, dihapus saat dilanjutkan. | FR-KSR-02 AC3 (BR-TRX-07); Model_data §7.5 | apps/web/src/main.js (`holdCart`, `resumeHeld`) |
| 18 | Medium | dikerjakan (2026-12-13) | `selesai()` tak lagi panggil `speakTotal()` (dobel sama sprt TOTAL/BAYAR) -- skr panggil `ucapkanKembalian(0)` ("Terima kasih", benar krn MS-2.6 selalu uang pas). | FR-KSR-07 AC1 | apps/web/src/main.js (`selesai`) |
| 19 | Medium | dikerjakan (2026-12-13) | `PAGE_SIZE` skr dinamis: 8 kotak default kalau `window.innerWidth>=768` (tablet), 6 kalau tidak; tersimpan ke meta (`kasir_grid_size`) & ditimpa manual lewat tombol "N kotak" di header Kasir. | FR-KSR-01 AC3 | apps/web/src/main.js (`CashierScreen`, `pageSize`/`togglePageSize`) |
| 20 | Medium | dikerjakan (2026-12-13) | Label "Stok habis" skr dirender di kartu grid (`stock_qty<=0`). Gerbang `adjust_stock` skr berlaku jg utk produk timbang (dihapus pengecualian `!product.is_weighed`). | FR-KSR-01 AC4 (BR-STK-02) | apps/web/src/main.js (`addToCart`, grid favorit) |
| 21 | Medium | dikerjakan (2026-12-13) | `findByBarcode()` skr kembalikan `{product, unit}` pakai `bc.unit_id` (bukan selalu satuan dasar); caller `onScanOrSearch` pakai `found.unit`. `product_id` (field lokal, tak ada di skema server §6.7) dikeluarkan dari payload `queueMaster` agar tak dikirim sbg field-change yg selalu gagal diterapkan. | FR-PRD-08 AC1; Model_data §6.7; FR-KSR-01 AC1 | apps/web/src/products.js (`upsertProduct` barcode row, `findByBarcode`); apps/web/src/main.js (`onScanOrSearch`) |
| 22 | Low | dikerjakan (2026-12-12) | Diekstrak jadi `saleLineTotal()`/`saleTotals()` di money.mjs (murni, diuji), dipakai `sales.js` menggantikan rumus manual. | BR-SAT-04 | packages/shared/money.mjs, apps/web/src/sales.js |
| 23 | Low | dikerjakan (2026-12-13) | "..." header keranjang skr buka satu panel gabungan (`showCartMenu`) berisi Diskon total/Catatan&nama pembeli/Tahan/Batalkan semua, bukan tombol lepas yg selalu tampil. Pintasan papan ketik F4/Esc tetap panggil fungsinya langsung (tak lewat menu). | FR-KSR-02 AC3 | apps/web/src/main.js (`CashierScreen`, `showCartMenu`) |
| 24 | Low | dikerjakan (2026-12-12) | Ditambah 2 assert dgn angka persis dokumen (`weighedQtyFromAmount(10000,14000)=714`, `allocateProportional([10000,5000],1000)=[667,333]`) di money.test.mjs. | FR-PRD-03 AC4; FR-KSR-02 AC4 | packages/shared/money.test.mjs |
| 25 | Low | dikerjakan sebagian (2026-12-12) | Inti hitung `saveSale()` (line_total/subtotal/diskon, sumber risiko #22) diekstrak jadi `saleLineTotal`/`saleTotals` (murni) dan diuji. Transaksi Dexie-nya sendiri (tulis-banyak-tabel, mutasi stok) MASIH tak diuji -- `fake-indexeddb` tak terpasang dan instalasi paket nonaktif di sesi kerja ini; perlu ditambah begitu instalasi paket diizinkan lagi. | FR-KSR-08 (uji wajib TS-KSR-11) | packages/shared/money.test.mjs; apps/web/src/sales.js (transaksi Dexie msh tanpa test) |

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
| 26 | Low | dikerjakan (2026-12-13) | Ditambah tombol "Lepas/reset perangkat ini" di DevicesScreen -- panggil `wipeLocalData()` lalu `location.reload()`, dgn konfirmasi. | FR-LOG-04 (terkait temuan #2) | apps/web/src/main.js (`DevicesScreen`, `resetThisDevice`) |

---

# Temuan Fase 3 (MS-3.1-3.6), 2026-12-12

Verifikasi dilakukan dgn baca ulang kode + migrasi dari awal (bukan hanya percaya ringkasan sesi sebelumnya), diff definisi fungsi LIVE di Supabase vs file migrasi lokal (cocok persis, tak ada drift), dan telusur alur data klien->server utk tiap AC yg diklaim lulus saat build.

| # | Severity | Status | Ringkasan | Rujukan doc | Lokasi |
|---|---|---|---|---|---|
| 27 | High | dikerjakan (2026-12-13) | ~~Deteksi jam_berubah gagal pd TS-SYN-13 (offline->ubah jam->jual->sync) krn 2 offset yg dibandingkan sama2 beku~~ -- diperbaiki dgn arsitektur baru: deteksi dipindah ke DEVICE, pakai jangkar `performance.now()` (monoton, tahan thdp jam sistem diubah) disimpan tiap `recordServerTime()`; `detectClockJump()` di db.js bandingkan `Date.now()` mentah vs prediksi dari jangkar SAAT TRANSAKSI DIBUAT (bukan saat sync) -- jadi independen dr round-trip server & tak butuh kontak server di antaranya. Flag `client_clock_jumped` dikirim per-kejadian jual, apply_sale_event (migrasi 0039) pakai itu (OR dgn cek offset lama sbg cadangan, tak dihapus). device_time sekarang jam mentah device (dulu sama dgn occurred_at, jadi tak berguna sbg sinyal). Diverifikasi: has_fix=true (rollback-test), vite build + 52/52 test pass. | FR-SYN-04 AC2 (BR-OFF-09); TS-SYN-13 | apps/web/src/db.js (`detectClockJump`, `recordServerTime`, `correctedNow`); apps/web/src/sales.js (`saveSale`); supabase/migrations/0039_sale_event_client_clock_jump.sql |
| 28 | High | dikerjakan (2026-12-13) | ~~Whitelist generic-apply tak cakup 5 tabel~~ -- diperbaiki: tambah `change_seq` ke `price_lists`/`product_barcodes`/`promo_prices`/`customer_prices` (sudah ada di `unmet_requests`), whitelist di `sync_push` diperluas ke 17 tabel (cakup ke-5nya), dan `master_changes.applied` tak lagi hardcode `true` -- sekarang `v_applied` cuma `true` kalau cabang generic-apply benar jalan (tabel ada di whitelist DAN kolomnya ketemu). Diverifikasi via rollback-test (has_promo_prices=true). | FR-SYN-03 AC1/AC2 (BR-OFF-07); Model_data §6 (price_lists dkk) | supabase/migrations/0038_sync_push_whitelist_extend.sql |
| 29 | Low | dikerjakan (2026-12-13) | Gerbang "aman utk update" skr jg cek `db.held_carts.count()===0` eksplisit, bukan cuma `!showCashier`. | FR-SYN-05 AC1; TS-SYN-08 | apps/web/src/main.js (`safeToUpdateRef`) |
| 30 | Low | dikerjakan (2026-12-13) | Listener `controllerchange` skr cuma reload kalau `updateAppliedRef` true (ditandai sendiri tepat sblm `postMessage('SKIP_WAITING')`) -- tak lagi reload pd aktivasi SW pertama kali. | FR-SYN-05 AC1 | apps/web/src/main.js (listener `controllerchange`) |
| 31 | Low | dikerjakan (2026-12-13) | Tombol "Perlu perhatian" di Beranda skr jg muncul utk `member.permissions?.see_activity_log` (bukan cuma `role==='pemilik'`), selaras dgn gerbang RPC `list_sync_rejections`. Menyelesaikan tetap owner-only+PIN (BR-OFF-14, tak diubah). | BR-OFF-14; supabase/migrations/0032 (`list_sync_rejections`) | apps/web/src/main.js (tombol "Perlu perhatian") |
| 32 | High | terbuka (2026-12-14) | Cabang `master` `sync_push` hanya `UPDATE ... where id=row_id` dan tak menangani `field='*'` (baris baru, Spesifikasi_API §sync). Klien (`queueMaster`) tak pernah kirim `*`, hanya update per kolom. Akibatnya baris master BARU yg dibuat offline/online (produk, kategori, satuan, pelanggan, dst) tak pernah dibuat di server; `applied=true` bila kolom ada walau 0 baris terubah. Hanya `unmet_requests` yg sudah ditambal (lewat event, 0043). | Spesifikasi_API (perubahan master, `field="*"`); FR-SYN-03 | supabase/migrations/0038 (cabang master); apps/web/src/products.js (`queueMaster`) |
| 33 | High | dikerjakan sebagian (2026-12-14) | Klien tak punya `sync_pull` sama sekali (hanya `sync_push`), dan `sync_pull` server tak mengirim baris master (drawers, members, produk) -- MS-3.2 hanya selesai di sisi server. Ditemukan saat MS-4.1. Dibangun pull minimal di `sync.js`: kursor `pull_cursor`; `drawer_sessions`, `sales`, `sale_items`, `sale_payments` digabung ke toko lokal, tabel lain disimpan mentah di `pulled`; daftar laci lewat RPC baru `drawer_list` (0044). shortcut: `master_changes` dan tabel fakta lain belum diterapkan ke toko master lokal; master (produk dkk) dari perangkat lain tetap belum sampai. | FR-SYN-06; MS-3.2/3.3 syarat lulus | apps/web/src/sync.js; supabase/migrations/0044 |
| 34 | Medium | terbuka (2026-12-14) | `sync_pull` menaikkan `next_cursor` ke `greatest` server_seq semua tabel walau satu tabel terpotong limit 500. Bila tabel A terpotong dan tabel B punya seq lebih tinggi, baris A di antaranya terlewat selamanya. Perlu `next_cursor` = min seq tabel yg terpotong. | FR-SYN-06 | supabase/migrations/0033 (`sync_pull`) |

### Sudah dikonfirmasi bersih (tidak perlu tindakan)
- `sync.js`/`sales.js` batching, idempotensi (dedup by id, `exists` check sblm insert), Web Locks antar-tab, dan backoff bertahap (MS-3.1, FR-SYN-02 AC1/AC3/AC5/AC6) -- diuji live & sesuai.
- `sync_pull` penyaringan kolom (`see_cost_profit`->`sale_items.cost_c100`, `see_selisih`->`drawer_sessions/drawer_segments`) via union izin `device_members` 30 hari (MS-3.2, FR-SYN-06 AC1) -- diuji live dgn JWT device nyata, hasil benar.
- Resolusi konflik kolom-sama/kolom-beda (AC1/AC2 FR-SYN-03) utk entitas yg MEMANG masuk whitelist (`products`, `product_units`, dst) -- diuji live, benar (lihat #28 utk entitas yg TAK masuk whitelist).
- Pengecualian TOKO_LOCKED utk perangkat yg blm kontak sejak toko dikunci (BR-TOK-05/BR-OFF-11, TS-SYN-17) -- diuji live, 2 arah (diterima vs tetap ditolak) benar.
- Kirim ulang pasca `restore_epoch` naik (FR-SYN-07 AC1) -- alur deteksi+kirim ulang benar scr struktur utk entitas `sale` (satu2nya yg py tabel lokal); idempotensi via dedup id server sudah benar.
- Rantai `rejected` -> `sync_rejections` -> `list_sync_rejections` -> `resolve_sync_rejection` (MS-3.6) tersambung benar scr struktur; jalur `resolve` dgn PIN asli belum diuji ulang sesi ini (lihat catatan risiko turn sebelumnya) tapi tak ada perubahan kode di `resolve_sync_rejection` itu sendiri sesi ini.

## Progres milestone Fase 4–10 (diisi per milestone)
- MS-4.1 selesai (laci, saldo perkiraan; lihat temuan #33/#34).
- MS-4.2 selesai (migrasi 0045/0046): uang seharusnya dihitung server (`session_cash_flow`), `segment_handover`, tutup sesi menutup segmen terakhir, `session_pending_notes`. Diuji live (rollback): segmen 130000/129000/-1000 dan 149000/150000/+1000, sesi selisih 0. shortcut: arus tunai server baru penjualan + cash_entries; selisih segmen utk yg berizin tampil di laporan setelah sinkron (bukan seketika); jam mulai hari buku tetap 04.00 (belum ada kolom di toko_settings).
- MS-4.3 selesai: hitung per pecahan (toko_settings.count_denominations), peringatan 'Receh hampir habis' (recehEstimate, diuji), rekap per orang (izin see_selisih/pemilik semua, see_own_recap diri sendiri). shortcut: perkiraan receh konservatif (hanya berkurang oleh kembalian; kembalian baru ada MS-5.1); belum ada pengaturan UI utk menyalakan count_denominations (MS-9.5).
- MS-4.4 (infrastruktur notifikasi): migrasi 0047 (`platform_secrets`, `notifications.pushed_at`, trigger selisih laci >= ambang / catatan tertunda / selisih QRIS, RPC `push_subscribe` & `notification_list` (PIN)); edge function `notify-dispatch` (teks push generik tanpa nominal, cabut langganan 404/410); klien: handler push di `sw.js`, `push.js`, layar Notifikasi (pemilik). Teruji live (rollback): selisih 6000 -> 1 notifikasi tanpa nominal, selisih 1000 -> 0. Shortcut/deviasi: (1) tak ada scheduler DB (`pg_cron`/`pg_net` tak tersedia) -> dispatch dipicu klien tiap selesai kirim; harian Fase 8 butuh cron eksternal; (2) `push-subscribe` dibuat sbg RPC, bukan edge function; (3) kunci VAPID dibuat otomatis oleh `notify-dispatch` & disimpan di `platform_secrets` (tak di repo); (4) belum teruji: pengiriman push ujung ke ujung, `notify-dispatch` belum dipanggil dari perangkat nyata; (5) file 0047 di repo = rekonstruksi SQL yang diterapkan, bukan hasil `pg_dump`.
- AUDIT FASE 4: #35 (tinggi, DIPERBAIKI 0048) fungsi trigger notifikasi + `notify_owners` bisa dipanggil lewat RPC oleh anon/authenticated -> revoke; trigger tetap jalan (diuji). #36 (sedang, terbuka) advisor lama: `device_list`, `device_revoke`, `device_invites_list_requested`, `member_touch_login`, `next_device_code` executable oleh `anon` (semua verifikasi PIN/JWT di dalam, tapi `member_touch_login` & `next_device_code` tanpa guard; perbaiki di Fase 10 hardening). #37 (rendah, terbuka) `health_ping` search_path mutable. #32 & #34 tetap terbuka (dikerjakan di akhir). Tak dilakukan: tes browser/dua-ponsel nyata untuk laci (hanya tes SQL + build).
- MS-5.1 (tunai & kembalian): `packages/shared/kembalian.mjs` (+12 tes: TS-KSR-02..04, TS-KMB-01, AC1-6), layar bayar `PayPanel` (Uang Pas, 2rb-100rb, 1 saran dinamis, 4 pilihan receh), `saveSale(pay)` menulis adjustments/barang pengganti/kembalian; migrasi 0049 = invarian tunai server (diuji live: sah accepted, change salah ditolak `INVARIANT_VIOLATION: cash mismatch`). Shortcut: pilihan "Simpan ke saldo" tersembunyi sampai ada pelanggan (MS-5.2); preferensi "tidak mau receh" per pelanggan (AC5, BR-KMB-03) juga MS-5.2; bawaan = Kembalian pas; `sale.adjustments` disimpan di baris sale lokal; stok barang pengganti dikurangi lewat jalur item biasa. Belum diuji di browser.
- #32 DIPERBAIKI (0050): sync_push membuat baris master baru dari record field='*' (klien `queueMaster` mengirimnya untuk baris tanpa oldRow); diuji live (kategori baru accepted lalu update nama accepted, 1 baris). Temuan #38 (sedang, DIPERBAIKI di patch yang sama): update kolom master di tabel tanpa `change_seq` (mis. `categories`) selalu ditolak. Catatan: 0050 di repo hanya dokumentasi patch, fungsi hidup di DB; kolom NOT NULL server yang tak dikirim klien akan membuat record ditolak dan tampil di Perlu perhatian.
