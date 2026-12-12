import test from 'node:test';
import assert from 'node:assert/strict';
import {
  roundUpTo, roundTo, taxFromTotal, priceFromMargin, marginFromPrice,
  allocateProportional, weighedLineTotal, weighedQtyFromAmount, averageCostC100,
  formatStock, quickWeighSteps, saleLineTotal, saleTotals,
} from './money.mjs';

test('roundUpTo kelipatan 100', () => {
  assert.equal(roundUpTo(1450, 100), 1500);
  assert.equal(roundUpTo(1500, 100), 1500);
  assert.equal(roundUpTo(0, 100), 0);
});

test('taxFromTotal: total 11100, rate 11% -> pajak 1100 (contoh Model data §14, MS-5.10)', () => {
  assert.equal(taxFromTotal(11100, 1100), 1100);
});

test('priceFromMargin: modal 8000, margin 15%, rounding 100 -> harga dibulatkan ke atas', () => {
  const price = priceFromMargin(8000, 1500, 100);
  assert.equal(price, 9500); // 8000/0.85 = 9411.76 -> bulat ke atas 9500
  assert.equal(marginFromPrice(price, 8000) >= 1500, true);
});

test('weighedLineTotal: 250 gram @ Rp14.000/kg -> 3500 (contoh Model data)', () => {
  assert.equal(weighedLineTotal(250, 14000), 3500);
});

test('weighedQtyFromAmount: nominal 3500 @ Rp14.000/kg -> 250 gram', () => {
  assert.equal(weighedQtyFromAmount(3500, 14000), 250);
});

// Temuan #24: contoh literal dokumen tak diuji langsung (angka berbeda dari tes di atas).
test('weighedQtyFromAmount: Rp10.000 @ Rp14.000/kg -> 714 g (contoh persis FR-PRD-03 AC4)', () => {
  assert.equal(weighedQtyFromAmount(10000, 14000), 714);
});

test('allocateProportional: diskon Rp1.000 atas baris Rp10.000/Rp5.000 -> 667/333 (contoh persis FR-KSR-02 AC4)', () => {
  assert.deepEqual(allocateProportional([10000, 5000], 1000), [667, 333]);
});

// Temuan #25: inti hitung saveSale() (dulu cuma ada inline di sales.js, tak diuji -- sumber
// bug #22 krn duplikasi rumus). fake-indexeddb tak terpasang (install paket nonaktif di sesi
// ini) jadi transaksi Dexie-nya sendiri msh tak diuji; ini cakup bagian uangnya yg berisiko.
test('saleLineTotal: baris biasa (qty*harga - diskon), tak boleh negatif', () => {
  assert.equal(saleLineTotal({ qty: 3, unit_price: 2000, discount_c: 500 }), 5500);
  assert.equal(saleLineTotal({ qty: 1, unit_price: 1000, discount_c: 5000 }), 0);
});

test('saleLineTotal: baris timbang pakai weighedLineTotal (250g @ Rp14.000/kg -> 3500)', () => {
  assert.equal(saleLineTotal({ qty: 250, unit_price: 14000, is_weighed: true, discount_c: 0 }), 3500);
});

test('saleTotals: diskon keranjang dipotong dari subtotal, tak boleh melebihi subtotal', () => {
  const items = [{ line_total: 10000 }, { line_total: 5000 }];
  assert.deepEqual(saleTotals(items, 1000), { subtotal: 15000, discount_total: 1000, total: 14000 });
  assert.deepEqual(saleTotals(items, 99999), { subtotal: 15000, discount_total: 15000, total: 0 });
});

test('allocateProportional: jumlah persis sama, sisa ke baris terbesar', () => {
  const weights = [1000, 2000, 2999]; // total 5999
  const result = allocateProportional(weights, 100);
  assert.equal(result.reduce((a, b) => a + b, 0), 100);
  assert.equal(result.length, 3);
});

test('allocateProportional: properti - selalu sama dengan totalToAllocate untuk berbagai input', () => {
  for (let i = 0; i < 50; i++) {
    const weights = Array.from({ length: 1 + (i % 5) }, () => 1 + Math.floor(Math.random() * 10000));
    const total = Math.floor(Math.random() * 100000);
    const result = allocateProportional(weights, total);
    assert.equal(result.reduce((a, b) => a + b, 0), total);
  }
});

test('averageCostC100: stok 10 modal 500c100, masuk 10 @ 700c100 -> rata-rata 600c100', () => {
  assert.equal(averageCostC100(10, 500, 10, 700), 600);
});

test('averageCostC100: stok <=0 -> pakai biaya masuk', () => {
  assert.equal(averageCostC100(0, 500, 5, 700), 700);
  assert.equal(averageCostC100(-3, 500, 5, 700), 700);
});

test('formatStock: 245 pcs dgn dus isi 40 -> "6 dus 5 pcs" (contoh Model data FR-PRD-03 AC2)', () => {
  assert.equal(formatStock(245, [{ nama: 'dus', factor: 40 }], 'pcs'), '6 dus 5 pcs');
});

test('formatStock: rokok 132 batang dgn slop=120, bungkus=12 -> "1 slop 1 bungkus"', () => {
  const units = [{ nama: 'slop', factor: 120 }, { nama: 'bungkus', factor: 12 }];
  assert.equal(formatStock(132, units, 'batang'), '1 slop 1 bungkus');
});

test('formatStock: habis satuan besar, sisa 0 -> cuma satuan dasar', () => {
  assert.equal(formatStock(40, [{ nama: 'dus', factor: 40 }], 'pcs'), '1 dus');
});

test('formatStock: stok 0 -> "0 <satuan dasar>"', () => {
  assert.equal(formatStock(0, [{ nama: 'dus', factor: 40 }], 'pcs'), '0 pcs');
});

test('quickWeighSteps: langkah 250g -> ¼,½,¾,1 kg', () => {
  assert.deepEqual(quickWeighSteps(250), [250, 500, 750, 1000]);
});

test('uang selalu integer (tidak ada desimal)', () => {
  const vals = [roundUpTo(1234.5, 100), taxFromTotal(11100, 1100), priceFromMargin(8000, 1500, 100), weighedLineTotal(333, 9999)];
  for (const v of vals) assert.equal(Number.isInteger(v), true);
});
