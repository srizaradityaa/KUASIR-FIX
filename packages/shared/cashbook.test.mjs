import test from 'node:test';
import assert from 'node:assert/strict';
import { cashEntries, visibleKinds, needsApproval } from './cashbook.mjs';
const peg = { role: 'pegawai', permissions: { cash_out_daily: true } };
const own = { role: 'pemilik' };
let n = 0; const newId = () => 'id' + ++n;
test('TS-UANG-03: pegawai tambah uang wajib persetujuan; pemilik tidak', () => {
  assert.equal(needsApproval(peg, 'tambah_uang'), true);
  assert.equal(needsApproval(own, 'tambah_uang'), false);
});
test('TS-UANG-04: pindah 50.000 = sepasang -/+ satu transfer_id', () => {
  const [a, b] = cashEntries({ kind: 'pindah', amount: 50000, sessionId: 's1', targetSessionId: 's2', memberId: 'm', now: 't', newId });
  assert.deepEqual([a.direction, b.direction, a.amount, b.amount, a.session_id, b.session_id], [-1, 1, 50000, 50000, 's1', 's2']);
  assert.equal(a.transfer_id, b.transfer_id);
  assert.throws(() => cashEntries({ kind: 'pindah', amount: 1, sessionId: 's1', memberId: 'm', now: 't', newId }));
});
test('TS-UANG-05: pegawai hanya kas keluar harian (+tambah uang dgn PIN), tanpa operasional', () => {
  assert.deepEqual(visibleKinds(peg), ['kas_keluar_harian', 'bayar_supplier', 'tambah_uang']);
  assert.ok(visibleKinds(own).includes('operasional') && visibleKinds(own).includes('ambil_pemilik'));
  assert.throws(() => cashEntries({ kind: 'operasional', amount: 1, sessionId: 's', memberId: 'm', now: 't', newId }));
});
