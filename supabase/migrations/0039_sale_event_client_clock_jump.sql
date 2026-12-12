-- Temuan #27: p_old/p_new_clock_offset_ms (devices.clock_offset_ms lama vs param ronde ini)
-- bisa SAMA PERSIS kalau device tak kontak server di antara 2 ronde sync (offline lama,
-- TS-SYN-13: offline->ubah jam->jual->sync) -- jadi deteksi jam_berubah gagal pd kasus nyata
-- yg justru jadi demo wajibnya. Fix: tambah client_clock_jumped, diukur DEVICE pakai jangkar
-- performance.now() (monoton, tahan thdp jam sistem diubah manual) di db.js/detectClockJump(),
-- dikirim per-kejadian jual (bukan dibandingkan di server dari 2 nilai offset yg bisa beku).
-- Perbandingan offset lama dipertahankan sbg cadangan (OR), bukan dihapus.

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

  -- Temuan #27: p_old/p_new_clock_offset_ms bisa SAMA (beku) kalau device tak kontak
  -- server di antara 2 ronde sync (offline lama) -- jadi tak cukup diandalkan sendirian.
  -- client_clock_jumped diukur device pakai jangkar performance.now() (monoton, tahan thdp
  -- jam sistem diubah manual), dikirim per-kejadian jual -- deteksi jadi independen dr round-trip.
  if coalesce((p_data->>'client_clock_jumped')::boolean, false)
     or (p_old_clock_offset_ms is not null and p_new_clock_offset_ms is not null
         and abs(p_old_clock_offset_ms - p_new_clock_offset_ms) > 300000) then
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
