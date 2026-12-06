-- sync_pull: kejadian [K] saja (cakupan awal gerbang Fase 3). owner_entries TIDAK PERNAH dikirim.
-- Catatan: penyaringan kolom per izin anggota (BR-ROL-07) belum diimplementasi di versi ini.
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
begin
  if jwt_device_id() is null then
    raise exception 'UNAUTHENTICATED' using errcode = '28000';
  end if;
  select * into v_dev from devices d where d.id = jwt_device_id();
  if not found or v_dev.revoked_at is not null then
    raise exception 'DEVICE_REVOKED' using errcode = '42501';
  end if;
  v_toko_id := v_dev.toko_id;

  foreach t in array v_tables loop
    execute format(
      'select coalesce(jsonb_agg(to_jsonb(x) order by x.server_seq), ''[]''::jsonb), count(*) from (select * from %I where toko_id = $1 and server_seq > $2 order by server_seq limit $3) x',
      t)
    into v_rows, v_cnt
    using v_toko_id, cursor, v_lim;
    if v_cnt > 0 then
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

-- member_upsert 🔒: pemilik mengelola anggota (hash PIN di server, bukan dikirim mentah untuk disimpan)
create or replace function member_upsert(
  pin text, actor_member_id uuid, target jsonb
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_actor members%rowtype;
  v_toko_id uuid;
  v_id uuid;
  v_salt text;
begin
  select * into v_actor from members where id = actor_member_id;
  if not found or not v_actor.active then
    raise exception 'VALIDATION_FAILED: actor not found' using errcode = '22023';
  end if;
  if v_actor.pin_hash is distinct from crypt(pin, v_actor.pin_salt) then
    raise exception 'STEPUP_REQUIRED' using errcode = '42501';
  end if;
  if v_actor.role <> 'pemilik' and not coalesce((v_actor.permissions->>'manage_members_settings')::boolean, false) then
    raise exception 'PERMISSION_REQUIRED' using errcode = '42501';
  end if;
  v_toko_id := v_actor.toko_id;
  v_id := coalesce((target->>'id')::uuid, gen_random_uuid());
  v_salt := coalesce((select pin_salt from members where id = v_id), gen_salt('bf'));

  insert into members (id, toko_id, nama, role, permissions, drawer_mode, default_drawer_id, view_mode, theme,
    font_scale, photo_key, is_minor, guardian_consent_at, pin_hash, pin_salt, active, updated_at, change_seq)
  values (v_id, v_toko_id, target->>'nama', coalesce(target->>'role','pegawai'), coalesce(target->'permissions','{}'::jsonb),
    coalesce(target->>'drawer_mode','bersama'), nullif(target->>'default_drawer_id','')::uuid,
    coalesce(target->>'view_mode','sederhana'), target->>'theme', target->>'font_scale', target->>'photo_key',
    coalesce((target->>'is_minor')::boolean,false),
    case when (target->>'is_minor')::boolean then now() else null end,
    case when target->>'new_pin' is not null then crypt(target->>'new_pin', v_salt) else (select pin_hash from members where id = v_id) end,
    v_salt, coalesce((target->>'active')::boolean, true), now(), 0)
  on conflict (id) do update set nama = excluded.nama, role = excluded.role, permissions = excluded.permissions,
    drawer_mode = excluded.drawer_mode, default_drawer_id = excluded.default_drawer_id, view_mode = excluded.view_mode,
    theme = excluded.theme, font_scale = excluded.font_scale, photo_key = excluded.photo_key, is_minor = excluded.is_minor,
    pin_hash = excluded.pin_hash, active = excluded.active, updated_at = now(), change_seq = members.change_seq + 1;

  return jsonb_build_object('id', v_id);
end $$;
revoke all on function member_upsert(text, uuid, jsonb) from public;
grant execute on function member_upsert(text, uuid, jsonb) to authenticated;

-- member_change_pin: anggota sendiri dengan PIN lama, atau pemilik dengan PIN server (🔒)
create or replace function member_change_pin(member_id uuid, new_pin text, old_pin text default null, actor_pin text default null, actor_member_id uuid default null)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_member members%rowtype;
  v_actor members%rowtype;
  v_salt text;
begin
  select * into v_member from members where id = member_id;
  if not found then
    raise exception 'VALIDATION_FAILED: member not found' using errcode = '22023';
  end if;
  if old_pin is not null then
    if v_member.pin_hash is distinct from crypt(old_pin, v_member.pin_salt) then
      raise exception 'STEPUP_REQUIRED' using errcode = '42501';
    end if;
  elsif actor_member_id is not null then
    select * into v_actor from members where id = actor_member_id;
    if not found or v_actor.role <> 'pemilik' or v_actor.pin_hash is distinct from crypt(actor_pin, v_actor.pin_salt) then
      raise exception 'STEPUP_REQUIRED' using errcode = '42501';
    end if;
  else
    raise exception 'VALIDATION_FAILED: need old_pin or owner step-up' using errcode = '22023';
  end if;
  v_salt := gen_salt('bf');
  update members set pin_hash = crypt(new_pin, v_salt), pin_salt = v_salt, updated_at = now(), change_seq = change_seq + 1
    where id = member_id;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function member_change_pin(uuid, text, text, text, uuid) from public;
grant execute on function member_change_pin(uuid, text, text, text, uuid) to authenticated;
