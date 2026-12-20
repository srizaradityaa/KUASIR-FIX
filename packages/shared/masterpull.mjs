// Temuan #65: hasil rpc master_pull -> daftar [toko lokal, baris] berurutan (induk dulu agar turunan bisa dicari).
export const MASTER_STORES = {
  categories: 'master_categories', products: 'master_products', product_units: 'master_product_units', price_lists: 'master_price_lists',
  price_tiers: 'master_price_tiers', promo_prices: 'master_promo_prices', customers: 'master_customers', customer_prices: 'master_customer_prices',
  suppliers: 'master_suppliers', consignors: 'master_consignors', product_barcodes: 'master_product_barcodes',
  expense_categories: 'master_expense_categories', ppob_providers: 'master_ppob_providers', unmet_requests: 'master_unmet_requests',
};

// [toko, baris] = simpan; [toko, null, id] = hapus (tombstone dari master_tombstones). Hapus dijalankan terakhir.
export function masterOps(changes = {}) {
  const puts = Object.entries(MASTER_STORES).flatMap(([table, store]) => (changes[table] ?? []).map((row) => [store, row]));
  const dels = (changes.master_tombstones ?? []).filter((t) => MASTER_STORES[t.table_name]).map((t) => [MASTER_STORES[t.table_name], null, t.row_id]);
  return [...puts, ...dels];
}
