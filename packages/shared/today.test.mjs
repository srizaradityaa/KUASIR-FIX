import test from 'node:test';
import assert from 'node:assert/strict';
import { localToday, dayKey } from './today.mjs';
const t0 = new Date(2026, 11, 18, 10).toISOString();
const sales = [
  { member_id: 'a', total: 30000, occurred_at: t0 }, { member_id: 'b', total: 5000, occurred_at: t0 },
  { member_id: 'a', total: 99, occurred_at: t0, status: 'voided' }, { member_id: 'a', total: 7, occurred_at: t0, kind: 'pesanan' },
  { member_id: 'a', total: 123, occurred_at: new Date(2026, 11, 17, 10).toISOString() },
];
test('TS-LAP-01: omzet & transaksi hari ini (batal, pesanan, hari lain tak dihitung), berlabel perkiraan', () => {
  const r = localToday(sales, { memberId: 'a', full: true, day: dayKey(t0) });
  assert.deepEqual([r.omzet, r.transaksi, r.estimate], [35000, 2, true]);
});
test('TS-LAP-03/TS-ROL-01: tanpa izin hanya rekap sendiri, tanpa omzet/laba', () => {
  const r = localToday(sales, { memberId: 'b', full: false, day: dayKey(t0) });
  assert.deepEqual(r.pribadi, { transaksi: 1, penjualan: 5000 });
  assert.equal(r.omzet, undefined); assert.equal(r.laba, undefined);
});
