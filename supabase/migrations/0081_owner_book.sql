-- MS-7.7 Pos pemilik (FR-PMK-01, BR-PMK-01..04, BR-ROL-08). Diterapkan live; file ini dokumentasi.
-- owner_entries tidak pernah dikirim ke perangkat: hanya dibaca lewat owner_book (online + PIN pemilik diperiksa server).
create or replace function _owner_stepup(p_actor uuid, p_pin text) returns uuid
language plpgsql security definer set search_path = public as $$
declare a members%rowtype;
begin
  select * into a from members where id = p_actor;
  if not found or not a.active or a.toko_id is distinct from device_toko_id() then raise exception 'VALIDATION_FAILED: anggota tidak dikenal' using errcode = '22023'; end if;
  if not verify_member_pin_stepup(p_pin, a.id) then raise exception 'STEPUP_REQUIRED' using errcode = '42501'; end if;
  if a.role <> 'pemilik' then raise exception 'PERMISSION_REQUIRED: khusus pemilik' using errcode = '42501'; end if;
  return a.toko_id;
end $$;

create or replace function owner_book(actor_member_id uuid, pin text, p_ym text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare t uuid := _owner_stepup(actor_member_id, pin); v_from date := (p_ym || '-01')::date;
begin
  return jsonb_build_object(
    'entries', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'type', type, 'amount', amount, 'note', note, 'occurred_at', occurred_at, 'from_laci', cash_entry_id is not null) order by occurred_at desc)
      from owner_entries where toko_id = t and (occurred_at at time zone 'Asia/Jakarta')::date >= v_from and (occurred_at at time zone 'Asia/Jakarta')::date < v_from + interval '1 month'), '[]'::jsonb),
    'totals', coalesce((select jsonb_object_agg(type, s) from (select type, sum(amount) s from owner_entries where toko_id = t
      and (occurred_at at time zone 'Asia/Jakarta')::date >= v_from and (occurred_at at time zone 'Asia/Jakarta')::date < v_from + interval '1 month' group by type) x), '{}'::jsonb));
end $$;

create or replace function owner_entry_add(actor_member_id uuid, pin text, p_entry jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare t uuid := _owner_stepup(actor_member_id, pin); v_id uuid := (p_entry->>'id')::uuid; v_type text := p_entry->>'type'; v_amt bigint := (p_entry->>'amount')::bigint;
  v_sess uuid := nullif(p_entry->>'session_id','')::uuid; v_cid uuid; v_seq record; v_at timestamptz := coalesce((p_entry->>'occurred_at')::timestamptz, now());
begin
  if exists (select 1 from owner_entries where id = v_id) then return 'duplicate'; end if;
  if v_type not in ('gaji','ambil_pribadi','konsumsi','setoran_modal','pinjaman_masuk','pinjaman_kembali') then raise exception 'VALIDATION_FAILED: jenis tidak dikenal'; end if;
  if v_amt is null or v_amt <= 0 then raise exception 'VALIDATION_FAILED: nominal harus > 0'; end if;
  if v_sess is not null and (v_type = 'konsumsi' or not exists (select 1 from drawer_sessions where id = v_sess and toko_id = t)) then raise exception 'VALIDATION_FAILED: sesi laci tidak valid'; end if;
  select * into v_seq from next_seq(t);
  if v_sess is not null then
    v_cid := gen_random_uuid();
    insert into cash_entries (id, toko_id, session_id, direction, category, amount, description, member_id, approver_id, occurred_at, server_seq, change_seq)
    values (v_cid, t, v_sess, case when v_type in ('setoran_modal','pinjaman_masuk') then 1 else -1 end::smallint,
      case v_type when 'setoran_modal' then 'setoran_modal' when 'pinjaman_masuk' then 'masuk_lain' else 'ambil_pemilik' end,
      v_amt, p_entry->>'note', actor_member_id, actor_member_id, v_at, v_seq.o_server_seq, v_seq.o_change_seq);
  end if;
  insert into owner_entries (id, toko_id, type, amount, cash_entry_id, note, occurred_at, server_seq, change_seq)
  values (v_id, t, v_type, v_amt, v_cid, p_entry->>'note', v_at, v_seq.o_server_seq, v_seq.o_change_seq);
  return 'accepted';
end $$;
revoke all on function _owner_stepup(uuid, text) from public, anon, authenticated;
revoke all on function owner_book(uuid, text, text), owner_entry_add(uuid, text, jsonb) from public, anon;
grant execute on function owner_book(uuid, text, text), owner_entry_add(uuid, text, jsonb) to authenticated;

-- jalur offline (cash_entry ambil_pemilik): jenis pos boleh 'gaji' / 'pinjaman_kembali'
do $$ declare d text; a text;
begin
  d := pg_get_functiondef('sync_push'::regproc);
  a := 'case when v_data->>''category'' = ''setoran_modal'' then ''setoran_modal'' else ''ambil_pribadi'' end';
  if position(a in d) = 0 then raise exception 'anchor1'; end if;
  d := replace(d, a, 'case when v_data->>''category'' = ''setoran_modal'' then ''setoran_modal'' when v_data->>''owner_type'' in (''gaji'',''pinjaman_kembali'') then v_data->>''owner_type'' else ''ambil_pribadi'' end');
  execute d;
end $$;
