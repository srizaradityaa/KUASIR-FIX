// MS-7.1 (FR-TTP-01; BR-TTP-01..05): penitip, barang titipan masuk, setoran.
import { db, enqueueOutbox } from './db.js';
import { supabase } from './supabase.js';
import { uuid7 } from '../../../packages/shared/uuid7.mjs';
import { queueMaster } from './products.js';
import { getTokoId } from './sales.js';

export const canConsign = (m) => m?.role === 'pemilik' || !!m?.permissions?.manage_consignment_ppob;
export const listConsignors = async () => (await db.master_consignors.toArray()).sort((a, b) => a.nama.localeCompare(b.nama));

export async function upsertConsignor(member, { id, nama, phone_e164 = null }) {
  if (!canConsign(member)) throw new Error('PERMISSION_REQUIRED: tidak punya izin titipan');
  if (!nama?.trim()) throw new Error('VALIDATION_FAILED: nama penitip wajib');
  const old = id ? await db.master_consignors.get(id) : null;
  const row = { id: id ?? uuid7(), toko_id: await getTokoId(), nama: nama.trim(), phone_e164 };
  await db.master_consignors.put(row);
  await queueMaster('consignors', row, member.id, old);
  return row;
}

/** Barang titipan masuk per penitip (BR-TTP-02): stok lokal naik, server menurunkan sendiri. */
export async function receiveConsignment(member, { consignorId, productId, qty }) {
  if (!canConsign(member)) throw new Error('PERMISSION_REQUIRED: tidak punya izin titipan');
  if (!(qty > 0)) throw new Error('VALIDATION_FAILED: jumlah harus > 0');
  await db.transaction('rw', db.master_products, db.outbox, async () => {
    await db.master_products.where('id').equals(productId).modify((p) => { p.stock_qty = (p.stock_qty ?? 0) + qty; });
    await enqueueOutbox({ kind: 'event', entity: 'consignment_receipt', data: { id: uuid7(), consignor_id: consignorId, product_id: productId, qty_base: qty, member_id: member.id, occurred_at: new Date().toISOString() } });
  });
}

/** Baseline sejak setoran terakhir (perlu online); pratinjau jumlahnya dihitung lokal (consign.mjs). */
export async function consignmentOverview(consignorId) {
  const { data, error } = await supabase.rpc('consignment_overview', { p_consignor: consignorId });
  if (error) throw new Error(error.message);
  return data;
}
export async function consignmentReport() {
  const { data, error } = await supabase.rpc('consignment_report');
  if (error) throw new Error(error.message);
  return data ?? [];
}
/** BR-TTP-04: bayar dari laci (butuh sesi) atau luar laci; sisa diretur (returned) atau dilanjutkan. */
export async function settleConsignment(member, { consignorId, remaining, returned = {}, paidFrom, sessionId = null }) {
  if (!canConsign(member)) throw new Error('PERMISSION_REQUIRED: tidak punya izin titipan');
  if (paidFrom === 'laci' && !sessionId) throw new Error('VALIDATION_FAILED: laci belum dibuka');
  await enqueueOutbox({ kind: 'event', entity: 'consignment_settlement', data: { id: uuid7(), consignor_id: consignorId, counted_remaining: remaining, returned_qty: returned, paid_from: paidFrom, session_id: sessionId, member_id: member.id, occurred_at: new Date().toISOString() } });
}

export const canCashService = (m) => !m?.is_minor && (m?.role === 'pemilik' || !!m?.permissions?.cash_service); // BR-PPB-08
/** FR-PPB-02: dicatat dari layar jasa sendiri (bukan keranjang). */
export async function recordCashService(member, { type, principal, adminFee, sessionId }) {
  if (!canCashService(member)) throw new Error('PERMISSION_REQUIRED: jasa tunai perlu izin');
  if (!(principal > 0) || adminFee < 0) throw new Error('VALIDATION_FAILED: nominal tidak valid');
  if (!sessionId) throw new Error('VALIDATION_FAILED: laci belum dibuka');
  await enqueueOutbox({ kind: 'event', entity: 'cash_service', data: { id: uuid7(), type, principal, admin_fee: adminFee, session_id: sessionId, member_id: member.id, occurred_at: new Date().toISOString() } });
}
