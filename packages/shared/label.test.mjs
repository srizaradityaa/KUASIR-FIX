import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ean13Check, isEan13, newStoreBarcode, ean13Modules, labelData } from './label.mjs';

test('EAN-13: digit cek & validasi (4006381333931 sah)', () => {
  assert.equal(ean13Check('400638133393'), 1); assert.ok(isEan13('4006381333931')); assert.ok(!isEan13('4006381333932'));
});
test('TS-FTR-07: barcode toko berawalan internal, sah, unik', () => {
  const used = new Set(); let seed = 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 200; i++) { const b = newStoreBarcode('2001', used, rnd); assert.ok(isEan13(b)); assert.ok(b.startsWith('2001')); assert.ok(!used.has(b)); used.add(b); }
});
test('ean13Modules: 95 modul, pelindung 101 di tepi dan tengah', () => {
  const m = ean13Modules('4006381333931');
  assert.equal(m.length, 95); assert.equal(m.slice(0, 3), '101'); assert.equal(m.slice(45, 50), '01010'); assert.equal(m.slice(-3), '101');
});
test('TS-FTR-08: label berisi nama, harga per satuan, grosir, barcode', () => {
  const d = labelData({ nama: 'Gula', barcode: '2001000000011', units: [{ nama: 'kg', harga: 15000, grosir: [{ min_qty: 10, price: 14000 }] }] });
  assert.deepEqual(d.harga, ['kg: Rp15.000']); assert.equal(d.grosir.length, 1); assert.equal(d.barcode, '2001000000011');
});
