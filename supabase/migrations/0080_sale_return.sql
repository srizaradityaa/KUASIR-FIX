-- MS-7.6 Retur penjualan (FR-RTR-01, BR-RTR-01..08). Diterapkan live; file ini dokumentasi.
create or replace function apply_sale_return_event(p_toko uuid, p_data jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare v_id uuid := (p_data->>'id')::uuid; v_sale sales%rowtype; v_m uuid := nullif(p_data->>'member_id','')::uuid; v_a uuid := nullif(p_data->>'approver_id','')::uuid;
  v_sess uuid := nullif(p_data->>'session_id','')::uuid; v_at timestamptz := coalesce((p_data->>'occurred_at')::timestamptz, now());
  v_to text := coalesce(p_data->>'refund_to', 'tunai'); v_days int; v_seq record; it jsonb; si sale_items%rowtype; v_prod products%rowtype;
  v_qty bigint; v_left bigint; v_qb bigint; v_amt bigint; v_share bigint; v_total bigint := 0; v_kas bigint; v_out bigint; v_sal bigint; v_cash bigint;
  v_kasbon_open bigint; v_noncash bigint; v_cond text; v_ret_id uuid := v_id; v_lid uuid; d record; v_take bigint; v_rem bigint; v_over boolean;
begin
  if exists (select 1 from sale_returns where id = v_id) then return 'duplicate'; end if;
  select * into v_sale from sales where id = (p_data->>'sale_id')::uuid and toko_id = p_toko;
  if not found then raise exception 'VALIDATION_FAILED: transaksi tidak ditemukan'; end if;
  if v_sale.kind <> 'jual' or v_sale.status <> 'completed' then raise exception 'VALIDATION_FAILED: transaksi tidak bisa diretur'; end if;
  if coalesce(trim(p_data->>'reason'), '') = '' then raise exception 'VALIDATION_FAILED: alasan wajib'; end if;
  if not exists (select 1 from drawer_sessions where id = v_sess and toko_id = p_toko) then raise exception 'VALIDATION_FAILED: sesi laci tidak dikenal'; end if;
  if v_m is null or not exists (select 1 from members where id = v_m and toko_id = p_toko) then raise exception 'VALIDATION_FAILED: pelaku tidak dikenal'; end if;
  if not (_member_perm(v_m, p_toko, 'void_return') or (v_a is not null and v_a <> v_m and _member_perm(v_a, p_toko, 'void_return'))) then
    raise exception 'PERMISSION_REQUIRED: retur perlu izin atau persetujuan PIN'; end if;
  if v_to = 'saldo' and v_sale.customer_id is null then raise exception 'VALIDATION_FAILED: retur ke saldo butuh pelanggan'; end if;
  select return_days into v_days from toko_settings where toko_id = p_toko;
  v_over := v_at > v_sale.occurred_at + make_interval(days => coalesce(v_days, 7));
  if jsonb_array_length(coalesce(p_data->'items','[]'::jsonb)) = 0 then raise exception 'VALIDATION_FAILED: tidak ada barang diretur'; end if;
  select * into v_seq from next_seq(p_toko);
  insert into sale_returns (id, toko_id, sale_id, session_id, member_id, approver_id, reason, total_refund, refund_kasbon, refund_cash, refund_saldo, refund_outside, over_time_limit, occurred_at, server_seq, change_seq)
  values (v_id, p_toko, v_sale.id, v_sess, v_m, v_a, p_data->>'reason', 0, 0, 0, 0, 0, v_over, v_at, v_seq.o_server_seq, v_seq.o_change_seq);
  for it in select * from jsonb_array_elements(p_data->'items') loop
    select * into si from sale_items where id = (it->>'sale_item_id')::uuid and sale_id = v_sale.id;
    if not found then raise exception 'VALIDATION_FAILED: baris tidak ditemukan'; end if;
    if si.is_receh_swap or (si.product_id is null and si.refill_mode = 'deposit') then raise exception 'VALIDATION_FAILED: baris ini tidak ikut diretur'; end if;
    v_qty := (it->>'qty')::bigint; v_cond := coalesce(it->>'condition', 'rak');
    if v_cond not in ('rak','rusak') then raise exception 'VALIDATION_FAILED: kondisi tidak valid'; end if;
    select si.qty - coalesce(sum(r.qty), 0) into v_left from sale_return_items r where r.sale_item_id = si.id;
    if v_qty <= 0 or v_qty > v_left then raise exception 'VALIDATION_FAILED: jumlah retur melebihi sisa'; end if;
    v_qb := round(si.qty_base::numeric * v_qty / si.qty);
    v_share := case when v_sale.subtotal > 0 then round(v_sale.discount_total::numeric * si.line_total / v_sale.subtotal) else 0 end;
    v_amt := round((si.line_total - v_share)::numeric * v_qty / si.qty);
    v_total := v_total + v_amt;
    insert into sale_return_items (id, return_id, sale_item_id, qty, qty_base, refund_amount, condition, toko_id, server_seq, change_seq)
    values (gen_random_uuid(), v_ret_id, si.id, v_qty, v_qb, v_amt, v_cond, p_toko, v_seq.o_server_seq, v_seq.o_change_seq);
    if si.product_id is not null then
      select * into v_prod from products where id = si.product_id;
      if v_prod.kind not in ('jasa','layanan') then
        insert into stock_movements (id, toko_id, product_id, qty_base, type, ref_id, unit_cost_c100, member_id, occurred_at, server_seq, change_seq)
        values (gen_random_uuid(), p_toko, si.product_id, v_qb, 'return', v_ret_id, si.cost_c100, v_m, v_at, v_seq.o_server_seq, v_seq.o_change_seq);
        update products set stock_qty = stock_qty + v_qb where id = si.product_id;
        perform stock_batches_restore(si.product_id, v_qb);
        if v_cond = 'rusak' then
          insert into stock_movements (id, toko_id, product_id, qty_base, type, ref_id, unit_cost_c100, reason, member_id, occurred_at, server_seq, change_seq)
          values (gen_random_uuid(), p_toko, si.product_id, -v_qb, 'adjust_rusak', v_ret_id, si.cost_c100, 'retur rusak', v_m, v_at, v_seq.o_server_seq, v_seq.o_change_seq);
          update products set stock_qty = stock_qty - v_qb where id = si.product_id;
          perform stock_batches_consume(si.product_id, v_qb);
        end if;
      end if;
    end if;
  end loop;
  -- BR-RTR-05: kasbon dulu, lalu uang non-tunai (di luar laci), lalu tunai laci / saldo pelanggan
  select coalesce(sum(amount),0) - coalesce((select sum(refund_kasbon) from sale_returns where sale_id = v_sale.id and id <> v_id),0) into v_kasbon_open
    from customer_ledger where sale_id = v_sale.id and account = 'kasbon' and type = 'utang';
  v_kas := least(v_total, greatest(v_kasbon_open, 0));
  select coalesce(sum(amount),0) - coalesce((select sum(refund_outside) from sale_returns where sale_id = v_sale.id and id <> v_id),0) into v_noncash
    from sale_payments where sale_id = v_sale.id and method in ('qris','transfer');
  if v_to = 'saldo' then
    v_out := 0; v_sal := v_total - v_kas; v_cash := 0;
  else
    v_out := least(v_total - v_kas, greatest(v_noncash, 0)); v_sal := 0; v_cash := v_total - v_kas - v_out;
  end if;
  update sale_returns set total_refund = v_total, refund_kasbon = v_kas, refund_outside = v_out, refund_saldo = v_sal, refund_cash = v_cash where id = v_id;
  if v_kas > 0 then
    v_lid := gen_random_uuid();
    insert into customer_ledger (id, toko_id, customer_id, account, type, amount, sale_id, member_id, approver_id, over_limit, reason, occurred_at, server_seq, change_seq)
    values (v_lid, p_toko, v_sale.customer_id, 'kasbon', 'pembalik', v_kas, v_sale.id, v_m, v_a, false, 'retur', v_at, v_seq.o_server_seq, v_seq.o_change_seq);
    update customers set kasbon_balance = kasbon_balance - v_kas where id = v_sale.customer_id;
    v_rem := v_kas;
    for d in select cl.id, cl.amount - coalesce((select sum(amount) from kasbon_allocations where debt_id = cl.id),0) as left_amt
             from customer_ledger cl where cl.sale_id = v_sale.id and cl.account = 'kasbon' and cl.type = 'utang' order by cl.occurred_at loop
      exit when v_rem <= 0;
      if d.left_amt > 0 then
        v_take := least(v_rem, d.left_amt);
        insert into kasbon_allocations (id, toko_id, payment_id, debt_id, amount) values (gen_random_uuid(), p_toko, v_lid, d.id, v_take);
        v_rem := v_rem - v_take;
      end if;
    end loop;
  end if;
  if v_sal > 0 then
    insert into customer_ledger (id, toko_id, customer_id, account, type, amount, sale_id, member_id, approver_id, over_limit, reason, occurred_at, server_seq, change_seq)
    values (gen_random_uuid(), p_toko, v_sale.customer_id, 'saldo', 'masuk', v_sal, v_sale.id, v_m, v_a, false, 'retur', v_at, v_seq.o_server_seq, v_seq.o_change_seq);
    update customers set saldo_balance = saldo_balance + v_sal where id = v_sale.customer_id;
  end if;
  update sales set has_return = true, server_seq = v_seq.o_server_seq, change_seq = v_seq.o_change_seq where id = v_sale.id;
  return 'accepted';
end $$;
revoke all on function apply_sale_return_event(uuid, jsonb) from public, anon, authenticated;

do $$ declare d text; a text;
begin
  d := pg_get_functiondef('sync_push'::regproc);
  a := E'elsif v_entity = ''void'' then';
  if position(a in d) = 0 then raise exception 'anchor1'; end if;
  d := replace(d, a, E'elsif v_entity = ''sale_return'' then\n          v_status := apply_sale_return_event(v_dev.toko_id, v_data);\n\n        ' || a);
  execute d;
  d := pg_get_functiondef('session_cash_flow'::regproc);
  a := 'from voids v where v.session_id in (select id from ids) and v.occurred_at >= p_from and (p_to is null or v.occurred_at < p_to)), 0)';
  if position(a in d) = 0 then raise exception 'anchor2'; end if;
  d := replace(d, a, a || E'\n       - coalesce((select sum(r.refund_cash) from sale_returns r where r.session_id in (select id from ids) and r.occurred_at >= p_from and (p_to is null or r.occurred_at < p_to)), 0)');
  execute d;
  -- laba rugi: HPP barang diretur dikurangkan
  d := pg_get_functiondef('report_profit_loss'::regproc);
  a := 'ret as (select coalesce(sum(i.refund_amount),0) v from sale_return_items i join sale_returns sr on sr.id = i.return_id';
  if position(a in d) = 0 then raise exception 'anchor3'; end if;
  d := replace(d, a, 'ret as (select coalesce(sum(i.refund_amount),0) v, coalesce(sum(i.qty_base * si2.cost_c100 / 100.0),0) c from sale_return_items i join sale_items si2 on si2.id = i.sale_item_id join sale_returns sr on sr.id = i.return_id');
  a := 'round((select coalesce(sum(cogs),0) from it))';
  if position(a in d) = 0 then raise exception 'anchor4'; end if;
  d := replace(d, a, 'round((select coalesce(sum(cogs),0) from it) - (select c from ret))');
  execute d;
end $$;
