-- MS-4.1: perangkat tak bisa SELECT drawers/devices langsung (RLS deny-all, sync_pull tak kirim
-- baris master). RPC ini memberi daftar laci aktif toko + perangkat yg memegang sesi terbuka
-- (FR-LAC-01 AC3 "Laci Darto sedang dipakai di [perangkat]") + perangkat lain yg antreannya
-- belum terkirim (FR-LAC-02 AC2 "Perkiraan - menunggu sinkronisasi HP-Harjo").
create or replace function public.drawer_list()
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_dev devices%rowtype;
begin
  if jwt_device_id() is null then raise exception 'UNAUTHENTICATED' using errcode = '28000'; end if;
  select * into v_dev from devices where id = jwt_device_id();
  if not found or v_dev.revoked_at is not null then raise exception 'DEVICE_REVOKED' using errcode = '42501'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', d.id, 'type', d.type, 'member_id', d.member_id, 'nama', d.nama, 'active', d.active,
      'open_session_id', s.id, 'open_device_id', s.opened_device_id, 'open_device_nama', od.nama,
      'pending_devices', coalesce((
        select jsonb_agg(distinct x.nama) from devices x
        where x.toko_id = d.toko_id and x.id <> v_dev.id and x.revoked_at is null
          and coalesce(x.pending_outbox, 0) > 0
          and (x.id = s.opened_device_id
               or x.id in (select sl.device_id from sales sl
                           where sl.session_id = s.id
                              or sl.session_id in (select m.id from drawer_sessions m where m.merged_into = s.id)))
      ), '[]'::jsonb)
    ) order by d.type, d.nama)
    from drawers d
    left join drawer_sessions s on s.drawer_id = d.id and s.status = 'open'
    left join devices od on od.id = s.opened_device_id
    where d.toko_id = v_dev.toko_id and d.active
  ), '[]'::jsonb);
end $$;
revoke all on function public.drawer_list() from public;
grant execute on function public.drawer_list() to authenticated;
