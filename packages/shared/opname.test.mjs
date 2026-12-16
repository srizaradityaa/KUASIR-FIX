import test from 'node:test';
import assert from 'node:assert/strict';
import { pickRolling } from './opname.mjs';

const mk = (id, extra = {}) => ({ id, nama: id, kind: 'stok', ...extra });
test('TS-STK-12: 5 barang, mencurigakan lebih dulu, tanpa ulang sebelum semua tercakup', () => {
  const ps = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l'].map((x) => mk(x, x === 'k' ? { suspicion_level: 'tinggi' } : x === 'l' ? { suspicion_level: 'rendah' } : {}));
  const last = {}; let cycle = 0; const seen = [];
  for (let day = 0; day < 3; day++) {
    const r = pickRolling(ps, last, 5, cycle, 1000 + day); cycle = r.cycleStart;
    if (day === 0) assert.deepEqual(r.picks.slice(0, 2).map((p) => p.id), ['k', 'l']);
    for (const p of r.picks) { last[p.id] = new Date(1000 + day).toISOString(); seen.push(p.id); }
  }
  // 12 barang: hari 1-2 = 10 barang berbeda, hari 3 = 2 sisa + putaran baru
  assert.equal(new Set(seen.slice(0, 10)).size, 10);
  assert.equal(new Set(seen.slice(10, 12)).size, 2);
});
test('barang arsip dan non-stok tidak diusulkan', () => {
  const r = pickRolling([mk('a', { archived_at: 'x' }), mk('b', { kind: 'jasa' }), mk('c')], {}, 5, 0);
  assert.deepEqual(r.picks.map((p) => p.id), ['c']);
});
