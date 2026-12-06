-- Model_data.md §4 Anggota, Izin, Perangkat (auth device-centric)
create table members (
  id uuid primary key default gen_random_uuid(),
  toko_id uuid not null references tokos(id) on delete cascade,
  nama text not null,
  role text not null check (role in ('pemilik','kerabat','pegawai','pembantu')),
  permissions jsonb not null default '{}'::jsonb,
  drawer_mode text not null default 'bersama' check (drawer_mode in ('bersama','pribadi')),
  default_drawer_id uuid,
  view_mode text not null default 'sederhana' check (view_mode in ('sederhana','lengkap')),
  theme text,
  font_scale text check (font_scale in ('normal','besar','sangat_besar')),
  photo_key text,
  is_minor boolean not null default false,
  guardian_consent_at timestamptz,
  pin_hash text,
  pin_salt text,
  auth_user_id uuid references auth.users(id),
  active boolean not null default true,
  field_versions jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  change_seq bigint not null default 0
);
create unique index members_auth_user_id_idx on members(auth_user_id) where auth_user_id is not null;

create table devices (
  id uuid primary key default gen_random_uuid(),
  toko_id uuid not null references tokos(id) on delete cascade,
  nama text,
  code text not null,
  auth_user_id uuid unique references auth.users(id),
  approved_by uuid references members(id),
  last_seen_at timestamptz,
  clock_offset_ms bigint,
  pending_outbox int not null default 0,
  receipt_seq_high bigint not null default 0,
  app_version text,
  locked_mode text not null default 'none' check (locked_mode in ('none','cek_harga')),
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  change_seq bigint not null default 0
);
create unique index devices_toko_code_idx on devices(toko_id, code);

create table device_members (
  device_id uuid not null references devices(id) on delete cascade,
  member_id uuid not null references members(id) on delete cascade,
  last_login_at timestamptz not null default now(),
  primary key (device_id, member_id)
);

create table device_invites (
  id uuid primary key default gen_random_uuid(),
  toko_id uuid not null references tokos(id) on delete cascade,
  code text,
  token uuid not null default gen_random_uuid(),
  expires_at timestamptz,
  requested_device_name text,
  status text not null default 'open' check (status in ('open','requested','approved','expired')),
  created_by uuid references members(id)
);
create unique index device_invites_toko_code_open_idx on device_invites(toko_id, code) where status in ('open','requested');

create table invite_attempts (
  id uuid primary key default gen_random_uuid(),
  toko_id uuid not null references tokos(id) on delete cascade,
  device_fingerprint text,
  at timestamptz not null default now()
);

create table push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  toko_id uuid not null references tokos(id) on delete cascade,
  device_id uuid references devices(id),
  member_id uuid references members(id),
  subscription jsonb,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);
