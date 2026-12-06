create or replace function auth_is_device() returns boolean
language sql stable set search_path = public as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'device', false)
$$;
revoke all on function auth_is_device() from public;
grant execute on function auth_is_device() to authenticated;
