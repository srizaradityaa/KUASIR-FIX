-- MS-1.6: langkah PIN server -- TS-SEC-08: PIN salah 5x di langkah-PIN manapun (bukan hanya
-- login lokal) terkunci 5 menit DI SERVER. BR-ROL-08/NFR-SEC-13.
-- verify_member_pin(pin,hash,salt) (0022) tetap ada, stateless, dipakai fungsi di bawah ini.
-- verify_member_pin_stepup(pin, member_id) baru: bungkus itu + hitungan gagal per anggota.
alter table members add column if not exists pin_fail_count int not null default 0;
alter table members add column if not exists pin_locked_until timestamptz;

create or replace function public.verify_member_pin_stepup(pin text, member_id uuid)
returns boolean
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v members%rowtype;
begin
  select * into v from members where id = member_id;
  if not found then return false; end if;
  if v.pin_locked_until is not null and v.pin_locked_until > now() then
    raise exception 'STEPUP_LOCKED: terkunci sampai %', v.pin_locked_until using errcode = '42501';
  end if;
  if verify_member_pin(pin, v.pin_hash, v.pin_salt) then
    if v.pin_fail_count > 0 or v.pin_locked_until is not null then
      update members set pin_fail_count = 0, pin_locked_until = null where id = member_id;
    end if;
    return true;
  end if;
  update members set pin_fail_count = pin_fail_count + 1,
    pin_locked_until = case when pin_fail_count + 1 >= 5 then now() + interval '5 minutes' else pin_locked_until end
    where id = member_id;
  return false;
end;
$$;
revoke all on function public.verify_member_pin_stepup(text, uuid) from public;
grant execute on function public.verify_member_pin_stepup(text, uuid) to authenticated, service_role;

-- Ganti semua pemakai langkah-PIN ke versi ber-lockout.
create or replace function public.member_upsert(pin text, actor_member_id uuid, target jsonb)
returns jsonb
language plpgsql
security definer
set search_path = 'public'
as $function$
declare
  v_actor members%rowtype;
  v_toko_id uuid;
  v_id uuid;
  v_salt text;
  v_new_hash text;
  v_role text;
  v_perms jsonb;
  v_drawer_mode text;
  v_drawer_id uuid;
  v_is_new boolean;
  k text;
begin
  select * into v_actor from members where id = actor_member_id;
  if not found or not v_actor.active then
    raise exception 'VALIDATION_FAILED: actor not found' using errcode = '22023';
  end if;
  if not verify_member_pin_stepup(pin, v_actor.id) then
    raise exception 'STEPUP_REQUIRED' using errcode = '42501';
  end if;
  if v_actor.role <> 'pemilik' and not coalesce((v_actor.permissions->>'manage_members_settings')::boolean, false) then
    raise exception 'PERMISSION_REQUIRED' using errcode = '42501';
  end if;
  v_toko_id := v_actor.toko_id;
  v_id := coalesce((target->>'id')::uuid, gen_random_uuid());
  v_is_new := not exists (select 1 from members where id = v_id);
  v_role := coalesce(target->>'role', 'pegawai');
  v_perms := coalesce(target->'permissions', '{}'::jsonb);

  if v_role <> 'pemilik' then
    foreach k in array array['owner_entries', 'writeoff_kasbon', 'manage_members_settings'] loop
      if coalesce((v_perms->>k)::boolean, false) then
        raise exception 'VALIDATION_FAILED: izin % hanya untuk Pemilik', k using errcode = '22023';
      end if;
    end loop;
  end if;

  v_salt := coalesce((select pin_salt from members where id = v_id), encode(gen_random_bytes(16), 'hex'));
  if target->>'new_pin' is not null then
    v_new_hash := encode(pbkdf2_sha256(target->>'new_pin', decode(v_salt, 'hex'), 210000), 'hex');
  else
    v_new_hash := (select pin_hash from members where id = v_id);
  end if;

  v_drawer_mode := coalesce(target->>'drawer_mode', 'bersama');
  v_drawer_id := nullif(target->>'default_drawer_id', '')::uuid;
  if v_drawer_mode = 'pribadi' and v_drawer_id is null then
    select id into v_drawer_id from drawers where toko_id = v_toko_id and member_id = v_id and type = 'pribadi' limit 1;
    if v_drawer_id is null then
      insert into drawers (id, toko_id, nama, type, member_id, active)
      values (gen_random_uuid(), v_toko_id, coalesce(target->>'nama', 'Anggota') || ' (pribadi)', 'pribadi', v_id, true)
      returning id into v_drawer_id;
    end if;
  end if;

  insert into members (id, toko_id, nama, role, permissions, drawer_mode, default_drawer_id, view_mode, theme,
    font_scale, photo_key, is_minor, guardian_consent_at, pin_hash, pin_salt, active, updated_at, change_seq)
  values (v_id, v_toko_id, target->>'nama', v_role, v_perms,
    v_drawer_mode, v_drawer_id,
    coalesce(target->>'view_mode','sederhana'), target->>'theme', target->>'font_scale', target->>'photo_key',
    coalesce((target->>'is_minor')::boolean,false),
    case when (target->>'is_minor')::boolean then now() else null end,
    v_new_hash, v_salt, coalesce((target->>'active')::boolean, true), now(), 0)
  on conflict (id) do update set nama = excluded.nama, role = excluded.role, permissions = excluded.permissions,
    drawer_mode = excluded.drawer_mode, default_drawer_id = excluded.default_drawer_id, view_mode = excluded.view_mode,
    theme = excluded.theme, font_scale = excluded.font_scale, photo_key = excluded.photo_key, is_minor = excluded.is_minor,
    pin_hash = excluded.pin_hash, active = excluded.active, updated_at = now(), change_seq = members.change_seq + 1;

  insert into audit_log (id, toko_id, member_id, device_id, action, entity, entity_id, data, occurred_at)
  values (gen_random_uuid(), v_toko_id, actor_member_id, jwt_device_id(),
    case when v_is_new then 'member_create' else 'member_update' end,
    'member', v_id, jsonb_build_object('nama', target->>'nama', 'role', v_role), now());

  return jsonb_build_object('id', v_id, 'default_drawer_id', v_drawer_id);
end $function$;

create or replace function public.device_revoke(actor_member_id uuid, pin text, device_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v_actor members%rowtype;
  v_device devices%rowtype;
begin
  select * into v_actor from members where id = actor_member_id;
  if not found or not v_actor.active then
    raise exception 'VALIDATION_FAILED: actor not found' using errcode = '22023';
  end if;
  if not verify_member_pin_stepup(pin, v_actor.id) then
    raise exception 'STEPUP_REQUIRED' using errcode = '42501';
  end if;
  if v_actor.role <> 'pemilik' and not coalesce((v_actor.permissions->>'manage_members_settings')::boolean, false) then
    raise exception 'PERMISSION_REQUIRED' using errcode = '42501';
  end if;
  select * into v_device from devices where id = device_id and toko_id = v_actor.toko_id;
  if not found then
    raise exception 'VALIDATION_FAILED: device not found' using errcode = '22023';
  end if;
  update devices set revoked_at = now() where id = device_id;
  insert into audit_log (toko_id, member_id, action, entity, entity_id, data)
    values (v_actor.toko_id, v_actor.id, 'device_revoke', 'devices', device_id, '{}'::jsonb);
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.member_change_pin(member_id uuid, new_pin text, old_pin text default null, actor_pin text default null, actor_member_id uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = 'public'
as $function$
declare
  v_member members%rowtype;
  v_actor members%rowtype;
  v_salt text;
begin
  select * into v_member from members where id = member_id;
  if not found then
    raise exception 'VALIDATION_FAILED: member not found' using errcode = '22023';
  end if;
  if old_pin is not null then
    if not verify_member_pin_stepup(old_pin, v_member.id) then
      raise exception 'STEPUP_REQUIRED' using errcode = '42501';
    end if;
  elsif actor_member_id is not null then
    select * into v_actor from members where id = actor_member_id;
    if not found or v_actor.role <> 'pemilik' or not verify_member_pin_stepup(actor_pin, v_actor.id) then
      raise exception 'STEPUP_REQUIRED' using errcode = '42501';
    end if;
  else
    raise exception 'VALIDATION_FAILED: need old_pin or owner step-up' using errcode = '22023';
  end if;
  v_salt := encode(gen_random_bytes(16), 'hex');
  update members set pin_hash = encode(pbkdf2_sha256(new_pin, decode(v_salt,'hex'), 210000), 'hex'), pin_salt = v_salt,
    updated_at = now(), change_seq = change_seq + 1
    where id = member_id;
  return jsonb_build_object('ok', true);
end $function$;

create or replace function public.members_list(actor_member_id uuid, pin text)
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
  if not verify_member_pin_stepup(pin, v_actor.id) then
    raise exception 'STEPUP_REQUIRED' using errcode = '42501';
  end if;
  if v_actor.role <> 'pemilik' and not coalesce((v_actor.permissions->>'manage_members_settings')::boolean, false) then
    raise exception 'PERMISSION_REQUIRED' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', m.id, 'nama', m.nama, 'role', m.role, 'permissions', m.permissions,
      'drawer_mode', m.drawer_mode, 'default_drawer_id', m.default_drawer_id,
      'view_mode', m.view_mode, 'is_minor', m.is_minor, 'active', m.active
    ) order by m.nama)
    from members m where m.toko_id = v_actor.toko_id
  ), '[]'::jsonb);
end $function$;

create or replace function public.activity_log_list(actor_member_id uuid, pin text, p_limit int default 100)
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
  if not verify_member_pin_stepup(pin, v_actor.id) then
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
      select * from audit_log where toko_id = v_actor.toko_id order by occurred_at desc limit greatest(least(p_limit, 500), 1)
    ) a
  ), '[]'::jsonb);
end $function$;

create or replace function public.device_invites_list_requested(actor_member_id uuid, pin text)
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
  if not verify_member_pin_stepup(pin, v_actor.id) then
    raise exception 'STEPUP_REQUIRED' using errcode = '42501';
  end if;
  if v_actor.role <> 'pemilik' and not coalesce((v_actor.permissions->>'manage_members_settings')::boolean, false) then
    raise exception 'PERMISSION_REQUIRED' using errcode = '42501';
  end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', id, 'requested_device_name', requested_device_name, 'requested_at', requested_at))
    from device_invites where toko_id = v_actor.toko_id and status = 'requested'), '[]'::jsonb);
end;
$function$;

-- BUG NYATA ditemukan via self-check: SECURITY DEFINER dgn `set search_path = 'public'`
-- mengecualikan skema `extensions` (tempat pgcrypto/hmac/gen_random_bytes hidup), jadi
-- pbkdf2_sha256 gagal begitu dipanggil DARI DALAM fungsi ini -- padahal lolos saat dipanggil
-- langsung di 0022 (search_path sesi masih ikut default). Tak pernah teruji ujung-ke-ujung
-- sebelum ini krn belum ada toko/anggota sungguhan. Perbaikan: masukkan `extensions` ke
-- search_path semua fungsi yg (langsung/tak langsung) memanggil pbkdf2_sha256.
-- CATATAN: `SET search_path TO a, b` (tanpa kutip), BUKAN `SET search_path = 'a, b'` --
-- yang kedua jadi SATU nama skema literal "a, b" dan diam-diam tetap salah.
alter function public.pbkdf2_sha256(text, bytea, int) set search_path to public, extensions;
alter function public.hash_member_pin(text) set search_path to public, extensions;
alter function public.admin_hash_pin(text) set search_path to public, extensions;
alter function public.verify_member_pin(text, text, text) set search_path to public, extensions;
alter function public.verify_member_pin_stepup(text, uuid) set search_path to public, extensions;
alter function public.member_upsert(text, uuid, jsonb) set search_path to public, extensions;
alter function public.member_change_pin(uuid, text, text, text, uuid) set search_path to public, extensions;
