import test from 'node:test';
import assert from 'node:assert/strict';
import { masterOps, MASTER_STORES } from './masterpull.mjs';

test('masterOps: urut induk dulu, tabel tak dikenal diabaikan', () => {
  const ops = masterOps({ product_units: [{ id: 'u' }], products: [{ id: 'p' }], aneh: [{ id: 'x' }] });
  assert.deepEqual(ops, [['master_products', { id: 'p' }], ['master_product_units', { id: 'u' }]]);
});
test('masterOps: kosong', () => { assert.deepEqual(masterOps(), []); });
test('semua tabel master_pull punya toko lokal', () => { assert.equal(Object.keys(MASTER_STORES).length, 14); });
test('masterOps: tombstone jadi hapus, di akhir; tabel tak dikenal diabaikan', () => {
  const ops = masterOps({ products: [{ id: 'p' }], master_tombstones: [{ table_name: 'promo_prices', row_id: 'x' }, { table_name: 'aneh', row_id: 'y' }] });
  assert.deepEqual(ops, [['master_products', { id: 'p' }], ['master_promo_prices', null, 'x']]);
});
