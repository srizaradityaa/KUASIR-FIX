import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createNav } from '../../apps/web/src/nav.js';

// riwayat palsu: entri awal = beranda
function fake() {
  const e = [null]; let i = 0; let cb;
  const hist = { pushState: (s) => { e.splice(i + 1); e.push(s); i++; }, go: (n) => { i += n; cb(); } };
  return { hist, back: () => hist.go(-1), idx: () => i, listen: (f) => { cb = f; } };
}
test('Beranda -> A -> B: Back menutup B saja, lalu A, lalu aman di beranda', () => {
  const f = fake(); const nav = createNav(f.hist, f.listen, (fn) => fn());
  const log = [];
  nav.open(() => log.push('A')); nav.open(() => log.push('B'));
  f.back(); assert.deepEqual(log, ['B']);
  f.back(); assert.deepEqual(log, ['B', 'A']);
  f.back(); assert.deepEqual(log, ['B', 'A']); assert.equal(f.idx(), -1 + 0); // tak ada lapisan: tak menutup apa pun
});
test('tombol Kembali UI membuang entri riwayat tanpa menutup lapisan lain', () => {
  const f = fake(); const nav = createNav(f.hist, f.listen, (fn) => fn());
  const log = [];
  nav.open(() => log.push('A')); const closeB = nav.open(() => log.push('B'));
  closeB(); // B ditutup lewat state
  assert.deepEqual(log, []); assert.equal(nav.depth(), 1); assert.equal(f.idx(), 1);
  f.back(); assert.deepEqual(log, ['A']);
});
