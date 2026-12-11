-- MS-3.4 (FR-SYN-01, FR-SYN-04, BR-OFF-10, BR-TOK-05):
--
-- 1) sync_push() TOKO_LOCKED ditolak tanpa kecuali, padahal BR-OFF-11/BR-TOK-05 hanya izinkan
--    tolak utk catatan dibuat SETELAH perangkat tahu toko terkunci. Perangkat yg kontak
--    terakhirnya (last_seen_at, nilai SEBELUM update turn ini) sebelum locked_at belum tahu
--    -> harus tetap diterima (TS-SYN-17).
-- 2) apply_sale_event() AC2 FR-SYN-04: bila jam_berubah terdeteksi, occurred_at/business_date
--    pakai waktu diterima server (now()), bukan waktu klien yg jamnya sudah tak bisa dipercaya
--    (sebelumnya selalu pakai waktu klien apa adanya, bahkan saat ditandai jam_berubah).
--
-- Diuji langsung (rollback-wrapped): (a) jam_berubah -> occurred_at = waktu server, bukan
-- waktu klien 10 hari lalu yg dikirim; (b) toko terkunci + device blm kontak sejak lock ->
-- diterima; (c) toko terkunci + device sudah kontak setelah lock -> tetap TOKO_LOCKED.

create or replace function sync_push(
  device_id uuid, app_version text default null, pending_outbox int default null,
  clock_offset_ms bigint default null, records jsonb default '[]'::jsonb
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_dev devices%rowtype;
  v_toko tokos%rowtype;
  v_rec jsonb;
  v_kind text; v_entity text; v_data jsonb; v_id uuid;
  v_results jsonb := '[]'::jsonb;
  v_status text; v_code text; v_msg text; v_review text;
  v_seq record;
  v_item jsonb; v_pay jsonb; v_adj jsonb;
  v_existing_open uuid;
  v_customer customers%rowtype;
  v_old jsonb; v_table text; v_row_id uuid; v_field text; v_new_value jsonb; v_coltype text;
  v_remaining bigint; v_debt record; v_take bigint;
  v_sale_out record;
begin
  if jwt_device_id() is null or jwt_device_id() <> device_id then
    raise exception 'UNAUTHENTICATED' using errcode = '28000';
  end if;
  select * into v_dev from devices d where d.id = device_id;
  if not found or v_dev.revoked_at is not null then
    raise exception 'DEVICE_REVOKED' using errcode = '42501';
  end if;
  select * into v_toko from tokos where id = v_dev.toko_id;
  -- BR-TOK-05/BR-OFF-11: tolak hanya bila perangkat sudah kontak server SEJAK toko dikunci.
  if v_toko.status = 'terkunci' and v_toko.locked_at is not null
     and v_dev.last_seen_at is not null and v_dev.last_seen_at >= v_toko.locked_at then
    raise exception 'TOKO_LOCKED' using errcode = '42501';
  end if;

  update devices set last_seen_at = now(),
    app_version = coalesce(sync_push.app_version, devices.app_version),
    pending_outbox = coalesce(sync_push.pending_outbox, devices.pending_outbox),
    clock_offset_ms = coalesce(sync_push.clock_offset_ms, devices.clock_offset_ms)
  where id = device_id;

  if jsonb_array_length(records) > 50 then
    raise exception 'VALIDATION_FAILED: batch > 50' using errcode = '22023';
  end if;

  for v_rec in select * from jsonb_array_elements(records) loop
    v_status := null; v_code := null; v_msg := null; v_review := null;
    begin
      v_kind := v_rec ->> 'kind';

      if v_kind = 'master' then
        v_id := (v_rec ->> 'id')::uuid;
        v_table := v_rec ->> 'table';
        v_row_id := (v_rec ->> 'row_id')::uuid;
        v_field := v_rec ->> 'field';
        v_new_value := v_rec -> 'new_value';

        if exists (select 1 from master_changes where id = v_id) then
          v_status := 'duplicate';
        else
          select * into v_seq from next_seq(v_dev.toko_id);
          insert into master_changes (id, toko_id, table_name, row_id, field, old_value, new_value, member_id, device_id, occurred_at, server_seq, applied)
          values (v_id, v_dev.toko_id, v_table, v_row_id, v_field, null, v_new_value, nullif(v_rec->>'member_id','')::uuid, device_id, coalesce((v_rec->>'occurred_at')::timestamptz, now()), v_seq.o_server_seq, true);
          if v_field <> '*' and v_table = any(array['products','categories','members','devices','drawers','customers','suppliers','consignors','ppob_providers','expense_categories','toko_settings','product_units','price_tiers']) then
            select format_type(atttypid, atttypmod) into v_coltype
              from pg_attribute where attrelid = v_table::regclass and attname = v_field and not attisdropped;
            if v_coltype is not null then
              execute format('update %I set %I = ($1)::%s, change_seq = $2 where id = $3', v_table, v_field, v_coltype)
                using (v_new_value #>> '{}'), v_seq.o_change_seq, v_row_id;
            end if;
          end if;
          v_status := 'accepted';
        end if;

      elsif v_kind = 'event' and (v_rec -> 'data' ->> 'id') is not null then
        v_data := v_rec -> 'data';
        v_entity := v_rec ->> 'entity';
        v_id := (v_data ->> 'id')::uuid;

        if v_entity = 'session_open' then
          if exists (select 1 from drawer_sessions where id = v_id) then
            v_status := 'duplicate';
          else
            select id into v_existing_open from drawer_sessions
              where drawer_id = (v_data->>'drawer_id')::uuid and status = 'open' limit 1;
            select * into v_seq from next_seq(v_dev.toko_id);
            if v_existing_open is not null then
              insert into drawer_sessions (id, toko_id, drawer_id, opened_by, opened_device_id, occurred_at, opening_cash, opening_denoms, merged_into, status, received_at, server_seq, change_seq)
              values (v_id, v_dev.toko_id, (v_data->>'drawer_id')::uuid, (v_data->>'opened_by')::uuid, device_id,
                      coalesce((v_data->>'occurred_at')::timestamptz, now()), (v_data->>'opening_cash')::bigint,
                      v_data->'opening_denoms', v_existing_open, 'merged', now(), v_seq.o_server_seq, v_seq.o_change_seq);
              v_status := 'merged';
            else
              insert into drawer_sessions (id, toko_id, drawer_id, opened_by, opened_device_id, occurred_at, opening_cash, opening_denoms, status, received_at, server_seq, change_seq)
              values (v_id, v_dev.toko_id, (v_data->>'drawer_id')::uuid, (v_data->>'opened_by')::uuid, device_id,
                      coalesce((v_data->>'occurred_at')::timestamptz, now()), (v_data->>'opening_cash')::bigint,
                      v_data->'opening_denoms', 'open', now(), v_seq.o_server_seq, v_seq.o_change_seq);
              v_status := 'accepted';
            end if;
          end if;

        elsif v_entity = 'session_close' then
          if not exists (select 1 from drawer_sessions where id = v_id) then
            v_status := 'rejected'; v_code := 'VALIDATION_FAILED'; v_msg := 'session not found';
          else
            select * into v_seq from next_seq(v_dev.toko_id);
            update drawer_sessions set status = 'closed', closed_by = (v_data->>'closed_by')::uuid,
              closed_at = coalesce((v_data->>'occurred_at')::timestamptz, now()),
              counted_cash = (v_data->>'counted_cash')::bigint, closing_denoms = v_data->'closing_denoms',
              expected_cash = coalesce((v_data->>'expected_cash')::bigint, opening_cash),
              selisih = (v_data->>'counted_cash')::bigint - coalesce((v_data->>'expected_cash')::bigint, opening_cash),
              server_seq = v_seq.o_server_seq, change_seq = v_seq.o_change_seq
            where id = v_id;
            v_status := 'accepted';
          end if;

        elsif v_entity = 'sale' then
          select * into v_sale_out from apply_sale_event(
            v_dev.toko_id, device_id, v_id, v_data, coalesce((v_rec->>'bypass_invariant')::boolean,false),
            v_dev.clock_offset_ms, sync_push.clock_offset_ms);
          v_status := v_sale_out.o_status;
          v_review := v_sale_out.o_review;

        elsif v_entity = 'cash_entry' then
          if exists (select 1 from cash_entries where id = v_id) then
            v_status := 'duplicate';
          else
            select * into v_seq from next_seq(v_dev.toko_id);
            insert into cash_entries (id, toko_id, session_id, segment_id, direction, category, expense_category_id,
              amount, description, transfer_id, ref_id, photo_key, member_id, approver_id, occurred_at, server_seq, change_seq)
            values (v_id, v_dev.toko_id, nullif(v_data->>'session_id','')::uuid, nullif(v_data->>'segment_id','')::uuid,
              (v_data->>'direction')::smallint, v_data->>'category', nullif(v_data->>'expense_category_id','')::uuid,
              (v_data->>'amount')::bigint, v_data->>'description', nullif(v_data->>'transfer_id','')::uuid,
              nullif(v_data->>'ref_id','')::uuid, v_data->>'photo_key', (v_data->>'member_id')::uuid,
              nullif(v_data->>'approver_id','')::uuid, coalesce((v_data->>'occurred_at')::timestamptz, now()),
              v_seq.o_server_seq, v_seq.o_change_seq);
            if v_data->>'category' = 'ambil_pemilik' then
              insert into owner_entries (id, toko_id, type, amount, cash_entry_id, note, occurred_at, server_seq, change_seq)
              values (gen_random_uuid(), v_dev.toko_id, 'ambil_pribadi', (v_data->>'amount')::bigint, v_id,
                v_data->>'description', coalesce((v_data->>'occurred_at')::timestamptz, now()), v_seq.o_server_seq, v_seq.o_change_seq);
            end if;
            v_status := 'accepted';
          end if;

        elsif v_entity = 'customer_ledger' then
          if exists (select 1 from customer_ledger where id = v_id) then
            v_status := 'duplicate';
          else
            select * into v_customer from customers where id = (v_data->>'customer_id')::uuid;
            if not found then
              v_status := 'rejected'; v_code := 'VALIDATION_FAILED'; v_msg := 'customer not found';
            else
              select * into v_seq from next_seq(v_dev.toko_id);
              insert into customer_ledger (id, toko_id, customer_id, account, type, amount, sale_id, session_id,
                applies_to, due_date, method, container_product_id, member_id, approver_id, over_limit, occurred_at, server_seq, change_seq)
              values (v_id, v_dev.toko_id, v_customer.id, v_data->>'account', v_data->>'type', (v_data->>'amount')::bigint,
                nullif(v_data->>'sale_id','')::uuid, nullif(v_data->>'session_id','')::uuid, nullif(v_data->>'applies_to','')::uuid,
                nullif(v_data->>'due_date','')::date, v_data->>'method', nullif(v_data->>'container_product_id','')::uuid,
                (v_data->>'member_id')::uuid, nullif(v_data->>'approver_id','')::uuid, false,
                coalesce((v_data->>'occurred_at')::timestamptz, now()), v_seq.o_server_seq, v_seq.o_change_seq);

              if v_data->>'account' = 'kasbon' then
                if v_data->>'type' = 'utang' then
                  update customers set kasbon_balance = kasbon_balance + (v_data->>'amount')::bigint where id = v_customer.id;
                elsif v_data->>'type' in ('bayar','pemutihan') then
                  update customers set kasbon_balance = kasbon_balance - (v_data->>'amount')::bigint where id = v_customer.id;
                  if v_data->>'type' = 'bayar' and nullif(v_data->>'applies_to','') is null then
                    v_remaining := (v_data->>'amount')::bigint;
                    for v_debt in select id, amount - coalesce((select sum(amount) from kasbon_allocations where debt_id = cl.id),0) as left_amt
                      from customer_ledger cl where cl.customer_id = v_customer.id and cl.account='kasbon' and cl.type='utang'
                      order by occurred_at loop
                      exit when v_remaining <= 0;
                      if v_debt.left_amt > 0 then
                        v_take := least(v_remaining, v_debt.left_amt);
                        insert into kasbon_allocations (id, toko_id, payment_id, debt_id, amount)
                        values (gen_random_uuid(), v_dev.toko_id, v_id, v_debt.id, v_take);
                        v_remaining := v_remaining - v_take;
                      end if;
                    end loop;
                  end if;
                end if;
              elsif v_data->>'account' = 'saldo' then
                if v_data->>'type' = 'masuk' then
                  update customers set saldo_balance = saldo_balance + (v_data->>'amount')::bigint where id = v_customer.id;
                else
                  update customers set saldo_balance = saldo_balance - (v_data->>'amount')::bigint where id = v_customer.id;
                end if;
              elsif v_data->>'account' = 'deposit' then
                if v_data->>'type' = 'terima' then
                  update customers set deposit_balance = deposit_balance + (v_data->>'amount')::bigint where id = v_customer.id;
                else
                  update customers set deposit_balance = deposit_balance - (v_data->>'amount')::bigint where id = v_customer.id;
                end if;
              end if;
              v_status := 'accepted';
            end if;
          end if;

        else
          v_status := 'rejected'; v_code := 'UNSUPPORTED_ENTITY'; v_msg := format('entity %s belum didukung sync_push', v_entity);
        end if;
      else
        v_status := 'rejected'; v_code := 'VALIDATION_FAILED'; v_msg := 'record tanpa kind/id yang dikenal';
      end if;

    exception when others then
      v_status := 'rejected';
      v_code := split_part(sqlerrm, ':', 1);
      v_msg := sqlerrm;
      insert into client_errors (id, toko_id, device_id, app_version, message, context, occurred_at)
      values (gen_random_uuid(), v_dev.toko_id, device_id, sync_push.app_version, sqlerrm, jsonb_build_object('record', v_rec), now());
      insert into sync_rejections (id, toko_id, device_id, record_id, entity, code, message, payload, created_at)
      values (gen_random_uuid(), v_dev.toko_id, device_id, coalesce(v_id, gen_random_uuid()), coalesce(v_entity,v_kind), v_code, v_msg, v_rec, now());
    end;

    v_results := v_results || jsonb_build_object('id', v_id, 'status', v_status, 'code', v_code, 'message', v_msg, 'review_flag', v_review);
  end loop;

  return jsonb_build_object('results', v_results, 'server_time', now());
end $$;
revoke all on function sync_push(uuid, text, int, bigint, jsonb) from public;
grant execute on function sync_push(uuid, text, int, bigint, jsonb) to authenticated;

create or replace function apply_sale_event(
  p_toko_id uuid, p_device_id uuid, p_id uuid, p_data jsonb, p_bypass_invariant boolean,
  p_old_clock_offset_ms bigint, p_new_clock_offset_ms bigint,
  out o_status text, out o_review text
) language plpgsql security definer set search_path = public as $$
declare
  v_seq record;
  v_item jsonb; v_pay jsonb; v_adj jsonb; v_member members%rowtype;
  v_sum_lines bigint; v_sum_pay bigint; v_sum_tosaldo bigint; v_calc_total bigint;
  v_receipt text; v_occurred_at timestamptz;
begin
  o_review := null;
  if exists (select 1 from sales where id = p_id) then
    o_status := 'duplicate';
    return;
  end if;

  select coalesce(sum((it->>'line_total')::bigint),0) into v_sum_lines
    from jsonb_array_elements(coalesce(p_data->'items','[]'::jsonb)) it;
  v_calc_total := v_sum_lines - coalesce((p_data->>'discount_total')::bigint,0) + coalesce((p_data->>'adjustments_total')::bigint,0);
  if v_calc_total <> coalesce((p_data->>'total')::bigint,0) and not p_bypass_invariant then
    raise exception 'INVARIANT_VIOLATION: total mismatch' using errcode = '22023';
  end if;
  select coalesce(sum((p->>'amount')::bigint),0) into v_sum_pay
    from jsonb_array_elements(coalesce(p_data->'payments','[]'::jsonb)) p;
  select coalesce(sum((a->>'amount')::bigint),0) into v_sum_tosaldo
    from jsonb_array_elements(coalesce(p_data->'adjustments','[]'::jsonb)) a where a->>'type' = 'ke_saldo';
  if not p_bypass_invariant then
    if p_data->>'kind' = 'pesanan' then
      if v_sum_pay > coalesce((p_data->>'total')::bigint,0) then
        raise exception 'INVARIANT_VIOLATION: dp exceeds total' using errcode = '22023';
      end if;
    elsif v_sum_pay <> coalesce((p_data->>'total')::bigint,0) + v_sum_tosaldo then
      raise exception 'INVARIANT_VIOLATION: payments mismatch' using errcode = '22023';
    end if;
  end if;

  for v_item in select * from jsonb_array_elements(coalesce(p_data->'items','[]'::jsonb)) loop
    if nullif(v_item->>'approver_id','') is not null then
      select * into v_member from members where id = (v_item->>'approver_id')::uuid;
      if not found or not v_member.active or
         (v_member.role <> 'pemilik'
          and not coalesce((v_member.permissions->>'price_override')::boolean,false)
          and not coalesce((v_member.permissions->>'discount')::boolean,false)) then
        if o_review is null or position('penyetuju_tidak_sah' in o_review) = 0 then
          o_review := coalesce(o_review || ',', '') || 'penyetuju_tidak_sah';
        end if;
      end if;
    end if;
  end loop;

  if p_old_clock_offset_ms is not null and p_new_clock_offset_ms is not null
     and abs(p_old_clock_offset_ms - p_new_clock_offset_ms) > 300000 then
    o_review := coalesce(o_review || ',', '') || 'jam_berubah';
  end if;

  if nullif(p_data->>'session_id','') is not null
     and exists (select 1 from drawer_sessions where id = (p_data->>'session_id')::uuid and status = 'merged') then
    o_review := coalesce(o_review || ',', '') || 'sesi_digabung';
  end if;

  -- FR-SYN-04 AC2: jam berubah -> pakai waktu server terima, bukan waktu klien (tak lagi bisa dipercaya).
  v_occurred_at := coalesce((p_data->>'occurred_at')::timestamptz, now());
  if o_review is not null and position('jam_berubah' in o_review) > 0 then
    v_occurred_at := now();
  end if;

  select * into v_seq from next_seq(p_toko_id);
  v_receipt := p_data->>'receipt_no';

  begin
    insert into sales (id, toko_id, session_id, segment_id, device_id, member_id, receipt_no, customer_id,
      buyer_name, note, kind, order_id, subtotal, discount_total, adjustments_total, tax_amount, total,
      cash_received, change_given, price_list_id, status, review_flag, clock_suspect, occurred_at, device_time,
      business_date, server_seq, change_seq)
    values (p_id, p_toko_id, nullif(p_data->>'session_id','')::uuid, nullif(p_data->>'segment_id','')::uuid,
      p_device_id, (p_data->>'member_id')::uuid, v_receipt, nullif(p_data->>'customer_id','')::uuid,
      p_data->>'buyer_name', p_data->>'note', coalesce(p_data->>'kind','jual'), nullif(p_data->>'order_id','')::uuid,
      v_sum_lines, coalesce((p_data->>'discount_total')::bigint,0), coalesce((p_data->>'adjustments_total')::bigint,0),
      coalesce((p_data->>'tax_amount')::bigint,0), (p_data->>'total')::bigint,
      coalesce((p_data->>'cash_received')::bigint,0), coalesce((p_data->>'change_given')::bigint,0),
      nullif(p_data->>'price_list_id','')::uuid, 'completed', o_review,
      o_review is not null and position('jam_berubah' in o_review) > 0,
      v_occurred_at, (p_data->>'device_time')::timestamptz,
      v_occurred_at::date, v_seq.o_server_seq, v_seq.o_change_seq);
  exception when unique_violation then
    v_receipt := v_receipt || '-R';
    o_review := coalesce(o_review || ',', '') || 'struk_bentrok';
    insert into sales (id, toko_id, session_id, segment_id, device_id, member_id, receipt_no, customer_id,
      buyer_name, note, kind, order_id, subtotal, discount_total, adjustments_total, tax_amount, total,
      cash_received, change_given, price_list_id, status, review_flag, clock_suspect, occurred_at, device_time,
      business_date, server_seq, change_seq)
    values (p_id, p_toko_id, nullif(p_data->>'session_id','')::uuid, nullif(p_data->>'segment_id','')::uuid,
      p_device_id, (p_data->>'member_id')::uuid, v_receipt, nullif(p_data->>'customer_id','')::uuid,
      p_data->>'buyer_name', p_data->>'note', coalesce(p_data->>'kind','jual'), nullif(p_data->>'order_id','')::uuid,
      v_sum_lines, coalesce((p_data->>'discount_total')::bigint,0), coalesce((p_data->>'adjustments_total')::bigint,0),
      coalesce((p_data->>'tax_amount')::bigint,0), (p_data->>'total')::bigint,
      coalesce((p_data->>'cash_received')::bigint,0), coalesce((p_data->>'change_given')::bigint,0),
      nullif(p_data->>'price_list_id','')::uuid, 'completed', o_review,
      o_review is not null and position('jam_berubah' in o_review) > 0,
      v_occurred_at, (p_data->>'device_time')::timestamptz,
      v_occurred_at::date, v_seq.o_server_seq, v_seq.o_change_seq);
  end;

  for v_item in select * from jsonb_array_elements(coalesce(p_data->'items','[]'::jsonb)) loop
    insert into sale_items (id, sale_id, toko_id, product_id, unit_id, free_name, qty, qty_base, unit_price,
      price_source, discount, line_total, cost_c100, is_receh_swap, refill_mode, entered_by_amount, approver_id,
      server_seq, change_seq)
    values (coalesce((v_item->>'id')::uuid, gen_random_uuid()), p_id, p_toko_id, nullif(v_item->>'product_id','')::uuid,
      nullif(v_item->>'unit_id','')::uuid, v_item->>'free_name', (v_item->>'qty')::bigint,
      coalesce((v_item->>'qty_base')::bigint, (v_item->>'qty')::bigint), (v_item->>'unit_price')::bigint,
      v_item->>'price_source', coalesce((v_item->>'discount')::bigint,0), (v_item->>'line_total')::bigint,
      (select current_cost_c100 from products where id = nullif(v_item->>'product_id','')::uuid),
      coalesce((v_item->>'is_receh_swap')::boolean,false), v_item->>'refill_mode',
      coalesce((v_item->>'entered_by_amount')::boolean,false), nullif(v_item->>'approver_id','')::uuid,
      v_seq.o_server_seq, v_seq.o_change_seq);
    if nullif(v_item->>'product_id','') is not null then
      insert into stock_movements (id, toko_id, product_id, qty_base, type, ref_id, member_id, occurred_at, server_seq, change_seq)
      values (gen_random_uuid(), p_toko_id, (v_item->>'product_id')::uuid,
        -coalesce((v_item->>'qty_base')::bigint,(v_item->>'qty')::bigint), 'sale', p_id,
        (p_data->>'member_id')::uuid, v_occurred_at,
        v_seq.o_server_seq, v_seq.o_change_seq);
      update products set stock_qty = stock_qty - coalesce((v_item->>'qty_base')::bigint,(v_item->>'qty')::bigint)
        where id = (v_item->>'product_id')::uuid;
    end if;
  end loop;

  for v_pay in select * from jsonb_array_elements(coalesce(p_data->'payments','[]'::jsonb)) loop
    insert into sale_payments (id, sale_id, toko_id, method, amount, account_id, confirmed_by, reference, stage,
      server_seq, change_seq)
    values (coalesce((v_pay->>'id')::uuid, gen_random_uuid()), p_id, p_toko_id, v_pay->>'method', (v_pay->>'amount')::bigint,
      nullif(v_pay->>'account_id','')::uuid, nullif(v_pay->>'confirmed_by','')::uuid, v_pay->>'reference', v_pay->>'stage',
      v_seq.o_server_seq, v_seq.o_change_seq);
  end loop;

  for v_adj in select * from jsonb_array_elements(coalesce(p_data->'adjustments','[]'::jsonb)) loop
    insert into sale_adjustments (id, sale_id, toko_id, type, amount, account, reason, server_seq, change_seq)
    values (coalesce((v_adj->>'id')::uuid, gen_random_uuid()), p_id, p_toko_id, v_adj->>'type', (v_adj->>'amount')::bigint,
      v_adj->>'account', v_adj->>'reason', v_seq.o_server_seq, v_seq.o_change_seq);
  end loop;

  o_status := 'accepted';
end $$;
