import test from 'node:test';
import assert from 'node:assert/strict';
import { toCsv, exportName, periodRange } from './export.mjs';
test('TS-LAP-02: CSV memuat angka sama, kutip & rumus dinetralkan', () => {
  const c = toCsv(['Produk', 'Omzet'], [['Gula, pasir', 30000], ['=CMD()', -5]]);
  assert.equal(c, '\uFEFFProduk,Omzet\r\n"Gula, pasir",30000\r\n\'=CMD(),-5');
});
test('nama file berisi laporan & periode; periode 7 hari', () => {
  assert.equal(exportName('Penjualan per hari', '2026-12-01', '2026-12-18'), 'Penjualan_per_hari_2026-12-01_2026-12-18');
  assert.deepEqual(periodRange('7hari', new Date(2026, 11, 18)), ['2026-12-12', '2026-12-18']);
});
