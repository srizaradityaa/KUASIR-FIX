-- Temuan #82: "column reference "view_mode" is ambiguous" -- parameter `view_mode` bentrok dengan kolom members.view_mode pada UPDATE.
create or replace function public.member_set_view_mode(member_id uuid, view_mode text)
returns jsonb
language plpgsql
security definer
set search_path to public
as $$
declare
  v_member members%rowtype;
begin
  if jwt_device_id() is null then
    raise exception 'UNAUTHENTICATED' using errcode = '28000';
  end if;
  if member_set_view_mode.view_mode not in ('sederhana', 'lengkap') then
    raise exception 'VALIDATION_FAILED: view_mode tidak dikenal' using errcode = '22023';
  end if;
  select * into v_member from members m where m.id = member_set_view_mode.member_id;
  if not found or not v_member.active then
    raise exception 'VALIDATION_FAILED: member not found' using errcode = '22023';
  end if;
  if v_member.role not in ('pemilik', 'kerabat') then
    raise exception 'PERMISSION_REQUIRED: hanya Pemilik/Kerabat dapat pindah mode' using errcode = '42501';
  end if;
  update members m set view_mode = member_set_view_mode.view_mode, updated_at = now(), change_seq = m.change_seq + 1
    where m.id = member_set_view_mode.member_id;
  return jsonb_build_object('ok', true, 'view_mode', member_set_view_mode.view_mode);
end;
$$;
