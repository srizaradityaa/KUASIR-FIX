-- MS-1.3: device_members terisi saat anggota pertama login di perangkat ini (sesi device-JWT).
create or replace function public.member_touch_login(p_member_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = 'public'
as $function$
declare
  v_dev devices%rowtype;
  v_member members%rowtype;
begin
  if jwt_device_id() is null then
    raise exception 'UNAUTHENTICATED' using errcode = '28000';
  end if;
  select * into v_dev from devices where id = jwt_device_id();
  if not found or v_dev.revoked_at is not null then
    raise exception 'DEVICE_REVOKED' using errcode = '42501';
  end if;
  select * into v_member from members where id = p_member_id and toko_id = v_dev.toko_id and active;
  if not found then
    raise exception 'VALIDATION_FAILED: member not found' using errcode = '22023';
  end if;
  insert into device_members (device_id, member_id, last_login_at)
    values (v_dev.id, p_member_id, now())
  on conflict (device_id, member_id) do update set last_login_at = now();
  return jsonb_build_object('ok', true);
end;
$function$;
