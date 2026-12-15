import test from 'node:test';
import assert from 'node:assert/strict';
import { uploadPath, downloadPath } from './keys.mjs';
const A = 'aaaaaaaa-0000-0000-0000-000000000001', B = 'bbbbbbbb-0000-0000-0000-000000000002';
test('TS-SEC-05 unduh kunci toko lain ditolak', () => assert.throws(() => downloadPath(A, `${B}/foto.jpg`), /ditolak/));
test('unduh kunci sendiri lolos', () => assert.equal(downloadPath(A, `${A}/foto.jpg`), `${A}/foto.jpg`));
test('traversal ditolak', () => { assert.throws(() => downloadPath(A, `${A}/../${B}/x`)); assert.throws(() => uploadPath(A, '../x')); assert.throws(() => uploadPath(A, `${B}/x`)); });
test('unggah dipaksa di bawah toko sendiri', () => assert.equal(uploadPath(A, 'k.jpg'), `${A}/k.jpg`));
