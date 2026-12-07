-- Model_data.md: pin_hash/pin_salt HARUS PBKDF2-SHA256, 210.000 iterasi (bukan bcrypt),
-- supaya klien bisa verifikasi PIN offline dengan Web Crypto SubtleCrypto PBKDF2 bawaan
-- browser (tanpa library tambahan). Ganti seluruh pemakaian crypt()/gen_salt('bf') untuk PIN.
-- Diverifikasi thd vektor uji PBKDF2-HMAC-SHA256 standar (password/salt, c=1/4096/210000)
-- cocok persis dgn Node crypto.pbkdf2Sync.

create or replace function public.pbkdf2_sha256(password text, salt bytea, iterations int)
returns bytea
language plpgsql
immutable
as $$
declare
  pw bytea := convert_to(password, 'UTF8');
  u bytea;
  t bytea;
  i int;
  j int;
begin
  u := hmac(salt || '\x00000001'::bytea, pw, 'sha256');
  t := u;
  for i in 2..iterations loop
    u := hmac(u, pw, 'sha256');
    for j in 0..31 loop
      t := set_byte(t, j, get_byte(t, j) # get_byte(u, j));
    end loop;
  end loop;
  return t;
end;
$$;

create or replace function public.hash_member_pin(pin text)
returns jsonb
language plpgsql
as $$
declare
  v_salt text := encode(gen_random_bytes(16), 'hex');
begin
  return jsonb_build_object('hash', encode(pbkdf2_sha256(pin, decode(v_salt, 'hex'), 210000), 'hex'), 'salt', v_salt);
end;
$$;

create or replace function public.verify_member_pin(pin text, hash text, salt text)
returns boolean
language plpgsql
as $$
begin
  if hash is null or salt is null then return false; end if;
  return encode(pbkdf2_sha256(pin, decode(salt, 'hex'), 210000), 'hex') = hash;
end;
$$;

revoke all on function public.pbkdf2_sha256(text, bytea, int) from public;
revoke all on function public.hash_member_pin(text) from public;
grant execute on function public.hash_member_pin(text) to service_role;
grant execute on function public.verify_member_pin(text, text, text) to authenticated, service_role;
