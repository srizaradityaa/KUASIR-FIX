-- MS-8.6 (FR-NTF-01, BR-NTF-01/02). Diterapkan live; file ini dokumentasi.
-- Seketika (trigger): transaksi besar, kasbon baru, pembatalan/retur. Berkala: notify_scan (stok menipis,
-- kedaluwarsa, kasbon/utang jatuh tempo, saldo PPOB rendah, ringkasan harian) dengan dedup harian.
-- shortcut: tanpa pg_cron -> notify_scan dipicu klien (notify_scan_device) tiap <=15 menit atau cron eksternal.
create or replace function _notify_once(p_toko uuid, p_type text, p_key text, p_payload jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from notifications where toko_id = p_toko and type = p_type and payload->>'key' = p_key) then return; end if;
  perform notify_owners(p_toko, p_type, p_payload || jsonb_build_object('key', p_key));
end $$;
revoke all on function _notify_once(uuid, text, text, jsonb) from public, anon, authenticated;

create or replace function trg_notify_sale() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.total >= coalesce((select big_sale_threshold from toko_settings where toko_id = new.toko_id), 500000) then
    perform notify_owners(new.toko_id, 'transaksi_besar', jsonb_build_object('sale_id', new.id, 'info', 'Transaksi Rp' || new.total));
  end if;
  return new;
end $$;
drop trigger if exists notify_sale on sales;
create trigger notify_sale after insert on sales for each row execute function trg_notify_sale();

create or replace function trg_notify_kasbon() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.account = 'kasbon' and new.type = 'utang' then
    perform notify_owners(new.toko_id, 'kasbon_baru', jsonb_build_object('info', coalesce((select nama from customers where id = new.customer_id), 'Pelanggan') || ' berutang Rp' || new.amount));
  end if;
  return new;
end $$;
drop trigger if exists notify_kasbon on customer_ledger;
create trigger notify_kasbon after insert on customer_ledger for each row execute function trg_notify_kasbon();

create or replace function trg_notify_batal_retur() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform notify_owners(new.toko_id, 'batal_retur', jsonb_build_object('info', case tg_table_name when 'voids' then 'Pembatalan' else 'Retur' end || ' transaksi: ' || coalesce(new.reason, '-')));
  return new;
end $$;
drop trigger if exists notify_void on voids;
create trigger notify_void after insert on voids for each row execute function trg_notify_batal_retur();
drop trigger if exists notify_return on sale_returns;
create trigger notify_return after insert on sale_returns for each row execute function trg_notify_batal_retur();

create or replace function notify_scan(p_toko uuid) returns void language plpgsql security definer set search_path = public as $$
declare
  s toko_settings%rowtype; v_now timestamp := now() at time zone 'Asia/Jakarta'; v_day date := (now() at time zone 'Asia/Jakarta')::date;
  k text := 'd' || (now() at time zone 'Asia/Jakarta')::date; n int; v_omzet bigint; v_trx int;
begin
  select * into s from toko_settings where toko_id = p_toko;
  select count(*) into n from products where toko_id = p_toko and archived_at is null and coalesce(min_stock, 0) > 0 and stock_qty <= min_stock;
  if n > 0 then perform _notify_once(p_toko, 'stok_menipis', k, jsonb_build_object('count', n, 'info', n || ' barang hampir habis')); end if;
  select count(distinct pi.product_id) into n from purchase_items pi join products p on p.id = pi.product_id
    where pi.toko_id = p_toko and pi.expiry_date is not null and pi.expiry_date <= v_day + coalesce(s.expiry_reminder_days, 7) and p.stock_qty > 0;
  if n > 0 then perform _notify_once(p_toko, 'kedaluwarsa', k, jsonb_build_object('count', n, 'info', n || ' barang mendekati kedaluwarsa')); end if;
  select count(distinct cl.customer_id) into n from customer_ledger cl
    where cl.toko_id = p_toko and cl.account = 'kasbon' and cl.type = 'utang' and cl.due_date is not null and cl.due_date <= v_day
      and cl.amount - coalesce((select sum(a.amount) from kasbon_allocations a where a.debt_id = cl.id), 0) > 0;
  if n > 0 then perform _notify_once(p_toko, 'kasbon_jatuh_tempo', k, jsonb_build_object('count', n, 'info', n || ' pelanggan kasbon jatuh tempo / terlambat')); end if;
  select count(*) into n from purchases pu where pu.toko_id = p_toko and pu.due_date is not null and pu.due_date <= v_day + coalesce(s.supplier_reminder_days, 3)
    and coalesce((select sum(case when sl.type = 'utang' then sl.amount else -sl.amount end) from supplier_ledger sl where sl.purchase_id = pu.id and sl.type in ('utang', 'bayar', 'klaim')), 0) > 0;
  if n > 0 then perform _notify_once(p_toko, 'utang_supplier', k, jsonb_build_object('count', n, 'info', n || ' utang supplier jatuh tempo')); end if;
  select count(*) into n from ppob_providers where toko_id = p_toko and low_balance_threshold is not null and balance <= low_balance_threshold;
  if n > 0 then perform _notify_once(p_toko, 'saldo_ppob', k, jsonb_build_object('count', n, 'info', 'Saldo PPOB ' || n || ' penyedia menipis')); end if;
  if extract(hour from v_now) >= coalesce(s.daily_summary_hour, 21) then
    select coalesce(sum(total), 0), count(*) into v_omzet, v_trx from sales where toko_id = p_toko and business_date = v_day;
    perform _notify_once(p_toko, 'ringkasan_harian', k, jsonb_build_object('omzet', v_omzet, 'transaksi', v_trx, 'info', 'Omzet Rp' || v_omzet || ' dari ' || v_trx || ' transaksi'));
  end if;
end $$;
revoke all on function notify_scan(uuid) from public, anon, authenticated;

create or replace function notify_scan_device() returns void language plpgsql security definer set search_path = public as $$
declare t uuid := device_toko_id();
begin
  if t is null then raise exception 'UNAUTHENTICATED' using errcode = '28000'; end if;
  perform notify_scan(t);
end $$;
revoke all on function notify_scan_device() from public, anon;
grant execute on function notify_scan_device() to authenticated;

-- Pengaturan jenis notifikasi (AC2): get/set, pemilik saja.
create or replace function notif_prefs(p_member uuid, p_set jsonb default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare t uuid := device_toko_id(); m members%rowtype;
begin
  select * into m from members where id = p_member and toko_id = t and active;
  if t is null or not found or m.role <> 'pemilik' then raise exception 'PERMISSION_REQUIRED' using errcode = '42501'; end if;
  if p_set is not null then
    update toko_settings set notification_prefs = coalesce(p_set->'prefs', notification_prefs),
      big_sale_threshold = coalesce((p_set->>'threshold')::bigint, big_sale_threshold),
      daily_summary_hour = coalesce((p_set->>'hour')::smallint, daily_summary_hour), updated_at = now() where toko_id = t;
  end if;
  return (select jsonb_build_object('prefs', coalesce(notification_prefs, '{}'::jsonb), 'threshold', big_sale_threshold, 'hour', daily_summary_hour) from toko_settings where toko_id = t);
end $$;
revoke all on function notif_prefs(uuid, jsonb) from public, anon;
grant execute on function notif_prefs(uuid, jsonb) to authenticated;

-- Audit Fase 8 (live, migrasi notif_trigger_revoke): fungsi trigger tak boleh dipanggil lewat RPC.
revoke all on function trg_notify_sale(), trg_notify_kasbon(), trg_notify_batal_retur() from public, anon, authenticated;
