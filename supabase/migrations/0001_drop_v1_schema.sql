-- Hapus skema lama (Fase 0-2, device-centric lama) -- semua tabel 0 baris, aman.
-- Dokumen baru (doc_KUASIR.zip) jadi sumber kebenaran mutlak; skema dibangun ulang total.
drop schema public cascade;
create schema public;
grant usage on schema public to anon, authenticated, service_role;
grant all on schema public to postgres;
create extension if not exists pgcrypto;
