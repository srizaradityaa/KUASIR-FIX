-- §11 Titipan dan PPOB
create table consignors (
  id uuid primary key default gen_random_uuid(),
  toko_id uuid not null references tokos(id) on delete cascade,
  nama text not null,
  phone_e164 text,
  change_seq bigint not null default 0
);

alter table products add constraint products_consignor_id_fkey foreign key (consignor_id) references consignors(id);
alter table sale_items add constraint sale_items_consignor_id_fkey foreign key (consignor_id) references consignors(id);
alter table purchases add constraint purchases_consignor_id_fkey foreign key (consignor_id) references consignors(id);

create table consignment_receipts (
  id uuid primary key,
  toko_id uuid not null references tokos(id) on delete cascade,
  consignor_id uuid not null references consignors(id),
  product_id uuid not null references products(id),
  qty_base bigint not null,
  occurred_at timestamptz not null default now(),
  received_at timestamptz not null default now(),
  server_seq bigint,
  member_id uuid references members(id),
  change_seq bigint not null default 0
);

create table consignment_settlements (
  id uuid primary key,
  toko_id uuid not null references tokos(id) on delete cascade,
  consignor_id uuid not null references consignors(id),
  period_from date not null,
  period_to date not null,
  counted_remaining jsonb,
  sold_counted bigint,
  sold_recorded bigint,
  amount bigint not null,
  paid_from text check (paid_from in ('laci','luar')),
  session_id uuid references drawer_sessions(id),
  returned_qty jsonb,
  member_id uuid references members(id),
  occurred_at timestamptz not null default now(),
  received_at timestamptz not null default now(),
  server_seq bigint,
  change_seq bigint not null default 0
);

create table ppob_providers (
  id uuid primary key default gen_random_uuid(),
  toko_id uuid not null references tokos(id) on delete cascade,
  nama text not null,
  low_balance_threshold bigint,
  balance bigint not null default 0,
  change_seq bigint not null default 0
);

alter table products add constraint products_ppob_provider_id_fkey foreign key (ppob_provider_id) references ppob_providers(id);

create table ppob_ledger (
  id uuid primary key,
  toko_id uuid not null references tokos(id) on delete cascade,
  provider_id uuid not null references ppob_providers(id),
  type text not null check (type in ('isi','jual','koreksi')),
  amount bigint not null,
  sale_item_id uuid references sale_items(id),
  from_drawer boolean not null default false,
  session_id uuid references drawer_sessions(id),
  member_id uuid references members(id),
  occurred_at timestamptz not null default now(),
  received_at timestamptz not null default now(),
  server_seq bigint,
  change_seq bigint not null default 0
);

create table cash_services (
  id uuid primary key,
  toko_id uuid not null references tokos(id) on delete cascade,
  session_id uuid references drawer_sessions(id),
  segment_id uuid references drawer_segments(id),
  type text not null check (type in ('tarik_tunai','transfer_tunai')),
  principal bigint not null,
  admin_fee bigint not null default 0,
  account_id uuid references drawers(id),
  member_id uuid references members(id),
  occurred_at timestamptz not null default now(),
  received_at timestamptz not null default now(),
  server_seq bigint,
  change_seq bigint not null default 0
);

-- §12 Buku Kas dan Pos Pemilik
create table expense_categories (
  id uuid primary key default gen_random_uuid(),
  toko_id uuid not null references tokos(id) on delete cascade,
  nama text not null,
  change_seq bigint not null default 0
);

create table cash_entries (
  id uuid primary key,
  toko_id uuid not null references tokos(id) on delete cascade,
  session_id uuid references drawer_sessions(id),
  segment_id uuid references drawer_segments(id),
  direction smallint not null check (direction in (-1,1)),
  category text not null check (category in (
    'kas_keluar_harian','bayar_supplier','operasional','setoran_titipan','isi_ppob',
    'pindah_keluar','pindah_masuk','ambil_pemilik','tambah_uang','setoran_modal',
    'masuk_lain','cair_saldo','kembali_deposit'
  )),
  expense_category_id uuid references expense_categories(id),
  amount bigint not null,
  description text,
  transfer_id uuid,
  ref_id uuid,
  photo_key text,
  member_id uuid references members(id),
  approver_id uuid references members(id),
  occurred_at timestamptz not null default now(),
  received_at timestamptz not null default now(),
  server_seq bigint,
  change_seq bigint not null default 0
);

create table owner_entries (
  id uuid primary key,
  toko_id uuid not null references tokos(id) on delete cascade,
  type text not null check (type in ('gaji','ambil_pribadi','konsumsi','setoran_modal','pinjaman_masuk','pinjaman_kembali')),
  amount bigint not null,
  cash_entry_id uuid references cash_entries(id),
  stock_movement_id uuid references stock_movements(id),
  supplier_ledger_id uuid references supplier_ledger(id),
  note text,
  occurred_at timestamptz not null default now(),
  received_at timestamptz not null default now(),
  server_seq bigint,
  change_seq bigint not null default 0
);
