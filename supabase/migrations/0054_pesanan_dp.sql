-- MS-5.5 (BR-TRX-08, FR-KSR-04): pesanan DP. Diterapkan live (patch pg_get_functiondef) bersama perubahan constraint di bawah.
--  * apply_sale_event: kind='pesanan' tidak membuat stock_movements/mengurangi stok; setelah insert, order_status diturunkan server:
--    pesanan -> 'terbuka'; penjualan ber-order_id -> pesanan 'selesai'.
--  * sync_push: entitas 'order_cancel' {order_id, refund_to tunai|saldo, session_id, member_id}: pesanan terbuka -> 'batal' (ulang = duplicate;
--    sudah selesai = rejected); DP tunai dikembalikan lewat cash_entries(-1,'refund_dp') di laci sesi atau customer_ledger saldo/masuk.
alter table cash_entries drop constraint if exists cash_entries_category_check;
alter table cash_entries add constraint cash_entries_category_check check (category = any (array['kas_keluar_harian','bayar_supplier','operasional','setoran_titipan','isi_ppob','pindah_keluar','pindah_masuk','ambil_pemilik','tambah_uang','setoran_modal','masuk_lain','cair_saldo','kembali_deposit','refund_dp','refund_retur']));
