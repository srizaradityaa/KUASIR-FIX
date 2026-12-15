import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizePhone } from './phone.mjs';
test('FR-PLG-01 AC1: 0812... -> 62812...', () => {
  assert.equal(normalizePhone('0812-3456 789'), '628123456789');
  assert.equal(normalizePhone('+62 812 345'), '62812345');
  assert.equal(normalizePhone('812345'), '62812345');
  assert.equal(normalizePhone(''), null);
});
