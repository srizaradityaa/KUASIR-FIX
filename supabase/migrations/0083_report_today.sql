-- MS-8.1 (FR-LAP-01/04, BR-LAP-01/11, NFR-SEC-10). Diterapkan live; file ini dokumentasi.
-- report_today(p_member, p_date): angka lengkap hanya untuk pemilik / `see_reports_export`; selain itu hanya rekap pribadi.
-- Laba hanya bila `see_cost_profit`; kas per laci hanya bila `see_selisih`; API tidak mengembalikan modal ke yang tak berizin.
create or replace function report_today(p_member uuid, p_date date default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  t uuid := device_toko_id(); d date := coalesce(p_date, (now() at time zone 'Asia/Jakarta')::date);
  r jsonb; own jsonb; v_full boolean; v_cost boolean; v_sel boolean; omzet bigint; hpp numeric; n int; w jsonb := '[]'::jsonb;
  ms date := date_trunc('month', d)::date;
begin
  if t is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if not exists (select 1 from members where id = p_member and toko_id = t and active) then raise exception 'VALIDATION_FAILED: anggota tidak dikenal'; end if;
  v_full := _member_perm(p_member, t, 'see_reports_export'); v_cost := _member_perm(p_member, t, 'see_cost_profit'); v_sel := _member_perm(p_member, t, 'see_selisih');
  select jsonb_build_object('transaksi', count(*), 'penjualan', coalesce(sum(s.total), 0)) into own
    from sales s where s.toko_id = t and s.kind = 'jual' and s.status = 'completed' and s.business_date = d and s.member_id = p_member;
  own := own || jsonb_build_object(
    'diambil_pemilik', coalesce((select sum(ce.amount) from cash_entries ce join drawer_sessions ds on ds.id = ce.session_id
        where ce.toko_id = t and ds.opened_by = p_member and ce.category = 'ambil_pemilik' and (ce.occurred_at at time zone 'Asia/Jakarta')::date = d), 0),
    'ditambah_pemilik', coalesce((select sum(ce.amount) from cash_entries ce join drawer_sessions ds on ds.id = ce.session_id join members m on m.id = ce.member_id
        where ce.toko_id = t and ds.opened_by = p_member and ce.category = 'tambah_uang' and m.role = 'pemilik' and m.id <> p_member and (ce.occurred_at at time zone 'Asia/Jakarta')::date = d), 0));
  if not v_full then return jsonb_build_object('date', d, 'pribadi', own); end if;

  select coalesce(sum(si.line_total), 0), coalesce(sum(si.qty_base * si.cost_c100 / 100.0), 0) into omzet, hpp
    from sale_items si join sales s on s.id = si.sale_id
    where s.toko_id = t and s.kind = 'jual' and s.status = 'completed' and s.business_date = d and coalesce(si.refill_mode, '') <> 'deposit';
  omzet := omzet - coalesce((select sum(i.refund_amount) from sale_return_items i join sale_returns sr on sr.id = i.return_id
    where sr.toko_id = t and (sr.occurred_at at time zone 'Asia/Jakarta')::date = d), 0);
  r := jsonb_build_object('date', d, 'omzet', omzet,
    'transaksi', (select count(*) from sales where toko_id = t and kind = 'jual' and status = 'completed' and business_date = d),
    'kasbon_baru', coalesce((select sum(amount) from customer_ledger where toko_id = t and account = 'kasbon' and type = 'utang' and (occurred_at at time zone 'Asia/Jakarta')::date = d), 0),
    'kasbon_diterima', coalesce((select sum(amount) from customer_ledger where toko_id = t and account = 'kasbon' and type = 'bayar' and (occurred_at at time zone 'Asia/Jakarta')::date = d), 0),
    'menipis', (select count(*) from products where toko_id = t and kind in ('stok','isi_ulang','wadah') and archived_at is null and min_stock is not null and stock_qty <= min_stock),
    'pribadi', own);
  if v_cost then r := r || jsonb_build_object('laba', omzet - round(hpp)); end if;
  if v_sel then
    r := r || jsonb_build_object('laci', coalesce((select jsonb_agg(jsonb_build_object('nama', dr.nama, 'kas', ds.opening_cash + coalesce(session_cash_flow(ds.id, '-infinity', null), 0)))
      from drawer_sessions ds join drawers dr on dr.id = ds.drawer_id where ds.toko_id = t and ds.status = 'open'), '[]'::jsonb));
    select count(*) into n from drawer_sessions where toko_id = t and status = 'closed' and selisih <> 0 and (closed_at at time zone 'Asia/Jakarta')::date = d;
    if n > 0 then w := w || jsonb_build_object('kode', 'selisih', 'jumlah', n); end if;
  end if;
  select count(*) into n from products where toko_id = t and stock_qty < 0 and archived_at is null; if n > 0 then w := w || jsonb_build_object('kode', 'stok_minus', 'jumlah', n); end if;
  select (select count(*) from purchases where toko_id = t and price_status = 'pending') + (select count(*) from stock_counts where toko_id = t and status = 'submitted') into n;
  if n > 0 then w := w || jsonb_build_object('kode', 'persetujuan_tertunda', 'jumlah', n); end if;
  select count(*) into n from purchases pu where pu.toko_id = t and pu.payment = 'tempo' and pu.due_date <= d
    and coalesce((select sum(case when sl.type = 'utang' then sl.amount else -sl.amount end) from supplier_ledger sl where sl.purchase_id = pu.id and sl.type in ('utang', 'bayar', 'klaim')), 0) > 0;
  if n > 0 then w := w || jsonb_build_object('kode', 'utang_jatuh_tempo', 'jumlah', n); end if;
  select count(*) into n from customer_ledger cl where cl.toko_id = t and cl.account = 'kasbon' and cl.type = 'utang' and cl.due_date < d
    and cl.amount - coalesce((select sum(a.amount) from kasbon_allocations a where a.debt_id = cl.id), 0) > 0;
  if n > 0 then w := w || jsonb_build_object('kode', 'kasbon_terlambat', 'jumlah', n); end if;
  select count(*) into n from stock_batches b join products p on p.id = b.product_id where p.toko_id = t and b.qty_remaining > 0 and b.expiry_date <= d + 7;
  if n > 0 then w := w || jsonb_build_object('kode', 'kedaluwarsa_dekat', 'jumlah', n); end if;
  select count(*) into n from ppob_providers where toko_id = t and low_balance_threshold is not null and balance <= low_balance_threshold;
  if n > 0 then w := w || jsonb_build_object('kode', 'saldo_ppob_rendah', 'jumlah', n); end if;
  select count(distinct s.business_date) into n from sales s join sale_payments sp on sp.sale_id = s.id
    where s.toko_id = t and s.status = 'completed' and sp.method = 'qris' and s.business_date < d and s.business_date >= d - 7
      and not exists (select 1 from qris_reconciliations q where q.toko_id = t and q.business_date = s.business_date);
  if n > 0 then w := w || jsonb_build_object('kode', 'rekonsiliasi_qris', 'jumlah', n); end if;
  select count(*) into n from devices where toko_id = t and revoked_at is null and coalesce(pending_outbox, 0) > 0;
  if n > 0 then w := w || jsonb_build_object('kode', 'perangkat_belum_sinkron', 'jumlah', n); end if;
  if _member_perm(p_member, t, 'owner_entries') then
    select count(*) into n where coalesce((select sum(amount) from owner_entries where toko_id = t and type in ('ambil_pribadi', 'gaji') and (occurred_at at time zone 'Asia/Jakarta')::date >= ms), 0)
      > coalesce((report_profit_loss(ms, d)->>'laba_bersih')::bigint, 0);
    if n > 0 then w := w || jsonb_build_object('kode', 'pengambilan_melebihi_laba', 'jumlah', 1); end if;
  end if;
  return r || jsonb_build_object('peringatan', w);
end $$;
revoke all on function report_today(uuid, date) from public, anon;
grant execute on function report_today(uuid, date) to authenticated;
