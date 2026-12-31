-- Temuan #91: 11 RPC memuat anggota pelaku lewat `where id = actor_member_id` tanpa mencocokkan toko perangkat,
-- sehingga perangkat toko A yg tahu id + PIN pemilik toko B bisa membaca/mengubah toko B. Pola `_owner_stepup`
-- sudah benar (a.toko_id = device_toko_id()). Patch lewat definisi hidup: sisipkan cek tepat setelah pemuatan anggota.
do $mig$
declare r record; d text; d2 text; n int := 0;
begin
  for r in select p.oid from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.prosecdef
      and p.proname in ('activity_log_list','device_invites_list_requested','device_list','device_revoke','list_sync_rejections',
                        'member_change_pin','member_upsert','members_list','notification_list','resolve_sync_rejection')
  loop
    d := pg_get_functiondef(r.oid);
    d2 := regexp_replace(d,
      '(select \* into (v_actor|v_member) from members where id *= *(actor_member_id|member_id);)',
      E'\\1\n  if found and \\2.toko_id is distinct from device_toko_id() then raise exception ''VALIDATION_FAILED: anggota tidak dikenal'' using errcode = ''22023''; end if;',
      'g');
    if d2 = d then raise exception 'tak ada yg berubah: %', r.oid::regprocedure; end if;
    execute d2; n := n + 1;
  end loop;
  if n <> 11 then raise exception 'diharapkan 11 fungsi, dapat %', n; end if;
end $mig$;
