-- MS-7.8 Uang aman diambil (FR-PMK-02, BR-PMK-05..08). Diterapkan live; file ini dokumentasi.
create or replace function owner_overview(actor_member_id uuid, pin text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare t uuid := _owner_stepup(actor_member_id, pin);
  v_today date := (now() at time zone 'Asia/Jakarta')::date; v_from date := date_trunc('month', (now() at time zone 'Asia/Jakarta'))::date;
  v_end date := (date_trunc('month', (now() at time zone 'Asia/Jakarta')) + interval '1 month - 1 day')::date;
  v_laba bigint; v_debt bigint := 0; v_kulakan bigint; v_ambil bigint; v_konsumsi bigint; v_kas bigint; v_kasbon bigint; v_aman bigint;
  s record; d jsonb; v_series jsonb := '[]'; v_cum bigint := 0; m date; v_pl jsonb; v_ow bigint;
begin
  v_laba := (report_profit_loss(v_from, v_today)->>'laba_bersih')::bigint;
  for s in select id from suppliers where toko_id = t loop
    for d in select * from jsonb_array_elements(supplier_debts(s.id)) loop
      if coalesce((d->>'due_date')::date, (d->>'occurred_at')::timestamptz::date) <= v_end then v_debt := v_debt + (d->>'sisa')::bigint; end if;
    end loop;
  end loop;
  select coalesce(sum(ri.qty * coalesce(pu.factor,1) * p.current_cost_c100 / 100.0), 0)::bigint into v_kulakan
    from restock_items ri join restock_lists rl on rl.id = ri.list_id and rl.toko_id = t and rl.status = 'draf'
    join products p on p.id = ri.product_id left join product_units pu on pu.id = ri.unit_id;
  select coalesce(sum(amount) filter (where type in ('ambil_pribadi','gaji')), 0), coalesce(sum(amount) filter (where type = 'konsumsi'), 0) into v_ambil, v_konsumsi
    from owner_entries where toko_id = t and (occurred_at at time zone 'Asia/Jakarta')::date between v_from and v_end;
  select coalesce(sum(ds.opening_cash + session_cash_flow(ds.id, '-infinity', null)), 0) into v_kas from drawer_sessions ds where ds.toko_id = t and ds.status = 'open';
  select coalesce(sum(kasbon_balance), 0) into v_kasbon from customers where toko_id = t;
  v_aman := greatest(0, v_laba - v_debt - v_kulakan - v_ambil);
  for i in reverse 11..0 loop
    m := (v_from - make_interval(months => i))::date;
    v_pl := report_profit_loss(m, (m + interval '1 month - 1 day')::date);
    select coalesce(sum(case type when 'setoran_modal' then amount when 'pinjaman_masuk' then amount when 'pinjaman_kembali' then -amount when 'konsumsi' then -amount when 'ambil_pribadi' then -amount when 'gaji' then -amount end), 0) into v_ow
      from owner_entries where toko_id = t and (occurred_at at time zone 'Asia/Jakarta')::date between m and (m + interval '1 month - 1 day')::date;
    v_cum := v_cum + (v_pl->>'laba_bersih')::bigint + v_ow;
    v_series := v_series || jsonb_build_object('ym', to_char(m, 'YYYY-MM'), 'modal', v_cum);
  end loop;
  return jsonb_build_object('laba_bersih', v_laba, 'utang_jatuh_tempo', v_debt, 'kulakan', v_kulakan, 'ambil', v_ambil, 'konsumsi', v_konsumsi,
    'aman', v_aman, 'kas_laci', v_kas, 'kasbon', v_kasbon, 'ambil_melebihi_laba', v_ambil > v_laba, 'modal', v_series);
end $$;
revoke all on function owner_overview(uuid, text) from public, anon;
grant execute on function owner_overview(uuid, text) to authenticated;
