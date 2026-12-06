-- auth_toko_id(): toko_id anggota pemilik/kerabat login password (bukan device)
create or replace function auth_toko_id() returns uuid
language sql stable security definer set search_path = public as $$
  select toko_id from members where auth_user_id = auth.uid() and active limit 1
$$;
revoke all on function auth_toko_id() from public;
grant execute on function auth_toko_id() to authenticated;

create or replace function auth_is_device() returns boolean
language sql stable as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'device', false)
$$;
revoke all on function auth_is_device() from public;
grant execute on function auth_is_device() to authenticated;

-- enable RLS + revoke public/anon pada semua 72 tabel; grant select ke authenticated (ditapis policy)
do $$
declare t text;
begin
  for t in select unnest(array[
    'platform_admins','tokos','toko_settings','hpp_method_changes','subscriptions','toko_counters','platform_state',
    'members','devices','device_members','device_invites','invite_attempts','push_subscriptions',
    'drawers','drawer_sessions','drawer_segments',
    'categories','products','product_units','price_lists','price_tiers','product_barcodes','price_history','cost_history','price_change_batches','price_change_items','master_changes',
    'customers','customer_prices','promo_prices',
    'sales','sale_items','sale_payments','sale_adjustments','sale_returns','sale_return_items','voids','qris_reconciliations',
    'customer_ledger','kasbon_allocations',
    'suppliers','purchase_orders','purchase_order_items','purchases','purchase_items','supplier_ledger','supplier_returns','supplier_return_items','restock_lists','restock_items',
    'stock_movements','stock_batches','stock_counts','stock_count_items','stock_discrepancy_flags',
    'consignors','consignment_receipts','consignment_settlements','ppob_providers','ppob_ledger','cash_services',
    'expense_categories','cash_entries','owner_entries',
    'unmet_requests','unmet_request_events','targets','target_snapshots','notifications','audit_log','sync_rejections','client_errors'
  ])
  loop
    execute format('alter table %I enable row level security', t);
    execute format('revoke all on %I from anon, public', t);
    execute format('grant select on %I to authenticated', t);
  end loop;
end $$;

create policy p_platform_admins_self on platform_admins for select using (user_id = auth.uid());

-- tabel dengan kolom toko_id langsung (owner_entries sengaja TANPA policy: hanya lewat report_owner RPC)
do $$
declare t text;
begin
  for t in select unnest(array[
    'toko_settings','hpp_method_changes','subscriptions','toko_counters',
    'members','devices','device_invites','invite_attempts','push_subscriptions',
    'drawers','drawer_sessions',
    'categories','products','price_lists','product_barcodes','price_change_batches','master_changes',
    'customers',
    'sales','sale_returns','voids','qris_reconciliations',
    'customer_ledger','kasbon_allocations',
    'suppliers','purchase_orders','purchases','supplier_ledger','supplier_returns','restock_lists',
    'stock_movements','stock_counts',
    'consignors','consignment_receipts','consignment_settlements','ppob_providers','ppob_ledger','cash_services',
    'expense_categories','cash_entries',
    'unmet_requests','unmet_request_events','targets','target_snapshots','notifications','audit_log','sync_rejections','client_errors'
  ])
  loop
    execute format('create policy p_%s_owner on %I for select using (toko_id = auth_toko_id() and not auth_is_device())', t, t);
  end loop;
end $$;

create policy p_tokos_owner on tokos for select using (id = auth_toko_id() and not auth_is_device());

-- tabel tanpa toko_id langsung: policy lewat join ke induk
create policy p_device_members_owner on device_members for select
  using (exists (select 1 from devices d where d.id = device_members.device_id and d.toko_id = auth_toko_id() and not auth_is_device()));
create policy p_drawer_segments_owner on drawer_segments for select
  using (exists (select 1 from drawer_sessions s where s.id = drawer_segments.session_id and s.toko_id = auth_toko_id() and not auth_is_device()));
create policy p_product_units_owner on product_units for select
  using (exists (select 1 from products p where p.id = product_units.product_id and p.toko_id = auth_toko_id() and not auth_is_device()));
create policy p_price_tiers_owner on price_tiers for select
  using (exists (select 1 from product_units u join products p on p.id = u.product_id where u.id = price_tiers.unit_id and p.toko_id = auth_toko_id() and not auth_is_device()));
create policy p_price_history_owner on price_history for select
  using (exists (select 1 from product_units u join products p on p.id = u.product_id where u.id = price_history.unit_id and p.toko_id = auth_toko_id() and not auth_is_device()));
create policy p_cost_history_owner on cost_history for select
  using (exists (select 1 from products p where p.id = cost_history.product_id and p.toko_id = auth_toko_id() and not auth_is_device()));
create policy p_price_change_items_owner on price_change_items for select
  using (exists (select 1 from price_change_batches b where b.id = price_change_items.batch_id and b.toko_id = auth_toko_id() and not auth_is_device()));
create policy p_customer_prices_owner on customer_prices for select
  using (exists (select 1 from customers c where c.id = customer_prices.customer_id and c.toko_id = auth_toko_id() and not auth_is_device()));
create policy p_promo_prices_owner on promo_prices for select
  using (exists (select 1 from product_units u join products p on p.id = u.product_id where u.id = promo_prices.unit_id and p.toko_id = auth_toko_id() and not auth_is_device()));
create policy p_sale_items_owner on sale_items for select
  using (exists (select 1 from sales s where s.id = sale_items.sale_id and s.toko_id = auth_toko_id() and not auth_is_device()));
create policy p_sale_payments_owner on sale_payments for select
  using (exists (select 1 from sales s where s.id = sale_payments.sale_id and s.toko_id = auth_toko_id() and not auth_is_device()));
create policy p_sale_adjustments_owner on sale_adjustments for select
  using (exists (select 1 from sales s where s.id = sale_adjustments.sale_id and s.toko_id = auth_toko_id() and not auth_is_device()));
create policy p_sale_return_items_owner on sale_return_items for select
  using (exists (select 1 from sale_returns r where r.id = sale_return_items.return_id and r.toko_id = auth_toko_id() and not auth_is_device()));
create policy p_purchase_order_items_owner on purchase_order_items for select
  using (exists (select 1 from purchase_orders o where o.id = purchase_order_items.order_id and o.toko_id = auth_toko_id() and not auth_is_device()));
create policy p_purchase_items_owner on purchase_items for select
  using (exists (select 1 from purchases pu where pu.id = purchase_items.purchase_id and pu.toko_id = auth_toko_id() and not auth_is_device()));
create policy p_supplier_return_items_owner on supplier_return_items for select
  using (exists (select 1 from supplier_returns r where r.id = supplier_return_items.return_id and r.toko_id = auth_toko_id() and not auth_is_device()));
create policy p_restock_items_owner on restock_items for select
  using (exists (select 1 from restock_lists l where l.id = restock_items.list_id and l.toko_id = auth_toko_id() and not auth_is_device()));
create policy p_stock_batches_owner on stock_batches for select
  using (exists (select 1 from products p where p.id = stock_batches.product_id and p.toko_id = auth_toko_id() and not auth_is_device()));
create policy p_stock_count_items_owner on stock_count_items for select
  using (exists (select 1 from stock_counts c where c.id = stock_count_items.count_id and c.toko_id = auth_toko_id() and not auth_is_device()));
create policy p_stock_discrepancy_flags_owner on stock_discrepancy_flags for select
  using (exists (select 1 from products p where p.id = stock_discrepancy_flags.product_id and p.toko_id = auth_toko_id() and not auth_is_device()));
