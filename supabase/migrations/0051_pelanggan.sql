-- MS-5.2: pelanggan, saldo, deposit. (Patch apply_sale_event dilakukan live; lihat blok DO di bawah.)

-- 1) ke_saldo pada sale -> customer_ledger saldo/masuk + saldo_balance (FR-BYR-02 AC6).
do $$
declare d text; a text; n text;
begin
  select pg_get_functiondef(oid) into d from pg_proc where proname='apply_sale_event';
  a := E'      v_adj->>''account'', v_adj->>''reason'', v_seq.o_server_seq, v_seq.o_change_seq);\n';
  if position(a in d) = 0 then raise exception 'anchor not found'; end if;
  n := a || E'    if v_adj->>''type'' = ''ke_saldo'' and nullif(p_data->>''customer_id'','''') is not null then\n      insert into customer_ledger (id, toko_id, customer_id, account, type, amount, sale_id, session_id, method, member_id, over_limit, occurred_at, server_seq, change_seq)\n      values (gen_random_uuid(), p_toko_id, (p_data->>''customer_id'')::uuid, ''saldo'', ''masuk'', (v_adj->>''amount'')::bigint, p_id,\n        nullif(p_data->>''session_id'','''')::uuid, ''tunai'', nullif(p_data->>''member_id'','''')::uuid, false, coalesce((p_data->>''occurred_at'')::timestamptz, now()), v_seq.o_server_seq, v_seq.o_change_seq);\n      update customers set saldo_balance = saldo_balance + (v_adj->>''amount'')::bigint where id = (p_data->>''customer_id'')::uuid;\n    end if;\n';
  execute replace(d, a, n);
end $$;

-- 2) Arus kas laci: ledger tunai TANPA sale_id (bayar kasbon, terima deposit, isi saldo +; cairkan saldo, kembalikan deposit -).
create or replace function session_cash_flow(p_session uuid, p_from timestamptz, p_to timestamptz) returns bigint
language sql stable security definer set search_path = public as $$
  with ids as (select p_session as id union select id from drawer_sessions where merged_into = p_session)
  select coalesce((select sum(s.cash_received - s.change_given) from sales s
                    where s.session_id in (select id from ids) and s.status = 'completed'
                      and s.occurred_at >= p_from and (p_to is null or s.occurred_at < p_to)), 0)
       + coalesce((select sum(c.amount * c.direction) from cash_entries c
                    where c.session_id in (select id from ids)
                      and c.occurred_at >= p_from and (p_to is null or c.occurred_at < p_to)), 0)
       + coalesce((select sum(case when (l.account, l.type) in (('kasbon','bayar'),('deposit','terima'),('saldo','masuk')) then l.amount
                                    when (l.account, l.type) in (('saldo','cair'),('deposit','kembali')) then -l.amount else 0 end)
                     from customer_ledger l
                    where l.session_id in (select id from ids) and l.sale_id is null and l.method = 'tunai'
                      and l.occurred_at >= p_from and (p_to is null or l.occurred_at < p_to)), 0)
$$;
revoke all on function session_cash_flow(uuid, timestamptz, timestamptz) from public, anon, authenticated;

-- 3) Daftar pelanggan utk perangkat (master belum ditarik lewat sync_pull, Temuan #33).
create or replace function customers_list() returns setof customers
language plpgsql stable security definer set search_path = public as $$
declare v_dev devices%rowtype;
begin
  if jwt_device_id() is null then raise exception 'UNAUTHENTICATED' using errcode = '28000'; end if;
  select * into v_dev from devices where id = jwt_device_id();
  if not found or v_dev.revoked_at is not null then raise exception 'DEVICE_REVOKED' using errcode = '42501'; end if;
  return query select * from customers where toko_id = v_dev.toko_id;
end $$;
revoke all on function customers_list() from public, anon;
grant execute on function customers_list() to authenticated;

-- 4) Anonimisasi BR-PLG-05: hanya pemilik + PIN; membersihkan salinan data pribadi, tanpa menyimpan nilai lama.
create or replace function customer_anonymize(actor_member_id uuid, pin text, p_customer uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_dev devices%rowtype; v_actor members%rowtype; v_c customers%rowtype;
begin
  if jwt_device_id() is null then raise exception 'UNAUTHENTICATED' using errcode = '28000'; end if;
  select * into v_dev from devices where id = jwt_device_id();
  if not found or v_dev.revoked_at is not null then raise exception 'DEVICE_REVOKED' using errcode = '42501'; end if;
  select * into v_actor from members where id = actor_member_id and toko_id = v_dev.toko_id and active;
  if not found or v_actor.role <> 'pemilik' then raise exception 'PERMISSION_REQUIRED: hanya pemilik' using errcode = '42501'; end if;
  if not verify_member_pin(pin, v_actor.pin_hash, v_actor.pin_salt) then raise exception 'STEPUP_REQUIRED' using errcode = '42501'; end if;
  select * into v_c from customers where id = p_customer and toko_id = v_dev.toko_id;
  if not found then raise exception 'VALIDATION_FAILED: pelanggan tidak ada' using errcode = '22023'; end if;
  update customers set nama = 'Pelanggan dihapus', phone_e164 = null, alamat = null, catatan = null, special_date = null,
         special_label = null, receh_pref = null, anonymized_at = now(), field_versions = '{}'::jsonb,
         change_seq = (select o_change_seq from next_seq(v_dev.toko_id)) where id = p_customer;
  update master_changes set old_value = null, new_value = null where table_name = 'customers' and row_id = p_customer;
  update audit_log set data = null where entity = 'customers' and entity_id = p_customer;
  update unmet_request_events set customer_name = null where customer_id = p_customer;
  update sales set buyer_name = null, note = null where customer_id = p_customer;
  insert into audit_log (id, toko_id, member_id, device_id, action, entity, entity_id, data, occurred_at)
  values (gen_random_uuid(), v_dev.toko_id, actor_member_id, v_dev.id, 'customer_anonymize', 'customers', p_customer, null, now());
end $$;
revoke all on function customer_anonymize(uuid, text, uuid) from public, anon;
grant execute on function customer_anonymize(uuid, text, uuid) to authenticated;
