-- Temuan #76: service_role tanpa hak tabel di schema public (0001 membuat ulang schema tanpa default privileges Supabase).
-- Akibat: semua edge function berkunci service_role (admin-create-toko, device-*, media-sign, notify-dispatch, subscription-webhook) gagal membaca/menulis tabel.
-- service_role = kunci server tepercaya & sudah bypass RLS; hak ini tidak membuka akses anon/authenticated.
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to service_role;
