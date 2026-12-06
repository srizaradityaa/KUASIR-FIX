-- Model_data.md §3 Platform dan Toko
create table platform_admins (
  user_id uuid primary key references auth.users(id),
  nama text,
  created_at timestamptz not null default now()
);

create table tokos (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  alamat text,
  telepon text,
  logo_key text,
  timezone text not null default 'Asia/Jakarta',
  day_start_hour smallint not null default 4,
  open_hours jsonb,
  plan text not null default 'gratis' check (plan in ('gratis','langganan','manual')),
  active_until timestamptz,
  status text not null default 'aktif' check (status in ('aktif','tenggang','terkunci')),
  locked_at timestamptz,
  support_access boolean not null default false,
  deletion_requested_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  change_seq bigint not null default 0
);

create table toko_settings (
  toko_id uuid primary key references tokos(id) on delete cascade,
  tax_enabled boolean not null default false,
  tax_rate_bp int not null default 0,
  qris_enabled boolean not null default false,
  qris_image_key text,
  bank_accounts jsonb not null default '[]'::jsonb,
  hpp_method text not null default 'last' check (hpp_method in ('last','average')),
  selisih_threshold bigint not null default 5000,
  change_rounding_enabled boolean not null default false,
  change_rounding_step bigint,
  change_rounding_account text,
  small_discount_max bigint not null default 1000,
  receh_low_threshold bigint not null default 2000,
  count_denominations jsonb,
  default_kasbon_limit bigint not null default 200000,
  allow_negative_stock boolean not null default true,
  return_days int not null default 7,
  price_rounding bigint not null default 100,
  target_margin_bp int not null default 1500,
  expiry_reminder_days int not null default 7,
  suspicious_value_threshold bigint not null default 20000,
  rolling_count_per_day int not null default 5,
  dead_stock_days int not null default 30,
  big_sale_threshold bigint not null default 500000,
  supplier_reminder_days int not null default 3,
  daily_summary_hour smallint not null default 21,
  grid_size smallint not null default 6,
  theme text not null default 'terang',
  font_scale text not null default 'besar',
  receipt_template jsonb,
  store_barcode_prefix text not null default '2001',
  store_barcode_seq bigint not null default 0,
  idle_logout_minutes int not null default 10,
  notification_prefs jsonb,
  field_versions jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  change_seq bigint not null default 0
);

create table hpp_method_changes (
  id uuid primary key default gen_random_uuid(),
  toko_id uuid not null references tokos(id) on delete cascade,
  method text not null check (method in ('last','average')),
  effective_from timestamptz not null default now(),
  changed_by uuid
);

create table subscriptions (
  id uuid primary key default gen_random_uuid(),
  toko_id uuid not null references tokos(id) on delete cascade,
  source text not null check (source in ('manual','gateway')),
  period_start date not null,
  period_end date not null,
  amount bigint not null,
  gateway_ref text unique,
  recorded_by uuid,
  created_at timestamptz not null default now()
);

create table toko_counters (
  toko_id uuid primary key references tokos(id) on delete cascade,
  change_seq bigint not null default 0,
  server_seq bigint not null default 0
);

create table platform_state (
  id boolean primary key default true check (id),
  restore_epoch int not null default 0,
  restored_to timestamptz
);
insert into platform_state (id) values (true);
