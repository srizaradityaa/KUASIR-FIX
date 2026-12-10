-- MS-3.2 FR-SYN-06 AC1 (BR-ROL-06/07): penyaringan kolom per gabungan izin anggota yg masuk di
-- perangkat ini 30 hari terakhir. see_cost_profit menyaring sale_items.cost_c100; see_selisih
-- menyaring drawer_sessions/drawer_segments.selisih/expected_cash. owner_entries tetap tak
-- pernah dikirim. Kursor change_seq dari toko_counters yg dikunci (next_seq) dan RLS deny-all
-- tabel langsung sudah ada sejak 0012/0014 -- bagian lain syarat lulus MS-3.2 ini.
create or replace function sync_pull(cursor bigint default 0, "limit" int default 500)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_dev devices%rowtype;
  v_toko_id uuid;
  v_changes jsonb := '{}'::jsonb;
  v_next bigint := cursor;
  v_has_more boolean := false;
  v_rows jsonb;
  v_cnt int;
  v_lim int := least(coalesce("limit", 500), 500);
  v_tables text[] := array['drawer_sessions','drawer_segments','sales','sale_items','sale_payments','sale_adjustments',
    'sale_returns','sale_return_items','voids','customer_ledger','kasbon_allocations','cash_entries','cash_services',
    'stock_movements','purchases','purchase_items','supplier_ledger','supplier_returns','supplier_return_items',
    'consignment_receipts','consignment_settlements','ppob_ledger','unmet_request_events','qris_reconciliations',
    'master_changes'];
  t text;
  v_can_cost boolean;
  v_can_selisih boolean;
begin
  if jwt_device_id() is null then
    raise exception 'UNAUTHENTICATED' using errcode = '28000';
  end if;
  select * into v_dev from devices d where d.id = jwt_device_id();
  if not found or v_dev.revoked_at is not null then
    raise exception 'DEVICE_REVOKED' using errcode = '42501';
  end if;
  v_toko_id := v_dev.toko_id;

  select coalesce(bool_or(coalesce((m.permissions->>'see_cost_profit')::boolean,false)),false),
         coalesce(bool_or(coalesce((m.permissions->>'see_selisih')::boolean,false)),false)
    into v_can_cost, v_can_selisih
    from device_members dm join members m on m.id = dm.member_id
    where dm.device_id = v_dev.id and dm.last_login_at > now() - interval '30 days';

  foreach t in array v_tables loop
    execute format(
      'select coalesce(jsonb_agg(to_jsonb(x) order by x.server_seq), ''[]''::jsonb), count(*) from (select * from %I where toko_id = $1 and server_seq > $2 order by server_seq limit $3) x',
      t)
    into v_rows, v_cnt
    using v_toko_id, cursor, v_lim;
    if v_cnt > 0 then
      if t = 'sale_items' and not v_can_cost then
        select jsonb_agg(elem || jsonb_build_object('cost_c100', null)) into v_rows
          from jsonb_array_elements(v_rows) elem;
      elsif t in ('drawer_sessions','drawer_segments') and not v_can_selisih then
        select jsonb_agg(elem || jsonb_build_object('selisih', null, 'expected_cash', null)) into v_rows
          from jsonb_array_elements(v_rows) elem;
      end if;
      v_changes := v_changes || jsonb_build_object(t, v_rows);
      v_next := greatest(v_next, (select max((e->>'server_seq')::bigint) from jsonb_array_elements(v_rows) e));
      if v_cnt = v_lim then v_has_more := true; end if;
    end if;
  end loop;

  return jsonb_build_object('changes', v_changes, 'next_cursor', v_next, 'has_more', v_has_more,
    'server_time', now(), 'restore_epoch', (select restore_epoch from platform_state where id));
end $$;
revoke all on function sync_pull(bigint, int) from public;
grant execute on function sync_pull(bigint, int) to authenticated;
