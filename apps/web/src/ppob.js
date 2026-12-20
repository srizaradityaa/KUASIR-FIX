// MS-7.2 (FR-PPB-01; BR-PPB-01..04): penyedia PPOB, saldo, isi saldo. Penjualan layanan memakai kasir biasa.
import { db, enqueueOutbox } from './db.js';
import { supabase } from './supabase.js';
import { uuid7 } from '../../../packages/shared/uuid7.mjs';
import { queueMaster } from './products.js';
import { getTokoId } from './sales.js';
import { canConsign } from './consign.js';

export const listProviders = async () => (await db.master_ppob_providers.toArray()).sort((a, b) => a.nama.localeCompare(b.nama));

export async function upsertProvider(member, { id, nama, low_balance_threshold = null }) {
  if (!canConsign(member)) throw new Error('PERMISSION_REQUIRED: tidak punya izin PPOB');
  if (!nama?.trim()) throw new Error('VALIDATION_FAILED: nama penyedia wajib');
  const old = id ? await db.master_ppob_providers.get(id) : null;
  const row = { id: id ?? uuid7(), toko_id: await getTokoId(), nama: nama.trim(), low_balance_threshold: low_balance_threshold === '' ? null : low_balance_threshold };
  await db.master_ppob_providers.put({ ...(old ?? {}), ...row });
  await queueMaster('ppob_providers', row, member.id, old ? { id: old.id, toko_id: old.toko_id, nama: old.nama, low_balance_threshold: old.low_balance_threshold } : null); // saldo diturunkan server
  return row;
}

/** BR-PPB-04: isi saldo dari laci (kas keluar) atau dari luar laci. */
export async function topUpProvider(member, { providerId, amount, fromDrawer, sessionId = null }) {
  if (!canConsign(member)) throw new Error('PERMISSION_REQUIRED: tidak punya izin PPOB');
  if (!(amount > 0)) throw new Error('VALIDATION_FAILED: jumlah harus > 0');
  if (fromDrawer && !sessionId) throw new Error('VALIDATION_FAILED: laci belum dibuka');
  await enqueueOutbox({ kind: 'event', entity: 'ppob_ledger', data: { id: uuid7(), provider_id: providerId, type: 'isi', amount, from_drawer: !!fromDrawer, session_id: sessionId, member_id: member.id, occurred_at: new Date().toISOString() } });
}

/** Satu baris 'jual' per baris layanan pada nota (server menghitung nilainya dari harga beli). */
export async function queueServiceSales(member, items) {
  for (const it of items) {
    if (!it.product_id) continue;
    const p = await db.master_products.get(it.product_id);
    if (p?.kind === 'layanan' && p.ppob_provider_id) await enqueueOutbox({ kind: 'event', entity: 'ppob_ledger', data: { id: uuid7(), provider_id: p.ppob_provider_id, type: 'jual', sale_item_id: it.id, member_id: member.id, occurred_at: new Date().toISOString() } });
  }
}

export async function ppobOverview() {
  try {
    const { data, error } = await supabase.rpc('ppob_overview');
    if (error) throw new Error(error.message);
    return data ?? [];
  } catch (e) {
    if (navigator.onLine) throw e;
    // NFR-OFF-01 / Temuan #54: saldo dari salinan lokal (diperbarui master_pull).
    return (await db.master_ppob_providers.toArray()).map((p) => ({ id: p.id, nama: p.nama, balance: p.balance ?? 0, low: p.low_balance_threshold != null && (p.balance ?? 0) < p.low_balance_threshold }));
  }
}
