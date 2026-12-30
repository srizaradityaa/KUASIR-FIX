-- 14 RPC yang dipanggil klien dibuat tanpa `grant execute ... to authenticated` (0065/0066 dst.), jadi akun
-- perangkat kena "permission denied" di Stok, Opname, Supplier, Pesanan, Kedaluwarsa, Pengaturan ambang (Temuan #88).
-- Semuanya sudah menjaga diri lewat device_toko_id()/jwt_device_id() di dalam fungsi.
grant execute on function
  public.supplier_return_open_list(), public.supplier_price_compare(uuid), public.supplier_overview(),
  public.supplier_order_list(), public.stock_flag_list(), public.stock_flag_detail(uuid, text, uuid),
  public.stock_count_pending_list(uuid, text), public.stock_card(uuid, integer), public.stock_attention_list(),
  public.settings_set(uuid, text, text, bigint), public.purchase_pending_list(), public.expiry_soon_list(),
  public.expiry_check(), public.batch_list(uuid)
to authenticated;
