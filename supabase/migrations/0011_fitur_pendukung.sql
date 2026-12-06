-- §13 Fitur Pendukung
create table unmet_requests (
  id uuid primary key default gen_random_uuid(),
  toko_id uuid not null references tokos(id) on delete cascade,
  nama text not null,
  product_id uuid references products(id),
  status text not null default 'baru' check (status in ('baru','dipertimbangkan','tersedia','ditolak')),
  merged_into uuid references unmet_requests(id),
  est_price bigint,
  field_versions jsonb not null default '{}'::jsonb,
  change_seq bigint not null default 0
);

create table unmet_request_events (
  id uuid primary key,
  toko_id uuid not null references tokos(id) on delete cascade,
  request_id uuid not null references unmet_requests(id) on delete cascade,
  qty bigint not null default 1,
  customer_id uuid references customers(id),
  customer_name text,
  photo_key text,
  member_id uuid references members(id),
  occurred_at timestamptz not null default now(),
  received_at timestamptz not null default now(),
  server_seq bigint,
  change_seq bigint not null default 0
);

create table targets (
  id uuid primary key default gen_random_uuid(),
  toko_id uuid not null references tokos(id) on delete cascade,
  metric text not null check (metric in ('omzet','laba_kotor','transaksi')),
  period text not null check (period in ('hari','bulan')),
  day_type text not null default 'biasa' check (day_type in ('biasa','akhir_pekan','musim')),
  season_from date,
  season_to date,
  value bigint not null,
  active boolean not null default true,
  change_seq bigint not null default 0
);

create table target_snapshots (
  toko_id uuid not null references tokos(id) on delete cascade,
  business_date date not null,
  metric text not null,
  target bigint,
  actual bigint,
  primary key (toko_id, business_date, metric)
);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  toko_id uuid not null references tokos(id) on delete cascade,
  member_id uuid references members(id),
  type text not null,
  payload jsonb,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create table audit_log (
  id uuid primary key default gen_random_uuid(),
  toko_id uuid not null references tokos(id) on delete cascade,
  member_id uuid references members(id),
  device_id uuid references devices(id),
  action text not null,
  entity text not null,
  entity_id uuid,
  data jsonb,
  occurred_at timestamptz not null default now()
);

create table sync_rejections (
  id uuid primary key default gen_random_uuid(),
  toko_id uuid not null references tokos(id) on delete cascade,
  device_id uuid references devices(id),
  record_id uuid not null,
  entity text not null,
  code text not null,
  message text,
  payload jsonb,
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references members(id),
  resolution text check (resolution in ('terima','perbaiki','buang')),
  resolution_reason text,
  replacement_id uuid
);

create table client_errors (
  id uuid primary key default gen_random_uuid(),
  toko_id uuid references tokos(id) on delete cascade,
  device_id uuid references devices(id),
  app_version text,
  message text,
  stack text,
  context jsonb,
  occurred_at timestamptz not null default now()
);
