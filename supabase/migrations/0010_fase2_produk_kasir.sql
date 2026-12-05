-- Fase 2 (Roadmap_implementasi.md): Produk dan Kasir (M04 sebagian, M05).
--
-- Dibangun: kategori/sub-kategori (sudah ada tabelnya sejak 0001), multi-satuan
-- (sudah ada tabelnya, di sini ditambah tiers/promo per satuan), multi-barcode +
-- barcode toko (tabel sudah ada, di sini ditambah RPC generator), arsip+duplikasi,
-- harga grosir bertingkat, promo berjangka, harga khusus per pelanggan, item bebas,
-- diskon & ubah harga per baris, catatan & nama pembeli, tahan/lanjutkan transaksi.
--
-- PENYIMPANGAN yang disengaja (konsisten dengan catatan Fase 0/1): tipe pelanggan
-- (Langganan/Reseller) disimpan sebagai label (customers.tipe) tapi daftar harga
-- KHUSUS PER TIPE (bukan per pelanggan) belum dibangun — hanya "harga khusus per
-- pelanggan" (customer_prices) yang diimplementasikan, karena itu kasus pemakaian
-- yang jauh lebih umum di warung. Scan kamera/scanner, pintasan keyboard, mode satu
-- tangan, dan suara kasir juga belum dibangun — itu pekerjaan integrasi
-- hardware/UX besar yang di luar cakupan sesi buildless ini; keranjang & kasir
-- tetap bisa dipakai sepenuhnya lewat sentuh/ketik.

alter table product_units add column if not exists tiers jsonb not null default '[]'::jsonb;
alter table product_units add column if not exists promo_price bigint;
alter table product_units add column if not exists promo_start timestamptz;
alter table product_units add column if not exists promo_end timestamptz;

alter table customers add column if not exists tipe text not null default 'umum' check (tipe in ('umum','langganan','reseller'));

create table customer_prices (
  id uuid primary key default gen_random_uuid(),
  toko_id uuid not null references tokos(id) on delete cascade,
  customer_id uuid not null references customers(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  price bigint not null,
  created_at timestamptz not null default now(),
  unique (customer_id, product_id)
);
alter table customer_prices enable row level security;
create trigger trg_customer_prices_toko_id before insert on customer_prices
  for each row execute function set_toko_id();
create policy customer_prices_rw on customer_prices for all using (toko_id = auth_toko_id()) with check (toko_id = auth_toko_id());

-- Barcode toko: nomor berurut atomik per toko (prefix + seq dari toko_settings).
create or replace function next_store_barcode() returns text
language plpgsql security definer set search_path = public as $$
declare
  v_toko_id uuid := auth_toko_id();
  v_seq bigint;
  v_prefix text;
begin
  if v_toko_id is null then raise exception 'tidak ada toko untuk pengguna ini'; end if;
  update toko_settings set store_barcode_seq = store_barcode_seq + 1
    where toko_id = v_toko_id
    returning store_barcode_seq, store_barcode_prefix into v_seq, v_prefix;
  return v_prefix || lpad(v_seq::text, 8, '0');
end;
$$;
revoke execute on function next_store_barcode() from public;
grant execute on function next_store_barcode() to authenticated;
