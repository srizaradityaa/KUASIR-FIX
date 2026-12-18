// MS-7.7 (FR-PMK-01, BR-ROL-08): pos pemilik hanya online + PIN pemilik diperiksa server; tidak disimpan di IndexedDB.
import { supabase } from './supabase.js';
import { uuid7 } from '../../../packages/shared/uuid7.mjs';

export const OWNER_TYPES = { ambil_pribadi: 'Pengambilan pribadi', gaji: 'Gaji pemilik', konsumsi: 'Konsumsi barang sendiri', setoran_modal: 'Setoran modal', pinjaman_masuk: 'Pinjaman pribadi ke usaha', pinjaman_kembali: 'Pengembalian pinjaman' };

export async function ownerBook(member, pin, ym) {
  if (!navigator.onLine) throw new Error('Perlu koneksi internet untuk membuka Uang pribadi.');
  const { data, error } = await supabase.rpc('owner_book', { actor_member_id: member.id, pin, p_ym: ym });
  if (error) throw new Error(error.message);
  return data;
}

export async function ownerAdd(member, pin, { type, amount, note, sessionId = null }) {
  if (!navigator.onLine) throw new Error('Perlu koneksi internet.');
  const { error } = await supabase.rpc('owner_entry_add', { actor_member_id: member.id, pin, p_entry: { id: uuid7(), type, amount, note: note || null, session_id: sessionId, occurred_at: new Date().toISOString() } });
  if (error) throw new Error(error.message);
}

export async function ownerOverview(member, pin) {
  const { data, error } = await supabase.rpc('owner_overview', { actor_member_id: member.id, pin });
  if (error) throw new Error(error.message);
  return data;
}
