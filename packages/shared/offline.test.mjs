import test from 'node:test';
import assert from 'node:assert/strict';
import { offlineStatus } from './offline.mjs';

const day = 24 * 60 * 60 * 1000;
const now = Date.parse('2026-01-10T00:00:00Z');

test('offlineStatus: tanpa kontak sebelumnya -> none', () => {
  assert.equal(offlineStatus(null, now).level, 'none');
});
test('offlineStatus: 4 hari -> none', () => {
  assert.equal(offlineStatus(new Date(now - 4 * day).toISOString(), now).level, 'none');
});
test('offlineStatus: 5 hari -> warn, sisa 2 hari', () => {
  const s = offlineStatus(new Date(now - 5 * day).toISOString(), now);
  assert.equal(s.level, 'warn');
  assert.equal(s.daysLeft, 2);
});
test('offlineStatus: 7 hari -> locked', () => {
  assert.equal(offlineStatus(new Date(now - 7 * day).toISOString(), now).level, 'locked');
});
