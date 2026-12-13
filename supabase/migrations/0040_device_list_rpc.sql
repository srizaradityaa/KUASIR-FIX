-- Temuan #2: revokeDevice() sudah ada tapi tak ada cara utk melihat daftar perangkat dari UI
-- (RLS devices.select hanya utk sesi password non-device). device_list() mengizinkan sesi
-- perangkat yg sedang aktif (pemilik/kerabat berizin manage_members_settings) melihat daftar
-- perangkat tokonya sendiri lewat RPC, step-up PIN sprt device_revoke.
create or replace function public.device_list(actor_member_id uuid, pin text)
returns jsonb
language plpgsql
security definer
set search_path = 'public'
as $$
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
  return coalesce((select jsonb_agg(jsonb_build_object(
      'id', d.id, 'code', d.code, 'nama', d.nama, 'revoked_at', d.revoked_at, 'last_seen_at', d.last_seen_at
    ) order by d.revoked_at nulls first, d.last_seen_at desc nulls last)
    from devices d where d.toko_id = v_actor.toko_id), '[]'::jsonb);
end;
$$;
grant execute on function public.device_list(uuid, text) to authenticated;
