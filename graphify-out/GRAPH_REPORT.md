# Graph Report - kuasir-fix  (2026-12-14)

## Corpus Check
- 97 files · ~94,384 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 1 file(s) not represented in the graph (top: (none) 1)

## Summary
- 603 nodes · 1464 edges · 41 communities (28 shown, 13 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 14 edges (avg confidence: 0.81)
- Token cost: 352,304 input · 0 output

## Community Hubs (Navigation)
- Skema Platform DB
- Auth & Sesi Web
- Kalkulasi Uang
- Produk & Harga DB
- Dependensi Web
- CI Workflow
- PIN & Seed Demo
- Arsitektur Offline-Sync
- PRD & Lingkup
- Ping Workflow
- Sync Core DB
- Laci & Pembayaran
- Non-Fungsional
- PWA Manifest
- Kas, Retur, Titipan
- Peran & Keamanan
- Struk & Fase 3-5
- Spesifikasi API
- Prinsip UI Lansia
- Produk, Kasir, Kasbon
- Laporan & Rilis
- Model Data & Uji
- Tabel Transaksi
- Tujuan & Pengujian
- Offline & Paket Toko
- Stok & Kulakan
- Perangkat & Login
- Roadmap Fase
- PBKDF2 PIN DB
- RLS Auth Helper
- Service Worker
- Checklist Review
- Tabel Toko & Anggota
- Worker & Media
- Luar Lingkup
- Responsif

## God Nodes (most connected - your core abstractions)
1. `members` - 69 edges
2. `tokos` - 56 edges
3. `drawer_sessions` - 28 edges
4. `products` - 27 edges
5. `sync_push()` - 27 edges
6. `CashierScreen()` - 25 edges
7. `devices` - 25 edges
8. `sales` - 21 edges
9. `sync_push()` - 21 edges
10. `sync_push()` - 21 edges

## Surprising Connections (you probably didn't know these)
- `attemptLogin()` --calls--> `verifyPinLocal()`  [EXTRACTED]
  apps/web/src/auth.js → packages/shared/pin.mjs
- `MembersScreen()` --calls--> `isWeakPin()`  [EXTRACTED]
  apps/web/src/main.js → packages/shared/pin.mjs
- `ProductsScreen()` --calls--> `formatStock()`  [EXTRACTED]
  apps/web/src/main.js → packages/shared/money.mjs
- `requestApproval()` --calls--> `verifyPinLocal()`  [EXTRACTED]
  apps/web/src/main.js → packages/shared/pin.mjs
- `CashierScreen()` --calls--> `allocateProportional()`  [EXTRACTED]
  apps/web/src/main.js → packages/shared/money.mjs

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Hitung buta (laci dan opname)** — doc_aturan_bisnis_dan_glosarium_laci_sesi_selisih, doc_aturan_bisnis_dan_glosarium_stok_fefo_opname, doc_aturan_bisnis_dan_glosarium_peran_izin [INFERRED 0.75]
- **Offline accept, flag, resolve flow** — doc_aturan_bisnis_dan_glosarium_offline_sinkron, doc_aturan_bisnis_dan_glosarium_catatan_tertunda, doc_aturan_bisnis_dan_glosarium_persetujuan_pin, doc_ui_ux_dan_wireframe_layar_perlu_perhatian [EXTRACTED 0.85]
- **Pembayaran: kembalian, kasbon, invarian tunai** — doc_aturan_bisnis_dan_glosarium_transaksi_pembayaran, doc_aturan_bisnis_dan_glosarium_kembalian_receh, doc_aturan_bisnis_dan_glosarium_kasbon_fifo, doc_aturan_bisnis_dan_glosarium_laci_sesi_selisih [INFERRED 0.75]
- **Idempotent sync flow (outbox, sync_push, sync_pull, toko_counters)** — doc_tech_stack_dan_arsitektur_offline_first, doc_spesifikasi_api_sync_push, doc_spesifikasi_api_sync_pull, doc_model_data_toko_counters, doc_model_data_local_indexeddb [INFERRED 0.85]
- **Owner-only data protection (owner_entries, report_owner, PIN step-up, RLS)** — doc_model_data_cash_owner, doc_spesifikasi_api_pin_stepup, doc_spesifikasi_api_reports, doc_tech_stack_dan_arsitektur_rls [INFERRED 0.85]

## Communities (41 total, 13 thin omitted)

### Community 0 - "Skema Platform DB"
Cohesion: 0.05
Nodes (86): hpp_method_changes, platform_admins, platform_state, subscriptions, toko_settings, tokos, device_invites, device_invites_toko_code_open_idx (+78 more)

### Community 1 - "Auth & Sesi Web"
Cohesion: 0.05
Nodes (114): attemptLogin(), checkIdleTimeout(), clearFails(), gantiOrang(), getActiveMember(), getLockStatus(), IDLE_LOGOUT_MS, listMembers() (+106 more)

### Community 2 - "Kalkulasi Uang"
Cohesion: 0.10
Nodes (26): allocateProportional(), averageCostC100(), formatStock(), marginFromPrice(), priceFromMargin(), roundTo(), roundUpTo(), saleLineTotal() (+18 more)

### Community 3 - "Produk & Harga DB"
Cohesion: 0.14
Nodes (27): categories, cost_history, price_change_batches, price_change_items, price_history, price_lists, price_tiers, product_barcodes (+19 more)

### Community 4 - "Dependensi Web"
Cohesion: 0.09
Nodes (24): author, dependencies, dexie@^4.0.8, htm@^3.1.1, preact@^10.23.1, @supabase/supabase-js@^2.120.0, description, devDependencies (+16 more)

### Community 6 - "CI Workflow"
Cohesion: 0.13
Nodes (14): jobs, test, name, on, pull_request, push, branches, name (+6 more)

### Community 7 - "PIN & Seed Demo"
Cohesion: 0.27
Nodes (11): DEMO, seedDemoMembersIfEmpty(), bytesToHex(), hashPinLocal(), hexToBytes(), isWeakPin(), pbkdf2Hex(), PIN_PBKDF2_ITERATIONS (+3 more)

### Community 8 - "Arsitektur Offline-Sync"
Cohesion: 0.20
Nodes (12): index.html (PWA entry shell), Service worker registration on load, NFR Offline and Sync (NFR-OFF, 7-day lock), TS-SYN offline and sync scenarios (highest priority), RPC sync_push (idempotent, accepted/duplicate/rejected/merged), Offline-first strategy (outbox, idempotent sync, per-column master merge), Offline capability matrix (section 12), Server restore and replay (restore_epoch) (+4 more)

### Community 9 - "PRD & Lingkup"
Cohesion: 0.20
Nodes (12): PRD (doc), Release scope modules M01-M19, Personas and roles (pemilik, kerabat, pegawai, pembantu, admin), Product risks and mitigations, README (doc index and priority order), Open issues O-01..O-09, Document priority order for conflicts, Product decisions KP-01..KP-27 (+4 more)

### Community 10 - "Ping Workflow"
Cohesion: 0.17
Nodes (11): jobs, ping, name, on, schedule, workflow_dispatch, runs-on, steps (+3 more)

### Community 11 - "Sync Core DB"
Cohesion: 0.20
Nodes (3): toko_counters, next_seq(), public.next_device_code()

### Community 12 - "Laci & Pembayaran"
Cohesion: 0.25
Nodes (9): Aturan kembalian receh dan potongan kecil, Aturan laci, sesi, serah terima, selisih, tutup buta, M07 Laci dan Sesi (FR-LAC), M06 Pembayaran dan Kembalian (FR-BYR), Layar Bayar dan Kembalian receh, Layar pendukung (retur, kulakan, harga massal, jasa tunai, cek harga, tutorial), Layar Perlu perhatian (catatan tertunda), Layar Tutup laci (tutup buta) dan serah terima (+1 more)

### Community 13 - "Non-Fungsional"
Cohesion: 0.22
Nodes (9): Dokumen Non-Fungsional (doc), NFR Accessibility for elderly (NFR-AKS), NFR Performance and Capacity (NFR-PRF, NFR-CAP), NFR Reliability and Backup (RPO 24h, RTO 4h), NFR Security and Privacy (NFR-SEC, NFR-PRV, UU PDP), Product vision and principles (elderly-friendly, offline-first), TS-SEC/ROL/PIN security and role scenarios, Row Level Security and RPC-only device access (+1 more)

### Community 14 - "PWA Manifest"
Cohesion: 0.25
Nodes (7): background_color, display, icons, name, short_name, start_url, theme_color

### Community 15 - "Kas, Retur, Titipan"
Cohesion: 0.25
Nodes (8): Aturan buku kas, pos pemilik, uang aman diambil, Aturan retur penjualan dan pembatalan (void), Aturan titipan, PPOB, jasa, tarik/transfer tunai, Fase 7 Titipan, PPOB, Buku Kas, Pos Pemilik, Retur (MS-7.1..7.8), M12 Buku Kas dan Pos Pemilik (FR-KSK/PMK), M13 Retur dan Pembatalan (FR-RTR/VOD), M11 Titipan, PPOB, Jasa (FR-TTP/PPB/JSA), Layar Hari ini dan Pos pemilik

### Community 16 - "Peran & Keamanan"
Cohesion: 0.32
Nodes (8): Keamanan data, backup, anonimisasi pelanggan, pemulihan server, Mode sederhana/lengkap dan tutorial data latihan, Peran dan izin (Pemilik, Kerabat, Pegawai, Pembantu, Admin), Persetujuan PIN dan langkah PIN server, M03 Anggota, Peran, Izin, Mode (FR-USR), M08 Kasbon dan Buku Pelanggan (FR-PLG/KAS), M19 Pengaturan, Tutorial, Data (FR-SET/TUT/DAT), Beranda Mode Sederhana (5 tombol)

### Community 17 - "Struk & Fase 3-5"
Cohesion: 0.29
Nodes (8): Aturan struk, printer, dan WhatsApp wa.me, Jalur kritis menuju Pilot P1, Fase 3 Offline dan Sinkron (MS-3.1..3.6), Fase 4 Laci dan Sesi (MS-4.1..4.4), Fase 5 Pembayaran, Buku Pelanggan, Struk (MS-5.1..5.12), MS-5.12 Pilot internal P1, Regresi sinkron TS-SYN (mulai Fase 4), M16 Struk, Cetak, WhatsApp (FR-STR/WA)

### Community 18 - "Spesifikasi API"
Cohesion: 0.29
Nodes (8): Data Conventions (uuid v7, bigint money, c100 cost, append-only [K], master [M]), toko_counters (gapless change_seq cursor), Spesifikasi API (doc), Edge Functions (admin-*, device-invite-*, subscription-webhook, notify-dispatch), Online RPCs (price_bulk, purchase_review, member_upsert, export_all, customer_anonymize), Server PIN step-up (lock icon RPCs), Report RPCs (report_today, report_owner, report_drawers...), RPC sync_pull (cursor, permission-filtered)

### Community 19 - "Prinsip UI Lansia"
Cohesion: 0.29
Nodes (7): Glosarium istilah produk, Prinsip produk Kuasir (tanpa pelatihan, offline-first, kasbon, laba nyata), Pola kartu produk dan chip kategori, Aturan active/pressed state tombol, 10 prinsip desain untuk lansia, Tipografi Archivo dan ukuran sentuh, Token desain Biru pastel + abu-abu

### Community 20 - "Produk, Kasir, Kasbon"
Cohesion: 0.29
Nodes (7): Aturan satuan, konversi, timbang, harga bertingkat, Aturan kasbon FIFO, saldo, deposit wadah, Aturan transaksi dan pembayaran (invarian tunai BR-TRX-19), Fase 2 Produk dan Kasir (MS-2.1..2.6), M05 Kasir (FR-KSR), M04 Produk, Satuan, Harga (FR-PRD), Layar Kasir (HP dan tablet)

### Community 21 - "Laporan & Rilis"
Cohesion: 0.38
Nodes (7): Aturan laporan, target, notifikasi, barang dicari, cek harga, Fase 10 Admin, Paket, Pengerasan, Rilis (MS-10.1..10.5), Fase 8 Laporan, Target, Barang Dicari, Cek Harga, Notifikasi (MS-8.1..8.6), Fase 9 Produk Lanjutan, Pengaturan, Tutorial, Data (MS-9.1..9.7), M15 Barang Dicari dan Cek Harga (FR-DCR/CEK), M14 Laporan dan Target (FR-LAP/TGT), M17 Notifikasi (FR-NTF)

### Community 22 - "Model Data & Uji"
Cohesion: 0.33
Nodes (7): Model Data (doc), Derived Formulas (uang seharusnya, omzet, laba, uang aman diambil, HPP), Accounting Invariants 14.1 (INVARIANT_VIOLATION), Local IndexedDB stores (meta, master, facts, outbox, kasir_latihan), sync_rejections, master_changes, audit_log, client_errors tables, TS-KSR/KMB/LAC/UANG/PMK/KAS cashier, drawer and money scenarios, API error codes (STEPUP_REQUIRED, INVARIANT_VIOLATION, TOKO_LOCKED...)

### Community 23 - "Tabel Transaksi"
Cohesion: 0.29
Nodes (7): cash_entries and owner_entries (owner-only, never synced to devices), customer_ledger (kasbon, saldo, deposit), drawers, drawer_sessions, drawer_segments (merged session), products, product_units, price_tiers, price_lists tables, purchases, supplier_ledger, purchase_orders tables, sales, sale_items, sale_payments, sale_adjustments tables, stock_movements and stock_batches (FEFO)

### Community 24 - "Tujuan & Pengujian"
Cohesion: 0.29
Nodes (7): Goals G-1..G-7 and success metrics, Rencana Pengujian (doc), Device matrix (low-end Android, printers, scanners, iPhone), Release pass criteria, Test Levels (Vitest, fast-check, pgTAP, Playwright, axe), TS-STK/HPP/PMB/SUP stock, cost and supplier scenarios, UAT with elderly users (>=80% pass, 3-item sale <=45s)

### Community 25 - "Offline & Paket Toko"
Cohesion: 0.40
Nodes (6): Catatan tertunda dan tanda Perlu ditinjau, Aturan offline dan sinkronisasi (kejadian tambah-saja, idempoten), Toko, paket, masa tenggang 7 hari, pajak opsional, M01 Admin dan Paket Toko (FR-ADM), M18 Offline dan Sinkron (FR-SYN), Status dan pesan (online, offline, tenggang, terkunci)

### Community 26 - "Stok & Kulakan"
Cohesion: 0.40
Nodes (6): Aturan harga modal (beli terakhir / rata-rata, tanpa hitung ulang), Aturan stok: mutasi, opname, FEFO, selisih mencurigakan, Aturan barang masuk, supplier, utang, retur supplier, Fase 6 Kulakan, Supplier, Stok (MS-6.1..6.9), M09 Kulakan dan Supplier (FR-SUP/BMS/KLK), M10 Stok (FR-STK/ISI)

### Community 27 - "Perangkat & Login"
Cohesion: 0.40
Nodes (5): Aturan perangkat dan login PIN, Fase 0 Fondasi (MS-0.1..0.4), Fase 1 Toko, Perangkat, Anggota, Izin (MS-1.1..1.7), M02 Perangkat dan Login (FR-LOG), Layar login foto + PIN

### Community 28 - "Roadmap Fase"
Cohesion: 0.70
Nodes (5): Roadmap Implementasi (doc), Phases 0-3 (foundation, devices/roles, product/cashier, offline sync), Phases 4-5 (drawer, payments, customer ledger, receipts), Phases 6-10 (stock, cash/owner, reports, advanced, admin/release), P1 closed internal pilot milestone

## Knowledge Gaps
- **36 isolated node(s):** `Fase 0 Fondasi (MS-0.1..0.4)`, `Jalur kritis menuju Pilot P1`, `Daftar periksa review milestone`, `Format FR dan AC (Diberikan/Ketika/Maka)`, `Aturan active/pressed state tombol` (+31 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 128 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **13 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `members` connect `Skema Platform DB` to `Produk & Harga DB`, `RLS Auth Helper`?**
  _High betweenness centrality (0.039) - this node is a cross-community bridge._
- **What connects `Fase 0 Fondasi (MS-0.1..0.4)`, `Jalur kritis menuju Pilot P1`, `Daftar periksa review milestone` to the rest of the system?**
  _36 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Skema Platform DB` be split into smaller, more focused modules?**
  _Cohesion score 0.050777530942557915 - nodes in this community are weakly interconnected._
- **Why does `tokos` connect `Skema Platform DB` to `Produk & Harga DB`, `Sync Core DB`?**
  _High betweenness centrality (0.023) - this node is a cross-community bridge._
- **Should `Auth & Sesi Web` be split into smaller, more focused modules?**
  _Cohesion score 0.05020870602265951 - nodes in this community are weakly interconnected._
- **Why does `htm` connect `Dependensi Web` to `Auth & Sesi Web`?**
  _High betweenness centrality (0.009) - this node is a cross-community bridge._
- **Should `Kalkulasi Uang` be split into smaller, more focused modules?**
  _Cohesion score 0.09986504723346828 - nodes in this community are weakly interconnected._