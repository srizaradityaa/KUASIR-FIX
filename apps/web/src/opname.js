// MS-6.7 (FR-STK-04, FR-STK-06): opname per kategori/bergilir, persetujuan, tanda selisih mencurigakan.
import { db, enqueueOutbox, getMeta, setMeta } from './db.js';
import { supabase } from './supabase.js';
import { uuid7 } from '../../../packages/shared/uuid7.mjs';
import { pickRolling } from '../../../packages/shared/opname.mjs';
import { dayKey } from '../../../packages/shared/today.mjs';

export const canCount = (m) => m?.role === 'pemilik' || !!m?.permissions?.stock_count || !!m?.permissions?.approve_purchase_count;
export const canApproveCount = (m) => m?.role === 'pemilik' || !!m?.permissions?.approve_purchase_count;

/** AC2: usulan hari ini, dipilih lokal; hasil dikunci per hari agar daftar tak berubah saat dibuka ulang. */
export async function rollingToday(now = new Date()) {
  const day = dayKey(now.toISOString()); // tanggal lokal (WIB), bukan UTC
  const saved = await getMeta('rolling_today');
  const products = await db.master_products.toArray();
  if (saved?.day === day) return products.filter((p) => saved.ids.includes(p.id));
  const cfg = (await getMeta('toko_settings')) ?? {};
  const { picks, cycleStart } = pickRolling(products, (await getMeta('last_counted')) ?? {}, cfg.rolling_count_per_day ?? 5, (await getMeta('count_cycle')) ?? 0, now.getTime());
  await setMeta('rolling_today', { day, ids: picks.map((p) => p.id) });
  await setMeta('count_cycle', cycleStart);
  return picks;
}

/** items: [{product_id, counted_qty}]; pegawai: hasil menunggu persetujuan (server memutuskan dari peran). */
export async function submitCount(member, { scope, categoryId = null, items }) {
  if (!items.length) throw new Error('VALIDATION_FAILED: isi minimal satu hitungan');
  if (items.some((i) => !(i.counted_qty >= 0))) throw new Error('VALIDATION_FAILED: hitungan tidak valid');
  const now = new Date().toISOString();
  const last = (await getMeta('last_counted')) ?? {};
  for (const i of items) last[i.product_id] = now;
  await setMeta('last_counted', last);
  await enqueueOutbox({ kind: 'event', entity: 'stock_count', data: { id: uuid7(), scope, category_id: categoryId, member_id: member.id,
    items: items.map((i) => ({ id: uuid7(), product_id: i.product_id, counted_qty: i.counted_qty, counted_at: now })) } });
}
export const approveCount = (member, countId) => enqueueOutbox({ kind: 'event', entity: 'stock_count_approve', data: { id: uuid7(), count_id: countId, member_id: member.id } });

async function rpc(name, args) {
  const { data, error } = await supabase.rpc(name, args);
  if (error) throw new Error(error.message);
  return data;
}
export const pendingCounts = (member, pin) => rpc('stock_count_pending_list', { actor_member_id: member.id, pin });
export const flagDetail = (member, pin, productId) => rpc('stock_flag_detail', { actor_member_id: member.id, pin, p_product: productId });
export const flagList = () => rpc('stock_flag_list', {});
export const setSetting = (member, pin, key, value) => rpc('settings_set', { actor_member_id: member.id, pin, p_key: key, p_value: value });
