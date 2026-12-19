import { test } from 'node:test';
import assert from 'node:assert/strict';
import { localOverview, settlementPreview } from './consign.mjs';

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

test('TS-OFF-01: ringkasan titipan lokal = baseline server + jual & terima lokal; setoran lokal mereset', () => {
  const products = [{ id: 'g', nama: 'Gorengan', consignor_id: 'c1', kind: 'titipan', consign_price: 800, stock_qty: 30 }, { id: 'x', nama: 'Lain', consignor_id: 'c2', kind: 'titipan' }];
  const sales = [{ id: 's1', occurred_at: '2026-12-10T05:00:00Z' }, { id: 's2', occurred_at: '2026-12-12T05:00:00Z' }, { id: 's3', occurred_at: '2026-12-13T05:00:00Z', status: 'voided' }, { id: 's4', occurred_at: '2026-12-13T06:00:00Z', kind: 'pesanan' }];
  const saleItems = [{ sale_id: 's1', product_id: 'g', qty_base: 99 }, { sale_id: 's2', product_id: 'g', qty_base: 12 }, { sale_id: 's3', product_id: 'g', qty_base: 5 }, { sale_id: 's4', product_id: 'g', qty_base: 5 }];
  const cached = { since: '2026-12-11T00:00:00+00:00', items: [{ product_id: 'g', start_qty: 8, received: 20, sold_recorded: 3 }] };
  const recv = [{ product_id: 'g', qty_base: 10, occurred_at: '2026-12-12T00:00:00Z' }, { product_id: 'g', qty_base: 7, occurred_at: '2026-12-01T00:00:00Z' }];
  const ov = localOverview({ consignorId: 'c1', cached, products, sales, saleItems, recv });
  assert.equal(ov.items.length, 1); // hanya titipan penitip ini
  assert.deepEqual([ov.items[0].start_qty, ov.items[0].received, ov.items[0].sold_recorded], [8, 30, 12]); // s1 sebelum setoran, batal & pesanan tak dihitung; terima lama tak dihitung
  const p = settlementPreview(ov.items, { g: 25 });
  assert.equal(p.lines[0].terjual, 13); assert.equal(p.total, 13 * 800);
  // tanpa cache (penitip baru offline): semua dari lokal
  assert.equal(localOverview({ consignorId: 'c1', cached: null, products, sales, saleItems, recv }).items[0].sold_recorded, 111);
});
