-- MS-6.1: supplier + barang masuk (FR-SUP-01, FR-BMS-01; BR-BMS-02/03/05, BR-HPP-05/07).
-- Modal baru: metode 'last' atau 'average' (toko_settings.hpp_method); margin < target -> needs_check.
create or replace function purchase_apply_cost(p_toko uuid, p_product uuid, p_alloc_c100 bigint, p_qty_base bigint,
  p_stock_before bigint, p_at timestamptz, p_purchase uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_method text; v_cur bigint; v_new bigint; v_unit product_units%rowtype; v_target int; v_price_base numeric;
begin
  select hpp_method, target_margin_bp into v_method, v_target from toko_settings where toko_id = p_toko;
  select current_cost_c100 into v_cur from products where id = p_product;
  if v_method = 'average' and p_stock_before > 0 and v_cur is not null then
    v_new := round((p_stock_before * v_cur + p_qty_base * p_alloc_c100)::numeric / (p_stock_before + p_qty_base));
  else
    v_new := p_alloc_c100;
  end if;
  update products set current_cost_c100 = v_new, updated_at = now() where id = p_product;
  insert into cost_history (id, product_id, cost_c100, effective_from, source_purchase_id)
  values (gen_random_uuid(), p_product, v_new, p_at, p_purchase);
  select * into v_unit from product_units where product_id = p_product and is_default limit 1;
  if found and v_unit.price > 0 and v_target is not null then
    v_price_base := v_unit.price * 100.0 / v_unit.factor;
    if (v_price_base - v_new) * 10000 / v_price_base < v_target then
      update products set needs_check = true where id = p_product;
    end if;
  end if;
end $$;

-- Bagi (diskon, ongkir) ke baris sebanding nilainya (BR-HPP-05); sisa pembulatan jatuh ke baris berikutnya.
create or replace function purchase_allocate(p_values bigint[], p_adj bigint) returns bigint[]
language plpgsql immutable as $$
declare v_sum bigint := 0; v_cum bigint := 0; v_prev bigint := 0; v_out bigint[] := '{}'; v_cur bigint; i int;
begin
  select coalesce(sum(x), 0) into v_sum from unnest(p_values) x;
  for i in 1 .. coalesce(array_length(p_values, 1), 0) loop
    v_cum := v_cum + p_values[i];
    v_cur := case when v_sum = 0 then 0 else round(p_adj::numeric * v_cum / v_sum)::bigint end;
    v_out := v_out || (v_cur - v_prev);
    v_prev := v_cur;
  end loop;
  return v_out;
end $$;

create or replace function apply_purchase_event(p_toko uuid, p_device uuid, p_id uuid, p_data jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_mem members%rowtype; v_status text; v_seq record; v_item jsonb; v_unit product_units%rowtype;
  v_vals bigint[] := '{}'; v_alloc bigint[]; v_qb bigint[] := '{}'; v_sub bigint := 0; v_disc bigint; v_ship bigint;
  v_total bigint; i int := 0; v_stock bigint; v_at timestamptz; v_pay text;
begin
  if exists (select 1 from purchases where id = p_id) then return 'duplicate'; end if;
  select * into v_mem from members where id = (p_data->>'member_id')::uuid and toko_id = p_toko and active;
  if not found then raise exception 'VALIDATION_FAILED: anggota tidak valid'; end if;
  if jsonb_array_length(coalesce(p_data->'items', '[]')) = 0 then raise exception 'VALIDATION_FAILED: barang masuk kosong'; end if;
  v_pay := coalesce(p_data->>'payment', 'lunas');
  v_disc := coalesce((p_data->>'discount')::bigint, 0); v_ship := coalesce((p_data->>'shipping')::bigint, 0);
  if v_disc < 0 or v_ship < 0 then raise exception 'VALIDATION_FAILED: diskon/ongkir negatif'; end if;
  v_at := coalesce((p_data->>'occurred_at')::timestamptz, now());

  for v_item in select * from jsonb_array_elements(p_data->'items') loop
    select * into v_unit from product_units where id = (v_item->>'unit_id')::uuid and product_id = (v_item->>'product_id')::uuid
      and exists (select 1 from products pr where pr.id = product_units.product_id and pr.toko_id = p_toko);
    if not found then raise exception 'VALIDATION_FAILED: satuan tidak valid'; end if;
    if (v_item->>'qty')::bigint <= 0 or (v_item->>'unit_cost')::bigint < 0 then raise exception 'VALIDATION_FAILED: jumlah/harga tidak valid'; end if;
    v_vals := v_vals || ((v_item->>'qty')::bigint * (v_item->>'unit_cost')::bigint);
    v_qb := v_qb || ((v_item->>'qty')::bigint * v_unit.factor);
  end loop;
  select coalesce(sum(x), 0) into v_sub from unnest(v_vals) x;
  v_alloc := purchase_allocate(v_vals, v_ship - v_disc);
  v_total := v_sub - v_disc + v_ship;

  select * into v_seq from next_seq(p_toko);
  insert into purchases (id, toko_id, supplier_id, order_id, member_id, price_status, payment, due_date, discount, shipping, total,
    photo_key, occurred_at, received_at, server_seq, change_seq)
  values (p_id, p_toko, nullif(p_data->>'supplier_id','')::uuid, nullif(p_data->>'order_id','')::uuid, v_mem.id,
    case when v_mem.role in ('pemilik','kerabat') then 'final' else 'pending' end, v_pay,
    nullif(p_data->>'due_date','')::date, v_disc, v_ship, v_total, p_data->>'photo_key', v_at, now(), v_seq.o_server_seq, v_seq.o_change_seq);

  for v_item in select * from jsonb_array_elements(p_data->'items') loop
    i := i + 1;
    insert into purchase_items (id, purchase_id, product_id, unit_id, qty, qty_base, unit_cost, allocated_cost_c100, expiry_date, toko_id, server_seq, change_seq)
    values ((v_item->>'id')::uuid, p_id, (v_item->>'product_id')::uuid, (v_item->>'unit_id')::uuid, (v_item->>'qty')::bigint, v_qb[i],
      (v_item->>'unit_cost')::bigint, round((v_vals[i] + v_alloc[i]) * 100.0 / v_qb[i])::bigint, nullif(v_item->>'expiry_date','')::date,
      p_toko, v_seq.o_server_seq, v_seq.o_change_seq);
    select stock_qty into v_stock from products where id = (v_item->>'product_id')::uuid;
    insert into stock_movements (id, toko_id, product_id, qty_base, type, ref_id, unit_cost_c100, member_id, occurred_at, received_at, server_seq, change_seq)
    values (gen_random_uuid(), p_toko, (v_item->>'product_id')::uuid, v_qb[i], 'purchase', p_id,
      round((v_vals[i] + v_alloc[i]) * 100.0 / v_qb[i])::bigint, v_mem.id, v_at, now(), v_seq.o_server_seq, v_seq.o_change_seq);
    update products set stock_qty = stock_qty + v_qb[i], last_supplier_id = coalesce(nullif(p_data->>'supplier_id','')::uuid, last_supplier_id),
      last_purchase_unit_id = (v_item->>'unit_id')::uuid, updated_at = now() where id = (v_item->>'product_id')::uuid;
    -- BR-BMS-03: harga pegawai menunggu persetujuan; modal berubah hanya bila final.
    if v_mem.role in ('pemilik','kerabat') then
      perform purchase_apply_cost(p_toko, (v_item->>'product_id')::uuid, round((v_vals[i] + v_alloc[i]) * 100.0 / v_qb[i])::bigint, v_qb[i], v_stock, v_at, p_id);
    end if;
  end loop;

  if v_pay = 'tempo' and nullif(p_data->>'supplier_id','') is not null then
    insert into supplier_ledger (id, toko_id, supplier_id, type, amount, purchase_id, from_drawer, from_outside, from_owner, member_id, occurred_at, received_at, server_seq, change_seq)
    values (gen_random_uuid(), p_toko, (p_data->>'supplier_id')::uuid, 'utang', v_total, p_id, 0, 0, 0, v_mem.id, v_at, now(), v_seq.o_server_seq, v_seq.o_change_seq);
    update suppliers set debt_balance = debt_balance + v_total where id = (p_data->>'supplier_id')::uuid;
  end if;
  return 'accepted';
end $$;

-- purchase_review: data = {purchase_id, action approve|reject|correct, member_id, items:[{id, corrected_qty, corrected_unit_cost}]}
create or replace function apply_purchase_review(p_toko uuid, p_data jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_rev members%rowtype; v_p purchases%rowtype; v_seq record; v_it purchase_items%rowtype; v_corr jsonb; v_act text;
  v_vals bigint[] := '{}'; v_qb bigint[] := '{}'; v_ids uuid[] := '{}'; v_alloc bigint[]; v_sub bigint := 0; v_total bigint;
  v_q bigint; v_c bigint; v_unit product_units%rowtype; i int := 0; v_stock bigint; v_new_c100 bigint; v_delta bigint;
begin
  v_act := p_data->>'action';
  select * into v_rev from members where id = (p_data->>'member_id')::uuid and toko_id = p_toko and active;
  if not found or not (v_rev.role = 'pemilik' or coalesce((v_rev.permissions->>'approve_purchase_count')::boolean, false)) then
    raise exception 'PERMISSION_REQUIRED: hanya pemilik atau yang diberi izin persetujuan';
  end if;
  select * into v_p from purchases where id = (p_data->>'purchase_id')::uuid and toko_id = p_toko;
  if not found then raise exception 'VALIDATION_FAILED: barang masuk tidak ditemukan'; end if;
  if v_p.price_status <> 'pending' then return 'duplicate'; end if;
  if v_act not in ('approve','reject','correct') then raise exception 'VALIDATION_FAILED: aksi tidak dikenal'; end if;
  select * into v_seq from next_seq(p_toko);

  for v_it in select * from purchase_items where purchase_id = v_p.id order by id loop
    i := i + 1;
    v_q := v_it.qty; v_c := v_it.unit_cost; v_corr := null;
    if v_act = 'correct' then
      select e into v_corr from jsonb_array_elements(coalesce(p_data->'items','[]')) e where (e->>'id')::uuid = v_it.id limit 1;
      v_q := coalesce((v_corr->>'corrected_qty')::bigint, v_it.qty); v_c := coalesce((v_corr->>'corrected_unit_cost')::bigint, v_it.unit_cost);
      if v_q <= 0 or v_c < 0 then raise exception 'VALIDATION_FAILED: koreksi tidak valid'; end if;
    elsif v_act = 'reject' then v_q := 0;
    end if;
    select * into v_unit from product_units where id = v_it.unit_id;
    v_ids := v_ids || v_it.id; v_vals := v_vals || (v_q * v_c); v_qb := v_qb || (v_q * v_unit.factor);
  end loop;
  select coalesce(sum(x), 0) into v_sub from unnest(v_vals) x;
  v_alloc := purchase_allocate(v_vals, case when v_act = 'reject' then 0 else v_p.shipping - v_p.discount end);
  v_total := case when v_act = 'reject' then 0 else v_sub - v_p.discount + v_p.shipping end;

  for i in 1 .. array_length(v_ids, 1) loop
    select * into v_it from purchase_items where id = v_ids[i];
    v_delta := v_qb[i] - v_it.qty_base;        -- selisih stok (reject: -qty_base)
    if v_delta <> 0 then
      select stock_qty into v_stock from products where id = v_it.product_id;
      insert into stock_movements (id, toko_id, product_id, qty_base, type, ref_id, member_id, occurred_at, received_at, server_seq, change_seq)
      values (gen_random_uuid(), p_toko, v_it.product_id, v_delta, 'purchase_correction', v_p.id, v_rev.id, now(), now(), v_seq.o_server_seq, v_seq.o_change_seq);
      update products set stock_qty = stock_qty + v_delta, updated_at = now() where id = v_it.product_id;
    end if;
    if v_act <> 'reject' then
      v_new_c100 := round((v_vals[i] + v_alloc[i]) * 100.0 / v_qb[i])::bigint;
      -- stok sebelum barang masuk ini = stok kini - qty koreksi (rata-rata berbobot)
      select stock_qty into v_stock from products where id = v_it.product_id;
      perform purchase_apply_cost(p_toko, v_it.product_id, v_new_c100, v_qb[i], greatest(v_stock - v_qb[i], 0), now(), v_p.id);
      update purchase_items set allocated_cost_c100 = v_new_c100, change_seq = v_seq.o_change_seq where id = v_it.id;
    end if;
  end loop;

  -- catat angka koreksi pada baris (corrected_*), memakai nilai satuan input pemeriksa
  if v_act = 'correct' then
    for v_corr in select * from jsonb_array_elements(coalesce(p_data->'items','[]')) loop
      update purchase_items set corrected_qty = (v_corr->>'corrected_qty')::bigint, corrected_unit_cost = (v_corr->>'corrected_unit_cost')::bigint
      where id = (v_corr->>'id')::uuid and purchase_id = v_p.id;
    end loop;
  end if;

  v_delta := v_total - v_p.total;
  if v_p.payment = 'tempo' and v_p.supplier_id is not null and v_delta <> 0 then
    insert into supplier_ledger (id, toko_id, supplier_id, type, amount, purchase_id, from_drawer, from_outside, from_owner, member_id, occurred_at, received_at, server_seq, change_seq)
    values (gen_random_uuid(), p_toko, v_p.supplier_id, case when v_delta > 0 then 'utang' else 'pembalik' end, abs(v_delta), v_p.id, 0, 0, 0, v_rev.id, now(), now(), v_seq.o_server_seq, v_seq.o_change_seq);
    update suppliers set debt_balance = debt_balance + v_delta where id = v_p.supplier_id;
  end if;
  update purchases set price_status = case v_act when 'approve' then 'final' when 'reject' then 'rejected' else 'corrected' end,
    reviewed_by = v_rev.id, total = v_total, change_seq = v_seq.o_change_seq where id = v_p.id;
  return 'accepted';
end $$;

-- FR-SUP-01 AC2: harga beli terakhir tiap supplier utk satu barang (per satuan beli).
create or replace function supplier_price_compare(p_product uuid)
returns table(supplier_id uuid, supplier_nama text, unit_nama text, unit_cost bigint, occurred_at timestamptz)
language sql security definer stable set search_path = public as $$
  select distinct on (p.supplier_id) p.supplier_id, s.nama, u.nama, coalesce(pi.corrected_unit_cost, pi.unit_cost), p.occurred_at
  from purchase_items pi join purchases p on p.id = pi.purchase_id join product_units u on u.id = pi.unit_id
  left join suppliers s on s.id = p.supplier_id
  where pi.product_id = p_product and p.toko_id = auth_toko_id() and p.price_status in ('final','corrected')
  order by p.supplier_id, p.occurred_at desc
$$;

revoke execute on function purchase_apply_cost(uuid,uuid,bigint,bigint,bigint,timestamptz,uuid) from public, anon, authenticated;
revoke execute on function purchase_allocate(bigint[],bigint) from public, anon, authenticated;
revoke execute on function apply_purchase_event(uuid,uuid,uuid,jsonb) from public, anon, authenticated;
revoke execute on function apply_purchase_review(uuid,jsonb) from public, anon, authenticated;
revoke execute on function supplier_price_compare(uuid) from public, anon;
