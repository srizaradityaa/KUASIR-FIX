-- Audit F-03: uang seharusnya laci versi server (segmen terbuka: modal/hitungan serah terima + arus kas lengkap), sama dgn yang dipakai sync_push saat tutup/serah terima.
create or replace function public.session_expected(p_session uuid) returns bigint
language plpgsql stable security definer set search_path = public as $$
declare v_t uuid := device_toko_id(); s drawer_sessions%rowtype; v_from timestamptz;
begin
  select * into s from drawer_sessions where id = p_session and toko_id = v_t;
  if not found then raise exception 'VALIDATION_FAILED: sesi tidak dikenal'; end if;
  select started_at into v_from from drawer_segments where session_id = p_session and ended_at is null order by started_at desc limit 1;
  v_from := coalesce(v_from, s.occurred_at);
  return segment_start_cash(p_session, v_from) + session_cash_flow(p_session, v_from, null);
end $$;
revoke all on function public.session_expected(uuid) from public, anon;
grant execute on function public.session_expected(uuid) to authenticated;
