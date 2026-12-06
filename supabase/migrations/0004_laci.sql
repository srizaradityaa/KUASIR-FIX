-- Model_data.md §5 Laci
create table drawers (
  id uuid primary key default gen_random_uuid(),
  toko_id uuid not null references tokos(id) on delete cascade,
  type text not null check (type in ('bersama','pribadi')),
  member_id uuid references members(id),
  nama text not null,
  active boolean not null default true
);

alter table members add constraint members_default_drawer_id_fkey foreign key (default_drawer_id) references drawers(id);

create table drawer_sessions (
  id uuid primary key,
  toko_id uuid not null references tokos(id) on delete cascade,
  drawer_id uuid not null references drawers(id),
  opened_by uuid references members(id),
  opened_device_id uuid references devices(id),
  occurred_at timestamptz not null default now(),
  opening_cash bigint not null default 0,
  opening_denoms jsonb,
  merged_into uuid references drawer_sessions(id),
  closed_by uuid references members(id),
  closed_at timestamptz,
  counted_cash bigint,
  closing_denoms jsonb,
  expected_cash bigint,
  selisih bigint,
  status text not null default 'open' check (status in ('open','closed','merged')),
  received_at timestamptz not null default now(),
  server_seq bigint,
  change_seq bigint not null default 0
);
create unique index drawer_sessions_open_idx on drawer_sessions(drawer_id) where status = 'open';

create table drawer_segments (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references drawer_sessions(id) on delete cascade,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  counted_cash bigint,
  expected_cash bigint,
  selisih bigint,
  handed_by uuid references members(id),
  received_by uuid references members(id),
  skipped_count boolean not null default false
);
