-- Model_data.md §6 Produk
create table categories (
  id uuid primary key default gen_random_uuid(),
  toko_id uuid not null references tokos(id) on delete cascade,
  parent_id uuid references categories(id),
  nama text not null,
  sort_order int not null default 0,
  color text
);

create table products (
  id uuid primary key default gen_random_uuid(),
  toko_id uuid not null references tokos(id) on delete cascade,
  category_id uuid references categories(id),
  kind text not null default 'stok' check (kind in ('stok','titipan','isi_ulang','wadah','jasa','layanan')),
  nama text not null,
  kode_singkat text,
  merek text,
  deskripsi text,
  tags text[] not null default '{}',
  base_unit text not null default 'pcs',
  is_weighed boolean not null default false,
  weigh_step bigint not null default 1,
  min_stock bigint,
  target_stock bigint,
  shelf_location text,
  is_favorite boolean not null default false,
  is_receh_item boolean not null default false,
  track_expiry boolean not null default false,
  photo_key text,
  current_cost_c100 bigint not null default 0,
  stock_qty bigint not null default 0,
  needs_check boolean not null default false,
  suspicion_level text check (suspicion_level in ('rendah','sedang','tinggi')),
  last_supplier_id uuid,
  last_purchase_unit_id uuid,
  container_product_id uuid references products(id),
  container_price bigint,
  deposit_price bigint,
  consignor_id uuid,
  consign_price bigint,
  ppob_provider_id uuid,
  open_amount boolean,
  admin_fee bigint,
  archived_at timestamptz,
  field_versions jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  change_seq bigint not null default 0
);
create unique index products_toko_kode_idx on products(toko_id, kode_singkat) where kode_singkat is not null;

create table product_units (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  nama text not null,
  factor bigint not null default 1,
  price bigint not null default 0,
  cost_price_c100 bigint,
  is_default boolean not null default false,
  is_purchase_unit boolean not null default false
);

create table price_lists (
  id uuid primary key default gen_random_uuid(),
  toko_id uuid not null references tokos(id) on delete cascade,
  nama text not null,
  is_default boolean not null default false
);

create table price_tiers (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references product_units(id) on delete cascade,
  price_list_id uuid not null references price_lists(id) on delete cascade,
  min_qty bigint not null default 1,
  price bigint not null
);

create table product_barcodes (
  id uuid primary key default gen_random_uuid(),
  toko_id uuid not null references tokos(id) on delete cascade,
  unit_id uuid not null references product_units(id) on delete cascade,
  barcode text not null,
  is_store_generated boolean not null default false,
  unique (toko_id, barcode)
);

create table price_history (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references product_units(id) on delete cascade,
  tier_id uuid,
  old_price bigint,
  new_price bigint,
  source text check (source in ('manual','massal','impor')),
  batch_id uuid,
  member_id uuid references members(id),
  occurred_at timestamptz not null default now()
);

create table cost_history (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  cost_c100 bigint not null,
  effective_from timestamptz not null default now(),
  source_purchase_id uuid
);

create table price_change_batches (
  id uuid primary key default gen_random_uuid(),
  toko_id uuid not null references tokos(id) on delete cascade,
  member_id uuid references members(id),
  mode text,
  value numeric,
  rounding bigint not null default 0,
  created_at timestamptz not null default now(),
  undone_at timestamptz
);

create table price_change_items (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references price_change_batches(id) on delete cascade,
  unit_id uuid not null references product_units(id),
  tier_id uuid,
  old_price bigint,
  new_price bigint
);

create table master_changes (
  id uuid primary key default gen_random_uuid(),
  toko_id uuid not null references tokos(id) on delete cascade,
  table_name text not null,
  row_id uuid not null,
  field text not null,
  old_value jsonb,
  new_value jsonb,
  member_id uuid,
  device_id uuid,
  occurred_at timestamptz not null default now(),
  server_seq bigint,
  applied boolean not null default true
);
