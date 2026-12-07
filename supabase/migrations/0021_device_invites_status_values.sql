alter table device_invites drop constraint device_invites_status_check;
alter table device_invites add constraint device_invites_status_check
  check (status = any (array['open','requested','approved','rejected','claimed','expired']));
