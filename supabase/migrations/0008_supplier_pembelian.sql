-- §9 Supplier, Pembelian, Kulakan
create table suppliers (
  id uuid primary key default gen_random_uuid(),
  toko_id uuid not null references tokos(id) on delete cascade,
  nama text not null,
  phone_e164 text,
  sales_name text,
  visit_days smallint[],
  debt_balance bigint not null default 0,
  field_versions jsonb not null default '{}'::jsonb,
  change_seq bigint not null default 0
);

create table purchase_orders (
  id uuid primary key default gen_random_uuid(),
  toko_id uuid not null references tokos(id) on delete cascade,
  supplier_id uuid references suppliers(id),
  status text not null default 'draf' check (status in ('draf','dipesan','sebagian','selesai','batal')),
  sent_via_wa_at timestamptz,
  created_by uuid references members(id),
  field_versions jsonb not null default '{}'::jsonb,
  change_seq bigint not null default 0
);

create table purchase_order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references purchase_orders(id) on delete cascade,
  product_id uuid not null references products(id),
  unit_id uuid not null references product_units(id),
  qty_ordered bigint not null,
  qty_received bigint not null default 0
);

create table purchases (
  id uuid primary key,
  toko_id uuid not null references tokos(id) on delete cascade,
  supplier_id uuid references suppliers(id),
  order_id uuid references purchase_orders(id),
  member_id uuid references members(id),
  price_status text not null default 'final' check (price_status in ('final','pending','rejected','corrected')),
  reviewed_by uuid references members(id),
  payment text not null check (payment in ('lunas','tempo')),
  due_date date,
  discount bigint not null default 0,
  shipping bigint not null default 0,
  total bigint not null default 0,
  photo_key text,
  consignor_id uuid,
  occurred_at timestamptz not null default now(),
  received_at timestamptz not null default now(),
  server_seq bigint,
  change_seq bigint not null default 0
);

create table purchase_items (
  id uuid primary key default gen_random_uuid(),
  purchase_id uuid not null references purchases(id) on delete cascade,
  product_id uuid not null references products(id),
  unit_id uuid not null references product_units(id),
  qty bigint not null,
  qty_base bigint not null,
  unit_cost bigint not null,
  allocated_cost_c100 bigint,
  expiry_date date,
  batch_id uuid,
  empty_containers_returned bigint,
  corrected_qty bigint,
  corrected_unit_cost bigint
);

create table supplier_ledger (
  id uuid primary key,
  toko_id uuid not null references tokos(id) on delete cascade,
  supplier_id uuid not null references suppliers(id),
  type text not null check (type in ('utang','bayar','klaim','pembalik')),
  amount bigint not null,
  purchase_id uuid references purchases(id),
  from_drawer bigint not null default 0,
  from_outside bigint not null default 0,
  from_owner bigint not null default 0,
  session_id uuid references drawer_sessions(id),
  member_id uuid references members(id),
  occurred_at timestamptz not null default now(),
  received_at timestamptz not null default now(),
  server_seq bigint,
  change_seq bigint not null default 0
);

create table supplier_returns (
  id uuid primary key,
  toko_id uuid not null references tokos(id) on delete cascade,
  supplier_id uuid not null references suppliers(id),
  claim text not null check (claim in ('potong_utang','uang_kembali','tukar_barang')),
  status text not null default 'terbuka' check (status in ('terbuka','selesai')),
  member_id uuid references members(id),
  occurred_at timestamptz not null default now(),
  received_at timestamptz not null default now(),
  server_seq bigint,
  change_seq bigint not null default 0
);

create table supplier_return_items (
  id uuid primary key default gen_random_uuid(),
  return_id uuid not null references supplier_returns(id) on delete cascade,
  product_id uuid not null references products(id),
  batch_id uuid,
  qty_base bigint not null,
  value bigint not null
);

create table restock_lists (
  id uuid primary key default gen_random_uuid(),
  toko_id uuid not null references tokos(id) on delete cascade,
  status text not null default 'draf' check (status in ('draf','dipesan','dibelanjakan')),
  order_id uuid references purchase_orders(id),
  purchase_id uuid references purchases(id),
  created_by uuid references members(id),
  change_seq bigint not null default 0
);

create table restock_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references restock_lists(id) on delete cascade,
  product_id uuid not null references products(id),
  unit_id uuid references product_units(id),
  qty bigint,
  supplier_id uuid references suppliers(id),
  is_manual boolean not null default false,
  checked boolean not null default false
);
