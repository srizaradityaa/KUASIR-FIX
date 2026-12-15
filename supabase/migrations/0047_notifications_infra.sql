-- MS-4.4 infrastruktur notifikasi (FR-NTF-01, BR-NTF-01/02, NFR-SEC-10).
-- shortcut: pg_cron/pg_net tak terpasang di proyek ini -> tak ada penjadwal 5 menit di DB. notify-dispatch
-- dipanggil klien (JWT perangkat) setelah tiap kirim; penjadwal sungguhan (cron eksternal + header
-- x-dispatch-secret) dibutuhkan utk pekerjaan harian di Fase 8.

create table if not exists platform_secrets (name text primary key, value text not null);
alter table platform_secrets enable row level security; -- tanpa policy: hanya service role

alter table notifications add column if not exists pushed_at timestamptz;
create index if not exists notifications_unpushed_idx on notifications(toko_id) where pushed_at is null;

-- Kirim ke pemilik toko, hormati notification_prefs (jenis yg dimatikan: {"jenis": false}).
create or replace function notify_owners(p_toko uuid, p_type text, p_payload jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if coalesce((select (notification_prefs->>p_type)::boolean from toko_settings where toko_id = p_toko), true) is false then
    return;
  end if;
  insert into notifications (toko_id, member_id, type, payload)
  select p_toko, m.id, p_type, p_payload from members m where m.toko_id = p_toko and m.role = 'pemilik' and m.active;
end $$;
revoke all on function notify_owners(uuid, text, jsonb) from public;

create or replace function trg_notify_selisih_laci() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_thr bigint;
begin
  if new.status = 'closed' and old.status is distinct from 'closed' and new.selisih is not null then
    select coalesce(selisih_threshold, 5000) into v_thr from toko_settings where toko_id = new.toko_id;
    if abs(new.selisih) >= coalesce(v_thr, 5000) then
      perform notify_owners(new.toko_id, 'selisih_laci', jsonb_build_object('session_id', new.id));
    end if;
  end if;
  return new;
end $$;
drop trigger if exists notify_selisih_laci on drawer_sessions;
create trigger notify_selisih_laci after update of status on drawer_sessions
  for each row execute function trg_notify_selisih_laci();

create or replace function trg_notify_catatan_tertunda() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.entity in ('sale', 'cash_entry') then
    perform notify_owners(new.toko_id, 'catatan_tertunda', jsonb_build_object('rejection_id', new.id));
  end if;
  return new;
end $$;
drop trigger if exists notify_catatan_tertunda on sync_rejections;
create trigger notify_catatan_tertunda after insert on sync_rejections
  for each row execute function trg_notify_catatan_tertunda();

create or replace function trg_notify_qris() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.difference <> 0 then
    perform notify_owners(new.toko_id, 'rekonsiliasi_qris', jsonb_build_object('reconciliation_id', new.id));
  end if;
  return new;
end $$;
drop trigger if exists notify_qris on qris_reconciliations;
create trigger notify_qris after insert on qris_reconciliations
  for each row execute function trg_notify_qris();

-- Langganan push per pasangan perangkat+anggota (Model_data §4.4). Anggota harus pernah masuk di perangkat ini.
create or replace function push_subscribe(p_member_id uuid, p_subscription jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare v_dev devices%rowtype;
begin
  if jwt_device_id() is null then raise exception 'UNAUTHENTICATED' using errcode = '28000'; end if;
  select * into v_dev from devices where id = jwt_device_id();
  if not found or v_dev.revoked_at is not null then raise exception 'DEVICE_REVOKED' using errcode = '42501'; end if;
  if not exists (select 1 from device_members where device_id = v_dev.id and member_id = p_member_id) then
    raise exception 'PERMISSION_REQUIRED: anggota belum masuk di perangkat ini' using errcode = '42501';
  end if;
  update push_subscriptions set revoked_at = now() where device_id = v_dev.id and member_id = p_member_id and revoked_at is null;
  insert into push_subscriptions (toko_id, device_id, member_id, subscription) values (v_dev.toko_id, v_dev.id, p_member_id, p_subscription);
end $$;
revoke all on function push_subscribe(uuid, jsonb) from public;
grant execute on function push_subscribe(uuid, jsonb) to authenticated;

-- Rincian notifikasi hanya setelah anggota penerima membuktikan diri dgn PIN (NFR-SEC-10: push tanpa nominal).
create or replace function notification_list(actor_member_id uuid, pin text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_actor members%rowtype;
begin
  select * into v_actor from members where id = actor_member_id;
  if not found or not v_actor.active then raise exception 'VALIDATION_FAILED: actor not found' using errcode = '22023'; end if;
  if not verify_member_pin(pin, v_actor.pin_hash, v_actor.pin_salt) then raise exception 'STEPUP_REQUIRED' using errcode = '42501'; end if;
  update notifications set read_at = now() where member_id = v_actor.id and read_at is null;
  return coalesce((select jsonb_agg(jsonb_build_object('id', n.id, 'type', n.type, 'created_at', n.created_at,
      'detail', case n.type
        when 'selisih_laci' then (select jsonb_build_object('selisih', s.selisih, 'drawer', d.nama) from drawer_sessions s join drawers d on d.id = s.drawer_id where s.id = (n.payload->>'session_id')::uuid)
        when 'catatan_tertunda' then (select jsonb_build_object('entity', r.entity, 'message', r.message) from sync_rejections r where r.id = (n.payload->>'rejection_id')::uuid)
        when 'rekonsiliasi_qris' then (select jsonb_build_object('difference', q.difference, 'business_date', q.business_date) from qris_reconciliations q where q.id = (n.payload->>'reconciliation_id')::uuid)
        else n.payload end
    ) order by n.created_at desc)
    from (select * from notifications where member_id = v_actor.id order by created_at desc limit 50) n), '[]'::jsonb);
end $$;
revoke all on function notification_list(uuid, text) from public;
grant execute on function notification_list(uuid, text) to authenticated;
