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
- MS-5.2 (pelanggan, saldo, deposit): migrasi 0051 (ke_saldo -> ledger saldo/masuk di `apply_sale_event`; `session_cash_flow` memasukkan ledger tunai tanpa sale (kasbon bayar, deposit terima/kembali, saldo isi/cair); RPC `customers_list`, `customer_anonymize` (pemilik+PIN; membersihkan master_changes/audit_log/unmet_request_events/sales)). Teruji live (rollback): ke_saldo 500 -> saldo +500, arus laci 25000, anonimisasi -> nama "Pelanggan dihapus", telepon/buyer_name/master_changes bersih. Klien: `customers.js`, `phone.mjs` (+1 tes), layar Pelanggan (tipe=daftar harga, preferensi receh, tanggal khusus + ucapan WA, riwayat/top-5/total, isi/cairkan saldo, terima/kembalikan deposit, anonimkan), pilih pelanggan di layar bayar (opsi Simpan ke saldo; "tidak mau receh" -> Dibulatkan otomatis). Shortcut: tanpa kunci izin "kelola pelanggan"; saldo lokal optimistis (refresh dari server ditunda bila antrean tak kosong); pelanggan ditarik lewat RPC `customers_list`, bukan sync_pull (Temuan #33); statistik hanya data lokal 60 hari; "Hari ini" hari spesial tampil di layar Pelanggan, belum di Home; deposit isi-ulang (jual gas dgn deposit) di MS-6.9. Belum diuji di browser.
- MS-5.3 (kasbon): migrasi 0052 (kolom `reason`, pemutihan hanya pemilik di server, bayar ke utang pilihan lalu FIFO (dulu `applies_to` terisi = tak ada alokasi), `over_limit` terhitung dari batas pelanggan / `default_kasbon_limit`, RPC `kasbon_overview` (total + umur 0-7/8-30/>30) & `kasbon_detail`). Teruji live: utang 30rb+20rb, bayar 40rb -> sisa [0,10000]; pemutihan oleh pegawai ditolak; over_limit true; umur 8-30 = 10000. Klien: `kasbon.js`, layar Kasbon (urut Terbesar/Terlama, detail utang, bayar FIFO/utang pilihan -> laci sesi aktif, pemutihan pemilik+alasan). Shortcut: ringkasan/detail butuh online; label "Terlambat" ada tapi notifikasi terlambat (FR-KAS-03 AC1) menunggu job harian Fase 8 (tak ada scheduler); pemutihan "kerugian piutang" di laba rugi di Fase 7/laporan; pemutihan memakai sisa lokal (bisa tak sinkron bila ada utang offline di perangkat lain). Utang kasbon dibuat dari layar bayar (MS-5.4).
- MS-5.4 (bayar campuran & kasbon di layar bayar): `composePay` (shared, +6 tes: AC2, AC6/TS-KAS-07 34.500 bukan 44.500, AC3 saldo, kasbon penuh, pembulatan + kasbon lama); layar bayar: pilih pelanggan -> pakai saldo, dikasbonkan (+jatuh tempo 7/14/30), sekalian bayar kasbon lama, peringatan melewati batas -> `requestApproval('kasbon_over_limit')`; `saveSale` menulis payments kasbon/saldo + kejadian `customer_ledger` ber-`sale_id` (utang / saldo pakai / bayar tunai). Migrasi 0053: invarian server tunai = Σ tunai + `kasbon_paid_cash` (uji live: sah accepted, salah ditolak). Shortcut: server tidak mencocokkan `kasbon_paid_cash` dengan Σ ledger bayar ber-sale_id (percaya klien, sama dgn invarian lain berbasis data klien); "potong saldo ke kasbon" (FR-KAS-05 AC2) belum ada UI; pelanggan cepat hanya dari nama (BR-KAS-03) lewat layar Pelanggan, bukan inline di layar bayar. Belum diuji di browser.
- MS-5.5 (tahan, pesanan DP, ulangi): tahan/lanjutkan sudah ada (MS-2.4). Baru: migrasi 0054 (pesanan tak mengurangi stok; `order_status` diturunkan server; entitas `order_cancel`; kategori kas `refund_dp`/`refund_retur`). Uji live: pesanan DP 50rb -> stok 0, arus laci +50.000; selesai (DP + tunai 70rb) -> arus total 120.000 (tidak ganda), stok -1, pesanan `selesai`; batal -> `batal`, arus laci kembali 0, kirim ulang = duplicate. Klien: Jadikan pesanan (DP tunai), Pesanan terbuka (Selesaikan: harga terkunci + sisa setelah DP, metode `dp`; Batalkan: tunai/saldo), pilih pelanggan di kasir + "Ulangi belanja terakhir (N barang)" harga saat ini. Shortcut: daftar pesanan = data lokal 60 hari (pesanan dari perangkat lain belum tampil, sync_pull master/pesanan belum menarik `order_status`); selesaikan pesanan memuat ke keranjang (tahan/pesanan lain di keranjang harus dikosongkan); DP hanya tunai (QRIS/transfer DP menunggu MS-5.6). Temuan baru #39 (rendah, terbuka): `sync_pull` tak menyertakan `order_status` ke klien lain. Belum diuji di browser.
- MS-5.6 (QRIS & transfer): `composeNonCash` (shared, +3 tes: TS-KSR-09 uang laci tak berubah, pengonfirmasi wajib); layar bayar memilih Tunai/QRIS/Transfer (QR layar penuh dari cache lokal, nominal besar, referensi opsional, "Sudah diterima" -> `confirmed_by`); RPC `qris_reconcile` (0055; pemilik+PIN) + layar "Cocokkan QRIS". Uji live TS-QRS-01: selisih 2000 -> baris tercatat + 1 notifikasi. Shortcut: gambar QR dan rekening transfer disimpan per perangkat (meta lokal) sampai MS-5.8 (media R2) dan MS-9.5 (pengaturan toko menulis `qris_image_key`/`bank_accounts`); tampilan non-tunai tak menyediakan bayar kasbon lama (`kasbonPay`); hari buku 04:00 dikunci. Belum diuji di browser.
- MS-5.7 (tagih & kartu piutang): `packages/shared/piutang.mjs` (+3 tes TS-KAS-05/06); `settings_get` menyertakan `toko_nama` (0056); tombol "Tagih lewat WhatsApp" (wa.me, tanpa nomor -> tanpa tujuan) dan "Kartu piutang" (teks, salin, cetak/simpan PDF lewat dialog cetak browser) di detail kasbon. Shortcut: PDF = dialog cetak browser (tak ada pustaka PDF terpasang); "Cetak nota tagihan" ke printer struk menunggu MS-5.9; kartu memakai data detail dari server (butuh online).
- MS-5.8 (media): DEVIASI — spesifikasi minta Worker `media-sign` + R2; sesi ini tak punya alat deploy Cloudflare Worker (hanya baca), jadi dibuat edge function `media-sign` + bucket privat Supabase Storage `media` (5 MB) dengan URL bertanda tangan (unggah dipaksa di bawah `toko_id/`, unduh 60 dtk, kunci toko lain ditolak). Logika kunci di `keys.mjs` + 4 tes (TS-SEC-05, traversal). Klien `media.js` (uploadMedia, mediaUrl). Belum teruji: pemanggilan function dgn JWT perangkat nyata dan unggah sungguhan; antrean offline `media_pending` belum ada (unggah butuh online). Pindah ke R2 bila pemilik produk menghendaki (ganti isi function; kunci & klien tetap).
- MS-5.9 (cetak & struk): `packages/shared/receipt.mjs` (+4 tes: isi AC2, lebar 32/48 kolom, template tampil kasir/pelanggan, ESC/POS), `print.js` (BLE via Web Bluetooth, cetak browser, wa.me), layar Printer & struk (lebar, template, uji printer, pratinjau), bilah cetak/cetak ulang/WA setelah transaksi (gagal cetak -> "Struk belum tercetak", transaksi tetap tersimpan, TS-KSR-10). Shortcut/BELUM TERUJI: BLE tak dicoba di printer fisik (karakteristik tulis dicari otomatis; printer BLE tertentu bisa butuh UUID khusus); template tersimpan per perangkat (bukan `receipt_template` server -> MS-9.5); logo struk & kirim gambar (menu bagikan) belum; "Cetak nota tagihan"/daftar kulakan/label harga memakai mesin cetak yang sama tapi belum dihubungkan.

- MS-5.10 pajak termasuk harga: `taxIncluded` (TS-TAX-01: 111000 → 11000), `tax_amount` informasi saja, tak mengubah total/omzet (BR-TOK-08).
- MS-5.11 potongan kecil: mode `potong` di `settle`, batas `small_discount_max` (default 1000); di atas batas ditolak (TS-KMB-03); persetujuan pemilik bila anggota tak punya izin `small_discount`. Belum diuji di browser.
- MS-5.12 pilot internal: item checklist lapangan, tidak bisa dikerjakan di sini.

- AUDIT FASE 5: RPC baru (`qris_reconcile`, `kasbon_*`, `customers_list`, `customer_anonymize`) tidak executable oleh anon; authenticated saja, verifikasi PIN/pemilik di dalam. #36 DIPERBAIKI (0057): revoke anon pada `device_*`, `member_touch_login`; `next_device_code` hanya service_role (dipakai edge function; diverifikasi hak aksesnya). #37 DIPERBAIKI: `health_ping` search_path. Terbuka: #34 (`sync_pull` next_cursor bisa melewati baris), #39 (`sync_pull` tak membawa `order_status`), advisor "leaked password protection" nonaktif (setelan dashboard Auth, perlu paket Pro), `member_touch_login` tanpa cek kepemilikan (dampak rendah: hanya menulis waktu login). Tak diuji: browser/dua ponsel.

## Fase 6 (progres)
- MS-6.1 supplier + barang masuk: migrasi 0058 (`apply_purchase_event`, `apply_purchase_review`, `purchase_allocate`, `purchase_apply_cost`, `supplier_price_compare`) dan 0059 (`purchase_pending_list`); `sync_push` menerima entity `purchase` dan `purchase_review`. Diuji live (rollback): AC2 −3.333/−1.667, total 145.000, tempo → utang supplier 145.000; pegawai → `pending`, stok naik, modal tetap (TS-STK-03); koreksi 10→8 → stok & modal sesuai (TS-STK-05); tolak → stok kembali (TS-STK-04); non-pemilik tak bisa menyetujui; ulang → `duplicate`. Klien: `purchases.js`, `purchase_ui.js` (Supplier, Barang masuk, Persetujuan harga, banner "sales datang hari ini"), foto nota diantre offline (`media_pending`, `queueMedia`/`drainMedia`, TS-SYN-11). Shortcut: (1) pembayaran "lunas" belum memotong laci, itu MS-6.4 (BR-BMS-08); (2) `master_suppliers` lokal hanya berisi supplier yang dibuat di perangkat ini (tabel master belum ditarik, temuan #33); (3) kedaluwarsa/batch menunggu MS-6.8. Belum diuji di browser/ponsel.
- MS-6.2 harga modal: temuan #40 (sedang, DIPERBAIKI) `apply_sale_event` memakai `current_cost_c100` saat nota diterima, bukan modal pada waktu kejadian penjualan (BR-HPP-06, TS-HPP-03) -> kini metode `last` membaca `cost_history` menurut `occurred_at`. Modal 0 dianggap "belum diketahui" pada rata-rata. Uji live lulus: TS-STK-01 1566667, TS-HPP-01 320000, TS-HPP-02 208333, TS-HPP-03 300000, TS-HPP-04 laba lama tetap, TS-PMB-01 (lihat MS-6.1). TS-STK-02 (ganti metode): modal sudah disalin ke baris penjualan sehingga laporan lama tetap; tombol ganti metode ada di Pengaturan (MS-9.x).
- MS-6.3 pesanan supplier + terima parsial: `supplier_order` (create/sent/cancel), `purchase_order_progress`, `supplier_order_list` (0061). Uji live TS-SUP-01 lulus (20 → 12 = "sebagian", sisa 8; 8 lagi = "selesai"). UI `SupplierOrdersScreen` (kirim WhatsApp wa.me, terima barang dengan sisa terisi). Shortcut: daftar pesanan dibaca dari server (perlu online), tak ada salinan lokal; pesanan dari daftar kulakan menunggu MS-6.5.
- MS-6.4 utang + retur supplier: `supplier_payment`, `supplier_return` (0062, 0064). Uji live: TS-STK-06 bayar 500.000 (laci 300.000 + pribadi 200.000) → laci −300.000, pinjaman pribadi +200.000, utang −500.000; TS-STK-07 pegawai memakai uang pribadi ditolak (PERMISSION_REQUIRED); bayar > utang ditolak; TS-SUP-02 retur potong utang → utang −200.000, stok −2, status selesai; uang kembali → laci +100.000; tukar barang → stok bersih tetap; alokasi faktur menurut jatuh tempo. Temuan #41 (tinggi, DIPERBAIKI, 0063): RPC baca MS-6.1/6.3/6.4 memakai `auth_toko_id()` yang hanya cocok untuk login password, bukan JWT perangkat → hasil kosong di HP; kini `device_toko_id()`. Catatan: `jsonb_build_object(fn(), (select …))` dalam satu pernyataan tak melihat efek fn() (artefak uji, bukan bug). Shortcut: (1) server tak memeriksa uang laci cukup, klien yang membatasi pegawai; (2) pengingat jatuh tempo H-3 hanya berupa tanda di layar, notifikasi dorong menunggu penjadwal Fase 8; (3) batch kedaluwarsa pada tukar barang (FR-SUP-03 AC2) menunggu MS-6.8.
- MS-6.5 daftar kulakan: `restock.mjs` (+4 tes, TS-FTR-01 gula 4 kg → 1 karung), `RestockScreen` (hitung lokal dari master_products, tanpa internet; centang/ubah/hapus/tambah manual; Cetak, CSV, WhatsApp, "Jadikan barang masuk" TS-FTR-02, "Jadikan pesanan"; pegawai tanpa modal dan tombol ubah TS-FTR-03). Shortcut: "Excel" = CSV; supplier per barang dari `last_supplier_id` lokal (hanya terisi dari barang masuk di perangkat ini, temuan #33). Belum diuji di browser.
- MS-6.6 mutasi dan penyesuaian stok: `stock_adjust` + `stock_card` + `stock_attention_list` (0065), `stock.js`, `StockScreen` (kartu stok, penyesuaian beralasan, "Perlu dicek" + "Sesuaikan stok"). Temuan #42 (sedang, DIPERBAIKI): `apply_sale_event` tak menandai barang bermodal stok minus "Perlu dicek" (BR-STK-02, TS-STK-11). Uji live lulus: TS-STK-10, AC2 konsumsi 5.600, TS-STK-11. Shortcut: pengaturan "stok minus dimatikan" dibaca dari meta lokal `allow_negative_stock` (layar Pengaturan di MS-9.x); penerimaan penjualan offline dari perangkat lain tetap diterima server (sesuai AC2).
- MS-6.7 opname + selisih mencurigakan: 0066, `opname.mjs` (+2 tes, TS-STK-12 bergilir tanpa ulang, mencurigakan lebih dulu), `opname.js`, `OpnameScreen`. Uji live lulus TS-STK-08/09/13/16 (lihat 0066). Shortcut: riwayat "terakhir dihitung" dan putaran bergilir disimpan per perangkat (meta lokal), upgrade bila master ditarik ke semua perangkat (#33); `settings_set` baru mendukung 2 kunci (layar Pengaturan penuh di MS-9.x).

### MS-6.8 Kedaluwarsa dan FEFO (progres)
- Server (0067, live): batch per pembelian, konsumsi FEFO saat jual, daftar batch ≤7 hari, notifikasi sekali per batch, buang batch lewat `stock_adjust` + `batch_id`. Diuji live (TS-STK-14/15, AC4).
- Klien: tanggal kedaluwarsa wajib untuk barang `track_expiry` (AC1), kartu batch di Stok, `ExpiryBanner` di beranda (AC3).
- Batas diketahui: mutasi beli tidak diberi `batch_id`; void/retur jual belum mengembalikan batch (MS-7.5/7.6); tukar batch kanvas (FR-SUP-03 AC2) hanya sebagian. Belum diuji di browser.

### MS-6.9 Isi ulang dan wadah (selesai)
- Server (0068-0070, live): Tukar isi → wadah kosong +1; Pinjam+deposit → baris deposit (uang titipan) masuk buku deposit pelanggan; tabung kembali → wadah +1; kulakan agen: wadah diserahkan → wadah −n; `container_report()` (penuh/kosong/dipinjam/total). Diuji live: TS-FTR-12 (penuh 9, kosong 6), TS-DEP-01, TS-FTR-14 (penuh +10, kosong −5).
- Klien: tombol Tukar isi / Beli baru / Pinjam + deposit di baris kasir; kolom wadah di form produk isi ulang; "Wadah kosong diserahkan" di barang masuk; "Tabung kembali" di pelanggan; kartu wadah di layar Stok.
- Batas: stok lokal wadah tidak digeser offline (server menurunkan); "dipinjam" = jumlah baris deposit (1 baris = 1 tabung); laporan omzet (Fase 8) wajib mengecualikan baris deposit (product null + refill_mode deposit); TS-FTR-13 (Beli baru) lewat harga isi+wadah di klien, belum diuji di browser.

## Audit Fase 6 (MS-6.1..6.9)
- Advisor keamanan: tidak ada RPC Fase 6 yang bisa dieksekusi anon. Temuan baru #43: `purchase_allocate` search_path mutable → diperbaiki (0071). Sisanya: RPC `authenticated` SECURITY DEFINER disengaja (JWT perangkat), leaked-password-protection (setelan dashboard), RLS tanpa policy pada tabel server-only (disengaja).
- Invarian stok = Σ mutasi: 0 produk menyimpang. Semua uji live Fase 6 lulus (lihat catatan per milestone).
- Terbuka (dibawa ke akhir): #34, #39, #33 sebagian, `member_touch_login` tanpa cek kepemilikan; belum ada uji browser/dua-HP.

## Audit navigasi dan Cloudflare Pages (2026-12-17)
- #44 (kritis): `auth.js` memanggil `supabase.rpc(...).catch(...)`; builder supabase-js 2.120 tak punya `.catch` → `TypeError` setelah PIN benar, login macet di layar PIN. Terbukti di Chromium; diperbaiki dengan `Promise.resolve(...)`.
- #45: `sw.js` cache-first untuk `index.html` dan byte `sw.js` tak berubah antar-deploy → pengguna terjebak di versi lama. Diperbaiki: navigasi network-first, `CACHE` v4.
- #46: Back browser tak bertahap (tak ada history stack) → `nav.js` + `useBackLayer`; diuji Chromium (Beranda→Pelanggan→Form, Back 1 langkah tiap kali, UI Kembali/Batal tidak merusak).
- Cloudflare Pages `ribang`: GitHub KUASIR-FIX, branch `main`, root `apps/web`, build `npm install && npm run build`, output `dist`, deploy otomatis sukses; tanpa env var, tanpa domain kustom, tanpa `_headers`/`_redirects`. Rekomendasi: tambah `public/_headers` (CSP, X-Content-Type-Options, Referrer-Policy, `Cache-Control: no-cache` untuk `/sw.js` dan `/index.html`); preview deployment untuk semua cabang aktif.
- #47: `seed.js` (anggota demo + PIN dikenal: Sri 2468 dst.) masih jalan di produksi; perangkat terpasang berisi anggota demo lokal sampai sinkron. Hapus saat sync_pull anggota nyata siap (MS-3.2 mengganti).

### MS-7.1 Barang titipan (selesai)
- Server (0072, live) diuji: titip 50, jual 40, sisa 8 → terjual 42, setoran Rp33.600, selisih 2, kas laci −33.600 `setoran_titipan`, laba per penitip Rp8.000 (modal titipan = harga setor, tak mengubah modal sendiri). Klien: `ConsignScreen`, `consign.mjs` (pratinjau lokal, 3 tes).
- Batas: baseline setoran perlu online; titipan tak masuk nilai persediaan (laporan Fase 8 wajib mengecualikan `kind='titipan'`); retur jual titipan (MS-7.6) belum.

### MS-7.2 PPOB dan jasa (selesai) + temuan #48 (kritis)
- #48: pembaruan master generik di `sync_push` tak membatasi kolom maupun toko: perangkat mana pun bisa mengubah `stock_qty`, saldo/utang, `members.role/permissions/pin_hash`, `toko_settings`, dan baris toko lain. Diperbaiki (0073/0074) dan diuji: stok 999 ditolak, nama produk toko lain tak berubah, peran tak berubah, baris baru tidak membawa stok/modal dari klien. Belum ada pembatasan per peran untuk edit master (pegawai masih boleh ubah harga produk): dibawa ke audit akhir.
- Server PPOB diuji (TS-PPB-01): tagihan PLN Rp10.000 + admin Rp2.000 → saldo −Rp10.000, modal = nominal, laba Rp2.000; pulsa Rp12.000 (beli Rp10.200); isi Rp100.000 dari laci → kas −Rp100.000; saldo di bawah ambang → notifikasi; jasa/layanan tak mengubah stok; duplikasi ditolak.
- Klien: layar PPOB, form produk layanan, kasir (nominal bebas + admin + nomor pelanggan + peringatan saldo menipis). Batas: validasi `unit_price = nominal + admin` hanya di klien; cetak nomor pelanggan di struk belum.

## MS-7.3 Tarik dan transfer tunai
- Server `0077_cash_services` live; uji: tarik 100.000 admin 5.000 + transfer 200.000 admin 5.000 → arus laci +110.000 (−95.000 + 205.000); pegawai tanpa izin dan anak (is_minor) ditolak.
- Klien: layar "Jasa tunai" (hanya pemilik/izin `cash_service`), `cashServiceEffect` + tes TS-PPB-02.
- shortcut: saldo laci lokal (`drawer.js sessionCash`) belum memuat jasa tunai; server yang berwenang, upgrade saat MS-7.4 buku kas.

## MS-7.4 Buku kas
- Temuan: `sync_push` entity `cash_entry` dulu TANPA cek izin/arah/kategori (siapa pun bisa menulis kas keluar operasional, `ambil_pemilik`, atau kategori sistem seperti `cair_saldo`). Perbaikan `0078_cash_book`: `cash_entry_check` (izin per kategori BR-ROL, persetujuan PIN utk tambah uang Pegawai & ambil pemilik, arah, nominal, sesi, kategori operasional, transfer_id), kategori sistem ditolak dari klien; `setoran_modal` juga masuk `owner_entries`.
- Uji live (rollback): pegawai kas keluar harian diterima; operasional & tambah uang tanpa PIN ditolak PERMISSION_REQUIRED; ambil pemilik dgn approver pemilik diterima (+owner_entries); `cair_saldo` dari klien ditolak.
- `report_profit_loss(from,to)` (FR-KSK-02): omzet (tanpa deposit, − retur), HPP, operasional per kategori, kerugian (buang/rusak/hilang/kedaluwarsa + pemutihan), pendapatan lain (pembulatan + admin jasa tunai), biaya promosi, potongan kecil, laba bersih.
- Klien: `shared/cashbook.mjs` (+3 tes TS-UANG-03..05), `cashbook.js`, `cash_ui.js` (layar Uang laci, Laba rugi), menu sesuai izin.
- shortcut: pindah laci hanya ke laci yang sesinya terbuka & dikenal lokal; invarian Σ pindah_keluar = Σ pindah_masuk tak dicek server per transfer_id (dikirim sepasang dari klien); laba rugi butuh online & periode memakai zona Asia/Jakarta; omzet pesanan (kind pesanan) belum dihitung; HPP retur belum dikurangkan (MS-7.6); RPC laba rugi belum cek izin `see_reports_export` di server (klien saja).

## MS-7.5 Pembatalan
- Server `0079_void` live: `apply_void_event` (izin/PIN `void_return`, alasan wajib, sesi, tolak pesanan/sudah batal/sudah retur), stok dibalik per mutasi (`void`, termasuk wadah/titipan) + `stock_batches_restore`, kasbon/saldo/deposit dibalik dgn catatan `pembalik`, `voids.refund_cash` = tunai bersih; `session_cash_flow` kini menghitung penjualan `voided` di sesi asal dan mengurangi `refund_cash` di sesi pembatalan.
- Uji live (rollback): tanpa PIN → PERMISSION_REQUIRED (TS-VOD-01); dgn approver pemilik → stok 10 kembali, kasbon 4.000 → 0, kas sesi 0, status voided (TS-VOD-02).
- Klien: `voidSale` (sales.js), layar Riwayat transaksi (label "Dibatalkan oleh X, disetujui Y").
- shortcut: riwayat hanya transaksi di HP ini (belum ada pull fakta lintas perangkat); PPOB saldo penyedia & setoran titipan tidak dibalik otomatis (pakai koreksi manual); saldo pelanggan lokal diperbarui optimistis, server yang menghitung.

## MS-7.6 Retur penjualan
- Server `0080_sale_return` live: `apply_sale_return_event` (izin/PIN `void_return`, alasan, sisa per baris dicek server, tolak receh/deposit, nilai = line_total − bagian diskon transaksi sebanding qty, kasbon dulu (alokasi ke utang transaksi itu) → non-tunai di luar laci → tunai laci / saldo pelanggan, stok +/kondisi rusak = +lalu −`adjust_rusak` pada modal, batch dipulihkan, `has_return`, flag `over_time_limit`); `session_cash_flow` mengurangi `refund_cash` retur; laba rugi mengurangi HPP barang diretur.
- Uji live (rollback): tanpa PIN ditolak; 1 dari 5 → laci −3.500, stok +1 (TS-RTR-01); kelebihan sisa ditolak (TS-RTR-05); transaksi tunai 4.000 + kasbon 10.000 diretur penuh → kasbon 10.000→0 dan tunai 4.000 (TS-RTR-03); rusak → stok bersih tetap, kerugian = modal (TS-RTR-04); laba rugi konsisten.
- Klien: `shared/retur.mjs` (+4 tes TS-RTR-02/05/06), `returnSale`, panel "Retur barang" di Riwayat (− / +, kondisi, tujuan, alasan, peringatan lewat 7 hari).
- shortcut: kerugian rusak memakai modal baris saat jual; retur wadah/isi ulang tidak membalik wadah; retur tidak membalik PPOB/titipan; tidak ada pembatasan batas waktu hanya untuk anggota berizin selain syarat izin yang sama (keduanya butuh `void_return`); pembatalan setelah ada retur ditolak.

## MS-7.7 Pos pemilik
- Server `0081_owner_book` live: `owner_book` / `owner_entry_add` (langkah PIN server `verify_member_pin_stepup`, khusus pemilik, anggota harus milik toko perangkat, kunci 5x salah 5 menit), opsional lewat laci (cash_entries ambil_pemilik/setoran_modal/masuk_lain terhubung `cash_entry_id`); jalur offline `cash_entry` ambil_pemilik menerima `owner_type` gaji/pinjaman_kembali.
- Uji live: pegawai ditolak, PIN salah → STEPUP_REQUIRED, ambil 100.000 lewat laci → kas sesi −100.000, laba rugi tak berubah (TS-PMK-02/UANG-01), totals gaji/ambil benar.
- Klien: layar "Uang pribadi" (hanya pemilik, PIN tiap buka, online; offline → penjelasan, TS-PMK-04), tidak ada tabel owner di Dexie; "Ambil untuk pemilik" bisa dari laci lain (AC4, TS-UANG-02) dgn jenis pengambilan/gaji.
- shortcut: konsumsi barang sendiri hanya lewat Ubah stok (sudah mencatat owner_entries); "selisih Darto tidak terpengaruh/Diambil pemilik di rekap" bergantung rekap sesi MS-8.1; PIN pemilik disimpan di state layar selama dibuka (tidak persisten).

## MS-7.8 Uang aman diambil
- Server `0082_owner_overview` live: `owner_overview` (PIN server, pemilik): laba bersih bulan berjalan − utang supplier jatuh tempo ≤ akhir bulan − nilai daftar kulakan (draf) − (ambil_pribadi + gaji), min 0; konsumsi terpisah; kas tunai laci = Σ (modal + arus) semua sesi terbuka; kasbon belum tertagih; modal usaha kumulatif 12 bulan.
- Uji live (rollback, TS-PMK-01 serupa AC1): laba 3.000.000, utang 800.000, kulakan 70.000, diambil 500.000 → aman 1.630.000 (rumus cocok), konsumsi 99.999 tidak mengurangi, modal bulan ini 2.400.001.
- Klien: kartu "Aman diambil" di Uang pribadi, pembanding kas laci & kasbon, keterangan "Sebagian untung ada di kasbon…", peringatan pengambilan > laba, grafik modal 12 bulan.
- shortcut: peringatan di layar "Hari ini" menunggu MS-8.1; modal usaha tak memasukkan laba sebelum bulan pertama data (mulai dari 0 12 bulan lalu); 12 panggilan laporan per buka (cukup utk toko kecil, upgrade: agregat bulanan).

## Audit Fase 7 (MS-7.1..7.8)
- Advisors keamanan: tak ada temuan baru (RPC device-JWT memang `authenticated`; hanya `health_ping`/`verify_member_pin` terbuka ke anon, tidak berubah dari audit lama; `owner_entries` RLS tanpa policy = disengaja).
- Invarian live: pindah laci tak seimbang 0; stok ≠ Σ mutasi 0; kasbon ≠ Σ ledger 0; operasional tanpa kategori 0.
- Tak ada perbaikan baru. Bawaan terbuka (lihat shortcut per milestone): peringatan "Hari ini" & rekap pemilik → MS-8.1; retur tak membalik wadah/titipan/PPOB; saldo laci lokal belum memuat jasa tunai.

## MS-2.5 dibuka ulang: path layar dan tombol Kembali (FR-KSR-09, UI-UX §3a) — 2026-12-18
- Spesifikasi diubah pemilik produk (unggahan 18 Des): path per layar, penjaga rute, keranjang tahan muat ulang, fallback SPA. Dikerjakan: `packages/shared/routes.mjs` (tabel path + `resolveRoute`, +6 tes: belum masuk→/masuk, TS-KSR-13, laci→/buka-laci, tanpa izin, TS-OFF-02, tak dikenal→/); `nav.mjs` kini mendorong path asli (bukan hash); layar memakai path §3a (/kasir, /kasir/bayar, /produk, /kasbon, /riwayat, /kas, /titipan, /ppob, /jasa, /stok, /pos-pemilik, /perlu-perhatian, /serah-terima, /tutup-laci, …); muat ulang/buka langsung path → penjaga → layar dengan tumpukan Kembali `/` lalu layar; layar "Tidak diizinkan"/"Perlu internet"; keranjang disimpan di meta `cart_draft`; `public/_redirects` (`/* /index.html 200`), `index.html`/manifest/SW memakai path absolut, SW navigasi offline → `/index.html`, cache v5.
- Uji Playwright (build + preview, SW diblokir): Pelanggan→reload tetap /pelanggan→Back ke /; /kasir tanpa laci→/buka-laci; /ngawur→/; /pos-pemilik minta PIN; langsung /kasir/bayar dengan keranjang tersimpan → Bayar terbuka, Back → /kasir, Back → /; reload di /kasir/bayar tetap.
- shortcut (menyimpang dari dokumen, perlu keputusan): router buatan sendiri di atas history API, bukan React Router 6 (aplikasi memakai Preact; upgrade bila ingin `createBrowserRouter`). `/kasir/keranjang` & `/kasir/tahan` & `/kasir/bayar/receh` dilipat ke `/kasir`/`/kasir/bayar`; `/pelanggan` ditambahkan (tak ada di §3a); `/masuk` tak diuji di SW offline; `/pengaturan` belum satu layar (anggota/perangkat/printer/qris tiap path sendiri); `/cek-harga`, `/barang-dicari`, `/latihan` menunggu MS-8.4/8.5/9.x; parameter `/kasbon/:id`, `/riwayat/:id/retur` belum.

## MS-8.1 Hari ini dan rekap pribadi
- Server `0083_report_today` live (`report_today(p_member, p_date)`): angka lengkap hanya pemilik/`see_reports_export`; laba hanya `see_cost_profit`; kas laci hanya `see_selisih`; selain itu hanya rekap pribadi (API tak mengembalikan modal, TS-ROL-01/TS-LAP-03). 10 jenis peringatan (selisih, stok minus, persetujuan, utang jatuh tempo, kasbon terlambat, kedaluwarsa dekat, saldo PPOB, QRIS, perangkat belum sinkron, pengambilan > laba). Uji live: omzet 30.000, laba 14.000 (modal 8.000×2), laci 400.000 (500.000 − ambil 100.000); pegawai hanya rekap + "Diambil pemilik 100.000"; pembantu kosong.
- Klien: `report_ui.js` `TodayScreen` (online server, offline perkiraan lokal berlabel — `shared/today.mjs` +2 tes), path `/laporan`; Laba rugi pindah `/laporan/laba-rugi`.
- shortcut: "Kemajuan target" menampilkan "belum diatur" sampai MS-8.3; perkiraan offline hanya omzet/transaksi/rekap sendiri (laba/laci/peringatan butuh server); hari buku = zona Asia/Jakarta (server) / zona perangkat (lokal); peringatan "Hari ini" untuk pengambilan > laba ikut di sini (MS-7.8 menunggu ini, kini terpenuhi); "utang jatuh tempo" = utang pembelian tempo belum lunas (utang − bayar − klaim), pembalik tak dihitung.

## MS-8.2 Laporan detail dan ekspor
- Server `0084_report_detail` live: `report_detail(p_member, p_kind, p_from, p_to)` 25 jenis (penjualan per hari/jam/produk/kategori/kasir/metode, margin, terlaris, stok mati menurut `dead_stock_days`, nilai persediaan, menipis, minus, kedaluwarsa, dibuang, retur, opname, mencurigakan, wadah, piutang berumur, utang, saldo, deposit, titipan, PPOB, pembulatan, barang dicari) + `belum_sinkron` (AC6). Wajib `see_reports_export`; kolom modal/laba/nilai dibuang tanpa `see_cost_profit` (diuji: kerabat melihat Produk/Jumlah/Omzet saja). Semua 25 jenis dijalankan live tanpa galat; laba per hari 14.000 cocok.
- Klien: `ReportDetailScreen` (periode Hari ini/Kemarin/7 hari/Bulan ini/Pilih tanggal), `shared/export.mjs` (+2 tes TS-LAP-02, penetral injeksi rumus CSV), path `/laporan/rinci`.
- shortcut: "Excel" = CSV UTF-8, "PDF" = Cetak→Simpan PDF peramban; laporan detail hanya online; periode mengikuti `business_date`/zona Asia/Jakarta; produk titipan tak dikecualikan dari "Nilai persediaan" per jenis (hanya kind stok/isi_ulang/wadah dihitung — titipan memang tak dihitung); retur tak mengurangi omzet per produk (hanya di Laba rugi/Hari ini).

## MS-8.3 Target
- Server `0085_targets` live: `targets_list`, `target_upsert`/`target_delete` (hanya pemilik), `target_suggest` (rata-rata hari sama 4 minggu), `target_progress` (realisasi hari & bulan; laba hanya `see_cost_profit` — BR-TGT-06). Uji: pemilik 2 target, kerabat hanya 1 (target laba tersembunyi), kerabat upsert ditolak, saran omzet 7.500 & laba 3.500 dari satu hari 30.000/14.000 ÷ 4, laba_kotor tak muncul di progres kerabat.
- Klien: `shared/target.mjs` (+4 tes TS-TGT-01: 122% hijau; 85% kuning; 60% merah; floor; musim > akhir pekan > biasa; nonaktif dilewati; ringkasan penyemangat), indikator + ringkasan akhir hari di "Hari ini", `TargetsScreen` pemilik (`/laporan/target`).
- shortcut: target dikelola via RPC (bukan master sync) → ubah target perlu online; indikator offline memakai cache terakhir berlabel; ringkasan akhir hari tampil sebagai kalimat di bawah bar (belum notifikasi sore).

### MS-8.4 Barang dicari (FR-DCR-01/02)
- Server: migrasi live `0086_unmet_requests` (product_id di sync_push, `unmet_ranking/_set_status/_merge/_weekly`, izin manage_products). Uji live lolos (lihat file migrasi).
- Client: `unmet.js` + `unmet_ui.js` (form kasir offline: saran catatan lama, pilih produk habis, jumlah, pelanggan, perkiraan harga, foto opsional); `UnmetScreen` `/barang-dicari` (online): peringkat 7/30/90, status, gabung manual, "Jadikan produk" (prefill nama di ProductsScreen), "Masukkan kulakan" (meta `kulakan_manual` digabung di RestockScreen), WhatsApp bila status tersedia, ringkasan mingguan.
- shortcut: foto dilewati bila offline (upload butuh internet); ke depan antrikan upload media.
- shortcut: tidak ada tes unit JS baru (logika di RPC, diuji live); tambah e2e saat harness ada.
- Catatan: "Masukkan kulakan" hanya untuk produk katalog; barang baru wajib "Jadikan produk" dulu (BR-DCR-05).

### MS-8.5 Cek harga dan layar pelanggan (FR-CEK-01/02)
- `packages/shared/pricecheck.mjs` (+tes: harga semua satuan/grosir/tipe pelanggan/stok/rak; beli & margin hanya bila berizin); `pricecheck_ui.js`; path `/cek-harga`, tombol "Cek harga" di beranda. Baca-saja, offline (data lokal).
- "Tambah ke keranjang": meta `pending_add` dibaca CashierScreen setelah keranjang dipulihkan. Tidak ketemu -> `recordUnmetRequest`.
- Kunci: meta lokal `locked_mode='cek_harga'` (per perangkat, tampilan besar, tanpa menu); keluar dengan PIN pemilik/`manage_products` (dicocokkan ke semua anggota berizin, tanpa pilih nama).
- shortcut: kunci hanya lokal; kolom `devices.locked_mode` di server belum dipakai (hapus data lokal = lepas kunci); sinkronkan bila perlu pengerasan Fase 10.
- shortcut: "layar pelanggan menampilkan keranjang" (demo) belum ada; cek harga tidak memperlihatkan harga khusus per pelanggan (hanya jumlahnya, tipe daftar harga tampil).
- Belum diuji di browser (hanya build + tes murni).

### MS-8.6 Notifikasi lengkap (FR-NTF-01)
- Migrasi live `0087_notifications_full`: trigger seketika (transaksi besar >= `big_sale_threshold`, kasbon baru, pembatalan/retur); `notify_scan(toko)` (stok menipis, kedaluwarsa dekat, kasbon & utang supplier jatuh tempo, saldo PPOB rendah, ringkasan harian pada/ setelah `daily_summary_hour` WIB) dengan dedup harian lewat `_notify_once`; `notify_scan_device()` (JWT perangkat); `notif_prefs(member, set)` (pemilik: jenis on/off, ambang, jam). Jenis yang dimatikan tak dibuat (`notify_owners` sudah menghormati prefs).
- Uji live (rollback): scan 2x -> 1 notifikasi PPOB + 1 ringkasan; prefs saldo_ppob=false -> 0 notifikasi baru; ambang/jam tersimpan.
- Klien: `kickScan` dalam tiap siklus sinkron (<=15 menit sekali), panel "Pengaturan jenis notifikasi" di layar Notifikasi, label jenis baru.
- shortcut: tanpa pg_cron -> pemindai & ringkasan harian hanya jalan bila ada perangkat online terbuka; ringkasan harian pada jam ke-N tak tepat waktu (tertunda sampai perangkat aktif); butuh cron eksternal yang memanggil `notify_scan` + `notify-dispatch` untuk jaminan "dalam 5 menit".
- shortcut: notifikasi hanya ke pemilik (opsi "Kerabat bila diatur" belum); kedaluwarsa memakai tanggal pembelian (bukan sisa batch).
- Belum diuji live: trigger transaksi besar/kasbon/void/retur (tabel uji kosong), pengiriman push ujung ke ujung.

### AUDIT FASE 8 (MS-8.1..8.6)
- #48 (tinggi, DIPERBAIKI) fungsi trigger `trg_notify_sale/kasbon/batal_retur` baru bisa dipanggil `anon`/`authenticated` lewat RPC (pola #35) -> revoke; trigger tetap jalan (diuji: transaksi 150rb dgn ambang 100rb -> 1 notifikasi, 50rb -> 0; kasbon baru & pembatalan -> notifikasi).
- Advisor keamanan: tak ada temuan baru selain yang diketahui (RPC authenticated sengaja; `owner_entries/platform_secrets/platform_state` RLS tanpa policy = hanya service role; leaked-password-protection = setelan dashboard, terbuka). anon-executable SECURITY DEFINER: kini 0.
- Invarian: stok = Σ pergerakan, 0 selisih.
- Terbuka/dicatat: #49 (rendah) transaksi `kind='pesanan'` (DP) juga memicu "transaksi besar" (nilai total pesanan); #50 (rendah) pemindai/ringkasan harian butuh perangkat online atau cron eksternal; kunci cek harga hanya lokal; sinkron `master_unmet_requests` dari perangkat lain belum ditarik (daftar saran hanya lokal).

### MS-9.1 Impor dan ekspor produk (FR-PRD-02)
- `packages/shared/import.mjs` (+3 tes, TS-IMP-01: 1.000 baris/12 salah -> 988 valid, 12 beralasan); `products_tools_ui.js` `ImportScreen` (templat, pratinjau valid/gagal, simpan hanya yang valid, laporan baris gagal), `exportProducts`. Tombol Impor/Ekspor di layar Produk.
- shortcut: "Excel" = CSV UTF-8 (Excel bisa Simpan Sebagai CSV); tanpa pustaka .xlsx. Impor hanya satuan dasar + 1 barcode + harga eceran (tanpa harga beli/stok awal: stok masuk lewat barang masuk/opname). Kategori harus sudah ada. Impor 1.000 baris diproses berurutan (belum diukur kecepatannya di perangkat).

### MS-9.2 Harga massal, MS-9.3 Riwayat & rekomendasi, MS-9.4 Barcode toko & label rak
- 9.2: `packages/shared/bulkprice.mjs` (+5 tes: 3.500 +7% bulat 100 = 3.800, tak negatif, di bawah modal, batal 24 jam melewati yang sudah diubah lagi); `bulkprice.js` + `BulkPriceScreen` (kategori/supplier/cari/centang, 5 mode, bulat 0/50/100/500, pratinjau + "Di bawah modal", batal 24 jam, tawaran cetak label). Semua satuan & tingkat harga ikut (lewat `queueMaster` -> sinkron ke perangkat lain seperti edit biasa).
- 9.3: Dexie v9 `price_log`, `price_batches`; `logPrice` dari `upsertProduct`/`upsertProductUnit`/massal; `PriceInsight` (peringatan di bawah modal + konfirmasi saat simpan, saran modal/(1-margin) dibulatkan ke atas, tombol Pakai; margin & pembulatan dari `toko_settings`); `PriceHistory` (jual: lokal; beli: RPC baru `cost_history_list` (0088, izin see_cost_profit, online)).
- 9.4: `packages/shared/label.mjs` (+4 tes: check digit EAN-13, barcode toko awalan 2001 unik, 95 modul, isi label); `addStoreBarcode`; `LabelScreen` (per barang/pilihan/kategori/"harga berubah sejak"), label dicetak lewat dialog cetak peramban dengan barcode SVG.
- shortcut: riwayat harga jual & batch massal HANYA lokal per perangkat (tabel server `price_history`/`price_change_batches` belum dipakai) — batal 24 jam hanya di perangkat yang membuat batch; perubahan & pembatalannya tetap tersinkron sbg perubahan harga biasa. Riwayat tak mencakup perubahan dari perangkat lain.
- shortcut: barcode toko acak 12 digit (bukan urutan server `store_barcode_seq`); bentrok antar perangkat ditolak server (unik toko+barcode) -> Perlu perhatian. Label belum lewat ESC/POS printer struk (GS k) — hanya cetak peramban; TS-FTR-08 (2 merek printer) BELUM diuji. "Buat barcode toko" ada di Label rak (otomatis), belum tombol di form produk.
- Belum diuji di browser: seluruh UI 9.1–9.4 (hanya build + tes murni).

### MS-9.5 Pengaturan toko dan mode (FR-SET-01, TS-MOD-01/02)
- Migrasi live `0089` (settings_save daftar-putih, settings_get + profil, owner_aman); klien `settings_ui.js`: `SettingsScreen` (`/pengaturan/toko`, online), `applyAppearance` (tema terang/gelap, ukuran huruf normal/besar/sangat besar berlaku segera), `SimpleHome` (kartu ringkasan + paling banyak 5 tombol: Jual, Kasbon & saldo, Barang masuk, Cek harga, Tutup laci; sesuai izin). Diuji Playwright: pemilik di Mode Sederhana -> 5 tombol + kartu, tanpa error JS.
- Ganti cara hitung modal menampilkan "Berlaku mulai hari ini. Laporan sebelumnya tidak berubah." dan menulis `hpp_method_changes`.
- shortcut: gambar QRIS tetap per perangkat (belum `qris_image_key` + unggah/unduh media); rekening = teks per baris; tema/huruf diterapkan dari cache lokal saat app dibuka dan saat simpan (perangkat lain menyusul saat refresh pengaturan berikutnya); `grid_size`/`idle_logout_minutes` server belum dipakai klien (kasir masih pakai meta `kasir_grid_size`, idle 10 menit tetap).
- shortcut: kartu "Uang aman diambil" tanpa PIN (hanya angka; rincian pribadi tetap lewat PIN); kartu tak tampil saat offline.

### MS-9.6 Tutorial dan data latihan (FR-TUT-01, TS-TUT-01)
- Mode latihan = basis data Dexie TERPISAH `kuasir_latihan` (dipilih lewat `localStorage.kuasir_mode` saat modul dimuat; masuk/keluar = muat ulang). Klien Supabase diganti stub (tanpa satu pun panggilan jaringan), sync loop & kickSync mati. Pita "LATIHAN" + 5 tantangan bercentang (tambah produk, jual, tunai, kasbon, cetak struk) dinilai dari isi DB latihan; "Hapus & keluar" menghapus DB latihan sekali ketuk; Bantuan (`/bantuan`, semua anggota) berisi 8 tutorial per modul + "Mulai latihan"; tur pertama 2 langkah dengan sorotan (outline) dan "Lewati" selalu ada (meta `tour_done`).
- Diuji Playwright (TS-TUT-01): masuk latihan -> hanya `kuasir_latihan` ada di IndexedDB, 0 permintaan ke supabase, tanpa error JS.
- **#51 (tinggi, DIPERBAIKI, ditemukan lewat uji ini)**: `upsertProduct`, `LabelScreen` memakai `master_product_barcodes.where('product_id')` padahal indeks tidak ada (Dexie SchemaError) -> simpan produk bisa gagal di data nyata. Dexie v10 menambah indeks `product_id`.
- shortcut: panduan = teks (belum gambar/video); tur hanya 2 langkah; layar online-saja (pengaturan, barang dicari, laporan rinci) di latihan menampilkan galat "Mode latihan" karena server diputus; laci/kasir/kasbon/cetak berjalan lokal. Tantangan tidak memeriksa urutan ketat.

### MS-9.7 Cadangan, ekspor, hapus akun (FR-DAT-01, TS-BAK-01)
- Migrasi live `data_export` + `account_delete_request` (pemilik + PIN server); `packages/shared/xlsxml.mjs` (+2 tes) menyusun .xls multi-lembar (SpreadsheetML) tanpa pustaka; `backup_ui.js` `DataScreen` (`/pengaturan/data`, pemilik, online): ekspor semua data, minta hapus akun (konfirmasi ulang: ketik nama toko + PIN), batalkan permintaan.
- shortcut: .xls SpreadsheetML (bukan .xlsx; Excel dapat memberi peringatan format, LibreOffice/Sheets membuka normal); ekspor satu muatan jsonb (toko sangat besar bisa berat; batas 200.000 baris/tabel) -> pecah per tabel bila perlu; ekspor tidak dicatat di `audit_log`; "cadangan otomatis harian" adalah tugas operasi Supabase (PITR/backup proyek), belum diverifikasi dari sini.
- Belum diuji di browser (hanya build, tes murni, uji SQL).

### AUDIT FASE 9 (MS-9.1..9.7)
- #51 (tinggi, DIPERBAIKI): indeks `product_id` pada `master_product_barcodes` (SchemaError saat simpan produk).
- Keamanan: advisor tidak menambah temuan baru; SECURITY DEFINER dapat dipanggil `anon` = 0; fungsi trigger/`_` tidak dapat dipanggil `authenticated` = 0. Performa: `auth_rls_initplan` platform_admins (rendah, lama), 192 FK tanpa indeks (INFO) -> dikerjakan di MS-10.3.
- Terbuka/dicatat: riwayat harga & batch harga massal hanya lokal; label tanpa ESC/POS/TS-FTR-08 belum diuji printer; settings `grid_size`/`idle_logout_minutes` server belum dibaca klien; QRIS tetap per perangkat; tema tersinkron hanya saat simpan/muat; mode latihan: layar online-saja menampilkan galat.
- Belum diuji manual: impor 1.000 baris di perangkat, harga massal di 2 perangkat (sinkron), semua layar Fase 9 selain beranda sederhana & latihan (Playwright).

### MS-10.1 Konsol admin dan paket (FR-ADM-02, FR-ADM-03, TS-ADM-01..05)
- Migrasi live `0091_plans_admin`: `_toko_refresh_status` (gratis/tanpa batas = aktif; <=7 hari lewat = tenggang; lebih = terkunci, `locked_at` = habis + 7 hari; diperpanjang -> aktif, `locked_at` null) dipanggil di `sync_push` (sebelum cek kunci BR-TOK-05 yang sudah ada), `settings_get` (kini memuat blok `paket`) dan `admin_toko_list`; RPC admin (`admin_toko_list`, `admin_set_plan`, `admin_subscriptions`, `admin_support_sales`, `admin_process_deletion`, `admin_webhook_secret`) menolak non-admin (`ADMIN_ONLY`); `support_access_set` (pemilik/`manage_members_settings`, tercatat di `audit_log`); `subscription_apply` (hanya service role, idempoten pada `gateway_ref`); edge function `subscription-webhook` (HMAC-SHA256 `x-signature`, rahasia dibuat DB di `platform_secrets`, tanpa melewati saya) + `hmac.mjs` (+2 tes, CI kini menjalankan `supabase/functions/*/*.test.mjs`).
- Uji live (transaksi dibatalkan): TS-ADM-01 tenggang; TS-ADM-02 terkunci + `locked_at` benar; TS-ADM-03 push pertama setelah kunci diterima (perangkat terakhir terlihat sebelum kunci), push kedua `TOKO_LOCKED`; TS-ADM-04 perpanjang manual -> aktif, `locked_at` null, 1 baris riwayat; TS-ADM-05 webhook dua kali -> `applied` true lalu false, 1 baris, masa aktif tidak berubah; non-admin `ADMIN_ONLY`; transaksi `SUPPORT_ACCESS_OFF` sebelum izin, terbaca sesudah izin dan 2 baris `audit_log`; hapus akun tanpa permintaan ditolak, dengan permintaan tanggal tercatat.
- Klien: `plan.mjs` (+4 tes), `plan.js` (`refreshPaket` tiap 5 menit / tiap siklus sinkron saat terkunci; `TOKO_LOCKED` dari sync -> `markLocked`), `plan_ui.js` (`PlanBanner` di semua layar, `LockedScreen` setelah login: pemilik melihat cara perpanjang), `admin_ui.js` (`/admin`, klien Supabase terpisah `storageKey` sendiri agar sesi perangkat tak tertimpa: daftar toko, set paket, riwayat, transaksi dukungan, tanggal hapus, rahasia webhook), toggle "Izinkan akses dukungan" di Pengaturan toko. Playwright: pita "Toko terkunci dalam 5 hari" tampil, layar terkunci tampil setelah login pemilik, `/admin` menampilkan form masuk, tanpa error JS.
- Advisor: `_is_platform_admin` terbuka ke `authenticated` -> dicabut (migrasi `is_platform_admin_revoke`). Fungsi admin_* memang dapat dipanggil `authenticated` (dijaga `ADMIN_ONLY`; sama dengan pola RPC lain).
- shortcut: webhook berformat generik (adaptor gateway nyata ditambah saat gateway dipilih); `admin_process_deletion` hanya mencatat tanggal, penghapusan data dilakukan operator (FK cascade belum diuji; usulan 10 tahun BR-DAT-03 belum dikonfirmasi penasihat hukum); klien tidak mengunci sendiri secara offline dari jam perangkat (hanya setelah server mengonfirmasi, sesuai BR-TOK-05) -> pita "sambungkan internet" bila masa aktif + 7 hari terlewat saat offline; layar terkunci belum menyediakan ekspor data; perpanjangan lewat webhook tak membatalkan paket manual lain (ambil yang lebih lama); admin tak punya UI buat toko/reset password (tetap edge function FR-ADM-01/04).
- Belum diuji: edge function `subscription-webhook` dengan permintaan nyata (jaringan ke supabase diblokir dari sini), login admin sungguhan, pita saat sinkron nyata.

### MS-10.2 Uji offline menyeluruh (TS-OFF-01, Tech_stack §12)
- Diuji Playwright dengan jaringan MATI (data lokal disemai, login PIN lokal): TS-OFF-01 lulus — Daftar kulakan menghitung usulan dari stok lokal; Opname bergilir memilih barang lokal; Titipan menampilkan pratinjau setoran. Kasbon menampilkan saldo lokal. Tanpa error JS.
- **#52 (tinggi, DIPERBAIKI)**: pratinjau setoran titipan memuat baseline dari RPC `consignment_overview` -> offline hanya "Perlu online". Kini `localOverview` (consign.mjs, +1 tes): baseline server terakhir disimpan di meta + penjualan lokal sejak setoran terakhir + penerimaan belum terkirim; setoran offline menggeser baseline lokal.
- **#53 (sedang, DIPERBAIKI sebagian)**: layar Kasbon gagal offline ("Perlu online") padahal matriks "Penuh" -> fallback saldo lokal dari `master_customers` (tanpa umur piutang/rincian utang).
- **#54 (sedang, TERBUKA — matriks offline BELUM terpenuhi penuh)**: layar BACA berikut masih mengandalkan RPC server dan kosong/"Perlu online" saat offline, padahal matriks §12 menyebut "Penuh": Persetujuan barang masuk (`purchase_pending_list`), Utang supplier & retur terbuka (`supplier_overview`, `supplier_return_open_list`), Pesanan supplier (`supplier_order_list`), Kedaluwarsa/batch/kartu stok/perlu perhatian (`expiry_soon_list`, `batch_list`, `stock_card`, `stock_attention_list`), saldo PPOB (`ppob_overview`), rincian kasbon. Penulisan (barang masuk, bayar supplier, penyesuaian) tetap offline via outbox. Perlu tabel lokal hasil `sync_pull` (master & fakta stok/pembelian belum ditarik, #33) — dicatat sebagai isu terbuka rilis.
- shortcut: ringkasan titipan menghitung ulang dari seluruh `sales`/`sale_items` lokal tiap layar dibuka; penerimaan titipan dari perangkat lain baru muncul saat online.
- Belum diuji: matikan internet seharian di perangkat nyata, TS-SYN ulang di dua perangkat (hanya tes murni & Playwright satu perangkat).

### MS-10.3 Kinerja dan aksesibilitas (NFR-PRF, NFR-AKS)
- Terukur: unduhan awal 175 KB gzip (NFR-PRF-07 ≤1,5 MB ✔); pencarian fuzzy 5.000 barang 2–5 ms di Node (NFR-PRF-02 ≤200 ms; HP RAM 3 GB diperkirakan 10–20× lebih lambat, masih di bawah batas — BELUM diukur di HP nyata); impor 1.000 baris (tes TS-IMP-01) <10 ms (NFR-PRF-10 ✔ di Node).
- **#55 (tinggi, DIPERBAIKI)**: huruf dasar 16 px pada "Besar (bawaan)" dan 14,4 px pada Normal — melanggar NFR-AKS-01 (≥18 px). Dasar kini 18 px; Normal 18, Besar 19,8 (bawaan), Sangat besar ≈24 px.
- **#56 (tinggi, DIPERBAIKI)**: 125 tombol memakai `min-height:auto` inline (header beranda, Kembali, bar kasir, dll.) sehingga tinggi 29–52 px, melanggar NFR-AKS-02 (≥56 px). Semua dihapus; diukur Playwright 360 px: login, PIN, beranda sederhana, kasir — 0 target <56 px, 0 teks <18 px (selain huruf avatar).
- **#57 (tinggi, DIPERBAIKI)**: kasir `grid 1fr 360px` meluber horizontal di HP 360 px; kini satu kolom ≤760 px (kelas `.kasir-grid`), header beranda/kasir boleh membungkus. Tidak ada gulir horizontal pada 4 layar yang diuji.
- **TERTUNDA — butuh persetujuan pengguna**: migrasi performa `perf_fk_indexes_rls_initplan` (192 indeks FK + policy `platform_admins` memakai `(select auth.uid())`) DITOLAK klasifikasi auto mode (menyentuh policy tabel admin); belum diterapkan. Perlu izin eksplisit.
- Belum dikerjakan/diuji: kontras 7:1 & 4,5:1 (belum diaudit warna per tema), ukuran huruf sistem 130% (NFR-AKS-08), harga di kotak barang ≥22 px & total ≥48 px (tidak diukur layar produk/bayar), mode satu tangan (NFR-AKS-12), bantuan "?" per layar (NFR-AKS-14, baru satu layar Bantuan), bunyi/getar, label 6 mm; uji printer BLE & klasik, scanner, iPhone (perangkat nyata — tidak tersedia di sandbox); demo 5.000 barang + 7 hari offline di HP RAM 3 GB.
- Catatan: tata letak layar padat (tabel laporan, form produk) belum diperiksa ulang setelah huruf dibesarkan dan tombol 56 px; hanya 4 layar diukur.

### MS-10.4 Pengerasan keamanan dan operasi (TS-SEC-06)
- TS-SEC-06: `packages/shared/secrets.test.mjs` (CI) memindai `apps/web/src`, `public`, `packages/shared` untuk service role / kunci R2 / kunci privat / JWT `service_role` -> bersih.
- `apps/web/public/_headers`: CSP (`script-src 'self'`, connect hanya self + `*.supabase.co`), `nosniff`, Referrer-Policy, Permissions-Policy, HSTS; skrip pendaftaran SW dipindah ke `/sw-register.js` (tanpa inline script); `sw.js` no-cache, `/assets/*` immutable; SW cache v6. Diuji Playwright dengan CSP disuntik: tanpa pelanggaran CSP, tanpa error JS. Belum diuji di Cloudflare nyata, cetak (window.open), foto Storage, Web Push, BLE di bawah CSP.
- **#47 (sedang, DIPERBAIKI)**: anggota contoh (PIN 2468 dst.) hanya disemai setelah tombol "Lewati" yang kini hanya muncul di dev (`import.meta.env.DEV` atau `localStorage.kuasir_dev=1`); perangkat sungguhan tidak pernah memilikinya.
- **#34 (sedang, DIPERBAIKI, migrasi live + `0092`)**: `sync_pull` kini memajukan kursor ke seq terakhir tabel yang terkena batas (bukan maksimum semua tabel). Uji live: master_changes 3 baris + qris seq 10, limit 2 -> halaman 1 next=2, halaman 2 next=10 dan baris ke-3 terkirim (dulu langsung 10 dan baris 3 hilang).
- **#39 (sedang, DIPERBAIKI)**: trigger `trg_sales_order_status_seq` memberi `server_seq` baru saat `order_status` berubah sehingga perangkat lain menarik status pesanan terbaru. Uji live: seq berubah; update kolom lain tidak mengubahnya.
- `member_touch_login` (sudah memeriksa perangkat+toko anggota) dan `next_device_code` (tak executable anon/authenticated, diverifikasi) -> temuan lama ditutup.
- #33: master tetap belum ditarik ke semua perangkat (terbuka, bagian dari #54).
- Operasi: `doc/Operasi_dan_privasi.md` (rancangan cadangan R2 + latihan pulihkan, kebijakan privasi/masa simpan, pemantauan). **Belum terpenuhi**: cadangan harian ke R2 + latihan pemulihan BELUM dijalankan; kebijakan privasi masih usulan (penasihat hukum); pemantauan galat BELUM aktif; leaked-password protection masih dashboard.

### MS-10.5 UAT lansia dan rilis + AUDIT FASE 10
- axe-core 4.10 (Playwright, HP 360 px): login, PIN, beranda, kasir — 0 temuan serius/kritis setelah perbaikan: **#58 (serius, DIPERBAIKI)** kontras `--muted` 4,23:1 (kini #4b5563 terang / #aab3c5 gelap); **#59 (kritis, DIPERBAIKI)** `<select>` pembeli di kasir tanpa nama (kini `aria-label`). Sisa minor/moderat: landmark/heading (tidak dikerjakan). Layar BAYAR dan TUTUP LACI belum dipindai (perlu laci terbuka + keranjang).
- **UAT lansia (Rencana pengujian §7) TIDAK dijalankan** — perlu ≥6 pemilik/kerabat ≥60 th + 2 pegawai di perangkat nyata; tidak bisa dari sandbox. Matriks perangkat §6 (HP RAM 3 GB, iPhone, printer BLE/klasik, scanner) juga belum.
- **Keputusan rilis: BELUM SIAP untuk toko sungguhan.** Penghalang (kriteria §5 belum terpenuhi): (1) UAT lansia & uji perangkat nyata belum ada; (2) #54 matriks offline belum penuh (layar baca pembelian/supplier/stok/PPOB butuh server); (3) tidak ada uji dua-perangkat nyata untuk TS-SYN/laci bersama; (4) cadangan R2 + latihan pemulihan, pemantauan galat, kebijakan privasi (hukum) belum; (5) cakupan unit ≥90% tidak diukur; (6) migrasi performa (192 indeks FK + policy platform_admins) menunggu persetujuan; (7) leaked-password protection & cron notifikasi belum dihidupkan; (8) uji live webhook/edge function dengan JWT & permintaan nyata belum.
- Audit Fase 10 — temuan DIPERBAIKI: #47, #34, #39 (sync), #52, #53 (offline titipan/kasbon), #55–#57 (aksesibilitas HP), #58, #59 (axe); temuan lama `member_touch_login`/`next_device_code` ditutup. Terbuka: #54, #33, performa DB (menunggu izin), AKS-03/08/12/14, TS-FTR-08 printer, UAT, operasi (§4 `Operasi_dan_privasi.md`).

### AUDIT ULANG FASE 0–10 (2026-12-20)
- **#60 (KRITIS, DIPERBAIKI)**: `saveSale` (sales.js) membaca `db.master_product_units` di dalam `db.transaction` yang tak mendaftarkan tabel itu -> `NotFoundError: object store not found`; SETIAP penjualan dgn satuan (`unit_id`, hampir semua barang) gagal tersimpan sejak MS-2.6. Perbaikan: tabel ditambah ke scope. Regresi otomatis: `packages/shared/txscope.test.mjs` (memindai semua `db.transaction` di `apps/web/src`; terbukti gagal tanpa perbaikan). Diverifikasi Playwright: SELESAI menyimpan nota, Back setelah SELESAI tidak membuka `/kasir/bayar` (TS-KSR-14), `/kasir/bayar` dgn keranjang kosong -> `/kasir` (AC2).
- Pelajaran: uji unit tak menjangkau Dexie; alur utama (jual) harus diuji di browser tiap rilis.
- **#61 (KRITIS, DIPERBAIKI live + `0093`)**: `sync_push` menolak SEMUA barang baru dari klien: `weigh_step` null melanggar NOT NULL. Barang yg dibuat di kasir tak pernah sampai server (kejadian 'rejected' lalu dibuang dari antrean lokal). Perbaikan: kunci null tak di-insert (DEFAULT berlaku).
- **#62 (KRITIS, DIPERBAIKI live + `0093`)**: master `product_units` (dan price_tiers/promo_prices/customer_prices) ditolak: server menyisipkan kolom `toko_id` yg tak ada. Perbaikan: sisip `toko_id` hanya bila kolom ada + wajib induk milik toko (diuji: unit utk produk toko lain ditolak).
- **#63 (sedang, DIPERBAIKI live + `0093`)**: ubah per-field `tags`/`visit_days` (array) ditolak "malformed array literal"; mengosongkan kolom NOT NULL (mis. `weigh_step`) ditolak. Perbaikan di cabang update.
- #64 (rendah, DIPERBAIKI): `voidSale` klien kini menolak transaksi yg sudah ada retur (server memang menolak; sebelumnya kejadian hilang diam-diam).
- Metode: `scripts/smoke-local-writes.cjs` (semua fungsi tulis lokal di browser nyata, 0 gagal) + replay payload outbox nyata ke `sync_push` live (rollback). Semua entitas diterima kecuali yg salah fixture/aturan bisnis yg sah.
- Risiko tersisa: kejadian yg 'rejected' tetap dibuang dari antrean lokal (hanya tercatat di sync_rejections) -> pemilik harus memantau "Perlu perhatian".
- **#65 (KRITIS, DIPERBAIKI live + `0094`; menutup #33 dan sebagian #54)**: data master (barang, satuan, harga, pelanggan, supplier, kategori, dst.) tak pernah turun ke perangkat lain / instal ulang / setelah perangkat dicabut -> kasir kedua kosong. Perbaikan: `rpc master_pull` (kursor `change_seq`, disaring per toko, harga beli disaring izin) + trigger `_bump_change_seq` supaya perubahan turunan server (stok, saldo) ikut tertarik + `pullMasterBatch` di klien (hanya saat antrean kosong; gabung ke baris lokal). Diuji live (rollback: lintas-toko tidak bocor, harga beli tersaring, paging, stok bump) dan di browser (gabung+paging+kursor). Tes: `packages/shared/masterpull.test.mjs`.
- Keterbatasan #65: penghapusan baris master (mis. hapus satuan) tak turun (tak ada tombstone); `drawers` tetap via `refreshDrawers`; layar baca pembelian/kasbon/stok masih memanggil RPC (#54 sisa).
- **#66 (sedang, DIPERBAIKI live + `0095`)**: hapus satuan / harga bertingkat / promo tak pernah sampai ke server -> perangkat lain & instal ulang tetap memakai promo yg sudah dihapus. Perbaikan: kejadian master `__delete__` + tabel `master_tombstones` + ditarik lewat `master_pull`. Diuji live (hapus milik toko terhapus + tombstone; milik toko lain tak tersentuh).
- **#54 (DITUTUP sebagian, DIPERBAIKI)**: layar baca offline memakai salinan lokal dari `master_pull`: daftar supplier + utang, saldo PPOB, daftar stok minus/perlu dicek (selain kulakan, opname bergilir, titipan, kasbon yg sudah ada). Diuji Playwright offline (muat ulang dari cache): `/pos-pemilik` dan `/perlu-perhatian` = "Perlu internet" (TS-OFF-02 ✔), `/stok`, `/ppob`, `/barang-masuk/supplier`, `/riwayat` terbuka. Tetap perlu online (sengaja, perlu server): rincian faktur tempo, kartu stok & batch, retur supplier terbuka, rincian kasbon, persetujuan pembelian.
- **Performa (DITERAPKAN 2026-12-21 atas izin pemilik, `0096`)**: 192 indeks foreign key + `p_platform_admins_self` memakai `(select auth.uid())`. Diverifikasi: 0 FK tanpa indeks, kebijakan utuh, admin tetap melihat barisnya sendiri, pengguna lain tidak.

### Edge function & pairing (audit ulang 2026-12-21)
- **#67 (rilis-blocker)** `device-invite-request` ber-`verify_jwt=true`, padahal klien memanggilnya sebelum login hanya dgn publishable key (bukan JWT) → pairing perangkat baru ditolak gateway. Diperbaiki: `verify_jwt=false` (v5+); fungsi punya rate limit sendiri (5/fingerprint, 20/toko per 15 menit).
- **#68 (rilis-blocker)** 7 fungsi yang dipanggil dari browser tak menjawab preflight CORS (`OPTIONS`) → semua panggilan lintas-origin (`kuwasir.pages.dev` → `*.supabase.co`) gagal. Diperbaiki: pembungkus `cors()` di `admin-create-toko`, `admin-reset-owner-password`, `device-invite-approve|create|poll|request`, `device-register-owner`; tes `supabase/functions/cors.test.mjs`. Sudah di-deploy.
- **#69** Tautan undangan memakai domain salah (`app.kuasir.app`) dan klien tak punya rute `/gabung/<token>`. Diperbaiki: URL = `APP_URL` (default `https://kuwasir.pages.dev`); `PairingScreen` mengirim `{token}` otomatis saat dibuka lewat tautan; `requestJoin` menerima kode atau `{token}`.
- Belum teruji live (sandbox tak bisa menjangkau supabase.co): pemanggilan nyata fungsi dari dua HP.

### Audit ulang lanjutan fase 0–10 (2026-12-21 sore)
- **#70 (CI, DIPERBAIKI)** `.github/workflows/ci.yml` tidak menjalankan `supabase/functions/*.test.mjs` (tes CORS baru terlewat) dan langkah "Build" hanya `echo` padahal Cloudflare Pages memakai `vite build` → build rusak baru ketahuan saat deploy. Sekarang CI menjalankan glob tambahan dan `npm ci && npm run build` di `apps/web`.
- **Regresi sinkron wajib (Milestone §2 butir 5), dijalankan LIVE di database (transaksi rollback)**: TS-SYN-02/03 (batch sama 11× → 1 sale/1 item/1 payment, sisanya `duplicate`), TS-SYN-05 (kirim ulang batch separuh → 2 `duplicate` + 1 `accepted`, total 4), TS-SYN-10 (A2 09:05 masuk dulu, A1 09:00 menyusul → nilai akhir A1, 2 baris `master_changes`), TS-SYN-12 (beda kolom → keduanya bertahan), TS-SYN-13 (`clock_suspect=true`, `review_flag=jam_berubah`), TS-SYN-16 (`INVARIANT_VIOLATION`, tercatat di `sync_rejections`, sale tidak tersimpan), TS-SYN-18 (`receipt_no` kembar → `-R` + `struk_bentrok`), TS-SYN-19 (3 perangkat push, pull dari kursor lama memuat ketiga sale + item + pembayaran). Semua LULUS.
- **TS-SEC live**: SEC-01 (perangkat toko B baca `sales` toko A → 0 baris), SEC-04 (INSERT langsung `sales` → `permission denied`), SEC-07 (`owner_entries` 0 baris; `members`/`platform_secrets` tak bisa diubah/dibaca langsung), SEC-08/03 (5× PIN salah → `STEPUP_LOCKED`). `sync_pull` tidak memuat `owner_entries`; kolom modal dibatasi `device_members`. LULUS.
- **#71 (PROSES, TERBUKA — bukan bug perilaku)** Milestone §2 butir 3–4 mewajibkan tiap AC (310) punya uji otomatis bernama `FR-xxx-nn ACn` dan semua TS (169) lulus. Kenyataan: 39 AC dan 47 TS bernama di tes otomatis; sisanya diverifikasi lewat replay `sync_push` live, smoke test Playwright, dan pengujian manual per milestone, tanpa matriks AC→bukti. Perilaku sudah diperiksa, tetapi jejak formal belum lengkap. Tidak memblokir pilot; lengkapi sebelum rilis umum (prioritas: TS-KAS/LAC/KMB/BYR untuk uang).
- **#72 (rilis-blocker onboarding, DIPERBAIKI)** Konsol `/admin` tidak punya form "Buat toko" (FR-ADM-01) maupun "Reset password pemilik" (FR-ADM-04) — fungsi server `admin-create-toko`/`admin-reset-owner-password` ada tetapi tak ada pemanggil, jadi toko hanya bisa dibuat lewat API/SQL. Ditambahkan di `admin_ui.js` (form buat toko; reset password di detail toko). Diuji di browser dengan fungsi disimulasikan (payload benar, pesan "Login sudah terdaftar" tampil). Belum: paksa pemilik ganti password setelah reset (FR-ADM-04 AC1) dan notifikasi ke pemilik (AC2) — tindak lanjut.
- **#73 (tampilan, DIPERBAIKI 2026-12-22)** `/admin` tampil polos (tabel mentah, form tanpa gaya, kode webhook menjorok keluar layar HP) dan gaya dasar tak punya tipografi, fokus papan ketik, maupun tata letak form. Perbaikan: `style.css` mendapat lapisan dasar (jarak heading, bidang isian berpadding, cincin fokus `:focus-visible`, hover, `prefers-reduced-motion`) yang berlaku ke semua layar, serta komponen `.adm-*`; `admin_ui.js` ditulis ulang (header, ringkasan, daftar toko berbentuk kartu + lencana status, form berkolom, webhook dilipat dan bisa disembunyikan, login berkartu). Token warna/ukuran sentuh tetap dari UI-UX §2. Diperiksa di 390px dan tablet, tema terang dan gelap.

### #74 Kesesuaian UI dengan UI-UX_dan_wireframe.md (audit 2026-12-22)
- **Archivo belum self-host** (§2.2) → diperbaiki: `apps/web/public/fonts/archivo-latin-{600,700,800,900}-normal.woff2` (SIL OFL, dari `@fontsource/archivo`), `@font-face` di `style.css`, diprecache `sw.js` (cache v7).
- **Kartu barang kasir** tanpa harga/chip kategori/lencana jumlah/stok (§2.1b, §4.5) → diperbaiki: harga unit default (`money`), chip kategori (palet 8 warna), lencana jumlah di keranjang, "Stok N", kartu terpilih tint + garis aksen.
- **Grid kasir kosong** bila belum ada barang favorit (data latihan) → tampil semua barang bila belum ada favorit (shortcut: ganti ke "favorit dulu" bila katalog besar).
- **Bar total** tersemat di bawah layar HP: "N barang · Rp… [BAYAR]", "Rp" amber (§2.1c, §4.5). Tablet: kolom keranjang kanan, grid kartu multi-kolom (§4.2).
- **Bar LATIHAN** oranye gelap + teks putih → `warn` pastel + teks `ink` (§2.1d.6, tanpa fill gelap).
- **Sengaja berbeda dari dokumen**: `--muted` tetap `#4b5563` (dokumen `#6B7280` hanya ±4.2:1 di atas kanvas `#EEF0F3`, di bawah AA 4.5:1 untuk lansia); skala huruf 1/1.1/1.35 (Temuan #55, NFR-AKS-01).
- **Menu samping** (§2.1d/§4.2): rel ±90px surface-tint di tablet (Kasir/Produk/Kasbon/Riwayat/Laporan, sesuai izin), tombol ☰ Menu + laci di HP. Keranjang aman (draf tersimpan di perangkat).
- **Layar Bayar** (§4.3): tata letak baru — Kembali + TOTAL di atas, kiri uang diterima + uang cepat + papan angka 3×4 (000, 0, ⌫), kanan KEMBALIAN kuning raksasa + opsi receh + SELESAI dan SELESAI + CETAK STRUK (cetak BLE; gagal → pesan + tombol cetak lain). Diuji: simpan penjualan lewat papan angka di HP dan tablet.
- **Avatar anggota** navy/hitam/merah-jenuh → pastel palet chip (§2.1d.6). **`<main>`** tanpa padding (Kasbon, Anggota, dll) → gutter 16px global. **Bar LATIHAN** dipadatkan di HP.
- **Tidak diubah (sesuai spesifikasi)**: hitung uang per pecahan saat tutup laci tetap opsi `count_denominations` (FR-LAC AC1 "bila diaktifkan"), bukan default seperti sketsa §4.6.
- **Belum dikerjakan**: tab "Gabungan" di Bayar (§4.3); Hari ini (§4.7) belum punya kartu UNTUNG/KASBON dan daftar "PERLU DICEK"; keranjang layar penuh HP (`/kasir/keranjang`, diarahkan ke Kasir); layar lain tidak dibandingkan satu per satu.

### #75 Cabang `ui-modern`: UI diganti mengikuti UI-UX_dan_wireframe_modern.md (2026-12-29)
- Acuan: prototipe `kuasir-main` dari pemilik. Cabang terpisah dari `main`; `main` tetap UI lansia (UI-UX_dan_wireframe.md).
- Token baru (biru `#2370e6`, rel `#c9e0fb`, latar `#eef1f5`, font sistem), tombol utama biru, radius 8, tepi 1px, huruf dasar 15px, target sentuh 40/44px. Archivo dan file woff2 dihapus (SW cache v8).
- Rel navigasi global (Kasir/Produk/Kasbon/Riwayat/Laporan/Lainnya/Keluar): kolom 92px di tablet, baris atas di HP. Setelah PIN langsung ke Kasir bila berhak menjual dan bukan tautan dalam.
- Kasir: cari → chip → grid kartu (tag, lencana jumlah, foto 88px, harga, stok) + panel Pesanan 330px dengan area TOTAL BAYAR. Tombol "N kotak" dan "Satu tangan" dihapus dari tampilan. Layar Bayar jadi dialog tengah dengan papan angka ringkas.
- Belum: Bayar masih dialog terpisah (bukan isian di panel Pesanan seperti prototipe); bar total tidak menempel di dasar HP; skala huruf pengaturan tetap ada (1/1.15/1.35); layar lain hanya terkena token baru, belum ditata ulang satu per satu; mode Sederhana/Lengkap masih ada di kode.

## #76 — service_role tanpa hak tabel (admin-create-toko 403 "bukan admin platform")
- Gejala: /admin, "Buat toko" → `Hanya admin platform (bukan admin platform)`, padahal akun ada di `platform_admins`.
- Akar: `0001_drop_v1_schema` membuat ulang schema `public` tanpa default privileges Supabase; `service_role` tidak punya SELECT/INSERT/UPDATE/DELETE di ±70 tabel. Query `platform_admins` oleh fungsi gagal diam-diam → dianggap bukan admin. Berdampak ke semua edge function berkunci service_role.
- Perbaikan: migrasi `0097_service_role_grants` (grant tabel+sequence ke service_role, plus default privileges). Terverifikasi: 0 tabel tanpa hak SELECT untuk service_role, 0 tabel terbuka untuk anon.
- Perbaikan pendamping: `auth.getUser(token)` eksplisit di 7 fungsi; fungsi admin menampilkan alasan 403.
- Pelajaran: belum ada uji panggilan fungsi dengan JWT dan service key nyata → tambahkan ke UAT.

## #77 — "permission denied for function pbkdf2_sha256" saat buat toko
- Akar: `pbkdf2_sha256` hanya EXECUTE untuk postgres (sengaja, #22). `hash_member_pin`, `verify_member_pin`, `admin_hash_pin` berjalan sebagai pemanggil (service_role) sehingga gagal.
- Perbaikan: migrasi `0098_pin_hash_definer` → ketiganya SECURITY DEFINER (search_path tetap `public, extensions`; ACL EXECUTE tak berubah, pbkdf2 tetap privat).
- Uji: sebagai `service_role` dalam transaksi yang di-rollback — hash PIN OK dan seluruh urutan insert admin-create-toko (tokos, settings, counters, members, drawers, price_lists, expense_categories, audit_log) lolos. Bagian auth.admin.createUser tidak diuji.

## #78 — /admin menampilkan konsol untuk akun non-admin
- Gejala: akun pemilik toko (email+password) bisa masuk ke /admin dan melihat kerangka konsol.
- Fakta: semua RPC `admin_*` dan fungsi admin sudah menolak non-admin di server (cek `platform_admins`), jadi tidak ada data/aksi bocor; hanya UI-nya yang terbuka.
- Perbaikan: setelah login, `admin_ui.js` mengecek baris sendiri di `platform_admins` (RLS: hanya baris sendiri terlihat); bukan admin → keluar otomatis + pesan "Akun ini bukan admin platform".

## #79 — toko setengah jadi (tanpa pemilik) bila pembuatan gagal di tengah
- Gejala: daftar toko menampilkan TOKO ZILLA, tapi `members` = 0 → login pemulihan pemilik ditolak 403 ("hanya pemilik yang bisa memulihkan perangkat").
- Akar: `admin-create-toko` membuat toko + akun Auth dulu; bila hash PIN atau insert anggota gagal, fungsi berhenti tanpa membersihkan (percobaan pertama gagal oleh #77).
- Perbaikan: `rollback()` (hapus akun Auth + toko) pada kegagalan hash PIN dan insert anggota. Deploy v5.
- Sisa data uji TOKO ZILLA (tanpa anggota/perangkat) harus dibuat ulang.

## #80 — perangkat baru tidak menerima daftar anggota ("Belum ada anggota")
- Gejala: setelah pemulihan pemilik, layar "Siapa yang jaga sekarang?" kosong selamanya.
- Akar: `sync_pull` dan `master_pull` tidak memuat tabel `members`; klien memverifikasi PIN lokal terhadap `db.members` yang hanya terisi oleh seed dev. Jalur produksi "anggota masuk lewat sync_pull" (komentar `auth.js`/`seed.js`) tidak pernah dibangun. Pemasangan perangkat pertama toko praktis tidak bisa dipakai.
- Perbaikan: RPC `members_pull()` (migrasi 0099; SECURITY DEFINER, cek perangkat tidak dicabut, tanpa `auth_user_id`/penghitung kunci), `pullMembers()` di sync (tiap siklus + segera setelah pemasangan), event `kuasir:members` menyegarkan layar PIN. Fungsi murni `membersDiff` + tes.
- Diuji: sebagai JWT perangkat A1 → 1 anggota dengan pin_hash; hash server (`hash_member_pin`) lolos `verifyPinLocal` dan PIN salah ditolak.
- Catatan: pin_hash/pin_salt (PBKDF2) tersimpan di tiap perangkat toko; ini desain KP-06 (verifikasi offline), bukan celah baru.

## #81 — layar PIN hanya 4 angka, padahal PIN dibuat 4–6 angka
- Gejala: pemilik dengan PIN 6 angka tak bisa masuk; layar PIN otomatis mengirim di angka ke-4.
- Perbaikan: `PinScreen` menerima 4–6 angka, titik bertambah sesuai ketikan, masuk lewat tombol **OK** (aktif mulai 4 angka). Tidak ada kirim otomatis, supaya PIN 6 angka tidak dihitung salah di angka ke-4 (kunci 5x salah).
- Diuji (mode latihan, Playwright): 4 angka → masih di layar PIN, OK aktif → masuk.

## #82 — "column reference "view_mode" is ambiguous" saat Mode lengkap
- Akar: `member_set_view_mode(member_id, view_mode)` — parameter `view_mode` sama dengan kolom `members.view_mode` pada UPDATE.
- Perbaikan: migrasi `0100_fix_view_mode_ambiguous` (semua referensi dikualifikasi nama fungsi/alias). Diuji sebagai JWT perangkat: `{"ok":true,"view_mode":"lengkap"}`.

## #83 — tampilan gelap padahal acuan terang
- Gejala: di HP/PC dengan mode gelap OS, seluruh aplikasi dan /admin tampil gelap-navy, tidak seperti dokumen UI-UX terakhir (terang, biru).
- Akar: blok `@media (prefers-color-scheme: dark)` di style.css memaksa tema gelap mengikuti OS; dokumen menyatakan mode gelap hanya perluasan opsional.
- Perbaikan: blok itu dihapus; gelap hanya bila pengguna memilih Tema "Gelap" di Pengaturan (default Terang). Diuji dengan emulasi OS gelap: latar `rgb(238,241,245)` di aplikasi dan /admin.

## #84 — tata letak membingungkan (Beranda penuh tombol, rel HP, lebar halaman, Mode lengkap)
- Gejala (laporan pengguna): menu "Lainnya" memuat ±35 tombol bertumpuk di kepala halaman, mengulang isi menu kiri; Mode lengkap/sederhana menyembunyikan menu; lebar halaman tak seragam (480–720px); rel HP 2 baris di atas; total Kasir di HP berada jauh di bawah.
- Perbaikan: (1) "Lainnya" = menu berkelompok (Jualan, Barang, Uang, Laporan, Pengaturan, Akun), ubin digerbang izin, tanpa mode Sederhana/Lengkap (selaras dokumen modern; menu Kasir/Produk/Kasbon/Riwayat/Laporan tak diulang). (2) Ringkasan hari ini di atas menu. (3) Satu lebar halaman 760px. (4) HP: rel jadi bilah bawah, "Keluar" pindah ke Akun > Ganti orang; total + tombol Bayar menempel di atas bilah. (5) Layar Buka laci dijelaskan sebagai langkah. (6) Pita LATIHAN ringkas di HP.
- Diuji (Playwright, mode latihan, 1024×768 dan 393×764): menu, Kasir, Produk, Anggota.

## #85 — "Tambah produk" (tanpa harga beli) vs "Barang masuk" (dengan harga beli)
- Gejala: dua tempat mengisi barang; produk baru hanya punya harga jual sehingga modal/untung kosong.
- Keputusan: stok dan modal tetap masuk lewat satu jalur (Barang masuk). Form Tambah produk diberi blok opsional **Stok awal + Harga beli** yang mencatat Barang masuk pertama via `savePurchase`; harga beli wajib bila stok awal diisi. Form diurutkan ulang: Nama, Harga jual, Satuan dasar, Stok awal, lalu sisanya; pengaturan lain dilipat.
- Diuji (latihan): produk baru dengan stok 10 @ Rp62.000 → stok lokal 10 dan 1 pembelian di outbox (10 × 62000).

## #86 — Muat ulang (refresh) kembali ke Kasir
- Gejala: klik menu kiri (Produk, Kasbon, dst) lalu refresh → balik ke Kasir, di semua halaman.
- Akar: (a) alamat tidak mengikuti layar rail — tumpukan nav menyisakan `/buka-laci`/alamat lama; (b) tautan-dalam dibaca sebelum PIN, lalu layar PIN menulis ulang URL ke `/masuk`, sehingga setelah PIN `pathname === '/'` memicu auto-buka Kasir.
- Perbaikan: `initialPath` disimpan saat muat; tautan-dalam menunggu PIN; auto-Kasir dilewati bila ada tautan-dalam; efek baru menyamakan URL dengan layar aktif (`/kasir`, `/produk`, `/kasbon`, `STOK_PATH`) setelah tumpukan nav tenang (250 ms).
- Uji: Playwright (latihan) — Produk/Kasbon/Riwayat/Laporan tetap di halaman setelah refresh. 170 tes lulus, build OK.
- Belum diuji: perangkat nyata, refresh dengan layar PIN (mode non-latihan).

## #87 — Tampilan laptop/tablet berantakan
- Gejala: halaman kerja melayang di tengah dengan lebar beda-beda, formulir berderet satu baris, tombol "Kembali" berupa kapsul, tablet tegak (768px) memakai bilah bawah ala HP.
- Akar: aturan lebar seragam memakai pemilih `[style*="max-width:480px"]` tanpa spasi, padahal atribut style hasil render berspasi ("max-width: 480px") → tidak pernah cocok.
- Perbaikan (hanya `style.css`): bingkai kartu putih seragam (1040px, formulir 640px) untuk semua halaman kerja; label di atas isian; radio/centang sebaris; "Kembali" jadi tautan; titik putus rel/Kasir 820→700px (tablet tegak tetap rel kiri + 2 kolom, panel Pesanan 280px di 701–900px).
- Uji: Playwright (latihan) 37 path × 1440×900, 1024×768, 768×1024 — tanpa overflow horizontal; Kasir, Lainnya, form Produk dilihat manual. 170 tes lulus, build OK.
- Belum: tiap layar tidak ditata ulang satu per satu (mis. tabel Riwayat/Laporan dengan data banyak), perangkat nyata.

## #88 — Laporan tutup laci: "Uang seharusnya —", selisih —
- Gejala: buka laci 50rb, tutup 50rb, tanpa penjualan → laporan sesi menampilkan "Uang seharusnya —" dan "selisih —", bukan 0.
- Akar: pemilik tersimpan dengan `members.permissions = {}` (izin bawaan peran ada di klien). `sync_pull` memeriksa `permissions->>'see_selisih'` tanpa `role = 'pemilik'`, sehingga menyaring `expected_cash`/`selisih` (dan `cost_c100`) dari pemilik sendiri. Data server benar (expected 50.000, selisih 0).
- Perbaikan: migrasi 0101 (`role = 'pemilik'` lolos, sama seperti `_member_perm`); klien menarik ulang sekali (`resync_88`) karena baris lokal sudah terlanjur `null`.
- Fungsi lain (0040, 0042, 0058, 0078) sudah memeriksa peran pemilik.

## #89 — 14 RPC tanpa `grant execute` + tata letak dipadatkan
- Analisa silang: semua nama RPC yang dipanggil klien (72) dicocokkan dengan `pg_proc` hidup dan hak `authenticated`. 14 RPC ada tetapi tak bisa dijalankan akun perangkat → "permission denied" di Stok, Opname, Supplier, Pesanan, Kedaluwarsa, ambang pengaturan: `supplier_return_open_list`, `supplier_price_compare`, `supplier_overview`, `supplier_order_list`, `stock_flag_list`, `stock_flag_detail`, `stock_count_pending_list`, `stock_card`, `stock_attention_list`, `settings_set`, `purchase_pending_list`, `expiry_soon_list`, `expiry_check`, `batch_list`. Semuanya menjaga diri lewat `device_toko_id()`/`jwt_device_id()`. Perbaikan: migrasi 0102.
- Uji jalan: 46 RPC baca-saja dijalankan sebagai perangkat A1 (transaksi digulung): tak ada galat kolom/ambigu; yang tersisa hanya pintu PIN (`STEPUP_REQUIRED`) yang memang disengaja.
- Pola akar masalah #76–#89: (1) hak akses (grant) lupa pada migrasi baru, (2) izin bawaan peran hidup di klien tetapi server membaca kolom `permissions` mentah, (3) uji hanya pada data latihan, tak pernah memanggil RPC sungguhan, (4) CSS bergantung format string atribut. Pencegahan: tes cocokkan-daftar RPC klien vs `pg_proc` (belum ditulis).
- Sisa: `activity_log_list` punya dua overload (3 dan 7 argumen); klien selalu mengirim 7 sehingga aman, overload lama bisa dihapus.
- Tata letak: bingkai 1180px, halaman berformulir dua kolom (≥701px), Uang laci berupa kisi tombol, jarak vertikal dirapatkan.

## #90 — Pesan jaringan mentah
- Saat offline, layar menampilkan "TypeError: Failed to fetch". `supabase.js` kini membungkus `fetch` → "Tidak ada koneksi internet. Coba lagi saat online." (tetap `TypeError`).

## #91 — Audit server mendalam
- Diperiksa langsung ke DB hidup: RLS aktif di semua tabel `public`, tak ada hak tulis langsung untuk `anon`/`authenticated`; semua `admin_*` menolak akun biasa (`ADMIN_ONLY`); `sync_pull` pemilik OK (#88); 14 RPC tanpa grant (#89).
- **Lintas toko (migrasi 0103):** 11 RPC (`activity_log_list` ×2, `device_invites_list_requested`, `device_list`, `device_revoke`, `list_sync_rejections`, `member_change_pin`, `member_upsert`, `members_list`, `notification_list`, `resolve_sync_rejection`) memuat anggota pelaku dari id kiriman klien tanpa mencocokkan `device_toko_id()`. Perangkat toko A yang tahu id + PIN pemilik toko B dapat membaca/mengubah toko B. Kini ditolak (`VALIDATION_FAILED: anggota tidak dikenal`); diuji dengan perangkat toko sementara (digulung).
- **`verify_member_pin`** (PBKDF2, definer) bisa dipanggil `anon`/`authenticated` → celah beban CPU. Dicabut dari keduanya (hanya `service_role`).
- **Belum diterapkan (menunggu persetujuan pengguna):** `drop function activity_log_list(uuid,text,integer)` — migrasi 0104 sudah ada di repo.
- Catatan desain, tidak diubah: `members_pull` mengirim `pin_hash`/`pin_salt` ke tiap perangkat toko agar PIN diverifikasi lokal (KP-06); PIN 4 angka dapat ditebak offline oleh perangkat yang sah. Tutup dengan PIN lebih panjang atau verifikasi server bila ancaman ini relevan.
- Audit statis klien (uang/stok, `main.js`) belum dikerjakan: agen audit terhenti karena batas pemakaian.

## #92 — Klik ganda "SELESAI" membuat dua penjualan; tanggal UTC bukan WIB
- `selesai()` di Kasir hanya dijaga state `saving` (terbaca setelah render). Dua klik cepat → dua penjualan (diuji Playwright: 2 baris `sales`). Perbaikan: kunci sinkron `useRef` (`payLock`); setelah itu 1 penjualan.
- Tanggal bawaan layar QRIS, jatuh tempo kasbon, dan hari opname bergilir memakai `toISOString().slice(0,10)` (UTC): pukul 00.00–07.00 WIB jatuh ke kemarin. Diganti `dayKey()` (tanggal lokal perangkat).
- 0104 diterapkan: overload lama `activity_log_list(uuid,text,integer)` dihapus (atas persetujuan pengguna).
- Belum diaudit: sisa modul uang/stok dan `main.js` secara menyeluruh (agen audit kena batas pemakaian, pulih 14.20).

## #93 — Audit menyeluruh: kode singkat kosong & barcode (F-05, F-06)
- F-05 (kritis): `kode_singkat ''` bentrok indeks unik parsial → hanya satu produk tanpa kode yang bisa tersinkron; produk berikutnya (+ satuan + stok awal) ditolak. Klien menyimpan `null` bila kosong; trigger `products_norm_kode` (0105) menormalkan `''→NULL` di server (PWA lama aman) dan data live dibersihkan.
- F-06: simpan produk tidak lagi membuat ulang baris barcode; hanya selisih (tambah/hapus) yang diantre. Hapus barcode kini sampai server (`__delete__`).
- Cermin migrasi 0106 (`verify_member_pin` hanya service_role).

## #94 — Audit menyeluruh: nomor struk, kas laci, saldo pelanggan (F-01..F-04)
- F-01/F-02: RPC `device_self()` (0107) memberi kode perangkat asli (A1/A2) dan urutan struk tertinggi di server; klien memanggilnya sekali per perangkat (saat tarik data & sebelum struk pertama) → tak ada lagi nomor struk kembar/ulang setelah instal ulang.
- F-03: RPC `session_expected()` (0108) = rumus server (segmen terbuka + arus kas lengkap). Layar laci & tutup laci memakai angka server bila online dan antrean kosong; selain itu "Perkiraan".
- F-04: ledger pelanggan/kasbon membaca baris segar dari Dexie sebelum menulis (tabung kembali ke saldo tak lagi menimpa deposit).

## #95 — Audit menyeluruh: input rupiah (F-07)
- `parseRp` (format id-ID, dibulatkan) dipakai di semua prompt nominal; harga produk/tier/promo dibulatkan ke rupiah utuh. Temuan rendah F-08/F-09 (fungsi undangan perangkat) dicatat di `doc/Audit_menyeluruh.md`, belum diperbaiki.

## #96 — Audit menyeluruh: undangan perangkat (F-08, F-09)
- `device-invite-create`: kode undangan dicek bentrok lintas toko. `device-invite-approve`: galat `updateUserById` tidak diabaikan; update status dijaga `status='requested'` dan perangkat/akun dibatalkan bila kalah balapan.

## #97 — Audit menyeluruh: tanggal buku penjualan (F-10)
- `sales.business_date` kini tanggal Jakarta (bukan UTC); penjualan 00.00–06.59 WIB tidak lagi masuk laporan kemarin. Data lama diisi ulang. Koreksi F-01: server sudah memberi akhiran `-R` pada struk kembar (tidak menolak).

## #98 — Audit menyeluruh: bayar supplier (F-11)
- Klien menolak bayar supplier melebihi utang (selaras dengan server). F-12 (retur dari pembayaran saldo) dicatat, menunggu keputusan kebijakan.

## #99 — Audit menyeluruh: sesi laci lintas toko (F-13)
- Isi saldo PPOB dari laci dan setoran titipan dari laci kini memvalidasi sesi milik toko yang sama (migrasi 0110).
