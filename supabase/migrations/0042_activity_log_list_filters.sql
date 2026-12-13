-- Temuan #10 (FR-USR-04 AC1): filter log aktivitas per anggota/jenis aksi/tanggal -- dulu
-- cuma limit jumlah baris, tak ada penyaringan.
create or replace function public.activity_log_list(
  actor_member_id uuid, pin text, p_limit int default 100,
  p_member_id uuid default null, p_action text default null,
  p_since timestamptz default null, p_until timestamptz default null
)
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
      select * from audit_log where toko_id = v_actor.toko_id
        and (p_member_id is null or member_id = p_member_id)
        and (p_action is null or action = p_action)
        and (p_since is null or occurred_at >= p_since)
        and (p_until is null or occurred_at <= p_until)
        order by occurred_at desc limit greatest(least(p_limit, 500), 1)
    ) a
  ), '[]'::jsonb);
end $function$;

revoke all on function public.activity_log_list(uuid, text, int, uuid, text, timestamptz, timestamptz) from public;
grant execute on function public.activity_log_list(uuid, text, int, uuid, text, timestamptz, timestamptz) to authenticated;
