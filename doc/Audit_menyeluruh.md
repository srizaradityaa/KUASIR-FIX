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

### Modul 4 — stock.js, purchases.js, opname.js
- Tidak ada bug terverifikasi di klien. Validasi lokal ada; stok lokal naik/turun konsisten dengan kejadian outbox.
- Catatan (shortcut yang sudah terdokumentasi, bukan bug): `paySupplier` tidak memeriksa uang laci cukup; saldo utang lokal bisa negatif bila bayar melebihi utang (tak ada batas atas).

### Modul 5 — customers.js, kasbon.js, consign.js, ppob.js
- Diperiksa: `customer_ledger.method` default NULL → `pemutihan` tidak ikut dihitung sebagai kas laci di `session_cash_flow` (benar).
- **F-04 (SEDANG) BARU** — `customers.js:tabungKembali` memanggil `kembalikanDeposit(m, c, …)` lalu `isiSaldo(m, c, …)` dengan objek `c` yang SAMA (basi). `ledger()` menulis `{...c, [bal]: c[bal] ± amount}` sehingga panggilan kedua menimpa pengurangan deposit dari panggilan pertama: untuk "Tabung kembali → ke saldo", `deposit_balance` lokal tidak berkurang (server benar). Selama antrean belum kosong `refreshCustomers` tak menarik ulang, jadi layar menampilkan deposit salah dan pengecekan "saldo tidak cukup" bisa lolos untuk pengembalian berikutnya (ditolak server → rejection). Perbaikan: `ledger()` membaca baris terbaru dari `db.master_customers` sebelum menulis (atau `modify` atomik), bukan memakai objek argumen.
- Layar Kasbon sudah membaca baris segar dari Dexie sebelum bayar/putihkan (aman).
