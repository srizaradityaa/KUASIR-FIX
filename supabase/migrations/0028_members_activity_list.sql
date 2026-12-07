-- MS-1.5: RPC baca untuk layar kelola anggota (FR-USR-01) dan log aktivitas (FR-USR-04).
-- Device tak punya akses SELECT langsung ke tabel (KP-06); semua lewat RPC + langkah PIN.
create or replace function public.members_list(actor_member_id uuid, pin text)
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
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', m.id, 'nama', m.nama, 'role', m.role, 'permissions', m.permissions,
      'drawer_mode', m.drawer_mode, 'default_drawer_id', m.default_drawer_id,
      'view_mode', m.view_mode, 'is_minor', m.is_minor, 'active', m.active
    ) order by m.nama)
    from members m where m.toko_id = v_actor.toko_id
  ), '[]'::jsonb);
end $function$;

revoke all on function public.members_list(uuid, text) from public;
grant execute on function public.members_list(uuid, text) to authenticated;

-- FR-USR-04 AC1: log aktivitas terfilter. see_activity_log bukan (P) -- Aturan_bisnis §3.2
-- hanya preset bawaan Pemilik-saja; pemilik ATAU anggota berizin dapat melihat.
create or replace function public.activity_log_list(actor_member_id uuid, pin text, p_limit int default 100)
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
  if v_actor.role <> 'pemilik' and not coalesce((v_actor.permissions->>'see_activity_log')::boolean, false) then
    raise exception 'PERMISSION_REQUIRED' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', a.id, 'member_id', a.member_id, 'device_id', a.device_id, 'action', a.action,
      'entity', a.entity, 'entity_id', a.entity_id, 'data', a.data, 'occurred_at', a.occurred_at
    ) order by a.occurred_at desc)
    from (
      select * from audit_log where toko_id = v_actor.toko_id order by occurred_at desc limit greatest(least(p_limit, 500), 1)
    ) a
  ), '[]'::jsonb);
end $function$;

revoke all on function public.activity_log_list(uuid, text, int) from public;
grant execute on function public.activity_log_list(uuid, text, int) to authenticated;
