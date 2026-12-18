// MS-9.2 (FR-PRD-05): ubah harga massal lokal-dulu; perubahan tersinkron lewat queueMaster seperti edit biasa.
import { db } from './db.js';
import { uuid7 } from '../../../packages/shared/uuid7.mjs';
import { hasPerm } from '../../../packages/shared/cashbook.mjs';
import { undoPlan } from '../../../packages/shared/bulkprice.mjs';
import { queueMaster, logPrice } from './products.js';

/** Satu baris per harga: satuan (harga eceran) dan tiap tingkat grosir/daftar harga. cost = modal per satuan (rupiah). */
export async function priceItems(products) {
  const out = [];
  for (const p of products) {
    const units = await db.master_product_units.where('product_id').equals(p.id).toArray();
    for (const u of units) {
      const cost = p.current_cost_c100 ? Math.round((p.current_cost_c100 * u.factor) / 100) : null;
      const base = { product_id: p.id, unit_id: u.id, nama: p.nama, unit_nama: u.nama, cost };
      out.push({ ...base, kind: 'unit', id: u.id, old: u.price ?? 0, label: u.nama });
      for (const t of await db.master_price_tiers.where('unit_id').equals(u.id).toArray()) out.push({ ...base, kind: 'tier', id: t.id, old: t.price, label: `${u.nama} ≥${t.min_qty}` });
    }
  }
  return out;
}

const TABLE = { unit: ['master_product_units', 'product_units'], tier: ['master_price_tiers', 'price_tiers'] };
async function setPrice(member, i, price, source, batch_id) {
  const [dexie, entity] = TABLE[i.kind];
  const old = await db[dexie].get(i.id); if (!old) return false;
  const row = { ...old, price };
  await db[dexie].put(row); await queueMaster(entity, row, member?.id, old);
  await logPrice({ product_id: i.product_id, unit_id: i.unit_id, tier_id: i.kind === 'tier' ? i.id : null, old: old.price, neu: price, source, batch_id, member_id: member?.id });
  return true;
}

/** plan: hasil planBulk. Hanya baris changed yang disimpan. Kembalikan batch. */
export async function applyBulk(member, plan, { mode, value, rounding }) {
  if (!hasPerm(member, 'manage_products')) throw new Error('PERMISSION_REQUIRED: tidak berizin kelola produk');
  const items = plan.filter((i) => i.changed);
  if (!items.length) throw new Error('VALIDATION_FAILED: tidak ada harga yang berubah');
  const batch = { id: uuid7(), member_id: member.id, mode, value, rounding, created_at: new Date().toISOString(), undone_at: null,
    items: items.map((i) => ({ kind: i.kind, id: i.id, unit_id: i.unit_id, product_id: i.product_id, old: i.old, new: i.new })) };
  await db.price_batches.put(batch);
  for (const i of items) await setPrice(member, i, i.new, 'massal', batch.id);
  return batch;
}

export const listBatches = async () => (await db.price_batches.toArray()).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 10);

/** AC4: kembalikan harga lama; yang sudah diubah lagi dilewati. */
export async function undoBulk(member, batchId) {
  const batch = await db.price_batches.get(batchId);
  const cur = {};
  for (const i of batch.items) cur[i.id] = (await db[TABLE[i.kind][0]].get(i.id))?.price;
  const plan = undoPlan(batch, cur);
  if (plan.error) throw new Error(plan.error);
  for (const i of plan.revert) await setPrice(member, i, i.old, 'massal', batch.id);
  await db.price_batches.put({ ...batch, undone_at: new Date().toISOString() });
  return plan;
}
