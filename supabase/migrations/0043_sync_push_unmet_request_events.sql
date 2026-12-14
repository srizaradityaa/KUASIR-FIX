-- Temuan baru (turunan #13): entity unmet_request_events ditolak sync_push (UNSUPPORTED_ENTITY).
-- Lagipula baris unmet_requests baru tak pernah dibuat di server (cabang master hanya UPDATE
-- baris yg sudah ada), jadi FK request_id akan gagal. Fix: event ini membawa `request`
-- ({nama, est_price}); server membuat baris request bila belum ada, lalu event-nya.
-- Patch dilakukan atas definisi sync_push yg hidup (pg_get_functiondef) agar tak menyalin ulang fungsi.
do $mig$
declare
  d text; d2 text;
  anchor text := E'        else\n          v_status := ''rejected''; v_code := ''UNSUPPORTED_ENTITY''';
  branch text := E'        elsif v_entity = ''unmet_request_events'' then
          if exists (select 1 from unmet_request_events where id = v_id) then
            v_status := ''duplicate'';
          else
            select * into v_seq from next_seq(v_dev.toko_id);
            insert into unmet_requests (id, toko_id, nama, est_price, change_seq)
            values ((v_data->>''request_id'')::uuid, v_dev.toko_id, coalesce(v_data->''request''->>''nama'', ''Barang dicari''),
                    nullif(v_data->''request''->>''est_price'','''')::bigint, v_seq.o_change_seq)
            on conflict (id) do nothing;
            if not exists (select 1 from unmet_requests where id = (v_data->>''request_id'')::uuid and toko_id = v_dev.toko_id) then
              v_status := ''rejected''; v_code := ''VALIDATION_FAILED''; v_msg := ''request not found'';
            else
              insert into unmet_request_events (id, toko_id, request_id, qty, customer_id, customer_name, photo_key, member_id, occurred_at, server_seq, change_seq)
              values (v_id, v_dev.toko_id, (v_data->>''request_id'')::uuid, coalesce((v_data->>''qty'')::bigint, 1),
                      nullif(v_data->>''customer_id'','''')::uuid, v_data->>''customer_name'', v_data->>''photo_key'',
                      nullif(v_data->>''member_id'','''')::uuid, coalesce((v_data->>''occurred_at'')::timestamptz, now()),
                      v_seq.o_server_seq, v_seq.o_change_seq);
              v_status := ''accepted'';
            end if;
          end if;

';
begin
  d := pg_get_functiondef('public.sync_push(uuid,text,integer,bigint,jsonb)'::regprocedure);
  if d like '%unmet_request_events%' then return; end if; -- sudah dipatch
  if position(anchor in d) = 0 then raise exception 'anchor UNSUPPORTED_ENTITY tidak ketemu'; end if;
  d2 := replace(d, anchor, branch || anchor);
  execute d2;
end $mig$;
