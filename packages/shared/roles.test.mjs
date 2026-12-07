import test from 'node:test';
import assert from 'node:assert/strict';
import { PERMISSION_KEYS, OWNER_ONLY_KEYS, ROLE_PRESETS, defaultDrawerModeFor } from './roles.mjs';

test('25 kunci izin (Aturan_bisnis §3.2 tabel)', () => {
  assert.equal(PERMISSION_KEYS.length, 25);
});

test('preset Pemilik punya semua izin termasuk (P)', () => {
  for (const k of OWNER_ONLY_KEYS) assert.equal(ROLE_PRESETS.pemilik[k], true);
});

test('preset non-pemilik tidak pernah punya izin (P)', () => {
  for (const role of ['kerabat', 'pegawai', 'pembantu']) {
    for (const k of OWNER_ONLY_KEYS) assert.equal(ROLE_PRESETS[role][k], false, `${role}.${k}`);
  }
});

test('bawaan laci: pegawai pribadi, lainnya bersama (BR-LAC-02)', () => {
  assert.equal(defaultDrawerModeFor('pegawai'), 'pribadi');
  assert.equal(defaultDrawerModeFor('kerabat'), 'bersama');
  assert.equal(defaultDrawerModeFor('pembantu'), 'bersama');
  assert.equal(defaultDrawerModeFor('pemilik'), 'bersama');
});
