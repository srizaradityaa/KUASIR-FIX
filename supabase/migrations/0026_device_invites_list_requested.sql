-- MS-1.2: layar persetujuan perangkat (daftar permintaan pending untuk toko aktor).
create or replace function public.device_invites_list_requested(actor_member_id uuid, pin text)
returns jsonb
language plpgsql
security definer
set search_path = 'public'
as $function$
declare
  v_actor members%rowtype;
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
  return coalesce((select jsonb_agg(jsonb_build_object('id', id, 'requested_device_name', requested_device_name, 'requested_at', requested_at))
    from device_invites where toko_id = v_actor.toko_id and status = 'requested'), '[]'::jsonb);
end;
$function$;
