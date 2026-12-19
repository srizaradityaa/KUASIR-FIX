-- MS-10.4 (Temuan #34, #39). Dokumentasi: fungsi di database live adalah sumber kebenaran.
-- #34: sync_pull -- bila sebuah tabel terkena batas (limit), kursor berikutnya = seq terakhir tabel TERBATAS terkecil
--      (bukan seq maksimum semua tabel) agar baris tabel itu tidak terlewat; tabel lain mungkin terkirim ulang (idempoten).
--      Implementasi: variabel v_cap/v_maxall/v_last; v_next := coalesce(v_cap, v_maxall, cursor) sebelum return.
-- #39: perubahan order_status pada sales kini memberi server_seq baru agar perangkat lain menarik status pesanan terbaru.
create or replace function sales_bump_seq_on_order_status() returns trigger
language plpgsql security definer set search_path = public as $$
begin new.server_seq := (next_seq(new.toko_id)).o_server_seq; return new; end $$;
revoke all on function sales_bump_seq_on_order_status() from public, anon, authenticated;
create trigger trg_sales_order_status_seq before update of order_status on sales
  for each row when (old.order_status is distinct from new.order_status) execute function sales_bump_seq_on_order_status();
