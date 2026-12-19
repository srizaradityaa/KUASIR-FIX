-- MS-10.1 Konsol admin & paket (FR-ADM-02, FR-ADM-03). Dokumentasi: fungsi di database live adalah sumber kebenaran.
alter table tokos add column if not exists deletion_scheduled_on date;

-- Status turun otomatis dari waktu (BR-TOK-03/04): gratis/tanpa batas = aktif; <=7 hari lewat = tenggang; lebih = terkunci.
create or replace function _toko_refresh_status(t uuid) returns void
language plpgsql security definer set search_path = public as $$
declare k tokos%rowtype; s text; la timestamptz;
begin
  select * into k from tokos where id = t;
  if not found then return; end if;
  if k.plan = 'gratis' or k.active_until is null or now() <= k.active_until then s := 'aktif'; la := null;
  elsif now() <= k.active_until + interval '7 days' then s := 'tenggang'; la := null;
  else s := 'terkunci'; la := k.active_until + interval '7 days'; end if;
  if s is distinct from k.status or la is distinct from k.locked_at then
    update tokos set status = s, locked_at = la where id = t;
  end if;
end $$;
revoke all on function _toko_refresh_status(uuid) from public, anon, authenticated;

create or replace function _is_platform_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from platform_admins where user_id = (select auth.uid()));
$$;
revoke all on function _is_platform_admin() from public, anon;
-- hanya dipanggil fungsi admin_* (SECURITY DEFINER); tidak perlu dibuka ke klien

-- settings_get: tambah blok paket (status dihitung segar)
create or replace function settings_get() returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_dev devices%rowtype;
begin
  if jwt_device_id() is null then raise exception 'UNAUTHENTICATED' using errcode = '28000'; end if;
  select * into v_dev from devices where id = jwt_device_id();
  if not found or v_dev.revoked_at is not null then raise exception 'DEVICE_REVOKED' using errcode = '42501'; end if;
  perform _toko_refresh_status(v_dev.toko_id);
  return (select to_jsonb(t) || jsonb_build_object('toko_nama', k.nama,
      'profil', jsonb_build_object('nama', k.nama, 'alamat', k.alamat, 'telepon', k.telepon, 'timezone', k.timezone, 'day_start_hour', k.day_start_hour, 'open_hours', k.open_hours),
      'paket', jsonb_build_object('plan', k.plan, 'status', k.status, 'active_until', k.active_until, 'locked_at', k.locked_at, 'support_access', k.support_access))
    from toko_settings t join tokos k on k.id = t.toko_id where t.toko_id = v_dev.toko_id);
end $$;

-- sync_push: segarkan status sebelum cek kunci
do $$ declare d text; a text := 'select * into v_toko from tokos where id = v_dev.toko_id;';
begin
  d := pg_get_functiondef('sync_push(uuid,text,integer,bigint,jsonb)'::regprocedure);
  assert position(a in d) > 0, 'anchor sync_push';
  execute replace(d, a, 'perform _toko_refresh_status(v_dev.toko_id);' || chr(10) || '  ' || a);
end $$;

-- Pemilik: izinkan akses dukungan (BR-ROL-01, NFR-SEC-09)
create or replace function support_access_set(p_member uuid, p_on boolean) returns void
language plpgsql security definer set search_path = public as $$
declare v_toko uuid := device_toko_id();
begin
  if v_toko is null then raise exception 'UNAUTHENTICATED' using errcode = '28000'; end if;
  if not _member_perm(p_member, v_toko, 'manage_members_settings') then raise exception 'PERMISSION_DENIED' using errcode = '42501'; end if;
  update tokos set support_access = coalesce(p_on, false) where id = v_toko;
  insert into audit_log (toko_id, member_id, action, entity, entity_id, data)
    values (v_toko, p_member, 'support_access_set', 'tokos', v_toko, jsonb_build_object('on', coalesce(p_on, false)));
end $$;
revoke all on function support_access_set(uuid, boolean) from public, anon;
grant execute on function support_access_set(uuid, boolean) to authenticated;

-- Admin: daftar toko (FR-ADM-03 AC1)
create or replace function admin_toko_list() returns jsonb
language plpgsql security definer set search_path = public as $$
declare r record; v jsonb := '[]'::jsonb;
begin
  if not _is_platform_admin() then raise exception 'ADMIN_ONLY' using errcode = '42501'; end if;
  for r in select id from tokos loop perform _toko_refresh_status(r.id); end loop;
  select coalesce(jsonb_agg(to_jsonb(x) order by x.nama), '[]'::jsonb) into v from (
    select k.id, k.nama, k.plan, k.status, k.active_until, k.locked_at, k.support_access,
           k.deletion_requested_at, k.deletion_scheduled_on,
           (select count(*) from devices d where d.toko_id = k.id and d.revoked_at is null) as device_count,
           (select max(d.last_seen_at) from devices d where d.toko_id = k.id) as last_sync
    from tokos k) x;
  return v;
end $$;

-- Admin: set paket (FR-ADM-02 AC1). p_active_until = tanggal terakhir aktif (inklusif, zona waktu toko).
create or replace function admin_set_plan(p_toko uuid, p_plan text, p_active_until date, p_amount bigint default 0, p_note text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare k tokos%rowtype; v_until timestamptz;
begin
  if not _is_platform_admin() then raise exception 'ADMIN_ONLY' using errcode = '42501'; end if;
  select * into k from tokos where id = p_toko;
  if not found then raise exception 'VALIDATION_FAILED: toko' using errcode = '22023'; end if;
  if p_plan not in ('gratis', 'langganan', 'manual') then raise exception 'VALIDATION_FAILED: plan' using errcode = '22023'; end if;
  if p_plan <> 'gratis' and p_active_until is null then raise exception 'VALIDATION_FAILED: tanggal aktif' using errcode = '22023'; end if;
  if coalesce(p_amount, 0) < 0 then raise exception 'VALIDATION_FAILED: amount' using errcode = '22023'; end if;
  v_until := case when p_plan = 'gratis' then null else ((p_active_until + 1)::timestamp at time zone k.timezone) end;
  update tokos set plan = p_plan, active_until = v_until where id = p_toko;
  if p_plan = 'manual' then
    insert into subscriptions (toko_id, source, period_start, period_end, amount, recorded_by)
      values (p_toko, 'manual', (now() at time zone k.timezone)::date, p_active_until, coalesce(p_amount, 0), (select auth.uid()));
  end if;
  perform _toko_refresh_status(p_toko);
  insert into audit_log (toko_id, action, entity, entity_id, data)
    values (p_toko, 'admin_set_plan', 'tokos', p_toko, jsonb_build_object('by', (select auth.uid()), 'plan', p_plan, 'active_until', p_active_until, 'amount', coalesce(p_amount, 0), 'note', p_note));
  return (select jsonb_build_object('plan', plan, 'status', status, 'active_until', active_until, 'locked_at', locked_at) from tokos where id = p_toko);
end $$;

-- Admin: riwayat pembayaran
create or replace function admin_subscriptions(p_toko uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not _is_platform_admin() then raise exception 'ADMIN_ONLY' using errcode = '42501'; end if;
  return (select coalesce(jsonb_agg(to_jsonb(s) order by s.created_at desc), '[]'::jsonb)
          from (select id, source, period_start, period_end, amount, gateway_ref, created_at from subscriptions where toko_id = p_toko order by created_at desc limit 50) s);
end $$;

-- Admin: data transaksi hanya bila akses dukungan aktif; tiap akses tercatat (FR-ADM-03 AC2, NFR-SEC-09)
create or replace function admin_support_sales(p_toko uuid, p_limit int default 50) returns jsonb
language plpgsql security definer set search_path = public as $$
declare k tokos%rowtype; v jsonb;
begin
  if not _is_platform_admin() then raise exception 'ADMIN_ONLY' using errcode = '42501'; end if;
  select * into k from tokos where id = p_toko;
  if not found then raise exception 'VALIDATION_FAILED: toko' using errcode = '22023'; end if;
  if not k.support_access then raise exception 'SUPPORT_ACCESS_OFF' using errcode = '42501'; end if;
  select coalesce(jsonb_agg(to_jsonb(s)), '[]'::jsonb) into v from (
    select id, receipt_no, kind, status, total, buyer_name, occurred_at from sales
    where toko_id = p_toko order by occurred_at desc limit least(greatest(coalesce(p_limit, 50), 1), 200)) s;
  insert into audit_log (toko_id, action, entity, entity_id, data)
    values (p_toko, 'admin_support_read', 'sales', p_toko, jsonb_build_object('by', (select auth.uid())));
  return v;
end $$;

-- Admin: proses permintaan hapus akun, catat tanggal penghapusan (FR-ADM-03 AC3, BR-DAT-03)
create or replace function admin_process_deletion(p_toko uuid, p_delete_on date) returns void
language plpgsql security definer set search_path = public as $$
declare k tokos%rowtype;
begin
  if not _is_platform_admin() then raise exception 'ADMIN_ONLY' using errcode = '42501'; end if;
  select * into k from tokos where id = p_toko;
  if not found then raise exception 'VALIDATION_FAILED: toko' using errcode = '22023'; end if;
  if k.deletion_requested_at is null then raise exception 'NO_DELETION_REQUEST' using errcode = '22023'; end if;
  if p_delete_on is null then raise exception 'VALIDATION_FAILED: tanggal' using errcode = '22023'; end if;
  update tokos set deletion_scheduled_on = p_delete_on where id = p_toko;
  insert into audit_log (toko_id, action, entity, entity_id, data)
    values (p_toko, 'admin_process_deletion', 'tokos', p_toko, jsonb_build_object('by', (select auth.uid()), 'delete_on', p_delete_on));
end $$;

-- Rahasia webhook: dibuat di database, hanya terbaca admin (konsol) dan service role (edge function)
insert into platform_secrets (name, value)
  values ('webhook_secret', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')) on conflict (name) do nothing;
create or replace function admin_webhook_secret() returns text
language plpgsql security definer set search_path = public as $$
begin
  if not _is_platform_admin() then raise exception 'ADMIN_ONLY' using errcode = '42501'; end if;
  return (select value from platform_secrets where name = 'webhook_secret');
end $$;

-- Webhook langganan: idempoten pada gateway_ref (TS-ADM-05); hanya service role
create or replace function subscription_apply(p_toko uuid, p_ref text, p_period_end date, p_amount bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare k tokos%rowtype; v_new uuid; v_until timestamptz;
begin
  if coalesce(p_ref, '') = '' or p_period_end is null or coalesce(p_amount, -1) < 0 then raise exception 'VALIDATION_FAILED' using errcode = '22023'; end if;
  select * into k from tokos where id = p_toko;
  if not found then raise exception 'VALIDATION_FAILED: toko' using errcode = '22023'; end if;
  insert into subscriptions (toko_id, source, period_start, period_end, amount, gateway_ref)
    values (p_toko, 'gateway', (now() at time zone k.timezone)::date, p_period_end, p_amount, p_ref)
    on conflict (gateway_ref) do nothing returning id into v_new;
  if v_new is null then return jsonb_build_object('applied', false); end if;
  v_until := ((p_period_end + 1)::timestamp at time zone k.timezone);
  update tokos set plan = 'langganan', active_until = greatest(coalesce(active_until, v_until), v_until) where id = p_toko;
  perform _toko_refresh_status(p_toko);
  insert into audit_log (toko_id, action, entity, entity_id, data)
    values (p_toko, 'subscription_webhook', 'tokos', p_toko, jsonb_build_object('ref', p_ref, 'period_end', p_period_end, 'amount', p_amount));
  return jsonb_build_object('applied', true);
end $$;
revoke all on function subscription_apply(uuid, text, date, bigint) from public, anon, authenticated;
revoke all on function admin_webhook_secret(), admin_toko_list(), admin_subscriptions(uuid), admin_support_sales(uuid, int),
  admin_process_deletion(uuid, date), admin_set_plan(uuid, text, date, bigint, text) from public, anon;
grant execute on function admin_webhook_secret(), admin_toko_list(), admin_subscriptions(uuid), admin_support_sales(uuid, int),
  admin_process_deletion(uuid, date), admin_set_plan(uuid, text, date, bigint, text) to authenticated;
