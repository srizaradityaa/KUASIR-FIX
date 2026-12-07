alter table device_invites add column if not exists device_id uuid references devices(id);
alter table device_invites add column if not exists device_login text;
alter table device_invites add column if not exists approved_by uuid references members(id);
alter table device_invites add column if not exists approved_at timestamptz;
