-- MS-8.2 (FR-LAP-02, BR-LAP-02..09/12). Diterapkan live; file ini dokumentasi.
-- report_detail(p_member, p_kind, p_from, p_to) -> {judul, kolom[], baris[][], belum_sinkron[]}. Hanya online. Wajib `see_reports_export`;
-- kolom modal/laba/nilai (n_cost kolom terakhir) dibuang bila tak punya `see_cost_profit` (API tak mengembalikan modal).
create or replace function report_detail(p_member uuid, p_kind text, p_from date, p_to date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  t uuid := device_toko_id(); v_cost boolean; v_rows jsonb := '[]'; v_cols jsonb; v_judul text; n_cost int := 0; v_dead int; v_unsync jsonb;
begin
  if t is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if not _member_perm(p_member, t, 'see_reports_export') then raise exception 'PERMISSION_REQUIRED: izin laporan diperlukan' using errcode = '42501'; end if;
  v_cost := _member_perm(p_member, t, 'see_cost_profit');
  select coalesce(dead_stock_days, 30) into v_dead from toko_settings where toko_id = t;
  v_dead := coalesce(v_dead, 30);
  if p_kind = 'per_hari' then
    v_judul := 'Penjualan per hari'; v_cols := '["Tanggal","Transaksi","Omzet","Laba"]'; n_cost := 1;
    select coalesce(jsonb_agg(jsonb_build_array(d, n, omz, omz - hpp) order by d), '[]') into v_rows from (
      select s.business_date d, count(distinct s.id) n, sum(si.line_total) omz, round(sum(si.qty_base * si.cost_c100 / 100.0)) hpp
      from sales s join sale_items si on si.sale_id = s.id where s.toko_id = t and s.kind = 'jual' and s.status = 'completed' and s.business_date between p_from and p_to and coalesce(si.refill_mode,'') <> 'deposit' group by 1) x;
  elsif p_kind = 'per_jam' then
    v_judul := 'Penjualan per jam'; v_cols := '["Jam","Transaksi","Omzet"]';
    select coalesce(jsonb_agg(jsonb_build_array(lpad(h::text, 2, '0') || ':00', n, omz) order by h), '[]') into v_rows from (
      select extract(hour from s.occurred_at at time zone 'Asia/Jakarta')::int h, count(distinct s.id) n, sum(si.line_total) omz
      from sales s join sale_items si on si.sale_id = s.id where s.toko_id = t and s.kind = 'jual' and s.status = 'completed' and s.business_date between p_from and p_to and coalesce(si.refill_mode,'') <> 'deposit' group by 1) x;
  elsif p_kind in ('per_produk', 'terlaris', 'margin_produk') then
    v_judul := case p_kind when 'terlaris' then 'Produk terlaris' when 'margin_produk' then 'Margin per produk' else 'Penjualan per produk' end;
    v_cols := '["Produk","Jumlah","Omzet","Laba","Margin %"]'; n_cost := 2;
    select coalesce(jsonb_agg(jsonb_build_array(nama, q, omz, omz - hpp, case when omz > 0 then round((omz - hpp) * 100.0 / omz, 1) else 0 end)
      order by case when p_kind = 'terlaris' then q else omz end desc), '[]') into v_rows from (
      select coalesce(p.nama, si.free_name, '(bebas)') nama, sum(si.qty_base) q, sum(si.line_total) omz, round(sum(si.qty_base * si.cost_c100 / 100.0)) hpp
      from sales s join sale_items si on si.sale_id = s.id left join products p on p.id = si.product_id
      where s.toko_id = t and s.kind = 'jual' and s.status = 'completed' and s.business_date between p_from and p_to and coalesce(si.refill_mode,'') <> 'deposit' group by 1 order by case when p_kind = 'terlaris' then sum(si.qty_base) else sum(si.line_total) end desc limit case when p_kind = 'terlaris' then 20 else 1000 end) x;
  elsif p_kind in ('per_kategori', 'margin_kategori') then
    v_judul := case p_kind when 'margin_kategori' then 'Margin per kategori' else 'Penjualan per kategori' end; v_cols := '["Kategori","Omzet","Laba","Margin %"]'; n_cost := 2;
    select coalesce(jsonb_agg(jsonb_build_array(nama, omz, omz - hpp, case when omz > 0 then round((omz - hpp) * 100.0 / omz, 1) else 0 end) order by omz desc), '[]') into v_rows from (
      select coalesce(c.nama, 'Tanpa kategori') nama, sum(si.line_total) omz, round(sum(si.qty_base * si.cost_c100 / 100.0)) hpp
      from sales s join sale_items si on si.sale_id = s.id left join products p on p.id = si.product_id left join categories c on c.id = p.category_id
      where s.toko_id = t and s.kind = 'jual' and s.status = 'completed' and s.business_date between p_from and p_to and coalesce(si.refill_mode,'') <> 'deposit' group by 1) x;
  elsif p_kind = 'per_kasir' then
    v_judul := 'Penjualan per kasir'; v_cols := '["Kasir","Transaksi","Omzet"]';
    select coalesce(jsonb_agg(jsonb_build_array(nama, n, omz) order by omz desc), '[]') into v_rows from (
      select m.nama, count(*) n, sum(s.total) omz from sales s join members m on m.id = s.member_id
      where s.toko_id = t and s.kind = 'jual' and s.status = 'completed' and s.business_date between p_from and p_to group by 1) x;
  elsif p_kind = 'per_metode' then
    v_judul := 'Penjualan per metode bayar'; v_cols := '["Metode","Jumlah"]';
    select coalesce(jsonb_agg(jsonb_build_array(method, amt) order by amt desc), '[]') into v_rows from (
      select sp.method, sum(sp.amount) amt from sale_payments sp join sales s on s.id = sp.sale_id
      where s.toko_id = t and s.status = 'completed' and s.business_date between p_from and p_to group by 1) x;
  elsif p_kind = 'stok_mati' then
    v_judul := 'Stok mati (tak terjual ' || v_dead || ' hari)'; v_cols := '["Produk","Stok","Terakhir terjual"]';
    select coalesce(jsonb_agg(jsonb_build_array(nama, stok, terakhir) order by stok desc), '[]') into v_rows from (
      select p.nama, p.stock_qty stok, (select max(s.business_date) from sale_items si join sales s on s.id = si.sale_id where si.product_id = p.id and s.status = 'completed') terakhir
      from products p where p.toko_id = t and p.kind in ('stok','isi_ulang') and p.archived_at is null and p.stock_qty > 0
        and not exists (select 1 from sale_items si join sales s on s.id = si.sale_id where si.product_id = p.id and s.status = 'completed' and s.business_date > p_to - v_dead)) x;
  elsif p_kind = 'stok' then
    v_judul := 'Nilai persediaan'; v_cols := '["Produk","Stok","Modal","Nilai"]'; n_cost := 2;
    select coalesce(jsonb_agg(jsonb_build_array(nama, stok, round(cost / 100.0), round(stok * cost / 100.0)) order by stok * cost desc), '[]') into v_rows from (
      select p.nama, p.stock_qty stok, p.current_cost_c100 cost from products p where p.toko_id = t and p.kind in ('stok','isi_ulang','wadah') and p.archived_at is null and p.stock_qty <> 0) x;
  elsif p_kind in ('menipis', 'minus') then
    v_judul := case p_kind when 'minus' then 'Stok minus' else 'Barang menipis' end; v_cols := '["Produk","Stok","Minimum"]';
    select coalesce(jsonb_agg(jsonb_build_array(nama, stok, mn) order by stok), '[]') into v_rows from (
      select p.nama, p.stock_qty stok, p.min_stock mn from products p where p.toko_id = t and p.archived_at is null and p.kind in ('stok','isi_ulang','wadah')
        and ((p_kind = 'minus' and p.stock_qty < 0) or (p_kind = 'menipis' and p.min_stock is not null and p.stock_qty <= p.min_stock))) x;
  elsif p_kind = 'kedaluwarsa' then
    v_judul := 'Kedaluwarsa dekat (7 hari)'; v_cols := '["Produk","Kedaluwarsa","Sisa"]';
    select coalesce(jsonb_agg(jsonb_build_array(p.nama, b.expiry_date, b.qty_remaining) order by b.expiry_date), '[]') into v_rows
      from stock_batches b join products p on p.id = b.product_id where p.toko_id = t and b.qty_remaining > 0 and b.expiry_date <= current_date + 7;
  elsif p_kind = 'dibuang' then
    v_judul := 'Barang dibuang/rusak/hilang'; v_cols := '["Tanggal","Produk","Jenis","Jumlah","Nilai"]'; n_cost := 1;
    select coalesce(jsonb_agg(jsonb_build_array(d, nama, type, -qty, round(-qty * cost / 100.0)) order by d), '[]') into v_rows from (
      select (sm.occurred_at at time zone 'Asia/Jakarta')::date d, p.nama, sm.type, sm.qty_base qty, sm.unit_cost_c100 cost from stock_movements sm join products p on p.id = sm.product_id
      where sm.toko_id = t and sm.type in ('adjust_rusak','adjust_hilang','adjust_kedaluwarsa') and (sm.occurred_at at time zone 'Asia/Jakarta')::date between p_from and p_to) x;
  elsif p_kind = 'retur' then
    v_judul := 'Retur penjualan'; v_cols := '["Tanggal","Nilai retur","Tunai","Kasbon","Saldo","Alasan"]';
    select coalesce(jsonb_agg(jsonb_build_array((occurred_at at time zone 'Asia/Jakarta')::date, total_refund, refund_cash, refund_kasbon, refund_saldo, reason) order by occurred_at), '[]') into v_rows
      from sale_returns where toko_id = t and (occurred_at at time zone 'Asia/Jakarta')::date between p_from and p_to;
  elsif p_kind = 'opname' then
    v_judul := 'Hasil opname'; v_cols := '["Produk","Sistem","Hitung","Selisih","Nilai selisih"]'; n_cost := 1;
    select coalesce(jsonb_agg(jsonb_build_array(p.nama, i.system_qty_at_count, i.counted_qty, i.difference, i.value_difference) order by i.counted_at), '[]') into v_rows
      from stock_count_items i join stock_counts c on c.id = i.count_id join products p on p.id = i.product_id
      where c.toko_id = t and (i.counted_at at time zone 'Asia/Jakarta')::date between p_from and p_to;
  elsif p_kind = 'mencurigakan' then
    v_judul := 'Selisih mencurigakan'; v_cols := '["Produk","Tingkat","Stok"]';
    select coalesce(jsonb_agg(jsonb_build_array(nama, suspicion_level, stock_qty)), '[]') into v_rows from products where toko_id = t and needs_check and archived_at is null;
  elsif p_kind = 'wadah' then
    v_judul := 'Wadah'; v_cols := '["Wadah","Stok kosong"]';
    select coalesce(jsonb_agg(jsonb_build_array(nama, stock_qty)), '[]') into v_rows from products where toko_id = t and kind = 'wadah' and archived_at is null;
  elsif p_kind = 'piutang' then
    v_judul := 'Piutang (kasbon) menurut umur'; v_cols := '["Pelanggan","Total","0-7 hari","8-30 hari","> 30 hari"]';
    select coalesce(jsonb_agg(jsonb_build_array(nama, a + b + c, a, b, c) order by a + b + c desc), '[]') into v_rows from (
      select coalesce(cu.nama, '?') nama,
        sum(case when age <= 7 then sisa else 0 end) a, sum(case when age between 8 and 30 then sisa else 0 end) b, sum(case when age > 30 then sisa else 0 end) c
      from (select cl.customer_id, (current_date - (cl.occurred_at at time zone 'Asia/Jakarta')::date) age,
              cl.amount - coalesce((select sum(k.amount) from kasbon_allocations k where k.debt_id = cl.id), 0) sisa
            from customer_ledger cl where cl.toko_id = t and cl.account = 'kasbon' and cl.type = 'utang') d
      join customers cu on cu.id = d.customer_id where d.sisa > 0 group by 1) x;
  elsif p_kind = 'utang' then
    v_judul := 'Utang ke supplier'; v_cols := '["Supplier","Utang"]';
    select coalesce(jsonb_agg(jsonb_build_array(nama, debt_balance) order by debt_balance desc), '[]') into v_rows from suppliers where toko_id = t and debt_balance <> 0;
  elsif p_kind in ('saldo_pelanggan', 'deposit') then
    v_judul := case p_kind when 'deposit' then 'Deposit wadah pelanggan' else 'Saldo pelanggan' end; v_cols := '["Pelanggan","Jumlah"]';
    select coalesce(jsonb_agg(jsonb_build_array(nama, case when p_kind = 'deposit' then deposit_balance else saldo_balance end) order by case when p_kind = 'deposit' then deposit_balance else saldo_balance end desc), '[]') into v_rows
      from customers where toko_id = t and anonymized_at is null and (case when p_kind = 'deposit' then deposit_balance else saldo_balance end) <> 0;
  elsif p_kind = 'titipan' then
    v_judul := 'Titipan per penitip'; v_cols := '["Penitip","Stok titipan","Setoran periode"]';
    select coalesce(jsonb_agg(jsonb_build_array(c.nama, coalesce((select sum(stock_qty) from products p where p.consignor_id = c.id and p.kind = 'titipan'), 0),
      coalesce((select sum(amount) from consignment_settlements s where s.consignor_id = c.id and (s.occurred_at at time zone 'Asia/Jakarta')::date between p_from and p_to), 0))), '[]') into v_rows
      from consignors c where c.toko_id = t;
  elsif p_kind = 'ppob' then
    v_judul := 'PPOB per penyedia'; v_cols := '["Penyedia","Saldo","Batas rendah"]';
    select coalesce(jsonb_agg(jsonb_build_array(nama, balance, low_balance_threshold)), '[]') into v_rows from ppob_providers where toko_id = t;
  elsif p_kind = 'pembulatan' then
    v_judul := 'Pembulatan & potongan kecil'; v_cols := '["Jenis","Akun","Jumlah"]';
    select coalesce(jsonb_agg(jsonb_build_array(type, coalesce(account, '-'), amt)), '[]') into v_rows from (
      select sa.type, sa.account, sum(sa.amount) amt from sale_adjustments sa join sales s on s.id = sa.sale_id
      where s.toko_id = t and s.status = 'completed' and s.business_date between p_from and p_to and sa.type in ('pembulatan_kembalian', 'potongan_kecil') group by 1, 2) x;
  elsif p_kind = 'barang_dicari' then
    v_judul := 'Barang dicari yang tak ada'; v_cols := '["Barang","Dicari (kali)","Perkiraan omzet hilang"]'; n_cost := 0;
    select coalesce(jsonb_agg(jsonb_build_array(nama, n, lost) order by n desc), '[]') into v_rows from (
      select r.nama, count(e.id) n, coalesce(sum(e.qty * coalesce(r.est_price, 0)), 0) lost from unmet_requests r join unmet_request_events e on e.request_id = r.id
      where r.toko_id = t and r.merged_into is null and (e.occurred_at at time zone 'Asia/Jakarta')::date between p_from and p_to group by 1) x;
  else
    raise exception 'VALIDATION_FAILED: jenis laporan tak dikenal';
  end if;
  if not v_cost and n_cost > 0 then -- buang kolom modal/laba/nilai
    v_cols := (select coalesce(jsonb_agg(e), '[]') from jsonb_array_elements(v_cols) with ordinality a(e, i) where i <= jsonb_array_length(v_cols) - n_cost);
    v_rows := (select coalesce(jsonb_agg((select coalesce(jsonb_agg(e), '[]') from jsonb_array_elements(r) with ordinality a(e, i) where i <= jsonb_array_length(r) - n_cost)), '[]') from jsonb_array_elements(v_rows) r);
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('nama', nama, 'sejak', last_seen_at)), '[]') into v_unsync from devices where toko_id = t and revoked_at is null and coalesce(pending_outbox, 0) > 0;
  return jsonb_build_object('judul', v_judul, 'kolom', v_cols, 'baris', v_rows, 'belum_sinkron', v_unsync, 'dari', p_from, 'sampai', p_to);
end $$;
revoke all on function report_detail(uuid, text, date, date) from public, anon;
grant execute on function report_detail(uuid, text, date, date) to authenticated;
