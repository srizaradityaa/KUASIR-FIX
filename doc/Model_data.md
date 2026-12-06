# Model Data
**Kasir Warung** · Status: Final · Desember 2026

Database server: Postgres (Supabase). Database lokal: IndexedDB (Dexie) dengan subset tabel yang sama. Rujukan aturan: Aturan_bisnis_dan_glosarium.md.

## 1. Konvensi
- **ID**: `uuid` v7 (urut waktu, setara ULID). Kejadian dibuat ID-nya oleh perangkat.
- **Toko**: semua tabel toko memiliki `toko_id uuid not null`, dilindungi RLS.
- **Uang**: `bigint` rupiah utuh. **Harga modal** per satuan dasar: `bigint` dalam **1/100 rupiah** (kolom berakhiran `_c100`), contoh Rp2.083,33 = `208333` (BR-HPP-03).
- **Jumlah barang**: `bigint` dalam **satuan terkecil** produk (pcs, batang, gram, mililiter) (BR-SAT-02). Tidak ada float untuk uang dan stok.
- **Waktu**: `timestamptz` UTC. Kejadian memiliki `device_time` (jam perangkat mentah), `occurred_at` (waktu terkoreksi, BR-OFF-09), `received_at` (server), `server_seq` (urutan akuntansi), `clock_suspect bool`.
- **Hari buku**: `business_date date` dihitung server dari `occurred_at`, zona waktu, dan `day_start_hour` toko.
- **Kejadian (tambah-saja)**: tidak ada UPDATE/DELETE dari klien; koreksi lewat kejadian pembalik. Ditandai **[K]**.
- **Data master**: dapat diubah offline; setiap kolom punya versi (`field_versions jsonb`: kolom → `server_seq` perubahan terakhir); perubahan terakhir yang diterima server menang (BR-OFF-07). Riwayat di `master_changes`. Ditandai **[M]**.
- **Sinkron**: `change_seq bigint` per toko diambil dari baris penghitung `toko_counters` yang dikunci (`FOR UPDATE`) dalam transaksi penulisan yang sama, sehingga urutan commit = urutan `change_seq` dan kursor `sync_pull` tidak melompati baris. Semua penulisan lewat RPC/Edge Function yang memakai penghitung ini; klien tidak menulis tabel langsung.
- **Tanda tinjau**: setiap tabel kejadian [K] memiliki `review_flag text null` (`penyetuju_tidak_sah`, `sesi_digabung`, `jam_berubah`, `struk_bentrok`, `diselesaikan_pemilik`); catatan tetap berlaku (BR-OFF-11).
- **Pembersihan data pribadi** adalah satu-satunya pengecualian atas sifat tambah-saja (BR-PLG-05).
- **Data latihan**: tidak pernah ada di server; hanya di database lokal terpisah `kasir_latihan` (BR-TUT-02).

## 2. Diagram Relasi (ringkas)
```mermaid
erDiagram
  tokos ||--o{ members : memiliki
  tokos ||--o{ devices : memiliki
  tokos ||--o{ drawers : memiliki
  drawers ||--o{ drawer_sessions : dibuka
  drawer_sessions ||--o{ drawer_segments : dibagi
  drawer_sessions ||--o{ sales : mencatat
  drawer_sessions ||--o{ cash_entries : mencatat
  products ||--o{ product_units : punya
  product_units ||--o{ product_barcodes : punya
  product_units ||--o{ price_tiers : punya
  price_lists ||--o{ price_tiers : punya
  products ||--o{ stock_batches : batch
  products ||--o{ stock_movements : bergerak
  sales ||--o{ sale_items : berisi
  sales ||--o{ sale_payments : dibayar
  sales ||--o{ sale_adjustments : penyesuaian
  sales ||--o{ sale_returns : diretur
  customers ||--o{ customer_ledger : buku
  suppliers ||--o{ purchases : memasok
  purchases ||--o{ purchase_items : berisi
  suppliers ||--o{ supplier_ledger : buku
  consignors ||--o{ consignment_receipts : menitip
  consignors ||--o{ consignment_settlements : disetor
  ppob_providers ||--o{ ppob_ledger : saldo
  tokos ||--o{ owner_entries : pos_pemilik
  tokos ||--o{ unmet_requests : dicari
  stock_counts ||--o{ stock_count_items : berisi
```

## 3. Platform dan Toko
### 3.1 `platform_admins`
| user_id uuid PK (auth.users) | nama | created_at |

### 3.2 `tokos`
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid PK | |
| nama, alamat, telepon | text | |
| logo_key | text null | R2 |
| timezone | text | Asia/Jakarta, Asia/Makassar, Asia/Jayapura |
| day_start_hour | smallint | 4 (BR-TOK-07) |
| open_hours | jsonb | jam buka per hari |
| plan | text | `gratis` \| `langganan` \| `manual` |
| active_until | timestamptz null | |
| status | text | `aktif` \| `tenggang` \| `terkunci` |
| locked_at | timestamptz null | |
| support_access | bool | BR-ROL-01 |
| deletion_requested_at | timestamptz null | BR-DAT-03 |
| created_at, updated_at, change_seq | | |

### 3.3 `toko_settings` [M] (1:1)
| Kolom | Bawaan | Rujukan |
|---|---|---|
| tax_enabled, tax_rate_bp | false, 1100 | BR-TOK-08 (basis poin) |
| qris_enabled, qris_image_key | false, null | BR-TRX-04 |
| bank_accounts | `[]` jsonb (bank/e-wallet, nomor, nama) | |
| hpp_method | `last` | BR-HPP-01 |
| selisih_threshold | 5000 | BR-SEL-05 |
| change_rounding_enabled, change_rounding_step | true, 1000 | BR-KMB-01 |
| change_rounding_account | `pendapatan_lain` \| `biaya_promosi` | BR-KMB-04 |
| small_discount_max | 1000 | BR-KMB-05 |
| receh_low_threshold | 2000 (rupiah; peringatan bila perkiraan uang receh Rp500–Rp2.000 ≤ nilai ini) | BR-LAC-13 |
| count_denominations | false | BR-LAC-13 |
| default_kasbon_limit | 200000 | BR-KAS-01 |
| allow_negative_stock | true | BR-STK-02 |
| return_days | 7 | BR-RTR-03 |
| price_rounding | 100 | BR-HRG-07 |
| target_margin_bp | 1500 | BR-HRG-10 |
| expiry_reminder_days | 7 | BR-STK-06 |
| suspicious_value_threshold | 20000 | BR-STK-08 |
| rolling_count_per_day | 5 | BR-STK-04 |
| dead_stock_days | 30 | BR-LAP-02 |
| big_sale_threshold | 500000 | BR-NTF-01 |
| supplier_reminder_days | 3 | BR-BMS-07 |
| daily_summary_hour | 21 | FR-NTF-01 |
| grid_size | 6 | |
| theme, font_scale | `terang`, `besar` | bawaan toko; dapat ditimpa per anggota (`members.theme`, `members.font_scale`) |
| receipt_template | jsonb (lebar 58/80, penutup, tampil kasir/pelanggan) | BR-STR-03 |
| store_barcode_prefix, store_barcode_seq | 4 digit diawali 2 (contoh `2041`), 0 | BR-PRD-02; barcode toko = EAN-13 `{awalan 4}{urutan 8}{digit cek}` |
| idle_logout_minutes | 10 | BR-LOG-08 |
| notification_prefs | jsonb per jenis | BR-NTF-02 |
| field_versions, updated_at, change_seq | | |

### 3.4 `hpp_method_changes`, `subscriptions`
| hpp_method_changes: id | toko_id | method `last`\|`average` | effective_from | changed_by |
| subscriptions: id | toko_id | source `manual`\|`gateway` | period_start | period_end | amount | gateway_ref unik null | recorded_by | created_at |

### 3.5 `toko_counters`, `platform_state`
| Tabel | Kolom | Catatan |
|---|---|---|
| `toko_counters` | toko_id PK, change_seq bigint, server_seq bigint | dikunci `FOR UPDATE` saat menulis (§1) |
| `platform_state` (satu baris) | restore_epoch int, restored_to timestamptz null | dinaikkan operator saat database dipulihkan (BR-DAT-04) |

## 4. Anggota, Izin, Perangkat
### 4.1 `members` [M]
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid PK | |
| toko_id | uuid | |
| nama | text | |
| role | text | `pemilik` \| `kerabat` \| `pegawai` \| `pembantu` |
| permissions | jsonb | izin efektif (preset + ubahan), contoh `{"discount":true,"see_cost_profit":false}` |
| drawer_mode | text | `bersama` \| `pribadi` |
| default_drawer_id | uuid null | laci bersama yang dipakai |
| view_mode | text | `sederhana` \| `lengkap` (BR-ROL-05) |
| theme, font_scale | text null | null = ikut bawaan `toko_settings`; `font_scale`: `normal` \| `besar` \| `sangat_besar` |
| photo_key | text null | wajib `guardian_consent_at` bila `is_minor` (BR-ROL-09) |
| is_minor | bool | BR-ROL-09 |
| guardian_consent_at | timestamptz null | persetujuan orang tua/wali dicatat pemilik |
| pin_hash, pin_salt | text | PBKDF2-SHA256, 210.000 iterasi |
| auth_user_id | uuid null | pemilik wajib |
| active | bool | |
| field_versions, created_at, updated_at, change_seq | | |

Daftar kunci izin: `sell`, `kasbon_over_limit`, `price_override`, `discount`, `small_discount`, `void_return`, `manage_products`, `register_barcode`, `purchase`, `approve_purchase_count`, `adjust_stock`, `stock_count`, `cash_out_daily`, `cash_out_operational`, `cash_in_transfer`, `owner_entries`(P), `writeoff_kasbon`(P), `see_cost_profit`, `see_reports_export`, `see_selisih`, `see_own_recap`, `manage_consignment_ppob`, `cash_service`, `manage_members_settings`(P), `see_activity_log`(P). Server menolak izin (P) pada selain pemilik dan `cash_service` pada anggota `is_minor`.

Hash PIN dikirim ke perangkat toko untuk verifikasi offline; pemeriksaan kesamaan PIN antaranggota dan langkah PIN server (BR-ROL-08) dikerjakan server terhadap `pin_hash` ini.

### 4.2 `devices`
| id | toko_id | nama | code (A1…, unik seumur toko, BR-LOG-14) | auth_user_id unik | approved_by | last_seen_at | clock_offset_ms | pending_outbox | receipt_seq_high | app_version | locked_mode `none`\|`cek_harga` | revoked_at | created_at | change_seq |

### 4.2a `device_members`
| device_id | member_id | last_login_at | — dibuat saat anggota pertama kali masuk dengan PIN di perangkat itu; `sync_pull` mengirim data sesuai gabungan izin anggota dengan `last_login_at` ≤ 30 hari (BR-ROL-07) |

### 4.3 `device_invites`
| id | toko_id | code 6 digit | token | expires_at | requested_device_name null | status `open`\|`requested`\|`approved`\|`expired` | created_by |
Percobaan kode salah dicatat per perangkat dan per toko (`invite_attempts`: toko_id, device_fingerprint, at) untuk pembatasan BR-LOG-12.

### 4.4 `push_subscriptions`
| id | toko_id | device_id | member_id (anggota penerima) | subscription jsonb | created_at | revoked_at null |
Satu baris per pasangan perangkat dan anggota; dipakai `notify-dispatch` agar notifikasi hanya sampai ke anggota penerima (Tech stack §5b).

## 5. Laci
### 5.1 `drawers` [M]
| id | toko_id | type `bersama`\|`pribadi` | member_id null (wajib untuk pribadi) | nama | active |
Batasan: minimal satu laci bersama aktif; satu laci pribadi per anggota.

### 5.2 `drawer_sessions` [K]
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid PK (perangkat) | |
| toko_id, drawer_id | uuid | |
| opened_by, opened_device_id | uuid | |
| occurred_at | timestamptz | |
| opening_cash | bigint | |
| opening_denoms | jsonb null | `{"500":20,"1000":15,…}` |
| merged_into | uuid null | diisi server bila sesi offline kedua digabung (BR-LAC-11) |
| closed_by, closed_at | null | |
| counted_cash, closing_denoms | null | |
| expected_cash, selisih | bigint null | dihitung server; disaring untuk anggota tanpa `see_selisih` |
| status | `open` \| `closed` \| `merged` | `merged` = sesi offline kedua yang digabung server |
| received_at, server_seq, change_seq | | |
Indeks unik parsial: satu `open` per `drawer_id`.
**Sesi efektif**: untuk sesi `merged`, sesi efektifnya adalah `merged_into`. Semua kueri dan rumus (§14) memakai sesi efektif; baris `sales` dan `cash_entries` tidak diubah (tambah-saja). `opening_cash` laci = milik sesi pertama yang diterima server; `opening_cash` sesi `merged` tidak dijumlahkan, perbedaannya ditandai untuk pemilik (BR-LAC-11).

### 5.3 `drawer_segments` [K] (serah terima)
| id | session_id | started_at | ended_at null | counted_cash null | expected_cash null | selisih null | handed_by | received_by | skipped_count bool |

## 6. Produk
### 6.1 `categories` [M]
| id | toko_id | parent_id null | nama | sort_order | color |

### 6.2 `products` [M]
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid PK | |
| toko_id, category_id | uuid | |
| kind | text | `stok` \| `titipan` \| `isi_ulang` \| `wadah` \| `jasa` \| `layanan` (BR-PRD-08) |
| nama, kode_singkat, merek, deskripsi | text | kode_singkat unik per toko |
| tags | text[] | promo, titipan, musiman |
| base_unit | text | pcs, batang, gram, ml |
| is_weighed, weigh_step | bool, bigint | langkah dalam satuan dasar (250 g) |
| min_stock, target_stock | bigint null | |
| shelf_location | text null | |
| is_favorite, is_receh_item, track_expiry | bool | |
| photo_key | text null | |
| current_cost_c100 | bigint | turunan |
| stock_qty | bigint | turunan dari mutasi |
| needs_check | bool | stok minus |
| suspicion_level | text null | `rendah`\|`sedang`\|`tinggi` (BR-STK-08) |
| last_supplier_id, last_purchase_unit_id | uuid null | |
| container_product_id, container_price, deposit_price | null | isi ulang |
| consignor_id, consign_price | null | titipan (harga setor) |
| ppob_provider_id, open_amount, admin_fee | null | layanan |
| archived_at | timestamptz null | BR-PRD-04 |
| field_versions, created_at, updated_at, change_seq | | |

### 6.3 `product_units` [M]
| id | product_id | nama | factor bigint (jumlah satuan dasar) | price bigint (eceran) | cost_price_c100 null | is_default | is_purchase_unit |

### 6.4 `price_lists` [M]
| id | toko_id | nama (`Umum`, `Langganan`, `Reseller`) | is_default |

### 6.5 `price_tiers` [M]
| id | unit_id | price_list_id | min_qty bigint (satuan unit) | price bigint |
Eceran = price list `Umum`. Contoh: Indomie pcs Umum (1, 3500), (10, 3300); Reseller (1, 3200).

### 6.6 `customer_prices`, `promo_prices` [M]
| customer_prices: id | customer_id | unit_id | price |
| promo_prices: id | unit_id | price | starts_at | ends_at | nama |

### 6.7 `product_barcodes` [M]
| barcode | toko_id | unit_id | is_store_generated | — unik (toko_id, barcode) |

### 6.8 `price_history` [K], `cost_history` [K]
| price_history: id | unit_id | tier_id null | old_price | new_price | source `manual`\|`massal`\|`impor` | batch_id null | member_id | occurred_at |
| cost_history: id | product_id | cost_c100 | effective_from | source_purchase_id null |

### 6.9 `price_change_batches`, `price_change_items`
| batches: id | toko_id | member_id | mode | value | rounding | created_at | undone_at null |
| items: id | batch_id | unit_id | tier_id null | old_price | new_price |

### 6.10 `master_changes` [K]
| id | toko_id | table_name | row_id | field | old_value jsonb | new_value jsonb | member_id | device_id | occurred_at | server_seq | applied bool |
`applied = false` hanya bila perubahan ditolak validasi server (mis. kolom tidak boleh diubah, izin tidak ada); perubahan yang kalah oleh yang lebih baru tetap `applied = true` karena aturannya terakhir diterima menang (Spesifikasi_API), dan nilainya tertimpa.

## 7. Penjualan
### 7.1 `sales` [K]
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid PK (perangkat) | |
| toko_id, session_id, segment_id, device_id | uuid | |
| member_id | uuid | yang melayani |
| receipt_no | text | `{device.code}-{urutan}`; indeks unik (toko_id, receipt_no); bentrok dengan ID berbeda diberi akhiran `-R` dan `review_flag = struk_bentrok` (BR-OFF-15) |
| customer_id | uuid null | |
| buyer_name, note | text null | BR-TRX-11 |
| kind | text | `jual` \| `pesanan` (DP) |
| order_id | uuid null | pada kejadian `jual` yang menyelesaikan pesanan: ID penjualan `kind = pesanan` |
| order_status | text null | **turunan server** untuk `kind = pesanan`: `terbuka` (belum ada penjualan dengan `order_id` itu dan belum di-`void`), `selesai`, `batal`; klien tidak mengubahnya |
| subtotal, discount_total, adjustments_total, tax_amount, total | bigint | `subtotal` = Σ `line_total`, dengan `line_total` sudah dikurangi diskon baris saja; `discount_total` = diskon tingkat transaksi, dan pembagiannya ke baris (BR-TRX-10) hanya untuk retur dan laba per baris, tidak mengubah `line_total`; `adjustments_total` = Σ pembulatan_kembalian − Σ potongan_kecil; `total = subtotal − discount_total + adjustments_total`; `tax_amount` informasi (§14), tidak menambah `total` |
| cash_received, change_given | bigint | |
| price_list_id | uuid | |
| status | `completed` \| `voided` | turunan |
| has_return | bool | turunan |
| device_time, occurred_at, received_at, server_seq, business_date, clock_suspect, change_seq | | |

### 7.2 `sale_items` [K]
| id | sale_id | product_id null (null = item bebas) | unit_id null | free_name null | qty bigint (satuan unit; gram untuk timbang) | qty_base bigint | unit_price | price_source `eceran`\|`grosir`\|`tipe`\|`promo`\|`khusus`\|`manual` | discount bigint | line_total | cost_c100 (diisi server) | is_receh_swap | refill_mode null `tukar`\|`baru`\|`deposit` | consignor_id null | ppob_ref null | ppob_amount null | ppob_admin_fee null | entered_by_amount bool | approver_id null |
`ppob_ref` = nomor pelanggan/token; `ppob_amount` dan `ppob_admin_fee` hanya untuk layanan nominal bebas (`unit_price = ppob_amount + ppob_admin_fee`). `entered_by_amount = true` bila kasir mengetik nominal pada barang timbang (§14). Baris deposit isi ulang (`refill_mode = deposit`) adalah uang titipan: tidak masuk omzet maupun laba dan membuat `customer_ledger` `deposit/terima` dengan `sale_id` terisi.

### 7.3 `sale_payments` [K]
| id | sale_id | method `tunai`\|`qris`\|`transfer`\|`kasbon`\|`saldo`\|`dp` (uang muka pesanan yang dipakai; bukan arus kas baru) | amount | account_id null | confirmed_by null | reference null | stage `dp`\|`pelunasan`\|`biasa` |

### 7.4 `sale_adjustments` [K]
| id | sale_id | type `pembulatan_kembalian`\|`potongan_kecil`\|`ke_saldo` | amount | account `pendapatan_lain`\|`biaya_promosi`\|null | reason |
Satu jenis penyesuaian pembayaran dengan alasan (BR-KMB-06). Hubungan dengan pembayaran: `Σ sale_payments.amount = total + Σ ke_saldo` (untuk `kind = pesanan`: `Σ amount ≤ total`). `pembulatan_kembalian` menaikkan `total` dan dicatat sebagai pendapatan lain atau biaya promosi sesuai `account`; `potongan_kecil` menurunkan `total` dan dikurangkan dari laba bersih; `ke_saldo` menjadi `customer_ledger` `saldo/masuk` dan tidak mengubah `total`.

### 7.5 `held_carts` (lokal saja)
| id | device_id | nama | data jsonb | created_at | — tidak disinkron; pesanan DP menjadi `sales.kind = pesanan` |

### 7.6 `sale_returns`, `sale_return_items`, `voids` [K]
| sale_returns: id | sale_id | session_id | member_id | approver_id null | reason | total_refund | refund_kasbon | refund_cash | refund_saldo | refund_outside | over_time_limit | occurred_at | server_seq |
| sale_return_items: id | return_id | sale_item_id | qty | qty_base | refund_amount | condition `rak`\|`rusak` |
| voids: id | sale_id unik | session_id | member_id | approver_id null | reason | refund_cash | refund_saldo | occurred_at | server_seq | — untuk pesanan batal, `refund_cash` + `refund_saldo` = DP yang dikembalikan |

### 7.7 `qris_reconciliations`
| id | toko_id | business_date | merchant_total | app_total | difference | member_id | created_at |

## 8. Pelanggan dan Buku Pelanggan
### 8.1 `customers` [M]
| id | toko_id | nama | phone_e164 null | alamat | catatan | price_list_id | receh_pref `mau`\|`tidak_mau`\|null | kasbon_limit null | special_date null | special_label null | kasbon_balance, saldo_balance, deposit_balance (turunan) | anonymized_at null | field_versions | change_seq |
Anonimisasi (BR-PLG-05): `nama` menjadi "Pelanggan dihapus"; `phone_e164`, `alamat`, `catatan`, `special_date`, `special_label`, dan `receh_pref` dikosongkan; `customer_ledger` dan penjualan tetap. Server juga membersihkan salinan data pribadi pelanggan itu di `master_changes`, `audit_log`, `unmet_request_events.customer_name`, `sales.buyer_name`, dan `sales.note` yang terhubung (pengecualian sifat tambah-saja; tanpa nilai lama).

### 8.2 `customer_ledger` [K]
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid PK (perangkat) | |
| toko_id, customer_id | uuid | |
| account | text | `kasbon` \| `saldo` \| `deposit` (BR-KAS-15) |
| type | text | kasbon: `utang`, `bayar`, `pemutihan`, `pembalik`; saldo: `masuk`, `pakai`, `cair`; deposit: `terima`, `kembali` |
| amount | bigint | positif |
| sale_id, session_id | uuid null | |
| applies_to | uuid null | utang yang dilunasi (FIFO atau pilihan) |
| due_date | date null | untuk `utang` |
| method | text null | |
| container_product_id | uuid null | untuk deposit |
| member_id, approver_id | uuid | |
| over_limit | bool | |
| occurred_at, received_at, server_seq, change_seq | | |
Alokasi FIFO (BR-KAS-06) dihitung server saat menerima `bayar` tanpa `applies_to`, dan dicatat di `kasbon_allocations` [K] (`id, toko_id, payment_id, debt_id, amount`).
`sale_id` pada `bayar`/`terima` berarti pembayaran dilakukan pada layar bayar transaksi itu; uang tunainya sudah ada di `sales.cash_received` (§14).

## 9. Supplier, Pembelian, Kulakan
### 9.1 `suppliers` [M]
| id | toko_id | nama | phone_e164 | sales_name | visit_days smallint[] (0–6) | debt_balance (turunan) |

### 9.2 `purchase_orders`, `purchase_order_items` [M]
| orders: id | supplier_id | status `draf`\|`dipesan`\|`sebagian`\|`selesai`\|`batal` | sent_via_wa_at null | created_by |
| items: id | order_id | product_id | unit_id | qty_ordered | qty_received (turunan) |

### 9.3 `purchases` [K] (penerimaan barang)
| id | toko_id | supplier_id null | order_id null | member_id | price_status `final`\|`pending`\|`rejected`\|`corrected` | reviewed_by null | payment `lunas`\|`tempo` | due_date null | discount | shipping | total | photo_key null | consignor_id null (titipan) | occurred_at | server_seq |

### 9.4 `purchase_items` [K]
| id | purchase_id | product_id | unit_id | qty | qty_base | unit_cost | allocated_cost_c100 (setelah diskon/ongkir, per satuan dasar) | expiry_date null | batch_id null | empty_containers_returned | corrected_qty null | corrected_unit_cost null |

### 9.5 `supplier_ledger` [K]
| id | supplier_id | type `utang`\|`bayar`\|`klaim`\|`pembalik` | amount | purchase_id null | from_drawer | from_outside | from_owner (→ pos pemilik pinjaman) | session_id null | member_id | occurred_at |

### 9.6 `supplier_returns`, `supplier_return_items` [K]
| returns: id | supplier_id | claim `potong_utang`\|`uang_kembali`\|`tukar_barang` | status `terbuka`\|`selesai` | member_id |
| items: id | return_id | product_id | batch_id null | qty_base | value |

### 9.7 `restock_lists`, `restock_items`
| lists: id | toko_id | status `draf`\|`dipesan`\|`dibelanjakan` | order_id null | purchase_id null | created_by |
| items: id | list_id | product_id | unit_id | qty | supplier_id null | is_manual | checked |

## 10. Stok
### 10.1 `stock_movements` [K] (sumber kebenaran)
| id | toko_id | product_id | batch_id null | qty_base bigint bertanda | type | ref_id | unit_cost_c100 null | reason null | member_id | occurred_at | server_seq |
`type`: `sale`, `void`, `return`, `purchase`, `purchase_correction`, `supplier_return`, `opname`, `adjust_rusak`, `adjust_hilang`, `adjust_kedaluwarsa`, `adjust_konsumsi`, `container_in`, `container_out`, `deposit_out`, `deposit_in`, `consign_in`, `consign_return`.

### 10.2 `stock_batches`
| id | product_id | purchase_item_id | expiry_date | qty_in | qty_remaining (turunan) |
Penjualan barang `track_expiry` dialokasikan server ke batch dengan `expiry_date` terdekat (FEFO); perangkat menampilkan perkiraan.

### 10.3 `stock_counts`, `stock_count_items` [K]
| counts: id | toko_id | scope `kategori`\|`bergilir` | category_id null | started_by | status `open`\|`submitted`\|`approved` | approved_by |
| items: id | count_id | product_id | counted_qty | counted_at | system_qty_at_count | difference | value_difference | member_id |

### 10.4 `stock_discrepancy_flags`
| id | product_id | level | occurrences | total_difference | total_value | trend jsonb | last_count_id | updated_at |
Dihitung ulang server setiap opname disetujui (BR-STK-08). Rincian per penjaga hanya dari `stock_count_items.member_id` dan hanya dikembalikan untuk pemilik.

## 11. Titipan dan PPOB
| `consignors` [M]: id | toko_id | nama | phone_e164 |
| `consignment_receipts` [K]: id | consignor_id | product_id | qty_base | occurred_at | member_id |
| `consignment_settlements` [K]: id | consignor_id | period_from | period_to | counted_remaining jsonb | sold_counted | sold_recorded | amount | paid_from `laci`\|`luar` | session_id null | returned_qty jsonb | member_id |
| `ppob_providers` [M]: id | toko_id | nama | low_balance_threshold | balance (turunan) |
| `ppob_ledger` [K]: id | provider_id | type `isi`\|`jual`\|`koreksi` | amount | sale_item_id null | from_drawer bool | session_id null | member_id |
| `cash_services` [K]: id | toko_id | session_id | segment_id | type `tarik_tunai`\|`transfer_tunai` | principal | admin_fee | account_id | member_id | occurred_at | server_seq | — dicatat dari layar jasa sendiri (bukan keranjang); pokok tidak masuk omzet; `admin_fee` = pendapatan lain; pengaruh ke laci di §14 |

## 12. Buku Kas dan Pos Pemilik
### 12.1 `cash_entries` [K]
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid PK (perangkat) | |
| toko_id, session_id, segment_id | uuid | |
| direction | smallint | −1 keluar, +1 masuk |
| category | text | `kas_keluar_harian`, `bayar_supplier`, `operasional`, `setoran_titipan`, `isi_ppob`, `pindah_keluar`, `pindah_masuk`, `ambil_pemilik`, `tambah_uang`, `setoran_modal`, `masuk_lain`, `cair_saldo`, `kembali_deposit` |
| expense_category_id | uuid null | untuk operasional |
| amount | bigint | positif |
| description | text | |
| transfer_id | uuid null | pasangan pindah |
| ref_id | uuid null | supplier_ledger, settlement, ppob_ledger, owner_entry |
| photo_key | text null | |
| member_id, approver_id | uuid | |
| occurred_at, received_at, server_seq, change_seq | | |

### 12.2 `expense_categories` [M]
| id | toko_id | nama | — bawaan: listrik, sewa, gaji pegawai, plastik, kardus, lainnya |

### 12.3 `owner_entries` [K] (hanya pemilik, RLS)
| id | toko_id | type `gaji`\|`ambil_pribadi`\|`konsumsi`\|`setoran_modal`\|`pinjaman_masuk`\|`pinjaman_kembali` | amount | cash_entry_id null | stock_movement_id null | supplier_ledger_id null | note | occurred_at |
**Tidak dikirim ke perangkat**: `sync_pull` tidak pernah memuat `owner_entries`; klien hanya menulis (kejadian `owner_entry`) dan membaca lewat `report_owner` (online, langkah PIN server; BR-ROL-08).

## 13. Fitur Pendukung
| `unmet_requests` [M]: id | toko_id | nama | product_id null | status `baru`\|`dipertimbangkan`\|`tersedia`\|`ditolak` | merged_into null | est_price null |
| `unmet_request_events` [K]: id | request_id | qty | customer_id null | customer_name null | photo_key null | member_id | occurred_at |
| `targets` [M]: id | toko_id | metric `omzet`\|`laba_kotor`\|`transaksi` | period `hari`\|`bulan` | day_type `biasa`\|`akhir_pekan`\|`musim` | season_from null | season_to null | value | active |
| `target_snapshots`: toko_id | business_date | metric | target | actual |
| `notifications`: id | toko_id | member_id | type | payload jsonb | created_at | read_at |
| `audit_log` [K]: id | toko_id | member_id | device_id | action | entity | entity_id | data jsonb | occurred_at |
| `sync_rejections`: id | toko_id | device_id | record_id | entity | code | message | payload jsonb | created_at | resolved_at null | resolved_by null | resolution null `terima`\|`perbaiki`\|`buang` | resolution_reason null | replacement_id null | — catatan yang ditolak `sync_push`, tampil di "Perlu perhatian" (BR-OFF-11) |
| `client_errors`: id | toko_id | device_id | app_version | message | stack | context jsonb (tanpa data pribadi) | occurred_at | — NFR-MNT-03 |
| `tutorial_progress` (lokal): member_id | step | done_at |

## 14. Rumus Turunan
- **Uang seharusnya sesi** (sesi efektif, §5.2) = `opening_cash`
  + Σ tunai bersih penjualan & DP (`cash_received − change_given`; otomatis mencakup pembulatan kembalian, potongan kecil, barang pengganti, `ke_saldo`, serta kasbon dan deposit yang dibayar pada layar bayar yang sama)
  + Σ kasbon dibayar tunai + Σ deposit diterima tunai **yang `sale_id`-nya kosong** (yang ber-`sale_id` sudah termasuk pada baris di atas; tidak boleh dihitung dua kali)
  + Σ `cash_entries.amount × direction` (termasuk pindah laci, ambil pemilik, cair saldo, kembali deposit)
  + Σ (`principal + admin_fee`) jasa transfer tunai − Σ (`principal − admin_fee`) jasa tarik tunai
  − Σ `refund_cash` retur, pembatalan, dan pesanan batal.
  Pembayaran non-tunai tidak menambah uang seharusnya (BR-LAC-10). Pelunasan pesanan dengan `method = dp` bukan arus kas baru: DP sudah dihitung saat diterima.
- **Uang seharusnya segmen**: awal segmen pertama = `opening_cash`; awal segmen berikutnya = `counted_cash` segmen sebelumnya, atau `expected_cash` segmen sebelumnya bila `skipped_count`; ditambah arus tunai segmen itu dengan rumus yang sama. Segmen `skipped_count` tidak memiliki selisih.
- **Selisih** = `counted_cash` − uang seharusnya (sesi: hitungan penutupan akhir terhadap uang seharusnya seluruh sesi; segmen: hitungan serah terima terhadap uang seharusnya segmen).
- **Omzet** = Σ `line_total` baris penjualan `kind = jual` berstatus `completed`, tanpa baris deposit, dikurangi retur. Pesanan (`kind = pesanan`) masuk omzet pada hari buku penyelesaiannya, bukan saat DP diterima.
- **Pajak** (BR-TOK-08): harga sudah termasuk pajak; `tax_amount = round(total × tax_rate_bp ÷ (10000 + tax_rate_bp))`, hanya informasi untuk struk dan laporan.
- **Harga dari margin** (BR-HRG-10): `harga = modal per satuan jual ÷ (1 − margin_bp ÷ 10000)`, dibulatkan ke atas ke kelipatan `price_rounding`. Margin = (harga − modal) ÷ harga.
- **Harga modal beli terakhir** = `allocated_cost_c100` barang masuk final terakhir yang waktu kejadiannya ≤ waktu kejadian penjualan (BR-HPP-06).
- **Harga modal rata-rata** = (stok × modal lama + qty masuk × biaya masuk) ÷ (stok + qty masuk); stok ≤ 0 → biaya masuk. Urutan hitung menurut `server_seq` (BR-HPP-06).
- **Alokasi diskon/ongkir pembelian**: per baris sebanding `qty × unit_cost`; sisa pembulatan ke baris terbesar.
- **Total baris timbang** = round(gram × harga_per_kg ÷ 1000) sekali per baris. Bila kasir mengetik nominal (`entered_by_amount`): `line_total` = nominal itu dan `qty` = round(nominal × 1000 ÷ harga_per_kg) gram; stok berkurang sebesar `qty`.
- **Laba baris** = `line_total` − `qty_base × cost_c100 ÷ 100` (titipan: `consign_price`; layanan: harga beli, untuk nominal bebas `ppob_amount`; item bebas: 0 bila modal kosong).
- **Laba bersih** = laba kotor − operasional − kerugian (buang, pemutihan) + pendapatan lain (pembulatan bila `pendapatan_lain`, `admin_fee` jasa tarik/transfer tunai) − biaya promosi (pembulatan bila `biaya_promosi`) − potongan kecil.
- **Uang aman diambil** (BR-PMK-05) = max(0, laba bersih bulan berjalan − utang supplier jatuh tempo ≤ akhir bulan − nilai daftar kulakan − (ambil_pribadi + gaji) bulan ini); konsumsi barang sendiri tidak ikut. Pembanding yang ditampilkan di sampingnya (BR-PMK-08): **kas tunai di laci** = Σ saldo laci perkiraan semua laci terbuka; **kasbon belum tertagih** = Σ `kasbon_balance` pelanggan.
- **Modal usaha** kumulatif = Σ setoran_modal + Σ laba bersih − Σ (ambil_pribadi + gaji + konsumsi) + Σ pinjaman_masuk − Σ pinjaman_kembali.
- **Umur piutang**: dari `occurred_at` utang yang belum lunas setelah alokasi FIFO.
- **Nilai persediaan** = Σ `stock_qty × current_cost_c100 ÷ 100` untuk `kind in (stok, isi_ulang, wadah)`.
- **Saran kulakan** = ceil((target_stock ?? 2 × min_stock) − stock_qty) ke kelipatan `factor` satuan beli.
- **Penjualan hilang** = Σ qty peristiwa barang dicari × harga jual (produk katalog) atau `est_price`.

### 14.1 Invarian akuntansi (divalidasi `sync_push`, diuji berbasis properti)
1. **Tunai transaksi**: `cash_received − change_given` = Σ `sale_payments.amount` metode `tunai` + Σ `customer_ledger.amount` bertipe `kasbon/bayar` metode tunai yang ber-`sale_id` penjualan itu. Baris deposit isi ulang tidak ditambahkan lagi karena sudah ada di `total` (BR-TRX-19).
2. **Pembayaran**: `Σ sale_payments.amount = total + Σ ke_saldo` (penjualan); untuk pesanan DP, Σ pembayaran ≤ `total`.
3. **Total**: `total = Σ line_total − discount_total + adjustments_total`.
4. **Stok**: `stock_qty` = Σ `stock_movements.qty_base` (per batch bila dilacak).
5. **Saldo pelanggan** (kasbon, saldo, deposit) = Σ `customer_ledger` per akun.
6. **Pindah laci**: Σ `pindah_keluar` = Σ `pindah_masuk` per `transfer_id`.
7. **Uang seharusnya** sesi dapat direkonstruksi dari kejadian dengan rumus di atas dan sama dengan nilai yang tersimpan.

Pelanggaran nomor 1–3 adalah galat klien: ditolak `INVARIANT_VIOLATION`, tampil di catatan tertunda, dan dicatat di `client_errors`. Nomor 4–7 dihitung ulang server, dan server yang menentukan hasil akhir.

## 15. Database Lokal (IndexedDB)
| Store | Isi |
|---|---|
| meta | toko, perangkat, cursor, last_server_contact, clock_offset_ms, urutan struk, restore_epoch |
| members | anggota + hash PIN + izin |
| settings | toko_settings |
| master | categories, products, product_units, price_lists, price_tiers, customer_prices, promo_prices, product_barcodes, customers, suppliers, consignors, ppob_providers, expense_categories, drawers |
| sessions | sesi & segmen laci yang dipakai perangkat |
| facts | sales (+items, payments, adjustments), returns, voids, customer_ledger, cash_entries, purchases, stock_movements, counts, unmet events — 60 hari |
| held_carts | transaksi tertahan |
| outbox | antrean kirim (kejadian dan perubahan master per kolom) |
| media_pending | foto belum terunggah |
| device_prefs | suara, printer, mode satu tangan (tidak disinkron) |
| Database terpisah `kasir_latihan` | data latihan tutorial |

`owner_entries` dan data pos pemilik tidak pernah disimpan di IndexedDB (kecuali antrean tulis di `outbox` sampai terkirim).
