// MS-5.2 (FR-PLG-01, FR-KAS-05/06): buku pelanggan lokal-dulu. Baris pelanggan = master (queueMaster);
// saldo/deposit = kejadian customer_ledger (server menghitung saldo, klien memperbarui salinan lokal
// secara optimistis). shortcut: tanpa izin khusus "kelola pelanggan" (kasir perlu menambah di meja); beri kunci izin bila pemilik minta.
import { db, enqueueOutbox, getMeta } from './db.js';
import { uuid7 } from '../../../packages/shared/uuid7.mjs';
import { normalizePhone } from '../../../packages/shared/phone.mjs';
import { supabase } from './supabase.js';
import { queueMaster } from './products.js';
import { getTokoId } from './sales.js';
import { pendingCount } from './sync.js';

const zero = { kasbon_balance: 0, saldo_balance: 0, deposit_balance: 0 };

export async function listCustomers(q = '') {
  const s = q.trim().toLowerCase();
  return (await db.master_customers.toArray())
    .filter((c) => !c.anonymized_at && (!s || c.nama.toLowerCase().includes(s) || (c.phone_e164 ?? '').includes(s)))
    .sort((a, b) => a.nama.localeCompare(b.nama));
}

/** Tarik pelanggan dari server (Temuan #33: master belum lewat sync_pull). Lewati bila masih ada antrean, agar saldo optimistis tak tertimpa. */
export async function refreshCustomers() {
  if ((await pendingCount()) > 0) return;
  const { data, error } = await supabase.rpc('customers_list');
  if (error) throw error;
  await db.transaction('rw', db.master_customers, async () => {
    for (const c of data) await db.master_customers.put(c);
  });
}

export async function upsertCustomer(member, f) {
  const nama = (f.nama ?? '').trim();
  if (!nama) throw new Error('VALIDATION_FAILED: nama panggilan wajib');
  const existing = f.id ? await db.master_customers.get(f.id) : null;
  const row = {
    ...zero, ...existing, id: f.id ?? uuid7(), toko_id: await getTokoId(), nama,
    phone_e164: normalizePhone(f.phone), alamat: f.alamat || null, catatan: f.catatan || null,
    price_list_id: f.price_list_id || null, receh_pref: f.receh_pref || null,
    special_date: f.special_date || null, special_label: f.special_label || null,
  };
  await db.master_customers.put(row);
  await queueMaster('customers', row, member?.id, existing);
  return row;
}

async function ledger(member, c0, account, type, amount, { sessionId = null, method = 'tunai', containerProductId = null } = {}) {
  const c = (await db.master_customers.get(c0.id)) ?? c0; // F-04: baris segar, bukan objek layar yang bisa basi
  if (!(amount > 0)) throw new Error('VALIDATION_FAILED: jumlah harus lebih dari 0');
  const bal = { saldo: 'saldo_balance', deposit: 'deposit_balance' }[account];
  const sign = ['masuk', 'terima'].includes(type) ? 1 : -1;
  if (sign < 0 && (c[bal] ?? 0) < amount) throw new Error('VALIDATION_FAILED: saldo tidak cukup');
  const ev = { id: uuid7(), customer_id: c.id, account, type, amount, session_id: sessionId, method,
    container_product_id: containerProductId, member_id: member.id, occurred_at: new Date().toISOString() };
  await db.master_customers.put({ ...c, [bal]: (c[bal] ?? 0) + sign * amount });
  await enqueueOutbox({ kind: 'event', entity: 'customer_ledger', data: ev });
}
export const isiSaldo = (m, c, amt, sessionId) => ledger(m, c, 'saldo', 'masuk', amt, { sessionId });
export const cairkanSaldo = (m, c, amt, sessionId) => ledger(m, c, 'saldo', 'cair', amt, { sessionId }); // mengurangi uang seharusnya laci (AC3)
export const terimaDeposit = (m, c, amt, sessionId) => ledger(m, c, 'deposit', 'terima', amt, { sessionId });
export const kembalikanDeposit = (m, c, amt, sessionId, containerProductId = null) => ledger(m, c, 'deposit', 'kembali', amt, { sessionId, containerProductId });
/** FR-KAS-06 AC2: tabung kembali -> wadah kosong +1 (server); deposit dikembalikan tunai atau ke saldo (tunai keluar + saldo masuk = laci netral). */
export async function tabungKembali(m, c, amt, sessionId, containerProductId, keSaldo) {
  await kembalikanDeposit(m, c, amt, sessionId, containerProductId);
  if (keSaldo) await isiSaldo(m, c, amt, sessionId);
}

export async function anonymizeCustomer(member, customerId, pin) {
  const { error } = await supabase.rpc('customer_anonymize', { actor_member_id: member.id, pin, p_customer: customerId });
  if (error) throw new Error(error.message);
  const c = await db.master_customers.get(customerId);
  if (c) await db.master_customers.put({ ...c, nama: 'Pelanggan dihapus', phone_e164: null, alamat: null, catatan: null, special_date: null, special_label: null, receh_pref: null, anonymized_at: new Date().toISOString() });
  await db.sales.where('customer_id').equals(customerId).modify({ buyer_name: null, note: null }).catch(() => {});
}

/** FR-PLG-01 AC2: riwayat (60 hari lokal), 5 barang tersering, total belanja. */
export async function customerStats(customerId) {
  const sales = (await db.sales.toArray()).filter((s) => s.customer_id === customerId && s.status !== 'voided');
  const counts = new Map(); // key -> {nama, product_id, n}
  for (const s of sales) {
    for (const it of await db.sale_items.where('sale_id').equals(s.id).toArray()) {
      const k = it.free_name ?? it.product_id;
      const cur = counts.get(k) ?? { nama: it.free_name, product_id: it.product_id, n: 0 };
      cur.n += it.qty; counts.set(k, cur);
    }
  }
  const top = await Promise.all([...counts.values()].sort((a, b) => b.n - a.n).slice(0, 5)
    .map(async (t) => ({ nama: t.nama ?? (await db.master_products.get(t.product_id))?.nama ?? '?', n: t.n })));
  return { total: sales.reduce((a, s) => a + s.total, 0), count: sales.length, top, history: sales.sort((a, b) => b.occurred_at.localeCompare(a.occurred_at)).slice(0, 20) };
}

/** AC3: pelanggan dengan hari spesial hari ini (bulan-tanggal cocok). */
export async function specialToday(now = new Date()) {
  const md = `${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return (await listCustomers()).filter((c) => c.special_date && c.special_date.slice(5) === md);
}
