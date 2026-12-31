-- Cermin migrasi yang sudah diterapkan live (revoke_verify_member_pin_public): hanya service_role boleh memanggil.
revoke execute on function public.verify_member_pin(text, text, text) from public, anon, authenticated;
grant execute on function public.verify_member_pin(text, text, text) to service_role;
