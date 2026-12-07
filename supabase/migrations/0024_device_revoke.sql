-- BR-LOG-06: pemilik/kerabat(manage_members_settings) mencabut perangkat. Step-up PIN (KP-15)
-- karena ini aksi sensitif. sync_pull sudah menolak device yang revoked_at terisi.
create or replace function public.device_revoke(actor_member_id uuid, pin text, device_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v_actor members%rowtype;
  v_device devices%rowtype;
begin
  select * into v_actor from members where id = actor_member_id;
  if not found or not v_actor.active then
    raise exception 'VALIDATION_FAILED: actor not found' using errcode = '22023';
  end if;
  if not verify_member_pin(pin, v_actor.pin_hash, v_actor.pin_salt) then
    raise exception 'STEPUP_REQUIRED' using errcode = '42501';
  end if;
  if v_actor.role <> 'pemilik' and not coalesce((v_actor.permissions->>'manage_members_settings')::boolean, false) then
    raise exception 'PERMISSION_REQUIRED' using errcode = '42501';
  end if;
  select * into v_device from devices where id = device_id and toko_id = v_actor.toko_id;
  if not found then
    raise exception 'VALIDATION_FAILED: device not found' using errcode = '22023';
  end if;
  update devices set revoked_at = now() where id = device_id;
  insert into audit_log (toko_id, member_id, action, entity, entity_id, data)
    values (v_actor.toko_id, v_actor.id, 'device_revoke', 'devices', device_id, '{}'::jsonb);
  return jsonb_build_object('ok', true);
end;
$$;
grant execute on function public.device_revoke(uuid, text, uuid) to authenticated;
