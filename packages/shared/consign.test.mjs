import { test } from 'node:test';
import assert from 'node:assert/strict';
import { settlementPreview } from './consign.mjs';

test('AC2: masuk 50, sisa 8 -> terjual 42, setoran 33.600, selisih 2 bila tercatat 40', () => {
  const p = settlementPreview([{ product_id: 'g', nama: 'Gorengan', consign_price: 800, start_qty: 0, received: 50, sold_recorded: 40 }], { g: 8 });
  assert.equal(p.lines[0].terjual, 42); assert.equal(p.total, 33600); assert.equal(p.selisih, 2);
});
test('TS-TTP-01: titip 30, sisa 8 -> terjual 22', () => {
  const p = settlementPreview([{ product_id: 'k', nama: 'Kue', consign_price: 1500, start_qty: 0, received: 30, sold_recorded: 22 }], { k: 8 });
  assert.equal(p.lines[0].terjual, 22); assert.equal(p.total, 33000); assert.equal(p.selisih, 0);
});
test('sisa melebihi masuk tidak valid; sisa awal ikut dihitung', () => {
  assert.equal(settlementPreview([{ product_id: 'a', nama: 'A', consign_price: 100, start_qty: 0, received: 5, sold_recorded: 0 }], { a: 9 }).valid, false);
  assert.equal(settlementPreview([{ product_id: 'a', nama: 'A', consign_price: 100, start_qty: 4, received: 6, sold_recorded: 0 }], { a: 3 }).lines[0].terjual, 7);
});
import { cashServiceEffect } from './consign.mjs';
test('TS-PPB-02: tarik 100.000 admin 5.000 -> laci -95.000; transfer 200.000 admin 5.000 -> laci +205.000', () => {
  assert.deepEqual(cashServiceEffect('tarik_tunai', 100000, 5000), { laci: -95000, pendapatan: 5000 });
  assert.deepEqual(cashServiceEffect('transfer_tunai', 200000, 5000), { laci: 205000, pendapatan: 5000 });
});
