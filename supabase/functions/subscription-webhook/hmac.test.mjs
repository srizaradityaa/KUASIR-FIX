import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hmacHex, verifySignature } from './hmac.mjs';

test('HMAC-SHA256 vektor RFC 4231 #2', async () => {
  assert.equal(await hmacHex('Jefe', 'what do ya want for nothing?'), '5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843');
});
test('tanda tangan salah / kosong ditolak', async () => {
  const s = await hmacHex('k', '{"a":1}');
  assert.equal(await verifySignature('k', '{"a":1}', s), true);
  assert.equal(await verifySignature('k', '{"a":2}', s), false);
  assert.equal(await verifySignature('k', '{"a":1}', ''), false);
  assert.equal(await verifySignature('k', '{"a":1}', undefined), false);
});
