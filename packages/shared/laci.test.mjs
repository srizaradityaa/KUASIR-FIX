import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sessionCash, effectiveSessionId } from './laci.mjs';

const S1 = { id: 's1', status: 'open', opening_cash: 100000 };
const S2 = { id: 's2', status: 'merged', merged_into: 's1', opening_cash: 120000 };

test('modal + tunai bersih', () => {
  const sales = [{ session_id: 's1', cash_received: 50000, change_given: 5000 }, { session_id: 's1', cash_received: 20000, change_given: 0 }];
  assert.deepEqual(sessionCash('s1', [S1], sales), { opening: 100000, cash: 65000, expected: 165000 });
});
test('sesi merged: transaksinya ikut sesi pertama, modalnya tak dijumlah (TS-SYN-14)', () => {
  const sales = [{ session_id: 's1', cash_received: 10000, change_given: 0 }, { session_id: 's2', cash_received: 30000, change_given: 0 }];
  assert.equal(sessionCash('s1', [S1, S2], sales).expected, 140000);
});
test('penjualan batal & sesi lain tak dihitung', () => {
  const sales = [{ session_id: 's1', status: 'voided', cash_received: 99000, change_given: 0 }, { session_id: 'x', cash_received: 5000, change_given: 0 }];
  assert.equal(sessionCash('s1', [S1], sales).expected, 100000);
});
test('effectiveSessionId', () => {
  assert.equal(effectiveSessionId(S2), 's1');
  assert.equal(effectiveSessionId(S1), 's1');
});

import { sessionTotals, bookDay, drawerStale } from './laci.mjs';
test('sessionTotals hitung transaksi & penjualan, abaikan batal', () => {
  const sales = [{ session_id: 's1', total: 10000 }, { session_id: 's2', total: 5000 }, { session_id: 's1', status: 'voided', total: 999 }];
  assert.deepEqual(sessionTotals('s1', [S1, S2], sales), { count: 2, total: 15000 });
});
test('hari buku mulai 04.00: 02.00 masih hari sebelumnya', () => {
  assert.equal(bookDay(new Date(2026, 11, 15, 2, 0)), '2026-12-14');
  assert.equal(bookDay(new Date(2026, 11, 15, 4, 0)), '2026-12-15');
});
test('drawerStale (TS pengingat laci belum ditutup)', () => {
  const s = { occurred_at: new Date(2026, 11, 14, 20, 0).toISOString() };
  assert.equal(drawerStale(s, new Date(2026, 11, 15, 3, 0)), false);
  assert.equal(drawerStale(s, new Date(2026, 11, 15, 4, 30)), true);
  assert.equal(drawerStale(null), false);
});

import { denomTotal, recehEstimate, recapByMember, DENOMS } from './laci.mjs';
test('denomTotal jumlahkan lembar x pecahan', () => {
  assert.equal(denomTotal({ 50000: 2, 1000: 5, 500: 3 }), 106500);
  assert.equal(denomTotal({}), 0);
  assert.ok(DENOMS.includes(500));
});
test('recehEstimate: peringatan bila <= ambang, null bila tak dihitung', () => {
  const s = { id: 's1', opening_denoms: { 2000: 1, 1000: 2, 500: 2, 50000: 3 } }; // receh 5000
  assert.deepEqual(recehEstimate(s, []), { estimate: 5000, low: false });
  const sales = [{ session_id: 's1', change_given: 3500 }];
  assert.deepEqual(recehEstimate(s, sales), { estimate: 1500, low: true });
  assert.equal(recehEstimate({ id: 's1', opening_denoms: null }, []), null);
});
test('recapByMember urut penjualan terbesar', () => {
  const sales = [{ session_id: 's1', member_id: 'a', total: 100 }, { session_id: 's1', member_id: 'b', total: 300 }, { session_id: 's1', member_id: 'a', total: 50 }];
  assert.deepEqual(recapByMember('s1', [S1], sales), [{ member_id: 'b', count: 1, total: 300 }, { member_id: 'a', count: 2, total: 150 }]);
});
