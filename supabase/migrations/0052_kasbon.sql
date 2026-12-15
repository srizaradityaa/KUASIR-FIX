-- MS-5.3: kasbon. alasan pemutihan, alokasi ke utang pilihan lalu FIFO, pemutihan hanya pemilik, over_limit, ringkasan umur piutang.
alter table customer_ledger add column if not exists reason text;

do $$
declare d text; a text; n text;
begin
  select pg_get_functiondef(oid) into d from pg_proc where proname='sync_push';
  -- (1) pemutihan hanya pemilik; sebelum insert ledger
  a := E'              select * into v_seq from next_seq(v_dev.toko_id);\n              insert into customer_ledger (id, toko_id, customer_id, account, type, amount, sale_id, session_id,';
  if position(a in d) = 0 then raise exception 'anchor1'; end if;
  d := replace(d, a, E'              if v_data->>''type'' = ''pemutihan'' and not exists (select 1 from members where id = nullif(v_data->>''member_id'','''')::uuid and role = ''pemilik'' and active) then\n                raise exception ''PERMISSION_REQUIRED: pemutihan hanya pemilik'' using errcode = ''42501'';\n              end if;\n' || a);
  -- (2) kolom reason + over_limit terhitung
  a := E'applies_to, due_date, method, container_product_id, member_id, approver_id, over_limit, occurred_at, server_seq, change_seq)\n              values (v_id, v_dev.toko_id, v_customer.id,';
  if position(a in d) = 0 then raise exception 'anchor2'; end if;
  d := replace(d, a, E'applies_to, due_date, method, container_product_id, member_id, approver_id, over_limit, reason, occurred_at, server_seq, change_seq)\n              values (v_id, v_dev.toko_id, v_customer.id,');
  a := E'(v_data->>''member_id'')::uuid, nullif(v_data->>''approver_id'','''')::uuid, false,\n';
  if position(a in d) = 0 then raise exception 'anchor3'; end if;
  d := replace(d, a, E'(v_data->>''member_id'')::uuid, nullif(v_data->>''approver_id'','''')::uuid,\n                (v_data->>''type'' = ''utang'' and coalesce(v_customer.kasbon_limit, (select default_kasbon_limit from toko_settings where toko_id = v_dev.toko_id)) is not null\n                  and v_customer.kasbon_balance + (v_data->>''amount'')::bigint > coalesce(v_customer.kasbon_limit, (select default_kasbon_limit from toko_settings where toko_id = v_dev.toko_id))),\n                nullif(v_data->>''reason'',''''),\n');
  -- (3) bayar/pemutihan: utang pilihan dulu, sisanya FIFO
  a := E'if v_data->>''type'' = ''bayar'' and nullif(v_data->>''applies_to'','''') is null then\n                    v_remaining := (v_data->>''amount'')::bigint;';
  if position(a in d) = 0 then raise exception 'anchor4'; end if;
  d := replace(d, a, E'if v_data->>''type'' in (''bayar'',''pemutihan'') then\n                    v_remaining := (v_data->>''amount'')::bigint;\n                    if nullif(v_data->>''applies_to'','''') is not null then\n                      v_take := least(v_remaining, coalesce((select cl.amount - coalesce((select sum(amount) from kasbon_allocations where debt_id = cl.id),0)\n                                  from customer_ledger cl where cl.id = (v_data->>''applies_to'')::uuid and cl.customer_id = v_customer.id and cl.type = ''utang''), 0));\n                      if v_take > 0 then\n                        insert into kasbon_allocations (id, toko_id, payment_id, debt_id, amount) values (gen_random_uuid(), v_dev.toko_id, v_id, (v_data->>''applies_to'')::uuid, v_take);\n                        v_remaining := v_remaining - v_take;\n                      end if;\n                    end if;');
  execute d;
end $$;

-- Ringkasan piutang: per pelanggan + umur 0-7 / 8-30 / >30 hari (berdasar utang terbuka).
create or replace function kasbon_overview() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_dev devices%rowtype;
begin
  if jwt_device_id() is null then raise exception 'UNAUTHENTICATED' using errcode = '28000'; end if;
  select * into v_dev from devices where id = jwt_device_id();
  if not found or v_dev.revoked_at is not null then raise exception 'DEVICE_REVOKED' using errcode = '42501'; end if;
  return (with debts as (
      select cl.customer_id, cl.occurred_at, cl.due_date,
             cl.amount - coalesce((select sum(a.amount) from kasbon_allocations a where a.debt_id = cl.id), 0) as sisa
        from customer_ledger cl where cl.toko_id = v_dev.toko_id and cl.account = 'kasbon' and cl.type = 'utang'),
    open as (select *, (current_date - occurred_at::date) as umur from debts where sisa > 0)
    select jsonb_build_object(
      'total', coalesce((select sum(sisa) from open), 0),
      'aging', jsonb_build_object('d0_7', coalesce((select sum(sisa) from open where umur <= 7), 0),
                                  'd8_30', coalesce((select sum(sisa) from open where umur between 8 and 30), 0),
                                  'd30p', coalesce((select sum(sisa) from open where umur > 30), 0)),
      'customers', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'nama', c.nama, 'phone_e164', c.phone_e164, 'sisa', o.sisa, 'tertua', o.tertua, 'terlambat', o.terlambat) order by o.sisa desc)
                     from (select customer_id, sum(sisa) sisa, min(occurred_at) tertua, bool_or(due_date is not null and due_date < current_date) terlambat from open group by customer_id) o
                     join customers c on c.id = o.customer_id), '[]'::jsonb)));
end $$;
revoke all on function kasbon_overview() from public, anon;
grant execute on function kasbon_overview() to authenticated;

-- Detail per utang: tanggal, isi belanja, jumlah, sisa, pemberi, jatuh tempo, status; plus pembayaran (penerima, laci).
create or replace function kasbon_detail(p_customer uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_dev devices%rowtype;
begin
  if jwt_device_id() is null then raise exception 'UNAUTHENTICATED' using errcode = '28000'; end if;
  select * into v_dev from devices where id = jwt_device_id();
  if not found or v_dev.revoked_at is not null then raise exception 'DEVICE_REVOKED' using errcode = '42501'; end if;
  return jsonb_build_object(
    'debts', coalesce((select jsonb_agg(x order by x->>'occurred_at') from (
       select jsonb_build_object('id', cl.id, 'occurred_at', cl.occurred_at, 'amount', cl.amount,
         'sisa', cl.amount - coalesce((select sum(a.amount) from kasbon_allocations a where a.debt_id = cl.id), 0),
         'pemberi', (select nama from members where id = cl.member_id), 'due_date', cl.due_date,
         'status', case when cl.amount - coalesce((select sum(a.amount) from kasbon_allocations a where a.debt_id = cl.id), 0) <= 0 then 'lunas'
                        when cl.due_date is not null and cl.due_date < current_date then 'terlambat' else 'berjalan' end,
         'isi', (select string_agg(coalesce(si.free_name, p.nama) || ' x' || si.qty, ', ') from sale_items si left join products p on p.id = si.product_id where si.sale_id = cl.sale_id)) x
       from customer_ledger cl where cl.customer_id = p_customer and cl.toko_id = v_dev.toko_id and cl.account = 'kasbon' and cl.type = 'utang') q), '[]'::jsonb),
    'payments', coalesce((select jsonb_agg(jsonb_build_object('id', cl.id, 'type', cl.type, 'occurred_at', cl.occurred_at, 'amount', cl.amount,
         'penerima', (select nama from members where id = cl.member_id),
         'laci', (select d.nama from drawer_sessions s join drawers d on d.id = s.drawer_id where s.id = cl.session_id), 'reason', cl.reason) order by cl.occurred_at desc)
       from customer_ledger cl where cl.customer_id = p_customer and cl.toko_id = v_dev.toko_id and cl.account = 'kasbon' and cl.type in ('bayar','pemutihan')), '[]'::jsonb));
end $$;
revoke all on function kasbon_detail(uuid) from public, anon;
grant execute on function kasbon_detail(uuid) to authenticated;
