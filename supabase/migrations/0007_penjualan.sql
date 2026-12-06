-- §7 Penjualan
create table sales (
  id uuid primary key,
  toko_id uuid not null references tokos(id) on delete cascade,
  session_id uuid references drawer_sessions(id),
  segment_id uuid references drawer_segments(id),
  device_id uuid references devices(id),
  member_id uuid references members(id),
  receipt_no text,
  customer_id uuid references customers(id),
  buyer_name text,
  note text,
  kind text not null check (kind in ('jual','pesanan')),
  order_id uuid references sales(id),
  order_status text check (order_status in ('terbuka','selesai','batal')),
  subtotal bigint not null default 0,
  discount_total bigint not null default 0,
  adjustments_total bigint not null default 0,
  tax_amount bigint not null default 0,
  total bigint not null default 0,
  cash_received bigint not null default 0,
  change_given bigint not null default 0,
  price_list_id uuid references price_lists(id),
  status text not null default 'completed' check (status in ('completed','voided')),
  has_return boolean not null default false,
  review_flag text,
  device_time timestamptz,
  occurred_at timestamptz not null default now(),
  received_at timestamptz not null default now(),
  server_seq bigint,
  business_date date,
  clock_suspect boolean not null default false,
  change_seq bigint not null default 0,
  unique (toko_id, receipt_no)
);

create table sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references sales(id) on delete cascade,
  product_id uuid references products(id),
  unit_id uuid references product_units(id),
  free_name text,
  qty bigint not null,
  qty_base bigint not null,
  unit_price bigint not null,
  price_source text check (price_source in ('eceran','grosir','tipe','promo','khusus','manual')),
  discount bigint not null default 0,
  line_total bigint not null,
  cost_c100 bigint,
  is_receh_swap boolean not null default false,
  refill_mode text check (refill_mode in ('tukar','baru','deposit')),
  consignor_id uuid,
  ppob_ref text,
  ppob_amount bigint,
  ppob_admin_fee bigint,
  entered_by_amount boolean not null default false,
  approver_id uuid references members(id)
);

create table sale_payments (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references sales(id) on delete cascade,
  method text not null check (method in ('tunai','qris','transfer','kasbon','saldo','dp')),
  amount bigint not null,
  account_id uuid references drawers(id),
  confirmed_by uuid references members(id),
  reference text,
  stage text check (stage in ('dp','pelunasan','biasa'))
);

create table sale_adjustments (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references sales(id) on delete cascade,
  type text not null check (type in ('pembulatan_kembalian','potongan_kecil','ke_saldo')),
  amount bigint not null,
  account text check (account in ('pendapatan_lain','biaya_promosi')),
  reason text
);

create table sale_returns (
  id uuid primary key,
  toko_id uuid not null references tokos(id) on delete cascade,
  sale_id uuid not null references sales(id),
  session_id uuid references drawer_sessions(id),
  member_id uuid references members(id),
  approver_id uuid references members(id),
  reason text,
  total_refund bigint not null default 0,
  refund_kasbon bigint not null default 0,
  refund_cash bigint not null default 0,
  refund_saldo bigint not null default 0,
  refund_outside bigint not null default 0,
  over_time_limit boolean not null default false,
  occurred_at timestamptz not null default now(),
  received_at timestamptz not null default now(),
  server_seq bigint,
  change_seq bigint not null default 0
);

create table sale_return_items (
  id uuid primary key default gen_random_uuid(),
  return_id uuid not null references sale_returns(id) on delete cascade,
  sale_item_id uuid not null references sale_items(id),
  qty bigint not null,
  qty_base bigint not null,
  refund_amount bigint not null,
  condition text check (condition in ('rak','rusak'))
);

create table voids (
  id uuid primary key,
  toko_id uuid not null references tokos(id) on delete cascade,
  sale_id uuid not null unique references sales(id),
  session_id uuid references drawer_sessions(id),
  member_id uuid references members(id),
  approver_id uuid references members(id),
  reason text,
  refund_cash bigint not null default 0,
  refund_saldo bigint not null default 0,
  occurred_at timestamptz not null default now(),
  received_at timestamptz not null default now(),
  server_seq bigint,
  change_seq bigint not null default 0
);

create table qris_reconciliations (
  id uuid primary key default gen_random_uuid(),
  toko_id uuid not null references tokos(id) on delete cascade,
  business_date date not null,
  merchant_total bigint not null,
  app_total bigint not null,
  difference bigint not null,
  member_id uuid references members(id),
  created_at timestamptz not null default now()
);

-- §8.2 customer_ledger (butuh sales, drawer_sessions)
create table customer_ledger (
  id uuid primary key,
  toko_id uuid not null references tokos(id) on delete cascade,
  customer_id uuid not null references customers(id),
  account text not null check (account in ('kasbon','saldo','deposit')),
  type text not null,
  amount bigint not null,
  sale_id uuid references sales(id),
  session_id uuid references drawer_sessions(id),
  applies_to uuid references customer_ledger(id),
  due_date date,
  method text,
  container_product_id uuid references products(id),
  member_id uuid references members(id),
  approver_id uuid references members(id),
  over_limit boolean not null default false,
  occurred_at timestamptz not null default now(),
  received_at timestamptz not null default now(),
  server_seq bigint,
  change_seq bigint not null default 0
);

create table kasbon_allocations (
  id uuid primary key default gen_random_uuid(),
  toko_id uuid not null references tokos(id) on delete cascade,
  payment_id uuid not null references customer_ledger(id),
  debt_id uuid not null references customer_ledger(id),
  amount bigint not null
);
