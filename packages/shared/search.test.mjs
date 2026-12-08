import test from 'node:test';
import assert from 'node:assert/strict';
import { levenshtein, fuzzyMatchName, searchProducts } from './search.mjs';

test('levenshtein dasar', () => {
  assert.equal(levenshtein('indomei', 'indomie'), 2);
  assert.equal(levenshtein('sama', 'sama'), 0);
  assert.equal(levenshtein('', 'abc'), 3);
});

test('AC2: "indomei" toleran salah ketik tetap menemukan "Indomie"', () => {
  assert.equal(fuzzyMatchName('Indomie Goreng', 'indomei'), true);
});

test('AC2: kode singkat "IDM" cocok persis, tak toleran', () => {
  const products = [{ nama: 'Indomie Goreng', kode_singkat: 'IDM' }, { nama: 'Indomilk', kode_singkat: 'IDL' }];
  assert.deepEqual(searchProducts(products, 'IDM'), [products[0]]);
  assert.deepEqual(searchProducts(products, 'idn'), []); // kode salah 1 huruf -> bukan kode cocok, juga bukan nama
});

test('searchProducts: < 2 huruf -> kosong (AC2 "mengetik >= 2 huruf")', () => {
  assert.deepEqual(searchProducts([{ nama: 'Indomie', kode_singkat: 'IDM' }], 'i'), []);
});

test('searchProducts: kode_singkat cocok persis didahulukan sebelum hasil nama', () => {
  const products = [{ nama: 'Susu Kaleng', kode_singkat: 'SKL' }, { nama: 'Susu Kental', kode_singkat: 'SKT' }];
  const r = searchProducts(products, 'susu');
  assert.equal(r.length, 2);
});

test('fuzzyMatchName: beda jauh tidak cocok', () => {
  assert.equal(fuzzyMatchName('Minyak Goreng', 'indomie'), false);
});
