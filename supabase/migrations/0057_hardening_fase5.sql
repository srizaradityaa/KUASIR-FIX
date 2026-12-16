-- #36: anon tidak boleh memanggil RPC perangkat/anggota; next_device_code hanya dipakai edge function (service_role).
revoke execute on function public.device_invites_list_requested(uuid, text) from public, anon;
revoke execute on function public.device_list(uuid, text) from public, anon;
revoke execute on function public.device_revoke(uuid, text, uuid) from public, anon;
revoke execute on function public.member_touch_login(uuid) from public, anon;
revoke execute on function public.next_device_code(uuid) from public, anon, authenticated;
grant execute on function public.next_device_code(uuid) to service_role;
-- #37
alter function public.health_ping() set search_path = public;
