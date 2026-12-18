import test from 'node:test';
import assert from 'node:assert/strict';
import { pickTarget, progress, endOfDay } from './target.mjs';
test('TS-TGT-01: 2.450.000 dari 2.000.000 -> 122% hijau "Tercapai 122%"', () => {
  assert.deepEqual(progress(2450000, 2000000), { pct: 122, warna: 'hijau', teks: 'Tercapai 122%' });
});
test('AC4: 85% kuning "sedikit lagi", 60% merah, 99,9% dibulatkan ke bawah', () => {
  assert.equal(progress(85, 100).teks, '85% — sedikit lagi');
  assert.deepEqual([progress(60, 100).warna, progress(60, 100).teks], ['merah', '60%']);
  assert.equal(progress(999, 1000).pct, 99);
});
test('BR-TGT-03: musim > akhir pekan > biasa; nonaktif dilewati', () => {
  const T = (day_type, value, x = {}) => ({ metric: 'omzet', period: 'hari', day_type, value, active: true, ...x });
  const ts = [T('biasa', 1), T('akhir_pekan', 2), T('musim', 3, { season_from: '2026-12-20', season_to: '2026-12-31' })];
  assert.equal(pickTarget(ts, 'omzet', 'hari', '2026-12-18').value, 1); // Jumat
  assert.equal(pickTarget(ts, 'omzet', 'hari', '2026-12-19').value, 2); // Sabtu
  assert.equal(pickTarget(ts, 'omzet', 'hari', '2026-12-26').value, 3); // musim menang atas akhir pekan
  assert.equal(pickTarget([T('biasa', 1, { active: false })], 'omzet', 'hari', '2026-12-18'), null);
});
test('ringkasan akhir hari penyemangat', () => {
  assert.match(endOfDay(120, 100), /tercapai, lebih Rp20/);
  assert.match(endOfDay(80, 100), /Besok kita kejar/);
});
