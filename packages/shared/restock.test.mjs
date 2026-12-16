import test from 'node:test';
import assert from 'node:assert/strict';
import { suggestQty, buildRestock, restockCsv } from './restock.mjs';

test('TS-FTR-01: gula stok 4, min 5, target 20, karung 25 -> 1 karung', () => {
  assert.equal(suggestQty({ stock: 4, min: 5, target: 20, factor: 25 }), 1);
});
test('target bawaan 2 x minimum', () => { assert.equal(suggestQty({ stock: 2, min: 5, target: 0, factor: 1 }), 8); });
test('hanya stok <= minimum, bukan arsip', () => {
  const unit = { id: 'u', factor: 25, nama: 'karung' };
  const ps = [{ id: 'a', kind: 'stok', min_stock: 5, target_stock: 20, stock_qty: 4 }, { id: 'b', kind: 'stok', min_stock: 5, stock_qty: 9 }, { id: 'c', kind: 'stok', min_stock: 5, stock_qty: 1, archived_at: 'x' }];
  const r = buildRestock(ps, () => unit);
  assert.deepEqual(r.map((x) => [x.product.id, x.qty]), [['a', 1]]);
});
test('CSV meloloskan tanda kutip', () => { assert.match(restockCsv([{ supplier: 'S', product: 'Gula "A"', qty: 1, unit: 'karung' }]), /"Gula ""A"""/); });
