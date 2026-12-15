-- MS-4.2 (FR-LAC-03/04, BR-SEL-01): uang seharusnya dihitung SERVER (Tech_stack: "angka final dihitung server"),
-- bukan dipercaya dari klien (0038 memakai expected_cash kiriman klien). Tambah entity segment_handover,
-- tutup sesi menutup segmen terakhir, dan RPC settings_get (klien butuh selisih_threshold dkk).
-- shortcut: arus tunai yg dihitung baru penjualan + cash_entries (Model_data §14); kasbon/deposit/jasa/retur
-- menambah ke session_cash_flow di milestone pemiliknya.

create or replace function session_cash_flow(p_session uuid, p_from timestamptz, p_to timestamptz)
returns bigint language sql stable security definer set search_path = public as $$
  with ids as (select p_session as id union select id from drawer_sessions where merged_into = p_session)
  select coalesce((select sum(s.cash_received - s.change_given) from sales s
                    where s.session_id in (select id from ids) and s.status = 'completed'
                      and s.occurred_at >= p_from and (p_to is null or s.occurred_at < p_to)), 0)
       + coalesce((select sum(c.amount * c.direction) from cash_entries c
                    where c.session_id in (select id from ids)
                      and c.occurred_at >= p_from and (p_to is null or c.occurred_at < p_to)), 0)
$$;

create or replace function segment_start_cash(p_session uuid, p_started timestamptz)
returns bigint language sql stable security definer set search_path = public as $$
  select coalesce(
    (select case when skipped_count then expected_cash else coalesce(counted_cash, expected_cash) end
       from drawer_segments where session_id = p_session and ended_at is not null and ended_at <= p_started
       order by ended_at desc limit 1),
    (select opening_cash from drawer_sessions where id = p_session))
$$;
revoke all on function session_cash_flow(uuid, timestamptz, timestamptz) from public;
revoke all on function segment_start_cash(uuid, timestamptz) from public;

create or replace function settings_get() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_dev devices%rowtype;
begin
  if jwt_device_id() is null then raise exception 'UNAUTHENTICATED' using errcode = '28000'; end if;
  select * into v_dev from devices where id = jwt_device_id();
  if not found or v_dev.revoked_at is not null then raise exception 'DEVICE_REVOKED' using errcode = '42501'; end if;
  return (select to_jsonb(t) from toko_settings t where t.toko_id = v_dev.toko_id);
end $$;
revoke all on function settings_get() from public;
grant execute on function settings_get() to authenticated;

do $mig$
declare
  d text; i int; j int;
  blk text := $blk$elsif v_entity = 'segment_handover' then
          declare s drawer_sessions%rowtype; g drawer_segments%rowtype; has_g boolean; tgt uuid; at_ts timestamptz;
                  ex bigint; cnt bigint; skip boolean;
          begin
            if exists (select 1 from drawer_segments where id = v_id) then
              v_status := 'duplicate';
            else
              select * into s from drawer_sessions where id = nullif(v_data->>'session_id','')::uuid and toko_id = v_dev.toko_id;
              if not found then
                v_status := 'rejected'; v_code := 'VALIDATION_FAILED'; v_msg := 'session not found';
              else
                tgt := case when s.status = 'merged' then s.merged_into else s.id end;
                select * into s from drawer_sessions where id = tgt;
                if s.status <> 'open' then
                  v_status := 'rejected'; v_code := 'VALIDATION_FAILED'; v_msg := 'session not open';
                else
                  at_ts := coalesce((v_data->>'occurred_at')::timestamptz, now());
                  select * into v_seq from next_seq(v_dev.toko_id);
                  select * into g from drawer_segments where session_id = tgt and ended_at is null order by started_at desc limit 1;
                  has_g := found;
                  if not has_g then
                    g.id := gen_random_uuid(); g.started_at := s.occurred_at;
                    insert into drawer_segments (id, toko_id, session_id, started_at, server_seq, change_seq)
                    values (g.id, v_dev.toko_id, tgt, g.started_at, v_seq.o_server_seq, v_seq.o_change_seq);
                  end if;
                  skip := coalesce((v_data->>'skipped_count')::boolean, false);
                  cnt := case when skip then null else (v_data->>'counted_cash')::bigint end;
                  ex := segment_start_cash(tgt, g.started_at) + session_cash_flow(tgt, g.started_at, at_ts);
                  update drawer_segments set ended_at = at_ts, expected_cash = ex, counted_cash = cnt,
                    selisih = case when cnt is null then null else cnt - ex end, skipped_count = skip,
                    handed_by = nullif(v_data->>'handed_by','')::uuid, received_by = nullif(v_data->>'received_by','')::uuid,
                    server_seq = v_seq.o_server_seq, change_seq = v_seq.o_change_seq
                  where id = g.id;
                  insert into drawer_segments (id, toko_id, session_id, started_at, received_by, server_seq, change_seq)
                  values (v_id, v_dev.toko_id, tgt, at_ts, nullif(v_data->>'received_by','')::uuid, v_seq.o_server_seq, v_seq.o_change_seq);
                  v_status := 'accepted';
                end if;
              end if;
            end if;
          end;

        elsif v_entity = 'session_close' then
          declare s drawer_sessions%rowtype; g drawer_segments%rowtype; has_g boolean; at_ts timestamptz;
                  ex bigint; cnt bigint; st bigint; seg_ex bigint;
          begin
            select * into s from drawer_sessions where id = v_id and toko_id = v_dev.toko_id;
            if not found then
              v_status := 'rejected'; v_code := 'VALIDATION_FAILED'; v_msg := 'session not found';
            elsif s.status = 'closed' then
              v_status := 'duplicate';
            elsif s.status <> 'open' then
              v_status := 'rejected'; v_code := 'VALIDATION_FAILED'; v_msg := 'session not open';
            else
              at_ts := coalesce((v_data->>'occurred_at')::timestamptz, now());
              cnt := (v_data->>'counted_cash')::bigint;
              ex := s.opening_cash + session_cash_flow(s.id, s.occurred_at, at_ts);
              select * into g from drawer_segments where session_id = s.id and ended_at is null order by started_at desc limit 1;
              has_g := found;
              select * into v_seq from next_seq(v_dev.toko_id);
              if has_g then
                seg_ex := segment_start_cash(s.id, g.started_at) + session_cash_flow(s.id, g.started_at, at_ts);
                update drawer_segments set ended_at = at_ts, expected_cash = seg_ex, counted_cash = cnt, selisih = cnt - seg_ex,
                  server_seq = v_seq.o_server_seq, change_seq = v_seq.o_change_seq where id = g.id;
              elsif not exists (select 1 from drawer_segments where session_id = s.id) then
                insert into drawer_segments (id, toko_id, session_id, started_at, ended_at, expected_cash, counted_cash, selisih, server_seq, change_seq)
                values (gen_random_uuid(), v_dev.toko_id, s.id, s.occurred_at, at_ts, ex, cnt, cnt - ex, v_seq.o_server_seq, v_seq.o_change_seq);
              end if;
              update drawer_sessions set status = 'closed', closed_by = nullif(v_data->>'closed_by','')::uuid, closed_at = at_ts,
                counted_cash = cnt, closing_denoms = v_data->'closing_denoms', expected_cash = ex, selisih = cnt - ex,
                server_seq = v_seq.o_server_seq, change_seq = v_seq.o_change_seq
              where id = s.id;
              v_status := 'accepted';
            end if;
          end;

        $blk$;
begin
  d := pg_get_functiondef('public.sync_push(uuid,text,integer,bigint,jsonb)'::regprocedure);
  if d like '%segment_handover%' then return; end if;
  i := position('elsif v_entity = ''session_close'' then' in d);
  j := position('elsif v_entity = ''sale'' then' in d);
  if i = 0 or j = 0 or j < i then raise exception 'anchor session_close/sale tidak ketemu'; end if;
  execute substr(d, 1, i - 1) || blk || substr(d, j);
end $mig$;
