-- Audit F-13: apply_ppob_ledger_event & apply_consignment_settlement_event tidak memeriksa sesi laci milik toko yang sama (perangkat toko A bisa mengacu sesi toko B bila tahu uuid-nya).
do $$
declare d text;
begin
  d := pg_get_functiondef('public.apply_ppob_ledger_event'::regproc);
  assert position('isi dari laci butuh sesi laci' in d) > 0, 'anchor ppob';
  d := replace(d, 'raise exception ''VALIDATION_FAILED: isi dari laci butuh sesi laci''; end if;',
    'raise exception ''VALIDATION_FAILED: isi dari laci butuh sesi laci''; end if;' || E'\n    ' ||
    'if v_drawer and not exists (select 1 from drawer_sessions where id = v_sess and toko_id = p_toko) then raise exception ''VALIDATION_FAILED: sesi laci tidak dikenal''; end if;');
  execute d;
  d := pg_get_functiondef('public.apply_consignment_settlement_event'::regproc);
  assert position('setoran dari laci butuh sesi laci' in d) > 0, 'anchor consign';
  d := replace(d, 'raise exception ''VALIDATION_FAILED: setoran dari laci butuh sesi laci''; end if;',
    'raise exception ''VALIDATION_FAILED: setoran dari laci butuh sesi laci''; end if;' || E'\n  ' ||
    'if v_paid = ''laci'' and not exists (select 1 from drawer_sessions where id = v_sess and toko_id = p_toko) then raise exception ''VALIDATION_FAILED: sesi laci tidak dikenal''; end if;');
  execute d;
end $$;
