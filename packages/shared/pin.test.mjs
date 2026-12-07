import test from 'node:test';
import assert from 'node:assert/strict';
import { pbkdf2Hex, verifyPinLocal, isWeakPin, PIN_PBKDF2_ITERATIONS } from './pin.mjs';

const SALT_HEX = Buffer.from('salt', 'utf8').toString('hex');

test('pbkdf2Hex: cocok dengan Node crypto.pbkdf2Sync (password/salt, c=1)', async () => {
  const hash = await pbkdf2Hex('password', SALT_HEX, 1);
  assert.equal(hash, '120fb6cffcf8b32c43e7225256c4f837a86548c92ccc35480805987cb70be17b');
});

test('pbkdf2Hex: cocok dengan Node crypto.pbkdf2Sync (c=4096)', async () => {
  const hash = await pbkdf2Hex('password', SALT_HEX, 4096);
  assert.equal(hash, 'c5e478d59288c841aa530db6845c4c8d962893a001ce4e11a4963873aa98134a');
});

test('pbkdf2Hex: 210.000 iterasi (dipakai di produksi) cocok dengan hasil fungsi Postgres', async () => {
  const hash = await pbkdf2Hex('password', SALT_HEX, PIN_PBKDF2_ITERATIONS);
  // Nilai ini diverifikasi silang terhadap fungsi pbkdf2_sha256 di Postgres (migrasi 0022)
  // dan terhadap Node crypto.pbkdf2Sync -- ketiganya harus identik.
  assert.equal(hash, '9d5f68774306eaee6c79c5b4d3a263907f81c55d4daa1c50585e1e849065e090');
});

test('verifyPinLocal: PIN benar diterima, PIN salah ditolak', async () => {
  const hash = await pbkdf2Hex('1234', SALT_HEX);
  assert.equal(await verifyPinLocal('1234', hash, SALT_HEX), true);
  assert.equal(await verifyPinLocal('4321', hash, SALT_HEX), false);
});

test('isWeakPin: menolak PIN trivial', () => {
  assert.equal(isWeakPin('0000'), true);
  assert.equal(isWeakPin('1234'), true);
  assert.equal(isWeakPin('7391'), false);
});
