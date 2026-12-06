-- §8 Pelanggan dan Buku Pelanggan (dibuat sebelum §7 Penjualan karena sales.customer_id merujuk ini)
create table customers (
  id uuid primary key default gen_random_uuid(),
  toko_id uuid not null references tokos(id) on delete cascade,
  nama text not null,
  phone_e164 text,
  alamat text,
  catatan text,
  price_list_id uuid references price_lists(id),
  receh_pref text check (receh_pref in ('mau','tidak_mau')),
  kasbon_limit bigint,
  special_date date,
  special_label text,
  kasbon_balance bigint not null default 0,
  saldo_balance bigint not null default 0,
  deposit_balance bigint not null default 0,
  anonymized_at timestamptz,
  field_versions jsonb not null default '{}'::jsonb,
  change_seq bigint not null default 0
);

-- §6.6 (butuh customers + product_units)
create table customer_prices (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id) on delete cascade,
  unit_id uuid not null references product_units(id) on delete cascade,
  price bigint not null,
  unique (customer_id, unit_id)
);

create table promo_prices (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references product_units(id) on delete cascade,
  price bigint not null,
  starts_at timestamptz,
  ends_at timestamptz,
  nama text
);
