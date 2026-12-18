import test from 'node:test';
import assert from 'node:assert/strict';
import { returnTotal, overTimeLimit, returnable } from './retur.mjs';
const sale = { subtotal: 39600, discount_total: 0, occurred_at: '2026-12-01T00:00:00Z' };
const it = { id: 'a', qty: 12, line_total: 39600 };
test('TS-RTR-02: retur 3 dari 12 @3.300 = 9.900', () => assert.equal(returnTotal([it], sale, { a: 3 }), 9900));
test('TS-RTR-05: melebihi sisa ditolak', () => {
  assert.throws(() => returnTotal([{ ...it, returned_qty: 10 }], sale, { a: 3 }));
  assert.equal(returnTotal([{ ...it, returned_qty: 10 }], sale, { a: 2 }), 6600);
});
test('diskon transaksi dibagi sebanding', () => assert.equal(returnTotal([{ id: 'a', qty: 2, line_total: 10000 }], { subtotal: 20000, discount_total: 2000 }, { a: 1 }), 4500));
test('TS-RTR-06: lewat 7 hari; receh/deposit tidak diretur', () => {
  assert.equal(overTimeLimit(sale, 7, Date.parse('2026-12-09T00:00:00Z')), true);
  assert.equal(overTimeLimit(sale, 7, Date.parse('2026-12-07T00:00:00Z')), false);
  assert.equal(returnable({ is_receh_swap: true }), false);
});
