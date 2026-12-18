-- MS-7.5 Pembatalan (FR-VOD-01, BR-VOD-01, BR-RTR-02). Diterapkan live; file ini dokumentasi.
create or replace function stock_batches_restore(p_product uuid, p_qty bigint) returns void
language plpgsql security definer set search_path = public as $$
declare b record; v_left bigint := p_qty; v_take bigint;
begin
  for b in select id, qty_in - qty_remaining as room from stock_batches where product_id = p_product and qty_in > qty_remaining order by expiry_date asc nulls last, id loop
    exit when v_left <= 0;
    v_take := least(v_left, b.room);
    update stock_batches set qty_remaining = qty_remaining + v_take where id = b.id;
    v_left := v_left - v_take;
  end loop;
end $$;

create or replace function apply_void_event(p_toko uuid, p_data jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare v_id uuid := (p_data->>'id')::uuid; v_sale sales%rowtype; v_m uuid := nullif(p_data->>'member_id','')::uuid; v_a uuid := nullif(p_data->>'approver_id','')::uuid;
  v_sess uuid := nullif(p_data->>'session_id','')::uuid; v_at timestamptz := coalesce((p_data->>'occurred_at')::timestamptz, now());
  v_seq record; l record; mv record; v_sign int; v_saldo bigint; v_cash bigint;
begin
  if exists (select 1 from voids where id = v_id) then return 'duplicate'; end if;
  select * into v_sale from sales where id = (p_data->>'sale_id')::uuid and toko_id = p_toko;
  if not found then raise exception 'VALIDATION_FAILED: transaksi tidak ditemukan'; end if;
  if v_sale.kind <> 'jual' then raise exception 'VALIDATION_FAILED: pesanan dibatalkan lewat pembatalan pesanan'; end if;
  if v_sale.status = 'voided' then raise exception 'VALIDATION_FAILED: sudah dibatalkan'; end if;
  if v_sale.has_return then raise exception 'VALIDATION_FAILED: sudah ada retur'; end if;
  if coalesce(trim(p_data->>'reason'), '') = '' then raise exception 'VALIDATION_FAILED: alasan wajib'; end if;
  if not exists (select 1 from drawer_sessions where id = v_sess and toko_id = p_toko) then raise exception 'VALIDATION_FAILED: sesi laci tidak dikenal'; end if;
  if v_m is null or not exists (select 1 from members where id = v_m and toko_id = p_toko) then raise exception 'VALIDATION_FAILED: pelaku tidak dikenal'; end if;
  if not (_member_perm(v_m, p_toko, 'void_return') or (v_a is not null and v_a <> v_m and _member_perm(v_a, p_toko, 'void_return'))) then
    raise exception 'PERMISSION_REQUIRED: pembatalan perlu izin atau persetujuan PIN'; end if;
  select * into v_seq from next_seq(p_toko);
  v_cash := v_sale.cash_received - v_sale.change_given;
  select coalesce(sum(amount),0) into v_saldo from sale_payments where sale_id = v_sale.id and method = 'saldo';
  insert into voids (id, toko_id, sale_id, session_id, member_id, approver_id, reason, refund_cash, refund_saldo, occurred_at, server_seq, change_seq)
  values (v_id, p_toko, v_sale.id, v_sess, v_m, v_a, p_data->>'reason', v_cash, v_saldo, v_at, v_seq.o_server_seq, v_seq.o_change_seq);
  update sales set status = 'voided', server_seq = v_seq.o_server_seq, change_seq = v_seq.o_change_seq where id = v_sale.id;
  -- stok (termasuk wadah/titipan): balikkan setiap mutasi penjualan
  for mv in select product_id, qty_base from stock_movements where ref_id = v_sale.id and type in ('sale','container_in') loop
    insert into stock_movements (id, toko_id, product_id, qty_base, type, ref_id, member_id, occurred_at, server_seq, change_seq)
    values (gen_random_uuid(), p_toko, mv.product_id, -mv.qty_base, 'void', v_sale.id, v_m, v_at, v_seq.o_server_seq, v_seq.o_change_seq);
    update products set stock_qty = stock_qty - mv.qty_base where id = mv.product_id;
    if mv.qty_base < 0 then perform stock_batches_restore(mv.product_id, -mv.qty_base); end if;
  end loop;
  -- kasbon / saldo / deposit: catatan pembalik tipe 'pembalik' (tidak menyentuh uang laci)
  for l in select * from customer_ledger where sale_id = v_sale.id and type <> 'pembalik' loop
    v_sign := case when (l.account, l.type) in (('kasbon','utang'),('saldo','masuk'),('deposit','terima')) then 1 else -1 end;
    insert into customer_ledger (id, toko_id, customer_id, account, type, amount, sale_id, session_id, member_id, approver_id, over_limit, reason, occurred_at, server_seq, change_seq)
    values (gen_random_uuid(), p_toko, l.customer_id, l.account, 'pembalik', l.amount, v_sale.id, null, v_m, v_a, false, 'pembatalan', v_at, v_seq.o_server_seq, v_seq.o_change_seq);
    update customers set
      kasbon_balance = kasbon_balance - case when l.account = 'kasbon' then v_sign * l.amount else 0 end,
      saldo_balance = saldo_balance - case when l.account = 'saldo' then v_sign * l.amount else 0 end,
      deposit_balance = deposit_balance - case when l.account = 'deposit' then v_sign * l.amount else 0 end
    where id = l.customer_id;
    if l.account = 'kasbon' and l.type = 'bayar' then delete from kasbon_allocations where payment_id = l.id; end if;
  end loop;
  return 'accepted';
end $$;
revoke all on function apply_void_event(uuid, jsonb), stock_batches_restore(uuid, bigint) from public, anon, authenticated;

do $$ declare d text; a text;
begin
  d := pg_get_functiondef('sync_push'::regproc);
  a := E'elsif v_entity = ''cash_service'' then';
  if position(a in d) = 0 then raise exception 'anchor1'; end if;
  d := replace(d, a, E'elsif v_entity = ''void'' then\n          v_status := apply_void_event(v_dev.toko_id, v_data);\n\n        ' || a);
  execute d;
  d := pg_get_functiondef('session_cash_flow'::regproc);
  a := 's.status = ''completed''';
  if position(a in d) = 0 then raise exception 'anchor2'; end if;
  d := replace(d, a, 's.status in (''completed'',''voided'')');
  a := 'cs.occurred_at < p_to)), 0)';
  if position(a in d) = 0 then raise exception 'anchor3'; end if;
  d := replace(d, a, a || E'\n       - coalesce((select sum(v.refund_cash) from voids v where v.session_id in (select id from ids) and v.occurred_at >= p_from and (p_to is null or v.occurred_at < p_to)), 0)');
  execute d;
end $$;
