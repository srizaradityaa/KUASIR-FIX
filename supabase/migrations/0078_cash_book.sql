-- MS-7.4 Buku kas (FR-KSK-01/02, BR-KAS-K01..08, BR-ROL-03/04). Diterapkan live; file ini dokumentasi.
create or replace function _member_perm(p_member uuid, p_toko uuid, p_key text)
returns boolean language sql stable set search_path = public as $$
  select coalesce((select m.role = 'pemilik' or coalesce((m.permissions->>p_key)::boolean, false)
    from members m where m.id = p_member and m.toko_id = p_toko and m.active), false)
$$;

-- null = lolos, selain itu pesan galat 'PERMISSION_REQUIRED: ...' / 'VALIDATION_FAILED: ...'
create or replace function cash_entry_check(p_toko uuid, p_data jsonb) returns text
language plpgsql stable set search_path = public as $$
declare
  c text := p_data->>'category'; m uuid := nullif(p_data->>'member_id','')::uuid; a uuid := nullif(p_data->>'approver_id','')::uuid;
  d smallint := (p_data->>'direction')::smallint; k text; ok boolean;
begin
  if c not in ('kas_keluar_harian','bayar_supplier','operasional','pindah_keluar','pindah_masuk','ambil_pemilik','tambah_uang','setoran_modal','masuk_lain') then
    return 'VALIDATION_FAILED: kategori kas tidak boleh dari klien'; end if;
  if coalesce((p_data->>'amount')::bigint, 0) <= 0 then return 'VALIDATION_FAILED: nominal harus > 0'; end if;
  if d is distinct from (case when c in ('pindah_masuk','tambah_uang','setoran_modal','masuk_lain') then 1 else -1 end)::smallint then
    return 'VALIDATION_FAILED: arah tidak sesuai kategori'; end if;
  if not exists (select 1 from drawer_sessions where id = nullif(p_data->>'session_id','')::uuid and toko_id = p_toko) then
    return 'VALIDATION_FAILED: sesi laci tidak dikenal'; end if;
  if m is null or not exists (select 1 from members where id = m and toko_id = p_toko) then return 'VALIDATION_FAILED: pencatat tidak dikenal'; end if;
  k := case c when 'kas_keluar_harian' then 'cash_out_daily' when 'bayar_supplier' then 'cash_out_daily'
    when 'operasional' then 'cash_out_operational' when 'ambil_pemilik' then 'owner_entries' when 'setoran_modal' then 'owner_entries'
    else 'cash_in_transfer' end;
  ok := _member_perm(m, p_toko, k);
  -- persetujuan PIN (BR-ROL-04): ambil pemilik di HP pegawai (AC4) & tambah uang oleh Pegawai (BR-KAS-K04)
  if not ok and a is not null and a <> m and c in ('ambil_pemilik','setoran_modal','tambah_uang') then
    ok := _member_perm(a, p_toko, k); end if;
  if not ok then return 'PERMISSION_REQUIRED: izin ' || k || ' diperlukan'; end if;
  if c = 'operasional' and not exists (select 1 from expense_categories where id = nullif(p_data->>'expense_category_id','')::uuid and toko_id = p_toko) then
    return 'VALIDATION_FAILED: kategori pengeluaran wajib'; end if;
  if c in ('pindah_keluar','pindah_masuk') and nullif(p_data->>'transfer_id','') is null then
    return 'VALIDATION_FAILED: transfer_id wajib'; end if;
  return null;
end $$;

-- sync_push: tolak bila cash_entry_check gagal; setoran_modal juga masuk owner_entries.
do $$ declare d text; a text;
begin
  d := pg_get_functiondef('sync_push'::regproc);
  a := E'if exists (select 1 from cash_entries where id = v_id) then\n            v_status := ''duplicate'';\n          else';
  if position(a in d) = 0 then raise exception 'anchor1'; end if;
  d := replace(d, a, E'if exists (select 1 from cash_entries where id = v_id) then\n            v_status := ''duplicate'';\n          elsif cash_entry_check(v_dev.toko_id, v_data) is not null then\n            v_status := ''rejected''; v_code := split_part(cash_entry_check(v_dev.toko_id, v_data), '':'', 1); v_msg := cash_entry_check(v_dev.toko_id, v_data);\n          else');
  a := '= ''ambil_pemilik'' then';
  if position(a in d) = 0 then raise exception 'anchor2'; end if;
  d := replace(d, a, 'in (''ambil_pemilik'',''setoran_modal'') then');
  a := 'v_dev.toko_id, ''ambil_pribadi'', (v_data->>''amount'')::bigint, v_id,';
  if position(a in d) = 0 then raise exception 'anchor3'; end if;
  d := replace(d, a, 'v_dev.toko_id, case when v_data->>''category'' = ''setoran_modal'' then ''setoran_modal'' else ''ambil_pribadi'' end, (v_data->>''amount'')::bigint, v_id,');
  execute d;
end $$;

-- FR-KSK-02 / BR-KAS-K08 / Model_data §14 (periode berdasar business_date / tanggal kejadian zona Asia/Jakarta)
create or replace function report_profit_loss(p_from date, p_to date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare t uuid := device_toko_id(); r jsonb;
begin
  if t is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  with it as (
    select si.line_total, si.qty_base * si.cost_c100 / 100.0 as cogs
    from sale_items si join sales s on s.id = si.sale_id
    where s.toko_id = t and s.kind = 'jual' and s.status = 'completed' and s.business_date between p_from and p_to
      and coalesce(si.refill_mode,'') <> 'deposit'),
  ret as (select coalesce(sum(i.refund_amount),0) v from sale_return_items i join sale_returns sr on sr.id = i.return_id
    where sr.toko_id = t and (sr.occurred_at at time zone 'Asia/Jakarta')::date between p_from and p_to),
  op as (select coalesce(ec.nama,'Lainnya') nama, sum(ce.amount) v from cash_entries ce left join expense_categories ec on ec.id = ce.expense_category_id
    where ce.toko_id = t and ce.category = 'operasional' and (ce.occurred_at at time zone 'Asia/Jakarta')::date between p_from and p_to group by 1),
  loss as (select coalesce(sum(-sm.qty_base * sm.unit_cost_c100 / 100.0),0) v from stock_movements sm
    where sm.toko_id = t and sm.type in ('adjust_rusak','adjust_hilang','adjust_kedaluwarsa') and (sm.occurred_at at time zone 'Asia/Jakarta')::date between p_from and p_to),
  wo as (select coalesce(sum(amount),0) v from customer_ledger where toko_id = t and type = 'pemutihan' and (occurred_at at time zone 'Asia/Jakarta')::date between p_from and p_to),
  adj as (select sa.type, sa.account, sum(sa.amount) v from sale_adjustments sa join sales s on s.id = sa.sale_id
    where s.toko_id = t and s.status = 'completed' and s.business_date between p_from and p_to and sa.type in ('pembulatan_kembalian','potongan_kecil') group by 1,2),
  adm as (select coalesce(sum(admin_fee),0) v from cash_services where toko_id = t and (occurred_at at time zone 'Asia/Jakarta')::date between p_from and p_to)
  select jsonb_build_object(
    'omzet', (select coalesce(sum(line_total),0) from it) - (select v from ret),
    'hpp', round((select coalesce(sum(cogs),0) from it)),
    'operasional', coalesce((select jsonb_agg(jsonb_build_object('nama', nama, 'jumlah', v) order by v desc) from op), '[]'::jsonb),
    'operasional_total', (select coalesce(sum(v),0) from op),
    'kerugian', round((select v from loss) + (select v from wo)),
    'pendapatan_lain', (select coalesce(sum(v),0) from adj where type = 'pembulatan_kembalian' and account = 'pendapatan_lain') + (select v from adm),
    'biaya_promosi', (select coalesce(sum(v),0) from adj where type = 'pembulatan_kembalian' and account = 'biaya_promosi'),
    'potongan_kecil', (select coalesce(sum(v),0) from adj where type = 'potongan_kecil')) into r;
  return r || jsonb_build_object('laba_kotor', (r->>'omzet')::bigint - (r->>'hpp')::bigint,
    'laba_bersih', (r->>'omzet')::bigint - (r->>'hpp')::bigint - (r->>'operasional_total')::bigint - (r->>'kerugian')::bigint
      + (r->>'pendapatan_lain')::bigint - (r->>'biaya_promosi')::bigint - (r->>'potongan_kecil')::bigint);
end $$;
revoke all on function report_profit_loss(date, date), cash_entry_check(uuid, jsonb), _member_perm(uuid, uuid, text) from public, anon;
grant execute on function report_profit_loss(date, date) to authenticated;
