# Audit menyeluruh (2026-12-31)

Metode: tiap modul dibaca, temuan hanya dicatat bila terverifikasi dari kode (file:baris) atau uji. Status: `BARU` (belum diperbaiki) → `DIPERBAIKI (commit)` / `DITOLAK (alasan)`.
Urutan modul: 1 inti uang (sales, money, kembalian, pricing) · 2 sinkron (sync, db, outbox) · 3 laci/kas · 4 stok/pembelian/opname · 5 kasbon/pelanggan/konsinyasi/ppob · 6 produk · 7 layar (main.js dst.) · 8 fungsi edge · 9 SQL (RPC tulis).

## Temuan

### Modul 1 — sales.js
- **F-01 (TINGGI) BARU** — `sales.js:getDeviceCode` memakai 2 karakter pertama `device_id` sebagai kode struk, bukan `devices.code` server (A1, A2…). Ada indeks `unique (toko_id, receipt_no)` (0007:34). Dua perangkat yang awalan 2-hex-nya sama (peluang 1/256 per pasangan; sekarang ada A1 `12…` dan A2 `00…`) menghasilkan nomor struk kembar → `sync_push` menolak penjualan (`unique_violation` masuk `sync_rejections`) dan penjualan tidak masuk laporan server. Perangkat tak bisa membaca baris `devices` sendiri (policy `p_devices_owner` hanya non-perangkat). Perbaikan: RPC `device_self()` mengembalikan `code` + `receipt_seq_high`; klien memakai kode itu.
- **F-02 (SEDANG) BARU** — `receipt_seq` hanya di Dexie lokal (`sales.js:43`). Hapus data situs/pasang ulang perangkat yang sama → nomor kembali 000001 → tabrakan dengan struk lama (indeks unik sama). `devices.receipt_seq_high` ada di server tetapi tak dipakai klien. Perbaikan: ambil `max(lokal, receipt_seq_high)` dari `device_self()`.

### Modul 2 — money.mjs, kembalian.mjs, sync.js, db.js
- Tidak ada bug terverifikasi. Semua 30 tabel Dexie yang dipakai kode dideklarasikan di skema; hitung pembayaran/kembalian konsisten (invarian Σ payments); antrean hanya dihapus setelah server menjawab; jam terkoreksi tahan ubah jam; kunci tab (`navigator.locks`) ada.
- Catatan kecil (tidak diperbaiki): `weighedQtyFromAmount` membagi dengan `pricePerKg` tanpa penjaga 0 (→ Infinity bila harga timbang 0).

### Modul 3 — drawer.js, laci.mjs
- **F-03 (TINGGI) BARU** — `laci.mjs:sessionCash` (dipakai `drawerBalance` dan `closeSession`) menghitung uang seharusnya = modal + Σ(cash_received − change_given) penjualan `completed`. Rumus server `session_cash_flow` juga menjumlah: `cash_entries` (kas masuk/keluar), `customer_ledger` tunai (bayar kasbon mandiri, deposit, saldo), `cash_services` (tarik/transfer tunai), pengembalian tunai `voids.refund_cash` dan `sale_returns.refund_cash`. Akibatnya "Saldo perkiraan" dan `selisih` yang ditampilkan saat tutup laci (`closeSession` → `selisih: n − expected`) salah setiap ada kas keluar/retur tunai/jasa tunai: selisih palsu muncul di layar penutup. Dexie tak punya tabel `cash_entries`, dan `sync_pull` tak mengembalikannya, jadi klien tak bisa menghitung sendiri. Perbaikan: RPC `session_expected(p_session)` (definer, `device_toko_id()`) = modal + `session_cash_flow`; klien memakai itu saat online (+ penjualan yang masih di antrean), dan menandai "perkiraan" saat offline.
