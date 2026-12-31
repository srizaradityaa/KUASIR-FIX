-- Audit F-01/F-02: klien tak bisa membaca devices.code sendiri (RLS) -> nomor struk memakai 2 huruf id (bisa kembar -> penjualan ditolak).
-- device_self(): kode perangkat + urutan struk tertinggi yang sudah ada di server (aman setelah instal ulang).
create or replace function public.device_self() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_t uuid := device_toko_id(); v_d devices%rowtype; v_max bigint;
begin
  select * into v_d from devices where id = jwt_device_id();
  select coalesce(max(substring(receipt_no from '-(\d+)$')::bigint), 0) into v_max
    from sales where toko_id = v_t and device_id = v_d.id and receipt_no ~ '-\d+$';
  return jsonb_build_object('code', v_d.code, 'receipt_seq_high', greatest(v_max, coalesce(v_d.receipt_seq_high, 0)));
end $$;
revoke all on function public.device_self() from public, anon;
grant execute on function public.device_self() to authenticated;
