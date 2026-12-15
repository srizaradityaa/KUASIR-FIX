-- MS-5.1 (Model data 14.1 no.1): tolak penjualan bila cash_received - change_given <> Σ pembayaran tunai.
-- Menyisipkan blok pemeriksaan tepat sebelum loop approver_id di apply_sale_event (patch via pg_get_functiondef).
do $$
declare d text; a text; n text;
begin
  select pg_get_functiondef(oid) into d from pg_proc where proname='apply_sale_event';
  a := E'  for v_item in select * from jsonb_array_elements(coalesce(p_data->''items'',''[]''::jsonb)) loop\n    if nullif(v_item->>''approver_id'','''') is not null then';
  if position(a in d) = 0 then raise exception 'anchor not found'; end if;
  n := E'  -- MS-5.1 (Model data 14.1 no.1): tunai bersih = Σ pembayaran tunai (kasbon/bayar ditambah di MS-5.3).\n  if not p_bypass_invariant and p_data->>''kind'' is distinct from ''pesanan'' and\n     coalesce((p_data->>''cash_received'')::bigint,0) - coalesce((p_data->>''change_given'')::bigint,0)\n       <> (select coalesce(sum((p->>''amount'')::bigint),0) from jsonb_array_elements(coalesce(p_data->''payments'',''[]''::jsonb)) p where p->>''method'' = ''tunai'') then\n    raise exception ''INVARIANT_VIOLATION: cash mismatch'' using errcode = ''22023'';\n  end if;\n\n' || a;
  execute replace(d, a, n);
end $$;
