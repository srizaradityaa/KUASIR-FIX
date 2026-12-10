-- Bug kritis ditemukan saat uji MS-3.2: sync_pull() (0015) melakukan
-- `where toko_id = $1 and server_seq > $2` thd SEMUA tabel di v_tables, tapi 9 dari 24 tabel
-- baris-anak tak pernah diberi kolom toko_id/server_seq (sale_items, sale_payments,
-- sale_adjustments, sale_return_items, purchase_items, drawer_segments tak punya toko_id MAUPUN
-- server_seq; kasbon_allocations & qris_reconciliations punya toko_id tapi tak punya server_seq).
-- Ini membuat sync_pull() GAGAL TOTAL (error kolom tak ada) sejak pertama kali dipanggil --
-- tak pernah ketahuan krn semua tabel masih 0 baris. Perbaiki dgn menambah kolom (pola sama
-- dgn tabel sinkron lain) + isi dari induk, lalu isi apply_sale_event utk baris sale_*.

alter table drawer_segments add column if not exists toko_id uuid references tokos(id) on delete cascade;
alter table drawer_segments add column if not exists server_seq bigint;
alter table drawer_segments add column if not exists change_seq bigint not null default 0;
update drawer_segments s set toko_id = ds.toko_id from drawer_sessions ds where ds.id = s.session_id and s.toko_id is null;

alter table purchase_items add column if not exists toko_id uuid references tokos(id) on delete cascade;
alter table purchase_items add column if not exists server_seq bigint;
alter table purchase_items add column if not exists change_seq bigint not null default 0;
update purchase_items i set toko_id = p.toko_id from purchases p where p.id = i.purchase_id and i.toko_id is null;

alter table sale_adjustments add column if not exists toko_id uuid references tokos(id) on delete cascade;
alter table sale_adjustments add column if not exists server_seq bigint;
alter table sale_adjustments add column if not exists change_seq bigint not null default 0;
update sale_adjustments a set toko_id = s.toko_id from sales s where s.id = a.sale_id and a.toko_id is null;

alter table sale_items add column if not exists toko_id uuid references tokos(id) on delete cascade;
alter table sale_items add column if not exists server_seq bigint;
alter table sale_items add column if not exists change_seq bigint not null default 0;
update sale_items i set toko_id = s.toko_id from sales s where s.id = i.sale_id and i.toko_id is null;

alter table sale_payments add column if not exists toko_id uuid references tokos(id) on delete cascade;
alter table sale_payments add column if not exists server_seq bigint;
alter table sale_payments add column if not exists change_seq bigint not null default 0;
update sale_payments p set toko_id = s.toko_id from sales s where s.id = p.sale_id and p.toko_id is null;

alter table sale_return_items add column if not exists toko_id uuid references tokos(id) on delete cascade;
alter table sale_return_items add column if not exists server_seq bigint;
alter table sale_return_items add column if not exists change_seq bigint not null default 0;
update sale_return_items i set toko_id = r.toko_id from sale_returns r where r.id = i.return_id and i.toko_id is null;

alter table supplier_return_items add column if not exists toko_id uuid references tokos(id) on delete cascade;
alter table supplier_return_items add column if not exists server_seq bigint;
alter table supplier_return_items add column if not exists change_seq bigint not null default 0;
update supplier_return_items i set toko_id = r.toko_id from supplier_returns r where r.id = i.return_id and i.toko_id is null;

alter table kasbon_allocations add column if not exists server_seq bigint;
alter table kasbon_allocations add column if not exists change_seq bigint not null default 0;

alter table qris_reconciliations add column if not exists server_seq bigint;
alter table qris_reconciliations add column if not exists change_seq bigint not null default 0;

-- apply_sale_event: isi toko_id/server_seq/change_seq pd sale_items & sale_payments & sale_adjustments
-- (satu v_seq yg sama dgn baris sales induknya, sama spt pola stock_movements yg sudah ada).
create or replace function apply_sale_event(
  p_toko_id uuid, p_device_id uuid, p_id uuid, p_data jsonb, p_bypass_invariant boolean,
  p_old_clock_offset_ms bigint, p_new_clock_offset_ms bigint,
  out o_status text, out o_review text
) language plpgsql security definer set search_path = public as $$
declare
  v_seq record;
  v_item jsonb; v_pay jsonb; v_adj jsonb; v_member members%rowtype;
  v_sum_lines bigint; v_sum_pay bigint; v_sum_tosaldo bigint; v_calc_total bigint;
  v_receipt text;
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
      coalesce((p_data->>'occurred_at')::timestamptz, now()), (p_data->>'device_time')::timestamptz,
      coalesce((p_data->>'occurred_at')::timestamptz, now())::date, v_seq.o_server_seq, v_seq.o_change_seq);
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
      coalesce((p_data->>'occurred_at')::timestamptz, now()), (p_data->>'device_time')::timestamptz,
      coalesce((p_data->>'occurred_at')::timestamptz, now())::date, v_seq.o_server_seq, v_seq.o_change_seq);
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
        (p_data->>'member_id')::uuid, coalesce((p_data->>'occurred_at')::timestamptz, now()),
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
