import test from 'node:test';
import assert from 'node:assert/strict';
import { uuid7 } from './uuid7.mjs';

test('uuid7: format valid dan versi 7', () => {
  const id = uuid7();
  assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});

test('uuid7: time-ordered (id lebih baru > id lebih lama secara leksikografis)', async () => {
  const a = uuid7();
  await new Promise((r) => setTimeout(r, 5));
  const b = uuid7();
  assert.equal(a < b, true);
});

test('uuid7: unik', () => {
  const ids = new Set(Array.from({ length: 1000 }, uuid7));
  assert.equal(ids.size, 1000);
});
