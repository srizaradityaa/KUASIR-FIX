-- §10 Stok
create table stock_movements (
  id uuid primary key,
  toko_id uuid not null references tokos(id) on delete cascade,
  product_id uuid not null references products(id),
  batch_id uuid,
  qty_base bigint not null,
  type text not null check (type in (
    'sale','void','return','purchase','purchase_correction','supplier_return','opname',
    'adjust_rusak','adjust_hilang','adjust_kedaluwarsa','adjust_konsumsi',
    'container_in','container_out','deposit_out','deposit_in','consign_in','consign_return'
  )),
  ref_id uuid,
  unit_cost_c100 bigint,
  reason text,
  member_id uuid references members(id),
  occurred_at timestamptz not null default now(),
  received_at timestamptz not null default now(),
  server_seq bigint,
  change_seq bigint not null default 0
);

create table stock_batches (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id),
  purchase_item_id uuid references purchase_items(id),
  expiry_date date,
  qty_in bigint not null,
  qty_remaining bigint not null default 0
);

alter table purchase_items add constraint purchase_items_batch_id_fkey foreign key (batch_id) references stock_batches(id);
alter table supplier_return_items add constraint supplier_return_items_batch_id_fkey foreign key (batch_id) references stock_batches(id);
alter table stock_movements add constraint stock_movements_batch_id_fkey foreign key (batch_id) references stock_batches(id);

create table stock_counts (
  id uuid primary key default gen_random_uuid(),
  toko_id uuid not null references tokos(id) on delete cascade,
  scope text not null check (scope in ('kategori','bergilir')),
  category_id uuid references categories(id),
  started_by uuid references members(id),
  status text not null default 'open' check (status in ('open','submitted','approved')),
  approved_by uuid references members(id),
  received_at timestamptz not null default now(),
  server_seq bigint,
  change_seq bigint not null default 0
);

create table stock_count_items (
  id uuid primary key default gen_random_uuid(),
  count_id uuid not null references stock_counts(id) on delete cascade,
  product_id uuid not null references products(id),
  counted_qty bigint not null,
  counted_at timestamptz not null default now(),
  system_qty_at_count bigint,
  difference bigint,
  value_difference bigint,
  member_id uuid references members(id)
);

create table stock_discrepancy_flags (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id),
  level text,
  occurrences int not null default 0,
  total_difference bigint not null default 0,
  total_value bigint not null default 0,
  trend jsonb,
  last_count_id uuid references stock_counts(id),
  updated_at timestamptz not null default now()
);
