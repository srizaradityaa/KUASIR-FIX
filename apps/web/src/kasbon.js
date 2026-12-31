// MS-5.3 (FR-KAS-01..03): kasbon. Utang dicatat dari layar bayar (MS-5.4); di sini bayar, pilih utang, pemutihan.
// Alokasi FIFO / utang pilihan dihitung server (sync_push). Laporan (ringkasan, detail) = RPC, perlu online.
import { db, enqueueOutbox } from './db.js';
import { uuid7 } from '../../../packages/shared/uuid7.mjs';
import { supabase } from './supabase.js';

export async function kasbonOverview() {
  try {
    const { data, error } = await supabase.rpc('kasbon_overview');
    if (error) throw new Error(error.message);
    return data;
  } catch (e) {
    if (navigator.onLine) throw e;
    // NFR-OFF-01: offline tampilkan saldo lokal. shortcut: tanpa umur piutang/terlambat/rincian utang (perlu server), muncul lagi saat online.
    const cs = (await db.master_customers.toArray()).filter((c) => (c.kasbon_balance ?? 0) > 0).map((c) => ({ id: c.id, nama: c.nama, sisa: c.kasbon_balance, tertua: null, terlambat: false }));
    return { total: cs.reduce((a, c) => a + c.sisa, 0), aging: null, customers: cs };
  }
}
export async function kasbonDetail(customerId) {
  const { data, error } = await supabase.rpc('kasbon_detail', { p_customer: customerId });
  if (error) throw new Error(error.message);
  return data;
}

async function ledger(member, customer0, type, amount, extra = {}) {
  const customer = (await db.master_customers.get(customer0.id)) ?? customer0; // F-04: baris segar
  if (!(amount > 0)) throw new Error('VALIDATION_FAILED: jumlah harus lebih dari 0');
  if (amount > (customer.kasbon_balance ?? 0)) throw new Error('VALIDATION_FAILED: melebihi sisa kasbon');
  const ev = { id: uuid7(), customer_id: customer.id, account: 'kasbon', type, amount, member_id: member.id, occurred_at: new Date().toISOString(), ...extra };
  await db.master_customers.put({ ...customer, kasbon_balance: customer.kasbon_balance - amount });
  await enqueueOutbox({ kind: 'event', entity: 'customer_ledger', data: ev });
}

/** FR-KAS-02: tunai masuk laci sesi aktif penerima (sessionId). appliesTo = utang pilihan (opsional). */
export const bayarKasbon = (member, customer, amount, { sessionId = null, appliesTo = null } = {}) =>
  ledger(member, customer, 'bayar', amount, { session_id: sessionId, applies_to: appliesTo, method: 'tunai' });

/** FR-KAS-03 AC2 / BR-KAS-09: hanya pemilik, wajib alasan; server menolak selain pemilik juga. */
export function putihkanKasbon(member, customer, reason) {
  if (member.role !== 'pemilik') throw new Error('PERMISSION_REQUIRED: pemutihan hanya pemilik');
  if (!reason?.trim()) throw new Error('VALIDATION_FAILED: alasan wajib');
  return ledger(member, customer, 'pemutihan', customer.kasbon_balance, { reason: reason.trim() });
}
