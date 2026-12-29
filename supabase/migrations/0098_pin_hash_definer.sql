-- Temuan #77: pbkdf2_sha256 hanya bisa dieksekusi postgres; hash_member_pin/verify_member_pin berjalan sbg pemanggil (service_role) -> "permission denied for function pbkdf2_sha256".
-- Jadikan SECURITY DEFINER (search_path sudah dipatok); EXECUTE tetap dibatasi ACL masing-masing.
alter function public.hash_member_pin(text) security definer;
alter function public.verify_member_pin(text, text, text) security definer;
alter function public.admin_hash_pin(text) security definer;
alter function public.admin_hash_pin(text) set search_path = public, extensions;
