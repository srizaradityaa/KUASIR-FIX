import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveRoute, ancestors } from './routes.mjs';
const sri = { id: 's', role: 'pemilik' };
const darto = { id: 'd', role: 'pegawai', permissions: { sell: true, see_own_recap: true } };
const ctx = (m, o = {}) => ({ member: m, hasSession: true, online: true, cartCount: 1, ...o });
test('belum masuk -> /masuk (aturan 3)', () => assert.deepEqual(resolveRoute('/kasir', ctx(null)), { action: 'redirect', to: '/masuk' }));
test('TS-KSR-13: /kasir/bayar keranjang kosong -> /kasir; berisi -> tampil', () => {
  assert.equal(resolveRoute('/kasir/bayar', ctx(darto, { cartCount: 0 })).to, '/kasir');
  assert.equal(resolveRoute('/kasir/bayar', ctx(darto)).action, 'show');
});
test('sesi laci belum dibuka -> /buka-laci', () => assert.equal(resolveRoute('/kasir', ctx(darto, { hasSession: false })).to, '/buka-laci'));
test('tanpa izin -> deny; pegawai ke /pos-pemilik -> deny', () => {
  assert.equal(resolveRoute('/produk', ctx(darto)).action, 'deny');
  assert.equal(resolveRoute('/pos-pemilik', ctx(darto)).action, 'deny');
});
test('TS-OFF-02: /pos-pemilik offline -> "Perlu internet"; /riwayat offline tetap tampil', () => {
  assert.equal(resolveRoute('/pos-pemilik', ctx(sri, { online: false })).action, 'offline');
  assert.equal(resolveRoute('/riwayat', ctx(darto, { online: false })).action, 'show');
});
test('path tak dikenal -> beranda; ancestors untuk tumpukan Kembali', () => {
  assert.equal(resolveRoute('/ngawur', ctx(sri)).to, '/');
  assert.deepEqual(ancestors('/kasir/bayar'), ['/kasir', '/kasir/bayar']);
});
