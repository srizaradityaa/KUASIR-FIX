import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newPrice, planBulk, undoPlan, suggestPrice } from './bulkprice.mjs';

test('TS-FTR-05: 3.500 naik 7% bulat 100 = 3.800', () => assert.equal(newPrice(3500, 'naik_pct', 7, 100), 3800));
test('TS-FTR-04: naik Rp1.000 semua harga; turun tak negatif; tetapkan', () => {
  assert.equal(newPrice(25000, 'naik_rp', 1000, 0), 26000);
  assert.equal(newPrice(500, 'turun_rp', 1000, 0), 0);
  assert.equal(newPrice(999, 'tetapkan', 1500, 500), 1500);
});
test('AC3: di bawah modal ditandai', () => {
  const [a, b] = planBulk([{ old: 1000, cost: 900 }, { old: 1000, cost: 950 }], { mode: 'turun_pct', value: 10, rounding: 0 });
  assert.equal(a.below_cost, false); assert.equal(b.below_cost, true);
});
test('TS-FTR-06: batal 24 jam, satu barang diubah lagi -> dilewati', () => {
  const batch = { created_at: new Date().toISOString(), items: [{ id: 'a', new: 3800, old: 3500 }, { id: 'b', new: 5000, old: 4500 }] };
  const r = undoPlan(batch, { a: 3800, b: 5100 });
  assert.deepEqual(r.revert.map((x) => x.id), ['a']); assert.deepEqual(r.skipped.map((x) => x.id), ['b']);
  assert.equal(undoPlan(batch, {}, Date.now() + 25 * 3600 * 1000).error, 'Lewat 24 jam');
});
test('FR-PRD-06 AC3: modal 2.000, margin 15%, bulat 100 -> 2.400', () => {
  assert.equal(suggestPrice(2000, 1500, 100), 2400);
  assert.equal(suggestPrice(0, 1500, 100), null);
});
