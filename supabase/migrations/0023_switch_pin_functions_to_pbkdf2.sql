create or replace function public.admin_hash_pin(pin text)
returns jsonb
language plpgsql
set search_path = public
as $$
begin
  return hash_member_pin(pin);
end $$;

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
begin
  select * into v_actor from members where id = actor_member_id;
  if not found or not v_actor.active then
    raise exception 'VALIDATION_FAILED: actor not found' using errcode = '22023';
  end if;
  if not verify_member_pin(pin, v_actor.pin_hash, v_actor.pin_salt) then
    raise exception 'STEPUP_REQUIRED' using errcode = '42501';
  end if;
  if v_actor.role <> 'pemilik' and not coalesce((v_actor.permissions->>'manage_members_settings')::boolean, false) then
    raise exception 'PERMISSION_REQUIRED' using errcode = '42501';
  end if;
  v_toko_id := v_actor.toko_id;
  v_id := coalesce((target->>'id')::uuid, gen_random_uuid());
  v_salt := coalesce((select pin_salt from members where id = v_id), encode(gen_random_bytes(16), 'hex'));
  if target->>'new_pin' is not null then
    v_new_hash := encode(pbkdf2_sha256(target->>'new_pin', decode(v_salt, 'hex'), 210000), 'hex');
  else
    v_new_hash := (select pin_hash from members where id = v_id);
  end if;

  insert into members (id, toko_id, nama, role, permissions, drawer_mode, default_drawer_id, view_mode, theme,
    font_scale, photo_key, is_minor, guardian_consent_at, pin_hash, pin_salt, active, updated_at, change_seq)
  values (v_id, v_toko_id, target->>'nama', coalesce(target->>'role','pegawai'), coalesce(target->'permissions','{}'::jsonb),
    coalesce(target->>'drawer_mode','bersama'), nullif(target->>'default_drawer_id','')::uuid,
    coalesce(target->>'view_mode','sederhana'), target->>'theme', target->>'font_scale', target->>'photo_key',
    coalesce((target->>'is_minor')::boolean,false),
    case when (target->>'is_minor')::boolean then now() else null end,
    v_new_hash, v_salt, coalesce((target->>'active')::boolean, true), now(), 0)
  on conflict (id) do update set nama = excluded.nama, role = excluded.role, permissions = excluded.permissions,
    drawer_mode = excluded.drawer_mode, default_drawer_id = excluded.default_drawer_id, view_mode = excluded.view_mode,
    theme = excluded.theme, font_scale = excluded.font_scale, photo_key = excluded.photo_key, is_minor = excluded.is_minor,
    pin_hash = excluded.pin_hash, active = excluded.active, updated_at = now(), change_seq = members.change_seq + 1;

  return jsonb_build_object('id', v_id);
end $function$;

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
    if not verify_member_pin(old_pin, v_member.pin_hash, v_member.pin_salt) then
      raise exception 'STEPUP_REQUIRED' using errcode = '42501';
    end if;
  elsif actor_member_id is not null then
    select * into v_actor from members where id = actor_member_id;
    if not found or v_actor.role <> 'pemilik' or not verify_member_pin(actor_pin, v_actor.pin_hash, v_actor.pin_salt) then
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
