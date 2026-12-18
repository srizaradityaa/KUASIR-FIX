-- MS-8.3 (FR-TGT-01, BR-TGT-01..06). Diterapkan live; file ini dokumentasi.
-- Target dikelola lewat RPC (bukan master sync): hanya pemilik mengubah; target laba hanya terlihat yang `see_cost_profit` (BR-TGT-06).
create or replace function _period_actuals(p_toko uuid, p_from date, p_to date) returns jsonb
language sql stable set search_path = public as $$
  with it as (select si.line_total, si.qty_base * si.cost_c100 / 100.0 as cogs from sale_items si join sales s on s.id = si.sale_id
      where s.toko_id = p_toko and s.kind = 'jual' and s.status = 'completed' and s.business_date between p_from and p_to and coalesce(si.refill_mode, '') <> 'deposit'),
    ret as (select coalesce(sum(i.refund_amount), 0) v from sale_return_items i join sale_returns sr on sr.id = i.return_id
      where sr.toko_id = p_toko and (sr.occurred_at at time zone 'Asia/Jakarta')::date between p_from and p_to)
  select jsonb_build_object('omzet', (select coalesce(sum(line_total), 0) from it) - (select v from ret),
    'laba_kotor', (select coalesce(sum(line_total), 0) from it) - (select v from ret) - round((select coalesce(sum(cogs), 0) from it)),
    'transaksi', (select count(*) from sales where toko_id = p_toko and kind = 'jual' and status = 'completed' and business_date between p_from and p_to))
$$;

create or replace function targets_list(p_member uuid) returns setof targets
language plpgsql stable security definer set search_path = public as $$
declare t uuid := device_toko_id();
begin
  if t is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if not _member_perm(p_member, t, 'see_reports_export') then raise exception 'PERMISSION_REQUIRED: izin laporan diperlukan' using errcode = '42501'; end if;
  return query select * from targets x where x.toko_id = t and (x.metric <> 'laba_kotor' or _member_perm(p_member, t, 'see_cost_profit')) order by x.metric, x.period, x.day_type;
end $$;

create or replace function target_upsert(p_member uuid, p_id uuid, p_metric text, p_period text, p_day_type text, p_from date, p_to date, p_value bigint, p_active boolean) returns uuid
language plpgsql security definer set search_path = public as $$
declare t uuid := device_toko_id(); v_id uuid := coalesce(p_id, gen_random_uuid()); sq record;
begin
  if t is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if not exists (select 1 from members where id = p_member and toko_id = t and role = 'pemilik' and active) then raise exception 'PERMISSION_REQUIRED: hanya pemilik' using errcode = '42501'; end if;
  if p_value is null or p_value <= 0 then raise exception 'VALIDATION_FAILED: target harus > 0'; end if;
  if p_day_type = 'musim' and (p_from is null or p_to is null or p_to < p_from) then raise exception 'VALIDATION_FAILED: rentang musim tidak valid'; end if;
  select * into sq from next_seq(t);
  insert into targets (id, toko_id, metric, period, day_type, season_from, season_to, value, active, change_seq)
  values (v_id, t, p_metric, p_period, p_day_type, case when p_day_type = 'musim' then p_from end, case when p_day_type = 'musim' then p_to end, p_value, coalesce(p_active, true), sq.o_change_seq)
  on conflict (id) do update set metric = excluded.metric, period = excluded.period, day_type = excluded.day_type, season_from = excluded.season_from,
    season_to = excluded.season_to, value = excluded.value, active = excluded.active, change_seq = excluded.change_seq where targets.toko_id = t;
  return v_id;
end $$;

create or replace function target_delete(p_member uuid, p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare t uuid := device_toko_id();
begin
  if t is null or not exists (select 1 from members where id = p_member and toko_id = t and role = 'pemilik' and active) then raise exception 'PERMISSION_REQUIRED: hanya pemilik' using errcode = '42501'; end if;
  delete from targets where id = p_id and toko_id = t;
end $$;

-- BR-TGT-02: rata-rata hari yang sama pada 4 minggu sebelumnya (null bila belum ada data)
create or replace function target_suggest(p_member uuid, p_metric text, p_date date) returns bigint
language plpgsql stable security definer set search_path = public as $$
declare t uuid := device_toko_id(); s numeric := 0; i int; a jsonb;
begin
  if t is null or not _member_perm(p_member, t, case when p_metric = 'laba_kotor' then 'see_cost_profit' else 'see_reports_export' end) then raise exception 'PERMISSION_REQUIRED' using errcode = '42501'; end if;
  for i in 1..4 loop a := _period_actuals(t, p_date - 7 * i, p_date - 7 * i); s := s + (a->>p_metric)::numeric; end loop;
  return case when s <= 0 then null else round(s / 4) end;
end $$;

-- Realisasi hari & bulan berjalan untuk indikator (client memilih target dan menghitung persen: shared/target.mjs)
create or replace function target_progress(p_member uuid, p_date date default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare t uuid := device_toko_id(); d date := coalesce(p_date, (now() at time zone 'Asia/Jakarta')::date); h jsonb; b jsonb; v_cost boolean;
begin
  if t is null or not _member_perm(p_member, t, 'see_reports_export') then raise exception 'PERMISSION_REQUIRED' using errcode = '42501'; end if;
  v_cost := _member_perm(p_member, t, 'see_cost_profit');
  h := _period_actuals(t, d, d); b := _period_actuals(t, date_trunc('month', d)::date, d);
  if not v_cost then h := h - 'laba_kotor'; b := b - 'laba_kotor'; end if;
  return jsonb_build_object('date', d, 'hari', h, 'bulan', b);
end $$;
revoke all on function _period_actuals(uuid, date, date), targets_list(uuid), target_upsert(uuid, uuid, text, text, text, date, date, bigint, boolean), target_delete(uuid, uuid), target_suggest(uuid, text, date), target_progress(uuid, date) from public, anon;
grant execute on function targets_list(uuid), target_upsert(uuid, uuid, text, text, text, date, date, bigint, boolean), target_delete(uuid, uuid), target_suggest(uuid, text, date), target_progress(uuid, date) to authenticated;
