-- Temuan #6 (BR-LOG-14): devices.code dulu hex random (authUser.user.id.slice(0,8)), bukan
-- sekuensial "A1, A2, ..." unik seumur toko (termasuk setelah dicabut, tak pernah dipakai ulang).
alter table toko_counters add column if not exists device_code_seq bigint not null default 0;

create or replace function public.next_device_code(p_toko_id uuid) returns text
language plpgsql security definer set search_path = public as $$
declare v_n bigint;
begin
  update toko_counters set device_code_seq = device_code_seq + 1 where toko_id = p_toko_id
    returning device_code_seq into v_n;
  if not found then
    insert into toko_counters (toko_id, device_code_seq) values (p_toko_id, 1) returning device_code_seq into v_n;
  end if;
  -- shortcut: skema A1..Z9 (234 kode) cukup utk toko kecil; kalau terlampaui tambah skema 2-huruf.
  return chr(65 + ((v_n - 1) / 9)::int) || (((v_n - 1) % 9) + 1)::text;
end $$;
grant execute on function public.next_device_code(uuid) to authenticated, service_role;
