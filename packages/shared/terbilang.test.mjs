import test from 'node:test';
import assert from 'node:assert/strict';
import { terbilang, ucapkanTotal, ucapkanKembalian } from './terbilang.mjs';

test('TS-FTR-10: contoh angka wajib', () => {
  assert.equal(terbilang(0), 'nol');
  assert.equal(terbilang(500), 'lima ratus');
  assert.equal(terbilang(1000), 'seribu');
  assert.equal(terbilang(11000), 'sebelas ribu');
  assert.equal(terbilang(100000), 'seratus ribu');
  assert.equal(terbilang(1250750), 'satu juta dua ratus lima puluh ribu tujuh ratus lima puluh');
  assert.equal(terbilang(10000000), 'sepuluh juta');
});

test('angka kecil & belasan', () => {
  assert.equal(terbilang(1), 'satu');
  assert.equal(terbilang(11), 'sebelas');
  assert.equal(terbilang(15), 'lima belas');
  assert.equal(terbilang(20), 'dua puluh');
  assert.equal(terbilang(21), 'dua puluh satu');
});

test('TS-FTR-09: total Rp24.500, kembalian Rp5.500', () => {
  assert.equal(ucapkanTotal(24500), 'Total dua puluh empat ribu lima ratus rupiah');
  assert.equal(ucapkanKembalian(5500), 'Kembalian lima ribu lima ratus rupiah');
});

test('FR-KSR-07 AC1: uang pas -> "Terima kasih"', () => {
  assert.equal(ucapkanKembalian(0), 'Terima kasih');
});
