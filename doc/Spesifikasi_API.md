# Spesifikasi API
**Kasir Warung** · Status: Final · Desember 2026

## 1. Gambaran
| Jenis | Lokasi | Dipakai untuk |
|---|---|---|
| RPC | `POST /rest/v1/rpc/{fungsi}` | Sinkron, persetujuan, laporan, operasi massal |
| REST (PostgREST) | `/rest/v1/{tabel}` | Baca dengan RLS (laporan detail, daftar) |
| Edge Functions | `/functions/v1/{fungsi}` | Operasi service role: admin, undangan perangkat, notifikasi, webhook |
| Cloudflare Worker | `https://media.{domain}/sign` | URL unggah/unduh R2 |

**Autentikasi:** `Authorization: Bearer {JWT Supabase}` + `apikey`. JWT perangkat: `app_metadata.role = "device"`, `toko_id`, `device_id`. Anggota yang sedang aktif dikirim di setiap kejadian (`member_id`) dan divalidasi server terhadap izinnya. Setiap RPC laporan dan RPC online berizin juga menerima `member_id` aktif. Server memeriksa izin anggota itu, bukan keasliannya (batas kepercayaan: Tech stack §3.5).

**Batas akses baca.** Peran JWT perangkat **tidak memiliki SELECT langsung** pada tabel mana pun; semua baca perangkat lewat RPC (`sync_pull`, `report_*`, operasi §6) yang menyaring kolom sesuai izin `member_id`. Akses `/rest/v1/{tabel}` hanya untuk JWT password (pemilik/kerabat) dengan RLS keanggotaan. `owner_entries` tidak termasuk dalam `sync_pull` dan hanya terbaca lewat `report_owner`.

**Langkah PIN server.** RPC bertanda 🔒 menerima `pin` anggota yang diperiksa server terhadap `members.pin_hash` (hanya online); salah → `STEPUP_REQUIRED` 403; 5 kali salah → terkunci 5 menit di server (BR-ROL-08).

**Format:** JSON UTF-8. Uang = bilangan bulat rupiah. Harga modal = bilangan bulat 1/100 rupiah (`*_c100`). Jumlah barang = bilangan bulat satuan terkecil. Waktu ISO 8601 UTC.

## 2. Format Galat
```json
{ "error": { "code": "PERMISSION_REQUIRED", "message": "Perlu persetujuan anggota berizin", "details": { "permission": "discount" } } }
```
| Kode | HTTP | Arti |
|---|---|---|
| UNAUTHENTICATED | 401 | JWT tidak ada/kedaluwarsa |
| DEVICE_REVOKED | 403 | Perangkat dicabut |
| PERMISSION_REQUIRED | 403/422 | Anggota tidak punya izin dan tidak ada penyetuju sah |
| OWNER_ONLY | 403 | Izin khusus pemilik |
| TOKO_LOCKED | 403 | Toko terkunci |
| VALIDATION_FAILED | 422 | Data tidak valid |
| APPROVER_INVALID | 422 | Penyetuju tidak berizin/nonaktif |
| INVITE_EXPIRED | 410 | Kode undangan kedaluwarsa |
| RETURN_EXCEEDS_SOLD | 422 | Retur melebihi sisa |
| UPGRADE_REQUIRED | 426 | Versi aplikasi terlalu lama |
| INVARIANT_VIOLATION | 422 | Catatan melanggar invarian akuntansi (Model data 14.1) |
| STEPUP_REQUIRED | 403 | Perlu PIN pemilik yang diperiksa server |
| RATE_LIMITED | 429 | Terlalu banyak percobaan (kode undangan, PIN server) |

## 3. Admin (Edge Functions)
| Fungsi | Isi |
|---|---|
| `admin-create-toko` | `{ toko:{nama, alamat, timezone}, pemilik:{nama, login, password_awal, pin}, plan, active_until }` → `{ toko_id, owner_member_id }`; membuat pengaturan bawaan, "Laci Utama", daftar harga Umum/Langganan/Reseller, kategori pengeluaran bawaan |
| `admin-set-plan` | `{ toko_id, plan, active_until, amount, note }` → catat `subscriptions` |
| `subscription-webhook` | dari payment gateway; verifikasi tanda tangan, idempoten pada `gateway_ref` |
| `admin-delete-toko` | memproses permintaan hapus akun setelah masa simpan (BR-DAT-03) |
| `admin-reset-owner-password` | `{ toko_id, new_password }` → `{ ok }`; hanya admin; dicatat di log; verifikasi identitas dilakukan manual di luar aplikasi (BR-LOG-13) |

## 4. Perangkat
### 4.1 `POST /functions/v1/device-invite-create` (pemilik)
`{}` → `{ "invite_id": "…", "code": "482913", "url": "https://app.{domain}/gabung/{token}", "qr_payload": "…", "wa_url": "https://wa.me/?text=…", "expires_at": "…" }`

### 4.2 `POST /functions/v1/device-invite-request` (tanpa login)
`{ "code" | "token", "device_name": "HP-Harjo", "platform": "android-chrome" }` → `{ "request_id": "…", "poll_token": "…" }`
Dibatasi sesuai BR-LOG-12; di atas batas → `RATE_LIMITED`.

### 4.3 `POST /functions/v1/device-invite-approve` (pemilik)
`{ "request_id": "…", "approve": true }` → perangkat yang melakukan *poll* menerima `{ "device_id", "code": "A2", "session": {…} }`.

### 4.4 `device-revoke` (pemilik), `device-register-owner` (pemulihan dengan password pemilik), `push-subscribe` (`{ device_id, member_id, subscription }`: simpan langganan notifikasi untuk pasangan perangkat dan anggota penerima di `push_subscriptions`; hanya pemilik atau kerabat berizin).

## 5. Sinkronisasi (RPC)
### 5.1 `rpc/sync_push`
Batch ≤ 50 catatan, idempoten per `id`.
```json
{ "device_id": "…", "app_version": "1.0.0", "pending_outbox": 12, "clock_offset_ms": -7200000,
  "records": [
    { "kind": "event", "entity": "sale", "data": {
        "id": "0193…", "session_id": "…", "member_id": "…", "receipt_no": "A2-000045",
        "customer_id": null, "buyer_name": "Bu Siti", "price_list_id": "…",
        "subtotal": 25000, "discount_total": 0, "tax_amount": 0, "total": 25000,
        "cash_received": 30000, "change_given": 5000,
        "device_time": "…", "occurred_at": "…",
        "items": [ { "id": "…", "product_id": "…", "unit_id": "…", "qty": 1, "qty_base": 1,
                     "unit_price": 24500, "price_source": "eceran", "discount": 0, "line_total": 24500 },
                   { "id": "…", "product_id": "permen", "qty": 1, "qty_base": 1, "unit_price": 500, "line_total": 500, "is_receh_swap": true } ],
        "payments": [ { "id": "…", "method": "tunai", "amount": 25000 } ],
        "adjustments": [] } },
    { "kind": "master", "id": "…", "table": "products", "row_id": "…", "field": "nama",
      "new_value": "Indomie Goreng Jumbo", "base_seq": 18200, "member_id": "…", "occurred_at": "…" }
  ] }
```
Respons: `{ "results": [ { "id", "status": "accepted|duplicate|rejected|merged", "code?", "message?", "review_flag?" } ], "server_time": "…" }`. `merged` dipakai untuk sesi laci kedua yang digabung (BR-LAC-11).

**Entitas kejadian:** `session_open`, `session_close`, `segment_handover`, `sale` (termasuk pesanan & pelunasannya), `void`, `sale_return`, `customer_ledger`, `cash_entry`, `owner_entry`, `purchase`, `purchase_review`, `supplier_ledger`, `supplier_return`, `stock_adjust`, `stock_count`, `stock_count_item`, `consignment_receipt`, `consignment_settlement`, `ppob_ledger`, `cash_service`, `unmet_request_event`, `qris_reconciliation`. Pesanan DP adalah `sale` dengan `kind = pesanan`; penyelesaiannya adalah `sale` `kind = jual` dengan `order_id`; pembatalannya adalah `void` pada pesanan itu. Penyelesaian membawa ulang seluruh baris barang (`sale_items`) dengan harga yang tersimpan di pesanan (harga dikunci saat pesanan dibuat), bukan harga saat pelunasan. Bila penjualan penyelesaian di-`void`, pesanan kembali `terbuka`, DP tetap tercatat di laci, dan stok dikembalikan.
**Buku pelanggan dan PPOB:** `customer_ledger` dan `ppob_ledger` adalah entitas yang dikirim klien dengan `id` sendiri; `sale_id` hanya merujuk. Server tidak menurunkan baris ini dari `sale`, sehingga tidak ada baris ganda; idempotensi per `id`. Server memvalidasi bahwa baris yang ber-`sale_id` cocok dengan pembayaran `kasbon`/`saldo` atau layanan pada `sale` itu.
**Perubahan master:** satu catatan per kolom (`table`, `row_id`, `field`, `new_value`); baris baru dikirim dengan `field = "*"`. Setiap catatan membawa `id` (UUID v7) yang menjadi kunci idempotensi, sama seperti kejadian: catatan dengan `id` yang sudah diterima dijawab `duplicate` dan tidak menambah `master_changes`.

**Validasi server (ringkas):**
| Entitas | Aturan |
|---|---|
| semua | perangkat aktif; toko tidak terkunci, atau catatan dibuat sebelum perangkat berkontak dengan server setelah `locked_at` (BR-TOK-05); `member_id` aktif; izin (P) hanya pemilik (ditolak). **Izin per aksi atau `approver_id` tidak sah pada fakta uang yang sudah terjadi → diterima dengan `review_flag = penyetuju_tidak_sah`** (BR-OFF-11); invarian Model data 14.1 nomor 1–3 dilanggar → `INVARIANT_VIOLATION` |
| waktu | `occurred_at` diterima bila selisihnya dengan `device_time + clock_offset` wajar; bila jam terdeteksi mundur → `clock_suspect = true`, `occurred_at = received_at` |
| session_open | laci milik toko; laci pribadi hanya pemiliknya; sesi open lain → `merged`, dipetakan ke sesi pertama yang diterima, dan `opening_cash` sesi itu tidak dijumlahkan (Model data §5.2) |
| sale | `total = Σ line_total − discount_total + pembulatan_kembalian − potongan_kecil` (pajak sudah termasuk harga, tidak ditambahkan); `Σ payments = total + ke_saldo`; untuk `kind = pesanan` `Σ payments ≤ total` dan stok tidak bergerak; penyelesaian pesanan (`order_id`) memakai `method = dp` sebesar DP; `line_total` = round(`qty` × `unit_price` ÷ 1000) untuk barang timbang kecuali `entered_by_amount`; kasbon/saldo butuh customer; alokasi diskon sesuai BR-TRX-10; mutasi stok (+ FEFO batch, wadah, titipan, saldo PPOB); `cost_c100` diisi; stok minus ditandai; harga di bawah modal tidak ditolak |
| customer_ledger | `bayar` tanpa `applies_to` → alokasi FIFO; `pemutihan` hanya pemilik; batas kasbon → `over_limit` |
| cash_service | izin `cash_service`; `principal > 0`; `admin_fee ≤ principal`; pengaruh ke uang seharusnya sesuai Model data §14 |
| cash_entry | kategori sesuai izin; `ambil_pemilik` → membuat `owner_entries`; pindah butuh pasangan dengan `transfer_id` sama |
| sale_return | ≤ sisa; urutan refund kasbon → tunai/saldo → luar laci; mutasi `return` (+ buang bila rusak) |
| purchase | pegawai → `price_status = pending`; alokasi diskon/ongkir; batch kedaluwarsa; wadah diserahkan |
| master | terapkan bila `server_seq` kolom saat ini ≤ `base_seq` atau kolom belum berubah sejak `base_seq`; selain itu tetap diterapkan (terakhir diterima menang) dan riwayat mencatat nilai yang tertimpa |

### 5.2 `rpc/sync_pull`
`{ "cursor": 18234, "limit": 500 }` → `{ "changes": { "<tabel>": [ … ] }, "next_cursor", "has_more", "server_time" }`. Kolom `expected_cash`, `selisih`, `cost_c100`, laba, dan pos pemilik disaring menurut **gabungan izin anggota di `device_members` dengan `last_login_at` ≤ 30 hari** (BR-ROL-07); tampilan menyaring per anggota yang sedang masuk (Tech stack §3.5, NFR-SEC-10). `owner_entries` tidak pernah dikirim. Respons memuat `restore_epoch` (BR-DAT-04): bila berbeda dari yang tersimpan, perangkat mengirim ulang kejadian lokal 60 hari lewat `sync_push`. `cursor` aman dari celah urutan (Model data §1, KP-21).

### 5.3 `rpc/health_ping` → `{ "ok": true }` (cron 2 hari).

**Penyelesaian catatan tertunda.** `sync_rejection_resolve` 🔒 menerima `{ id, action: "terima" | "perbaiki" | "buang", reason?, replacement? }`: `terima` mengesahkan catatan apa adanya (melewati validasi, ditandai `diselesaikan_pemilik`); `perbaiki` menerima catatan pengganti yang merujuk `record_id` lama; `buang` wajib berisi `reason`. Semua tercatat di `audit_log`.

## 6. Operasi Online (RPC)
Fungsi bertanda **(lokal)** dihitung di klien dari data IndexedDB dan berjalan offline; RPC-nya hanya cadangan untuk perangkat yang datanya belum lengkap. Fungsi tanpa tanda hanya online (Tech stack §12). 🔒 = langkah PIN server.

| Fungsi | Izin | Isi |
|---|---|---|
| `price_bulk_preview` / `price_bulk_apply` / `price_bulk_undo` | manage_products | harga massal (BR-HRG-07) |
| `price_recommend` | manage_products | `{ unit_id, margin_bp, rounding }` → `{ price }` |
| `barcode_generate` | manage_products | `{ unit_id }` → `{ barcode }` |
| `label_data` | manage_products | data label harga |
| `products_import_preview` / `products_import_commit` | manage_products | impor Excel/CSV (berkas di R2) → baris valid/gagal |
| `restock_suggestions` (lokal) | semua (modal disaring) | daftar kulakan per supplier |
| `restock_to_order` / `restock_to_purchase` (lokal) | purchase | buat pesanan atau draf barang masuk |
| `purchase_review` | approve_purchase_count | setujui/tolak/koreksi |
| `stock_count_approve` | approve_purchase_count | terapkan opname |
| `rolling_count_today` (lokal) | stock_count | 5 barang opname bergilir hari ini |
| `resolve_negative_stock` | adjust_stock | sesuaikan stok minus |
| `consignment_preview` (lokal) | manage_consignment_ppob | `{ consignor_id, remaining }` → terjual, setoran, selisih |
| `unmet_merge` | manage_products | gabungkan dua catatan barang dicari |
| `target_suggest` | see_reports_export | saran target dari 4 minggu |
| `member_upsert` 🔒 | manage_members_settings (P) | anggota, peran, izin, laci, mode, PIN (hash di server), `is_minor` dan persetujuan wali |
| `member_change_pin` | anggota sendiri (PIN lama) atau pemilik 🔒 | `{ member_id, old_pin?, new_pin }`; kesamaan PIN diperiksa tanpa menyebut siapa (BR-LOG-11) |
| `export_all` 🔒 | manage_members_settings (P) | membuat berkas ekspor di R2, mengembalikan URL sementara |
| `customer_anonymize` 🔒 | manage_members_settings (P) | `{ customer_id }` → anonimisasi data pribadi pelanggan termasuk salinan di riwayat (BR-PLG-05) |
| `sync_rejections_list` / `sync_rejection_resolve` 🔒 | manage_members_settings (P) | daftar dan penyelesaian catatan tertunda `sync_push` (BR-OFF-11, BR-OFF-14) |
| `client_error_log` | semua perangkat | `{ app_version, message, stack, context }` → simpan di `client_errors` (NFR-MNT-03) |

## 7. Laporan (RPC)
Semua menerima `{ from, to }` (hari buku) dan menyaring sesuai izin. Setiap respons menyertakan `unsynced_devices`.

| Fungsi | Isi |
|---|---|
| `report_today` | ringkasan harian, target, peringatan |
| `report_sales` | `group_by`: hari, jam, produk, kategori, kasir, metode; margin; terlaris; stok mati |
| `report_drawers` | sesi, segmen, selisih, buku kas, retur, pembatalan, penyesuaian, rekonsiliasi QRIS |
| `report_stock` | stok, nilai persediaan, menipis, minus, kedaluwarsa dekat, dibuang, opname, tanda mencurigakan, wadah |
| `report_receivables` | kasbon + umur, saldo pelanggan, deposit |
| `report_payables` | utang supplier + umur, klaim |
| `report_consignment` | per penitip |
| `report_ppob` | per penyedia, saldo |
| `report_profit_loss` | laba rugi sederhana |
| `report_owner` 🔒 | pos pemilik, uang aman diambil dengan pembanding kas tunai di laci dan kasbon belum tertagih (BR-PMK-08), grafik modal (pemilik saja, online) |
| `report_rounding` | pembulatan & barang pengganti |
| `report_unmet` | barang dicari, penjualan hilang |
| `report_targets` | pencapaian |
| `report_my_recap` | rekap pribadi |

Ekspor Excel dan PDF dibuat di klien dari respons laporan. Laporan "Hari ini" dan rekap pribadi dihitung lokal dari riwayat 60 hari saat offline (berlabel "perkiraan"); laporan lain hanya online.

## 8. Notifikasi (Edge Function terjadwal)
`notify-dispatch` berjalan tiap 5 menit dan harian: membaca kejadian baru (transaksi besar, kasbon baru, selisih, pembatalan/retur, stok menipis, kedaluwarsa, jatuh tempo, saldo PPOB, rekonsiliasi), menyimpan ke `notifications`, dan mengirim Web Push ke perangkat anggota yang memilih menerima.

## 9. Media (Cloudflare Worker)
| Endpoint | Isi |
|---|---|
| `POST /sign` | `{ kind: product\|qris\|nota\|member\|logo\|unmet\|import, content_type, size }` → `{ key, upload_url, expires_in }`; gambar ≤ 1 MB, impor Excel/CSV ≤ 5 MB; `qris`/`logo` hanya pemilik |
| `POST /sign-get` | `{ key }` → URL unduh sementara; kunci harus di bawah `toko/{toko_id}` |

## 10. Kontrak Perangkat
- Header `X-App-Version` di semua permintaan; `426` → "Perbarui aplikasi" setelah antrean kosong.
- Perangkat memperbarui `clock_offset_ms` dari `server_time` setiap sinkron.
