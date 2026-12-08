// MS-2.1 (FR-PRD-01, FR-PRD-08): produk, kategori, barcode -- lokal-dulu (offline-first,
// BR-OFF-07/FR-PRD-01 AC5). Tak ada RPC server di sini: perubahan master cuma ditulis ke
// Dexie + diantrekan ke outbox (syarat lulus MS-2.1 "perubahan master masuk antrean kirim");
// pengiriman sungguhan dan penegakan izin SERVER baru ada di MS-3.1 (sync_push). Sampai saat
// itu, izin hanya ditegakkan di klien (spt layar lain sblm sync ada) -- celah ini sama dgn
// pola yg sudah ada di MembersScreen/DevicesScreen, bukan baru.
import { db, enqueueOutbox, getMeta, setMeta } from './db.js';
import { uuid7 } from '../../../packages/shared/uuid7.mjs';
import { supabase } from './supabase.js';

async function getTokoId() {
  let id = await getMeta('toko_id');
  if (id) return id;
  const { data } = await supabase.auth.getSession();
  id = data?.session?.user?.app_metadata?.toko_id ?? null;
  if (id) await setMeta('toko_id', id);
  return id;
}

function hasPerm(member, key) {
  return member?.role === 'pemilik' || !!member?.permissions?.[key];
}

async function queueMaster(entity, row) {
  await enqueueOutbox({ kind: 'master', entity, row_id: row.id, data: row });
}

// --- Kategori ---------------------------------------------------------------
export async function listCategories() {
  return (await db.master_categories.toArray()).sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
}

export async function upsertCategory(member, { id, nama, parent_id = null, color = 'sky' }) {
  if (!hasPerm(member, 'manage_products')) throw new Error('PERMISSION_REQUIRED: tidak berizin kelola produk');
  const toko_id = await getTokoId();
  const existing = id ? await db.master_categories.get(id) : null;
  const sort_order = existing?.sort_order ?? (await db.master_categories.count());
  const row = { id: id ?? uuid7(), toko_id, parent_id, nama, sort_order, color, updated_at: new Date().toISOString() };
  await db.master_categories.put(row);
  await queueMaster('categories', row);
  return row;
}

// --- Produk -------------------------------------------------------------------
export async function listProducts({ includeArchived = false } = {}) {
  const all = await db.master_products.toArray();
  return all.filter((p) => includeArchived || !p.archived_at).sort((a, b) => a.nama.localeCompare(b.nama));
}

async function assertUnique(field, value, exceptId) {
  if (!value) return;
  const clash = (await db.master_products.toArray()).find((p) => p[field] === value && p.id !== exceptId);
  if (clash) throw new Error(`VALIDATION_FAILED: ${field === 'kode_singkat' ? 'Kode singkat' : field} sudah dipakai produk lain`);
}

/** FR-PRD-01 AC1/AC2: buat/ubah produk + satuan dasar + barcode. target.barcodes: string[]. */
export async function upsertProduct(member, target) {
  if (!hasPerm(member, 'manage_products')) throw new Error('PERMISSION_REQUIRED: tidak berizin kelola produk');
  const toko_id = await getTokoId();
  const id = target.id ?? uuid7();
  await assertUnique('kode_singkat', target.kode_singkat, id);
  for (const bc of target.barcodes ?? []) {
    const clash = (await db.master_product_barcodes.toArray()).find((b) => b.barcode === bc && b.product_id !== id);
    if (clash) throw new Error('VALIDATION_FAILED: barcode sudah dipakai produk lain');
  }

  const existing = await db.master_products.get(id);
  const row = {
    id, toko_id,
    category_id: target.category_id ?? null,
    kind: target.kind ?? 'stok',
    nama: target.nama,
    kode_singkat: target.kode_singkat ?? null,
    merek: target.merek ?? null,
    deskripsi: target.deskripsi ?? null,
    tags: target.tags ?? [],
    base_unit: target.base_unit ?? 'pcs',
    is_weighed: !!target.is_weighed,
    weigh_step: target.weigh_step ?? null,
    min_stock: target.min_stock ?? null,
    target_stock: target.target_stock ?? null,
    shelf_location: target.shelf_location ?? null,
    is_favorite: !!target.is_favorite,
    is_receh_item: !!target.is_receh_item,
    track_expiry: !!target.track_expiry,
    photo_key: target.photo_key ?? existing?.photo_key ?? null, // unggah foto: MS-5.8 (belum ada)
    current_cost_c100: existing?.current_cost_c100 ?? 0,
    stock_qty: existing?.stock_qty ?? 0, // stok nyata lewat barang masuk/opname (fase lain)
    needs_check: existing?.needs_check ?? false,
    archived_at: existing?.archived_at ?? null,
    updated_at: new Date().toISOString(),
    change_seq: (existing?.change_seq ?? 0) + 1,
  };
  await db.master_products.put(row);
  await queueMaster('products', row);

  // Satuan dasar bawaan (AC1 "satuan"); konversi multi-satuan penuh: MS-2.2.
  const unitId = existing ? (await db.master_product_units.where('product_id').equals(id).first())?.id ?? uuid7() : uuid7();
  const unitRow = {
    id: unitId, product_id: id, nama: row.base_unit, factor: 1,
    price: target.price ?? 0, cost_price_c100: null, is_default: true, is_purchase_unit: true,
  };
  await db.master_product_units.put(unitRow);
  await queueMaster('product_units', unitRow);

  // Barcode: ganti seluruh set dgn yg dikirim (sederhana, cukup utk AC1/AC2 MS-2.1).
  await db.master_product_barcodes.where('product_id').equals(id).delete();
  for (const barcode of target.barcodes ?? []) {
    const bcRow = { id: uuid7(), barcode, toko_id, unit_id: unitId, product_id: id, is_store_generated: false };
    await db.master_product_barcodes.put(bcRow);
    await queueMaster('product_barcodes', bcRow);
  }

  return row;
}

/** FR-PRD-01 AC3: salinan "(salinan)" tanpa barcode, tanpa stok. */
export async function duplicateProduct(member, id) {
  if (!hasPerm(member, 'manage_products')) throw new Error('PERMISSION_REQUIRED: tidak berizin kelola produk');
  const src = await db.master_products.get(id);
  if (!src) throw new Error('VALIDATION_FAILED: produk tidak ditemukan');
  const srcUnit = await db.master_product_units.where('product_id').equals(id).first();
  return upsertProduct(member, {
    nama: `${src.nama} (salinan)`, category_id: src.category_id, kind: src.kind, merek: src.merek,
    deskripsi: src.deskripsi, tags: src.tags, base_unit: src.base_unit, is_weighed: src.is_weighed,
    weigh_step: src.weigh_step, min_stock: src.min_stock, target_stock: src.target_stock,
    shelf_location: src.shelf_location, is_favorite: src.is_favorite, is_receh_item: src.is_receh_item,
    track_expiry: src.track_expiry, price: srcUnit?.price ?? 0,
    // tanpa kode_singkat (hrs unik), tanpa barcode, tanpa photo_key -- murni salinan data dasar.
  });
}

/** FR-PRD-01 AC4: arsipkan/aktifkan kembali -- sembunyi dari kasir, riwayat tetap. */
export async function setArchived(member, id, archived) {
  if (!hasPerm(member, 'manage_products')) throw new Error('PERMISSION_REQUIRED: tidak berizin kelola produk');
  const row = await db.master_products.get(id);
  if (!row) throw new Error('VALIDATION_FAILED: produk tidak ditemukan');
  row.archived_at = archived ? new Date().toISOString() : null;
  row.updated_at = new Date().toISOString();
  row.change_seq = (row.change_seq ?? 0) + 1;
  await db.master_products.put(row);
  await queueMaster('products', row);
  return row;
}

// --- Satuan & konversi (MS-2.2 / FR-PRD-03, BR-SAT-01..04) --------------------
export async function listProductUnits(productId) {
  return db.master_product_units.where('product_id').equals(productId).toArray();
}

/** AC1: satuan tambahan di atas satuan dasar, factor = jumlah satuan dasar (bilangan bulat > 0). */
export async function upsertProductUnit(member, productId, target) {
  if (!hasPerm(member, 'manage_products')) throw new Error('PERMISSION_REQUIRED: tidak berizin kelola produk');
  const factor = Math.trunc(Number(target.factor));
  if (!Number.isInteger(factor) || factor < 1) throw new Error('VALIDATION_FAILED: faktor konversi harus bilangan bulat >= 1 (BR-SAT-01)');
  const id = target.id ?? uuid7();
  const row = {
    id, product_id: productId, nama: target.nama, factor,
    price: Number(target.price) || 0, cost_price_c100: target.cost_price_c100 ?? null,
    is_default: !!target.is_default, is_purchase_unit: !!target.is_purchase_unit,
  };
  if (row.is_default) {
    // Hanya satu satuan default per produk (satuan dasar, factor 1).
    const others = await listProductUnits(productId);
    for (const u of others) if (u.id !== id && u.is_default) { u.is_default = false; await db.master_product_units.put(u); await queueMaster('product_units', u); }
  }
  await db.master_product_units.put(row);
  await queueMaster('product_units', row);
  return row;
}

export async function removeProductUnit(member, id) {
  if (!hasPerm(member, 'manage_products')) throw new Error('PERMISSION_REQUIRED: tidak berizin kelola produk');
  const row = await db.master_product_units.get(id);
  if (!row) return;
  if (row.is_default) throw new Error('VALIDATION_FAILED: satuan dasar tidak bisa dihapus');
  await db.master_product_units.delete(id);
}

// --- Barcode tak dikenal (FR-PRD-08) ------------------------------------------
export async function findByBarcode(barcode) {
  const bc = await db.master_product_barcodes.where('barcode').equals(barcode).first();
  if (!bc) return null;
  return db.master_products.get(bc.product_id);
}

/** AC2: anggota tanpa izin mendaftarkan -> catat sbg "barang dicari". */
export async function recordUnmetRequest(member, { nama, est_price = null }) {
  const toko_id = await getTokoId();
  const row = { id: uuid7(), toko_id, nama, product_id: null, status: 'baru', merged_into: null, est_price };
  await db.master_unmet_requests.put(row);
  await queueMaster('unmet_requests', row);
  const ev = { id: uuid7(), request_id: row.id, qty: 1, customer_id: null, customer_name: null,
    photo_key: null, member_id: member?.id ?? null, occurred_at: new Date().toISOString() };
  await db.unmet_request_events.put(ev);
  await enqueueOutbox({ kind: 'event', entity: 'unmet_request_events', data: ev });
  return row;
}
