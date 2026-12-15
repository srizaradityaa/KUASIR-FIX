-- MS-4.2 FR-LAC-04 AC6 (BR-OFF-14): catatan tertunda (sync_rejections belum diselesaikan) bernilai tunai
-- untuk sebuah sesi, tampil di laporan penutupan. Hanya jumlah & nilai, tanpa isi catatan.
create or replace function session_pending_notes(p_session uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_dev devices%rowtype; v_cnt int; v_amt bigint;
begin
  if jwt_device_id() is null then raise exception 'UNAUTHENTICATED' using errcode = '28000'; end if;
  select * into v_dev from devices where id = jwt_device_id();
  if not found or v_dev.revoked_at is not null then raise exception 'DEVICE_REVOKED' using errcode = '42501'; end if;
  select count(*),
    coalesce(sum(case entity
      when 'sale' then coalesce((payload->>'cash_received')::bigint, 0) - coalesce((payload->>'change_given')::bigint, 0)
      when 'cash_entry' then coalesce((payload->>'amount')::bigint, 0) * coalesce((payload->>'direction')::int, 1)
      else 0 end), 0)
  into v_cnt, v_amt
  from sync_rejections r
  where r.toko_id = v_dev.toko_id and r.resolved_at is null
    and (r.payload->>'session_id')::text in (select p_session::text union select id::text from drawer_sessions where merged_into = p_session);
  return jsonb_build_object('count', v_cnt, 'amount', v_amt);
end $$;
revoke all on function session_pending_notes(uuid) from public;
grant execute on function session_pending_notes(uuid) to authenticated;
