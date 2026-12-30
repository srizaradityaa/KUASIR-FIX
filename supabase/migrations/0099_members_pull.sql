-- Temuan #80: perangkat yang baru dipasangkan tidak pernah menerima daftar anggota (sync_pull/master_pull tidak memuat `members`),
-- sehingga layar PIN kosong ("Belum ada anggota"). PIN diverifikasi LOKAL (KP-06) terhadap pin_hash/pin_salt, jadi perangkat perlu salinannya.
-- Daftar anggota kecil -> kirim utuh, tanpa kursor. Kolom internal (auth_user_id, penghitung kunci server) tidak dikirim.
create or replace function public.members_pull()
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_dev devices%rowtype;
begin
  if jwt_device_id() is null then raise exception 'UNAUTHENTICATED' using errcode = '28000'; end if;
  select * into v_dev from devices d where d.id = jwt_device_id();
  if not found or v_dev.revoked_at is not null then raise exception 'DEVICE_REVOKED' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(to_jsonb(m) - 'auth_user_id' - 'pin_fail_count' - 'pin_locked_until')
                   from members m where m.toko_id = v_dev.toko_id), '[]'::jsonb);
end $$;
revoke all on function public.members_pull() from public, anon;
grant execute on function public.members_pull() to authenticated;
