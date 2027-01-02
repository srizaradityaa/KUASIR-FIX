// MS-6.1 (FR-SUP-01, FR-BMS-01; BR-BMS-01..06, BR-HPP-05): supplier, barang masuk, persetujuan harga pegawai.
import { db, enqueueOutbox } from './db.js';
import { supabase } from './supabase.js';
import { uuid7 } from '../../../packages/shared/uuid7.mjs';
import { summarize } from '../../../packages/shared/purchase.mjs';
import { queueMaster } from './products.js';
import { getTokoId } from './sales.js';
import { queueMedia } from './media.js';

export async function listSuppliers() {
  return (await db.master_suppliers.toArray()).sort((a, b) => a.nama.localeCompare(b.nama));
}

/** FR-SUP-01 AC1: nama, kontak, nama sales, hari kunjungan (0=Minggu..6=Sabtu). */
export async function upsertSupplier(member, { id, nama, phone_e164 = null, sales_name = null, visit_days = [] }) {
  if (!nama?.trim()) throw new Error('VALIDATION_FAILED: nama supplier wajib');
  const old = id ? await db.master_suppliers.get(id) : null;
  const row = { ...(old ?? { debt_balance: 0 }), id: id ?? uuid7(), toko_id: await getTokoId(), nama: nama.trim(), phone_e164, sales_name, visit_days: [...visit_days].sort() };
  await db.master_suppliers.put(row);
  // debt_balance diturunkan server (jangan dikirim); larik diubah ke literal Postgres agar pembaruan per-kolom bisa di-cast.
  const lit = (r) => ({ ...r, visit_days: `{${(r.visit_days ?? []).join(',')}}` });
  const { debt_balance, field_versions, ...q } = row;
  const { debt_balance: _d, field_versions: _f, ...qOld } = old ?? {};
  await queueMaster('suppliers', old ? lit(q) : q, member.id, old ? lit(qOld) : null);
  return row;
}

/** AC1 "Hari ini": supplier yang biasanya datang pada hari ini. */
export async function suppliersVisitingToday(now = new Date()) {
  return (await listSuppliers()).filter((s) => (s.visit_days ?? []).includes(now.getDay()));
}

/**
 * FR-BMS-01 AC1: simpan barang masuk. Stok lokal naik langsung (BR-BMS-03); harga/modal final ditetapkan server
 * (pegawai -> menunggu persetujuan). `lines`: [{product_id, unit_id, qty, unit_cost, factor, expiry_date?}].
 */
export async function savePurchase(member, { orderId = null, supplierId = null, lines, discount = 0, shipping = 0, payment = 'lunas', dueDate = null, photo = null }) {
  if (!lines.length) throw new Error('VALIDATION_FAILED: isi minimal satu barang');
  if (lines.some((l) => !(l.qty > 0) || !(l.unit_cost >= 0))) throw new Error('VALIDATION_FAILED: jumlah dan harga harus benar');
  if (payment === 'tempo' && !supplierId) throw new Error('VALIDATION_FAILED: tempo butuh supplier');
  const photo_key = photo ? await queueMedia(photo, (photo.type?.split('/')[1] || 'jpg').replace('jpeg', 'jpg')) : null;
  const sum = summarize(lines, { discount, shipping });
  const id = uuid7();
  const data = {
    id, supplier_id: supplierId, order_id: orderId, member_id: member.id, payment, due_date: payment === 'tempo' ? dueDate : null, discount, shipping,
    photo_key, occurred_at: new Date().toISOString(),
    items: lines.map((l) => ({ id: uuid7(), product_id: l.product_id, unit_id: l.unit_id, qty: l.qty, unit_cost: l.unit_cost, expiry_date: l.expiry_date ?? null, empty_containers_returned: l.empty_returned || 0 })),
  };
  await db.transaction('rw', db.master_products, db.master_suppliers, db.outbox, async () => {
    for (const l of lines) await db.master_products.where('id').equals(l.product_id).modify((p) => { p.stock_qty = (p.stock_qty ?? 0) + l.qty * (l.factor ?? 1); if (supplierId) p.last_supplier_id = supplierId; p.last_purchase_unit_id = l.unit_id; }); // salinan lokal; server menurunkan sendiri
    if (payment === 'tempo' && supplierId) await db.master_suppliers.where('id').equals(supplierId).modify((s) => { s.debt_balance = (s.debt_balance ?? 0) + sum.total; });
    await enqueueOutbox({ kind: 'event', entity: 'purchase', data });
  });
  return { id, total: sum.total };
}

/** BR-BMS-03: pemilik / izin approve_purchase_count melihat dan memutuskan harga yang menunggu. */
export async function pendingPurchases() {
  const { data, error } = await supabase.rpc('purchase_pending_list');
  if (error) throw new Error(error.message);
  return data ?? [];
}
export async function reviewPurchase(member, purchaseId, action, items = []) {
  await enqueueOutbox({ kind: 'event', entity: 'purchase_review', data: { id: uuid7(), purchase_id: purchaseId, action, member_id: member.id, items } });
}

/** FR-SUP-01 AC2: harga beli terakhir per supplier untuk satu barang. */
export async function priceCompare(productId) {
  const { data, error } = await supabase.rpc('supplier_price_compare', { p_product: productId });
  if (error) throw new Error(error.message);
  return data ?? [];
}

/** FR-BMS-02: pesanan ke supplier. `lines`: [{product_id, unit_id, qty}]. Lokal tak menyimpan pesanan; daftar dibaca dari server (perlu online). */
export async function createSupplierOrder(member, { supplierId = null, lines }) {
  if (!lines.length) throw new Error('VALIDATION_FAILED: isi minimal satu barang');
  if (lines.some((l) => !(l.qty > 0))) throw new Error('VALIDATION_FAILED: jumlah harus > 0');
  const id = uuid7();
  await enqueueOutbox({ kind: 'event', entity: 'supplier_order', data: { id, op: 'create', supplier_id: supplierId, status: 'dipesan', member_id: member.id,
    items: lines.map((l) => ({ id: uuid7(), product_id: l.product_id, unit_id: l.unit_id, qty_ordered: l.qty })) } });
  return id;
}
export const markOrderSent = (orderId) => enqueueOutbox({ kind: 'event', entity: 'supplier_order', data: { id: orderId, op: 'sent', sent_via_wa_at: new Date().toISOString() } });
export const cancelSupplierOrder = (orderId) => enqueueOutbox({ kind: 'event', entity: 'supplier_order', data: { id: orderId, op: 'cancel' } });
export async function listSupplierOrders() {
  const { data, error } = await supabase.rpc('supplier_order_list');
  if (error) throw new Error(error.message);
  return data ?? [];
}

/** FR-SUP-02: utang supplier + faktur tempo (server, perlu online). */
export async function supplierOverview() {
  try {
    const { data, error } = await supabase.rpc('supplier_overview');
    if (error) throw new Error(error.message);
    return data ?? [];
  } catch (e) {
    if (navigator.onLine) throw e;
    // NFR-OFF-01 / Temuan #54: offline tampilkan utang dari salinan lokal. shortcut: tanpa rincian faktur tempo (perlu server), bayar dialokasikan ke utang terlama.
    return (await db.master_suppliers.toArray()).map((s) => ({ ...s, debt_balance: s.debt_balance ?? 0, debts: [] }));
  }
}

/**
 * BR-BMS-08: bayar dari laci aktif + luar laci + uang pribadi (hanya Pemilik). Sisa yang tak dibayar tetap utang.
 * shortcut: server tak memeriksa uang laci cukup (urutan sinkron bisa menolak yang sah); klien yang membatasi, upgrade bila ada selisih kronis.
 */
export async function paySupplier(member, { supplierId, drawer = 0, outside = 0, owner = 0, purchaseId = null, sessionId = null }) {
  if (owner > 0 && member.role !== 'pemilik') throw new Error('VALIDATION_FAILED: uang pribadi hanya untuk pemilik');
  const total = drawer + outside + owner;
  if (!(total > 0)) throw new Error('VALIDATION_FAILED: jumlah bayar harus > 0');
  if (drawer > 0 && !sessionId) throw new Error('VALIDATION_FAILED: laci belum dibuka');
  await db.transaction('rw', db.master_suppliers, db.outbox, async () => {
    // F-11: server menolak bayar > utang (apply_supplier_payment_event); tolak di klien agar uang laci tak keluar tanpa catatan sah.
    const sup = await db.master_suppliers.get(supplierId);
    if (total > (sup?.debt_balance ?? 0)) throw new Error('VALIDATION_FAILED: bayar melebihi utang supplier');
    await db.master_suppliers.where('id').equals(supplierId).modify((s) => { s.debt_balance = (s.debt_balance ?? 0) - total; });
    await enqueueOutbox({ kind: 'event', entity: 'supplier_payment', data: { id: uuid7(), supplier_id: supplierId, member_id: member.id, purchase_id: purchaseId,
      from_drawer: drawer, from_outside: outside, from_owner: owner, session_id: sessionId, occurred_at: new Date().toISOString() } });
  });
  return total;
}

/** BR-BMS-09 / FR-SUP-03: retur rusak/kedaluwarsa; klaim potong_utang | uang_kembali | tukar_barang. `items`: [{product_id, qty_base, value}]. */
export async function returnToSupplier(member, { supplierId, claim, items }) {
  if (!items.length || items.some((i) => !(i.qty_base > 0) || !(i.value >= 0))) throw new Error('VALIDATION_FAILED: isi barang, jumlah, dan nilai retur');
  const id = uuid7();
  await db.transaction('rw', db.master_products, db.outbox, async () => {
    for (const i of items) await db.master_products.where('id').equals(i.product_id).modify((p) => { p.stock_qty = (p.stock_qty ?? 0) - i.qty_base; });
    await enqueueOutbox({ kind: 'event', entity: 'supplier_return', data: { id, op: 'create', supplier_id: supplierId, claim, member_id: member.id,
      occurred_at: new Date().toISOString(), items: items.map((i) => ({ id: uuid7(), ...i })) } });
  });
  return id;
}
export const settleSupplierReturn = (member, id, sessionId = null) => enqueueOutbox({ kind: 'event', entity: 'supplier_return',
  data: { id, op: 'settle', member_id: member.id, session_id: sessionId, occurred_at: new Date().toISOString() } });
export async function openSupplierReturns() {
  const { data, error } = await supabase.rpc('supplier_return_open_list');
  if (error) throw new Error(error.message);
  return data ?? [];
}
