// MS-6.6 (FR-STK-01..03; BR-STK-01..03): kartu stok, penyesuaian beralasan, daftar "Perlu dicek".
import { db, enqueueOutbox } from './db.js';
import { supabase } from './supabase.js';
import { uuid7 } from '../../../packages/shared/uuid7.mjs';

export const ADJUST_REASONS = { rusak: 'Rusak', hilang: 'Hilang', kedaluwarsa: 'Kedaluwarsa', konsumsi: 'Dikonsumsi sendiri' };
export const MOVE_LABEL = { sale: 'Jual', void: 'Batal', return: 'Retur jual', purchase: 'Barang masuk', purchase_correction: 'Koreksi barang masuk', supplier_return: 'Retur ke supplier',
  opname: 'Opname/koreksi', adjust_rusak: 'Rusak', adjust_hilang: 'Hilang', adjust_kedaluwarsa: 'Kedaluwarsa', adjust_konsumsi: 'Dikonsumsi sendiri',
  container_in: 'Wadah masuk', container_out: 'Wadah keluar', deposit_out: 'Deposit keluar', deposit_in: 'Deposit masuk', consign_in: 'Titipan masuk', consign_return: 'Titipan kembali' };

export const canAdjustStock = (m) => m?.role === 'pemilik' || !!m?.permissions?.adjust_stock;

/** FR-STK-03: reason rusak|hilang|kedaluwarsa|konsumsi (qty > 0, mengurangi) atau koreksi (selisih bertanda). */
export async function adjustStock(member, { productId, reason, qtyBase, note = '', batchId = null }) {
  if (!canAdjustStock(member)) throw new Error('VALIDATION_FAILED: tidak punya izin penyesuaian stok');
  if (reason !== 'koreksi' && !(ADJUST_REASONS[reason])) throw new Error('VALIDATION_FAILED: pilih alasan');
  if (!qtyBase || (reason !== 'koreksi' && qtyBase <= 0)) throw new Error('VALIDATION_FAILED: jumlah tidak valid');
  const delta = reason === 'koreksi' ? qtyBase : -qtyBase;
  await db.transaction('rw', db.master_products, db.outbox, async () => {
    await db.master_products.where('id').equals(productId).modify((p) => { p.stock_qty = (p.stock_qty ?? 0) + delta; if (reason === 'koreksi' && p.stock_qty >= 0) p.needs_check = false; }); // salinan lokal; server menurunkan sendiri
    await enqueueOutbox({ kind: 'event', entity: 'stock_adjust', data: { id: uuid7(), product_id: productId, member_id: member.id, reason, qty_base: qtyBase, note, batch_id: batchId, occurred_at: new Date().toISOString() } });
  });
}

export async function stockCard(productId, limit = 100) {
  const { data, error } = await supabase.rpc('stock_card', { p_product: productId, p_limit: limit });
  if (error) throw new Error(error.message);
  return data ?? [];
}
export async function attentionList() {
  try {
    const { data, error } = await supabase.rpc('stock_attention_list');
    if (error) throw new Error(error.message);
    return data ?? [];
  } catch (e) {
    if (navigator.onLine) throw e;
    // NFR-OFF-01 / Temuan #54: stok minus / perlu dicek dari salinan lokal.
    return (await db.master_products.toArray()).filter((p) => p.needs_check || (p.stock_qty ?? 0) < 0);
  }
}

/** MS-6.8 (FR-SUP-03): batch per barang (FEFO), batch hampir kedaluwarsa, dan pengingat ke pemilik. */
export async function batchList(productId) {
  const { data, error } = await supabase.rpc('batch_list', { p_product: productId });
  if (error) throw new Error(error.message);
  return data ?? [];
}
export async function expirySoon() {
  const { data, error } = await supabase.rpc('expiry_soon_list');
  if (error) throw new Error(error.message);
  return data ?? [];
}
export async function expiryCheck() { await supabase.rpc('expiry_check'); } // buat notifikasi sekali per batch
export async function containerReport() {
  const { data, error } = await supabase.rpc('container_report');
  if (error) throw new Error(error.message);
  return data ?? [];
}
