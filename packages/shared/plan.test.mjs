import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planStatus, ribbonText } from './plan.mjs';

const end = Date.parse('2026-12-01T00:00:00Z');
const D = 86400000;
test('gratis / tanpa batas selalu aktif', () => {
  assert.equal(planStatus({ plan: 'gratis', active_until: '2000-01-01' }, end).status, 'aktif');
  assert.equal(planStatus({ plan: 'manual', active_until: null }, end).status, 'aktif');
});
test('TS-ADM-01: habis -> tenggang, sisa hari menurun', () => {
  const p = { plan: 'manual', active_until: new Date(end).toISOString() };
  assert.equal(planStatus(p, end).status, 'aktif'); // tepat di batas masih aktif
  assert.deepEqual(planStatus(p, end + 1), { status: 'tenggang', daysLeft: 7 });
  assert.equal(planStatus(p, end + 3 * D).daysLeft, 4);
  assert.equal(ribbonText(4), 'Masa aktif habis. Toko terkunci dalam 4 hari.');
});
test('TS-ADM-02: lewat 7 hari -> terkunci', () => {
  const p = { plan: 'langganan', active_until: new Date(end).toISOString() };
  assert.equal(planStatus(p, end + 7 * D).status, 'tenggang');
  assert.equal(planStatus(p, end + 7 * D + 1).status, 'terkunci');
});
test('TS-ADM-04: diperpanjang -> aktif lagi', () => {
  assert.equal(planStatus({ plan: 'manual', active_until: new Date(end + 30 * D).toISOString() }, end + 10 * D).status, 'aktif');
});
