-- BR-LOG-07/FR-USR-05 AC3: member_upsert.target.new_pin juga harus lolos cek PIN lemah +
-- bentrok, sama seperti member_change_pin (celah: sebelumnya jalur ini bisa melewatinya).
create or replace function public.member_upsert(pin text, actor_member_id uuid, target jsonb)
returns jsonb
language plpgsql
security definer
set search_path to public, extensions
as $function$
declare
  v_actor members%rowtype;
  v_toko_id uuid;
  v_id uuid;
  v_salt text;
  v_new_hash text;
  v_new_pin text;
  v_role text;
  v_perms jsonb;
  v_drawer_mode text;
  v_drawer_id uuid;
  v_is_new boolean;
  v_is_minor boolean;
  v_consent_at timestamptz;
  v_photo_key text;
  v_clash boolean;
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
  v_is_minor := coalesce((target->>'is_minor')::boolean, (select is_minor from members where id = v_id), false);

  if v_role <> 'pemilik' then
    foreach k in array array['owner_entries', 'writeoff_kasbon', 'manage_members_settings'] loop
      if coalesce((v_perms->>k)::boolean, false) then
        raise exception 'VALIDATION_FAILED: izin % hanya untuk Pemilik', k using errcode = '22023';
      end if;
    end loop;
  end if;
  if v_is_minor and coalesce((v_perms->>'cash_service')::boolean, false) then
    raise exception 'VALIDATION_FAILED: anggota di bawah umur tidak dapat diberi izin cash_service' using errcode = '22023';
  end if;

  v_new_pin := target->>'new_pin';
  if v_new_pin is not null then
    if v_new_pin in ('0000','1111','2222','3333','4444','5555','6666','7777','8888','9999','1234','0123') then
      raise exception 'VALIDATION_FAILED: PIN terlalu mudah ditebak, pilih yang lain' using errcode = '22023';
    end if;
    select exists(
      select 1 from members m where m.toko_id = v_toko_id and m.id <> v_id and m.active
        and verify_member_pin(v_new_pin, m.pin_hash, m.pin_salt)
    ) into v_clash;
    if v_clash then
      raise exception 'VALIDATION_FAILED: PIN ini tidak dapat dipakai, pilih yang lain' using errcode = '22023';
    end if;
  end if;

  v_salt := coalesce((select pin_salt from members where id = v_id), encode(gen_random_bytes(16), 'hex'));
  if v_new_pin is not null then
    v_new_hash := encode(pbkdf2_sha256(v_new_pin, decode(v_salt, 'hex'), 210000), 'hex');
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

  v_consent_at := (select guardian_consent_at from members where id = v_id);
  if coalesce((target->>'guardian_consent')::boolean, false) then
    v_consent_at := now();
  elsif target ? 'is_minor' and not v_is_minor then
    v_consent_at := null;
  end if;

  v_photo_key := coalesce(target->>'photo_key', (select photo_key from members where id = v_id));
  if v_is_minor and v_photo_key is not null and v_consent_at is null then
    raise exception 'VALIDATION_FAILED: foto anggota di bawah umur perlu persetujuan orang tua/wali dulu' using errcode = '22023';
  end if;

  insert into members (id, toko_id, nama, role, permissions, drawer_mode, default_drawer_id, view_mode, theme,
    font_scale, photo_key, is_minor, guardian_consent_at, pin_hash, pin_salt, active, updated_at, change_seq)
  values (v_id, v_toko_id, target->>'nama', v_role, v_perms,
    v_drawer_mode, v_drawer_id,
    coalesce(target->>'view_mode','sederhana'), target->>'theme', target->>'font_scale', v_photo_key,
    v_is_minor, v_consent_at,
    v_new_hash, v_salt, coalesce((target->>'active')::boolean, true), now(), 0)
  on conflict (id) do update set nama = excluded.nama, role = excluded.role, permissions = excluded.permissions,
    drawer_mode = excluded.drawer_mode, default_drawer_id = excluded.default_drawer_id, view_mode = excluded.view_mode,
    theme = excluded.theme, font_scale = excluded.font_scale, photo_key = excluded.photo_key, is_minor = excluded.is_minor,
    guardian_consent_at = excluded.guardian_consent_at,
    pin_hash = excluded.pin_hash, active = excluded.active, updated_at = now(), change_seq = members.change_seq + 1;

  insert into audit_log (id, toko_id, member_id, device_id, action, entity, entity_id, data, occurred_at)
  values (gen_random_uuid(), v_toko_id, actor_member_id, jwt_device_id(),
    case when v_is_new then 'member_create' else 'member_update' end,
    'member', v_id, jsonb_build_object('nama', target->>'nama', 'role', v_role), now());

  return jsonb_build_object('id', v_id, 'default_drawer_id', v_drawer_id);
end $function$;
