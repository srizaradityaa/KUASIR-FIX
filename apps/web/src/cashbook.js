// MS-7.4: buku kas (kas keluar/masuk, pindah laci) + laba rugi sederhana.
import { db, enqueueOutbox } from './db.js';
import { supabase } from './supabase.js';
import { uuid7 } from '../../../packages/shared/uuid7.mjs';
import { cashEntries } from '../../../packages/shared/cashbook.mjs';
import { queueMaster } from './products.js';
import { getTokoId } from './sales.js';
import { myDrawer, openSessionOf } from './drawer.js';
import { kickSync } from './sync.js';

export const listExpenseCategories = async () => (await db.master_expense_categories.toArray()).sort((a, b) => a.nama.localeCompare(b.nama));

export async function addExpenseCategory(member, nama) {
  if (!nama?.trim()) throw new Error('VALIDATION_FAILED: nama kategori wajib');
  const row = { id: uuid7(), toko_id: await getTokoId(), nama: nama.trim() };
  await db.master_expense_categories.put(row);
  await queueMaster('expense_categories', row, member.id);
  return row;
}

/** Laci lain yang sesinya terbuka & dikenal perangkat ini (shortcut: tujuan pindah harus sudah terbuka di data lokal). */
export async function transferTargets(member) {
  const mine = await myDrawer(member);
  const out = [];
  for (const d of (await db.master_drawers.toArray()).filter((x) => x.active && x.id !== mine?.id)) {
    const s = await openSessionOf(d.id);
    if (s) out.push({ drawer: d, session: s });
  }
  return out;
}

export async function recordCash(member, { kind, amount, description, expenseCategoryId, approverId, targetSessionId, fromSessionId = null, ownerType = null }) {
  const drawer = await myDrawer(member);
  const session = fromSessionId ? { id: fromSessionId } : drawer ? await openSessionOf(drawer.id) : null; // AC4: ambil dari laci orang lain dgn PIN pemilik
  if (!session) throw new Error('VALIDATION_FAILED: laci belum dibuka');
  const rows = cashEntries({ kind, amount, sessionId: session.id, targetSessionId, memberId: member.id, approverId, expenseCategoryId, description, now: new Date().toISOString(), newId: uuid7 });
  for (const data of rows) await enqueueOutbox({ kind: 'event', entity: 'cash_entry', data: ownerType ? { ...data, owner_type: ownerType } : data });
  kickSync();
}

export async function profitLoss(from, to) {
  const { data, error } = await supabase.rpc('report_profit_loss', { p_from: from, p_to: to });
  if (error) throw error;
  return data;
}
