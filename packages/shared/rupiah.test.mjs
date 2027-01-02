import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRp } from './rupiah.mjs';

test('parseRp: format id-ID, Rp, desimal dibulatkan, batal/kosong = 0, sampah = NaN', () => {
  assert.equal(parseRp('10.000'), 10000);
  assert.equal(parseRp('Rp 15.000'), 15000);
  assert.equal(parseRp('2500'), 2500);
  assert.equal(parseRp('1.500,6'), 1501);
  assert.equal(parseRp(null), 0);
  assert.equal(parseRp('  '), 0);
  assert.ok(Number.isNaN(parseRp('abc')));
  assert.equal(parseRp('1500.5'.replace('.', ',')), 1501); // koma = desimal
});
