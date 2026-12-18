// MS-8.4 (FR-DCR-01/02, BR-DCR-01..08). Catat offline (event outbox); kelola (peringkat, status, gabung) online lewat RPC.
import { db, enqueueOutbox, getMeta, setMeta } from './db.js';
import { supabase } from './supabase.js';
import { uuid7 } from '../../../packages/shared/uuid7.mjs';
import { getTokoId } from './sales.js';
import { kickSync } from './sync.js';

const norm = (s) => s.toLowerCase().replace(/\s+/g, ' ').trim();
/** AC2: saran catatan sebelumnya (hanya menyarankan; tidak menggabungkan otomatis, BR-DCR-02). */
export async function suggestUnmet(text) {
  const q = norm(text); if (q.length < 2) return [];
  return (await db.master_unmet_requests.toArray()).filter((r) => !r.merged_into && norm(r.nama).includes(q)).slice(0, 5);
}

/** AC1/3/4: requestId = memilih saran (tambah frekuensi); productId = produk katalog habis (penjualan hilang). Jalan offline. */
export async function recordUnmet(member, { nama, qty = 1, customerName = null, customerId = null, estPrice = null, productId = null, requestId = null, photoKey = null }) {
  if (!(qty > 0)) throw new Error('VALIDATION_FAILED: jumlah harus > 0');
  if (!requestId && !nama?.trim()) throw new Error('VALIDATION_FAILED: nama barang wajib');
  const id = requestId ?? uuid7();
  if (!requestId) await db.master_unmet_requests.put({ id, toko_id: await getTokoId(), nama: nama.trim(), product_id: productId, status: 'baru', merged_into: null, est_price: estPrice });
  const ev = { id: uuid7(), request_id: id, qty, customer_id: customerId, customer_name: customerName, photo_key: photoKey, member_id: member.id, occurred_at: new Date().toISOString() };
  await db.unmet_request_events.put(ev);
  await enqueueOutbox({ kind: 'event', entity: 'unmet_request_events', data: requestId ? ev : { ...ev, request: { nama: nama.trim(), est_price: estPrice, product_id: productId } } });
  kickSync();
  return id;
}

const rpc = (fn, args) => Promise.resolve(supabase.rpc(fn, args)).then(({ data, error }) => { if (error) throw error; return data; });
export const unmetRanking = (member, days) => rpc('unmet_ranking', { p_member: member.id, p_days: days });
export const unmetWeekly = (member) => rpc('unmet_weekly', { p_member: member.id });
export const setUnmetStatus = (member, id, status) => rpc('unmet_set_status', { p_member: member.id, p_id: id, p_status: status });
export const mergeUnmet = (member, from, into) => rpc('unmet_merge', { p_member: member.id, p_from: from, p_into: into });
/** BR-DCR-05: hanya produk katalog yang bisa masuk daftar kulakan (barang baru -> "Jadikan produk" dulu). */
export async function addToRestock(productId) {
  const l = (await getMeta('kulakan_manual')) ?? [];
  if (!l.includes(productId)) await setMeta('kulakan_manual', [...l, productId]);
}
