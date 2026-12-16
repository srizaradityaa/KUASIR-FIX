import test from 'node:test';
import assert from 'node:assert/strict';
import { allocate, summarize } from './purchase.mjs';

test('FR-BMS-01 AC2: diskon 10.000 + ongkir 5.000 pada 100.000 dan 50.000 -> -3.333 dan -1.667', () => {
  assert.deepEqual(allocate([100000, 50000], 5000 - 10000), [-3333, -1667]);
});
test('alokasi selalu berjumlah tepat, termasuk sisa pembulatan', () => {
  const a = allocate([1, 1, 1], 100);
  assert.equal(a.reduce((x, y) => x + y, 0), 100);
});
test('summarize: total = subtotal - diskon + ongkir; modal per satuan dasar 1/100', () => {
  const s = summarize([{ qty: 1, unit_cost: 100000, factor: 1 }, { qty: 1, unit_cost: 50000, factor: 1 }], { discount: 10000, shipping: 5000 });
  assert.equal(s.total, 145000);
  assert.deepEqual(s.rows.map((r) => r.cost_c100), [9666700, 4833300]);
});
test('nilai nol tidak membagi dengan nol', () => { assert.deepEqual(allocate([0, 0], 500), [0, 0]); });

import { orderMessage } from './purchase.mjs';
test('FR-BMS-02 AC1: pesan WhatsApp memuat daftar barang', () => {
  const m = orderMessage({ toko: 'Warung Nazilla', sales: 'Pak Budi', items: [{ product: 'Mie', qty: 20, unit: 'dus' }] });
  assert.match(m, /Warung Nazilla/); assert.match(m, /- Mie: 20 dus/);
});
