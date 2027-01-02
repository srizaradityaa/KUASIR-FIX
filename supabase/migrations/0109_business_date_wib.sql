-- Audit F-10: business_date penjualan memakai tanggal UTC; laporan memakai tanggal Jakarta -> penjualan 00.00-06.59 WIB masuk hari kemarin.
do $$
declare d text;
begin
  d := pg_get_functiondef('public.apply_sale_event'::regproc);
  assert position('v_occurred_at::date' in d) > 0, 'anchor apply_sale_event';
  d := replace(d, 'v_occurred_at::date', '(v_occurred_at at time zone ''Asia/Jakarta'')::date');
  execute d;
end $$;

update sales set business_date = (occurred_at at time zone 'Asia/Jakarta')::date
 where business_date is distinct from (occurred_at at time zone 'Asia/Jakarta')::date;
