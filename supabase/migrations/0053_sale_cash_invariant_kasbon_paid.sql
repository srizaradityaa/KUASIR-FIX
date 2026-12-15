-- MS-5.4 (BR-TRX-13/19): invarian tunai memperhitungkan kasbon lama yang dibayar tunai di layar bayar yang sama.
-- cash_received - change_given = Σ pembayaran tunai + sales.kasbon_paid_cash (dikirim klien di data kejadian).
do $$
declare d text; a text;
begin
  select pg_get_functiondef(oid) into d from pg_proc where proname='apply_sale_event';
  a := E'where p->>''method'' = ''tunai'') then\n    raise exception ''INVARIANT_VIOLATION: cash mismatch''';
  if position(a in d) = 0 then raise exception 'anchor not found'; end if;
  d := replace(d, a, E'where p->>''method'' = ''tunai'') + coalesce((p_data->>''kasbon_paid_cash'')::bigint,0) then\n    raise exception ''INVARIANT_VIOLATION: cash mismatch''');
  execute d;
end $$;
