// SEMENTARA/DEV: isi anggota contoh (Sri/Harjo/Rina/Darto/Dimas, sesuai data uji di
// Spesifikasi_fungsional) ke Dexie lokal, HANYA bila kosong. Ini bukan jalur produksi --
// anggota sungguhan masuk lewat sync_pull (MS-3.2) setelah perangkat disetujui (MS-1.2).
// Dihapus/diganti saat sinkron klien sungguhan berjalan.
import { db, getMeta } from './db.js';
import { hashPinLocal } from '../../../packages/shared/pin.mjs';

const DEMO = [
  { nama: 'Sri', role: 'pemilik', pin: '2468', permissions: {}, view_mode: 'sederhana' },
  { nama: 'Harjo', role: 'kerabat', pin: '1357', permissions: {}, view_mode: 'sederhana' },
  { nama: 'Rina', role: 'kerabat', pin: '9876', permissions: {}, view_mode: 'sederhana' },
  { nama: 'Darto', role: 'pegawai', pin: '5590', permissions: { sell: true }, view_mode: 'sederhana' },
  { nama: 'Dimas', role: 'pembantu', pin: '7391', permissions: { sell: true }, view_mode: 'sederhana' },
];

export async function seedDemoMembersIfEmpty() {
  // Temuan #47: PIN contoh (2468 dst.) tak boleh ada di perangkat sungguhan -> hanya setelah tombol dev "Lewati pemasangan".
  if (!(await getMeta('dev_skip_pairing', false))) return false;
  const count = await db.members.count();
  if (count > 0) return false;
  for (const d of DEMO) {
    const { hash, salt } = await hashPinLocal(d.pin);
    await db.members.put({
      id: crypto.randomUUID(), nama: d.nama, role: d.role, permissions: d.permissions,
      view_mode: d.view_mode, pin_hash: hash, pin_salt: salt, active: true, is_minor: false,
      drawer_mode: 'bersama', photo_key: null,
    });
  }
  return true;
}
