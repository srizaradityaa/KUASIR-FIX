import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPriceInfo } from './pricecheck.mjs';

const base = {
  product: { nama: 'Gula', stock_qty: 7, shelf_location: 'Rak A2' },
  units: [{ id: 'u1', nama: 'kg', price: 15000, is_default: true, cost_price_c100: 1200000 }],
  lists: [{ id: 'L1', is_default: true, nama: 'Umum' }, { id: 'L2', nama: 'Warung' }],
  tiers: [{ unit_id: 'u1', price_list_id: 'L1', min_qty: 1, price: 15000 }, { unit_id: 'u1', price_list_id: 'L1', min_qty: 10, price: 14000 }, { unit_id: 'u1', price_list_id: 'L2', min_qty: 1, price: 13500 }],
};

test('TS-CEK-01 AC1: eceran, grosir, tipe pelanggan, stok, rak', () => {
  const i = buildPriceInfo(base);
  assert.equal(i.stok, 7); assert.equal(i.rak, 'Rak A2');
  assert.deepEqual(i.units[0].grosir, [{ min_qty: 10, price: 14000 }]);
  assert.deepEqual(i.units[0].tipe, [{ nama: 'Warung', min_qty: 1, price: 13500 }]);
});
test('TS-CEK-01 AC3: harga beli & margin hanya untuk yang berizin', () => {
  assert.equal('beli' in buildPriceInfo(base).units[0], false);
  const c = buildPriceInfo({ ...base, canCost: true }).units[0];
  assert.equal(c.beli, 12000); assert.equal(c.margin, 3000);
});
