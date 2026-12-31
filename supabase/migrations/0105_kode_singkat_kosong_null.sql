-- Audit F-05: kode_singkat '' bentrok indeks unik parsial products_kode_singkat_idx -> produk kedua tanpa kode ditolak sync_push.
-- Normalisasi di server supaya PWA lama (yang masih mengirim '') juga aman.
create or replace function products_norm_kode() returns trigger language plpgsql as $$
begin
  new.kode_singkat := nullif(btrim(new.kode_singkat), '');
  return new;
end $$;

drop trigger if exists trg_products_norm_kode on products;
create trigger trg_products_norm_kode before insert or update of kode_singkat on products
  for each row execute function products_norm_kode();

update products set kode_singkat = null where btrim(kode_singkat) = '';
