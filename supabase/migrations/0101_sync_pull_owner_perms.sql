-- Pemilik tersimpan dengan members.permissions = {} (izin bawaan peran ada di klien, roles.mjs), jadi
-- sync_pull menyaring selisih/expected_cash/cost_c100 bahkan dari pemilik sendiri (Temuan #88).
-- Samakan dengan _member_perm (0078): role = 'pemilik' lolos semua izin. Patch lewat definisi yang hidup agar
-- tidak menyalin badan fungsi yang bisa berbeda dari server.
do $mig$
declare d text;
begin
  d := pg_get_functiondef('public.sync_pull(bigint,int)'::regprocedure);
  d := replace(d, $a$bool_or(coalesce((m.permissions->>'see_cost_profit')::boolean,false))$a$,
                  $b$bool_or(m.role = 'pemilik' or coalesce((m.permissions->>'see_cost_profit')::boolean,false))$b$);
  d := replace(d, $a$bool_or(coalesce((m.permissions->>'see_selisih')::boolean,false))$a$,
                  $b$bool_or(m.role = 'pemilik' or coalesce((m.permissions->>'see_selisih')::boolean,false))$b$);
  if position('m.role = ''pemilik''' in d) = 0 then raise exception 'patch sync_pull tidak kena'; end if;
  execute d;
end $mig$;
