import test from 'node:test';
import assert from 'node:assert/strict';
import { membersDiff } from './memberspull.mjs';

test('membersDiff: anggota baru disimpan, yang hilang di server dihapus', () => {
  const d = membersDiff(['a', 'b'], [{ id: 'b' }, { id: 'c' }]);
  assert.deepEqual(d.put.map((m) => m.id), ['b', 'c']);
  assert.deepEqual(d.del, ['a']);
});
test('membersDiff: daftar server kosong tidak menghapus apa pun', () => {
  assert.deepEqual(membersDiff(['a'], []), { put: [], del: [] });
  assert.deepEqual(membersDiff(), { put: [], del: [] });
});
