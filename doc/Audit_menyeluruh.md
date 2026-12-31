# Audit menyeluruh (2026-12-31)

Metode: tiap modul dibaca, temuan hanya dicatat bila terverifikasi dari kode (file:baris) atau uji. Status: `BARU` (belum diperbaiki) → `DIPERBAIKI (commit)` / `DITOLAK (alasan)`.
Urutan modul: 1 inti uang (sales, money, kembalian, pricing) · 2 sinkron (sync, db, outbox) · 3 laci/kas · 4 stok/pembelian/opname · 5 kasbon/pelanggan/konsinyasi/ppob · 6 produk · 7 layar (main.js dst.) · 8 fungsi edge · 9 SQL (RPC tulis).

## Temuan
