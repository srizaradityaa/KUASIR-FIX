import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv, validateImport, IMPORT_COLUMNS } from './import.mjs';

test('TS-IMP-01: 1.000 baris, 12 salah -> 988 valid, 12 beralasan', () => {
  const lines = [IMPORT_COLUMNS.join(',')];
  for (let i = 0; i < 1000; i++) lines.push([`Barang ${i}`, '', 'pcs', i < 12 ? 'abc' : String(1000 + i), '', String(100000 + i), '', '', ''].join(','));
  const r = validateImport(parseCsv(lines.join('\r\n')));
  assert.equal(r.valid.length, 988); assert.equal(r.invalid.length, 12);
  assert.ok(r.invalid.every((x) => x.reason.includes('Harga') && x.line >= 2));
});
test('barcode ganda (di berkas & di toko), kategori tak dikenal, kolom wajib', () => {
  const csv = 'nama;harga_jual;barcode;kategori\nA;1.500;12345;Minuman\nB;2000;12345;\nC;100;99999;\nD;5;;Rokok';
  const r = validateImport(parseCsv(csv), { barcodes: ['99999'], categories: { minuman: 'k1' } });
  assert.equal(r.valid.length, 1); assert.equal(r.valid[0].target.price, 1500); assert.equal(r.valid[0].target.category_id, 'k1');
  assert.deepEqual(r.invalid.map((x) => x.line), [3, 4, 5]);
  assert.match(validateImport(parseCsv('nama\nA')).error, /harga_jual/);
});
test('parseCsv: kutip, koma di dalam sel, BOM', () => {
  assert.deepEqual(parseCsv('\uFEFFa,b\n"x, y","he said ""hi"""'), [['a', 'b'], ['x, y', 'he said "hi"']]);
});
