import test from 'node:test';
import assert from 'node:assert/strict';
import { kartuPiutangText, tagihMessage, tagihLink } from './piutang.mjs';
const debts = [{ occurred_at: '2026-12-01T03:00:00Z', amount: 30000, sisa: 0 }, { occurred_at: '2026-12-05T03:00:00Z', amount: 20000, sisa: 10000, due_date: '2026-12-20' }];
test('TS-KAS-05 tautan wa.me memuat nominal & nama toko', () => {
  const link = tagihLink('62812', tagihMessage({ toko: 'Toko Makmur', nama: 'Bu Siti', debts }));
  assert.match(link, /^https:\/\/wa\.me\/62812\?text=/);
  const msg = decodeURIComponent(link.split('text=')[1]);
  assert.match(msg, /Toko Makmur/); assert.match(msg, /Rp10\.000/); assert.match(msg, /Bu Siti/);
});
test('TS-KAS-06 kartu piutang hanya utang terbuka + total sisa', () => {
  const t = kartuPiutangText({ toko: 'T', nama: 'Bu Siti', debts });
  assert.match(t, /TOTAL SISA: Rp10\.000/); assert.doesNotMatch(t, /Rp30\.000/);
});
test('tanpa nomor: wa.me tanpa tujuan', () => assert.match(tagihLink(null, 'x'), /^https:\/\/wa\.me\/\?text=x$/));
