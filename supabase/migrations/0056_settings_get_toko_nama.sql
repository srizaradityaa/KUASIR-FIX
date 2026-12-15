-- MS-5.7: settings_get menyertakan toko_nama (dipakai pesan tagih / kartu piutang / struk).
create or replace function settings_get() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_dev devices%rowtype;
begin
  if jwt_device_id() is null then raise exception 'UNAUTHENTICATED' using errcode = '28000'; end if;
  select * into v_dev from devices where id = jwt_device_id();
  if not found or v_dev.revoked_at is not null then raise exception 'DEVICE_REVOKED' using errcode = '42501'; end if;
  return (select to_jsonb(t) || jsonb_build_object('toko_nama', (select nama from tokos where id = t.toko_id)) from toko_settings t where t.toko_id = v_dev.toko_id);
end $$;
