// MS-2.1 (FR-PRD-01, FR-PRD-08): produk, kategori, barcode -- lokal-dulu (offline-first,
// BR-OFF-07/FR-PRD-01 AC5). Tak ada RPC server di sini: perubahan master cuma ditulis ke
// Dexie + diantrekan ke outbox (syarat lulus MS-2.1 "perubahan master masuk antrean kirim");
// pengiriman sungguhan dan penegakan izin SERVER baru ada di MS-3.1 (sync_push). Sampai saat
// itu, izin hanya ditegakkan di klien (spt layar lain sblm sync ada) -- celah ini sama dgn
// pola yg sudah ada di MembersScreen/DevicesScreen, bukan baru.
import { db, enqueueOutbox, getMeta, setMeta } from './db.js';
import { uuid7 } from '../../../packages/shared/uuid7.mjs';
import { supabase } from './supabase.js';
import { newStoreBarcode } from '../../../packages/shared/label.mjs';
import { resolvePrice, activePromoFor } from '../../../packages/shared/pricing.mjs';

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

// MS-3.3/FR-SYN-03: sync_push (0014/0032) mengharap SATU record per KOLOM yg berubah (bukan
// baris utuh) -- itulah yg memungkinkan dua perangkat offline mengubah kolom berbeda produk yg
// sama dan keduanya tetap tersimpan (AC1). Kolom turunan/server-only tak pernah dikirim (AC2,
// "kolom turunan tak dapat diubah klien").
const MASTER_SKIP_FIELDS = new Set(['id', 'toko_id', 'change_seq', 'updated_at', 'stock_qty', 'current_cost_c100', 'needs_check']);

/** BR-HRG-08: catat perubahan harga jual (lokal). source: manual|massal|impor. */
export async function logPrice({ product_id, unit_id, tier_id = null, old, neu, source = 'manual', batch_id = null, member_id = null }) {
  if (old === neu) return;
  await db.price_log.put({ id: uuid7(), product_id, unit_id, tier_id, old_price: old, new_price: neu, source, batch_id, member_id, occurred_at: new Date().toISOString() });
}

export async function queueMaster(entity, row, memberId = null, oldRow = null) {
  const occurred_at = new Date().toISOString();
  const fields = Object.keys(row).filter((k) => !MASTER_SKIP_FIELDS.has(k)
    && (!oldRow || JSON.stringify(row[k]) !== JSON.stringify(oldRow[k])));
  // Temuan #32: baris baru (tanpa oldRow) dikirim utuh sbg field '*' dulu agar server membuatnya;
  // update per-kolom di bawah tetap dikirim (idempoten) karena beberapa pemanggil tak memberi oldRow utk edit.
  if (!oldRow) {
    const whole = Object.fromEntries(Object.entries(row).filter(([k]) => !MASTER_SKIP_FIELDS.has(k) || k === 'id'));
    await enqueueOutbox({ kind: 'master', id: uuid7(), table: entity, row_id: row.id, field: '*', new_value: whole, member_id: memberId, occurred_at });
  }
  for (const field of fields) {
    await enqueueOutbox({ kind: 'master', id: uuid7(), table: entity, row_id: row.id, field, new_value: row[field], member_id: memberId, occurred_at });
  }
}

/** Temuan #66: penghapusan baris master dikirim sbg field '__delete__' (server menghapus + tombstone utk perangkat lain). */
export const queueMasterDelete = (table, id, memberId = null) => enqueueOutbox({ kind: 'master', id: uuid7(), table, row_id: id, field: '__delete__', new_value: null, member_id: memberId, occurred_at: new Date().toISOString() });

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
  await queueMaster('categories', row, member?.id, existing);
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
  const kode = target.kode_singkat?.trim() || null; // '' bentrok unik server (F-05): kosong = NULL
  await assertUnique('kode_singkat', kode, id);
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
    kode_singkat: kode,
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
    container_product_id: target.kind === 'isi_ulang' ? (target.container_product_id || null) : null, // FR-ISI-01
    ppob_provider_id: target.kind === 'layanan' ? (target.ppob_provider_id || null) : null, // FR-PPB-01
    open_amount: target.kind === 'layanan' && target.open_amount != null ? Number(target.open_amount) || 0 : null, // non-null = nominal bebas
    admin_fee: target.kind === 'layanan' ? Number(target.admin_fee) || 0 : null,
    consignor_id: target.kind === 'titipan' ? (target.consignor_id || null) : null, // FR-TTP-01
    consign_price: target.kind === 'titipan' ? Number(target.consign_price) || 0 : null,
    container_price: target.kind === 'isi_ulang' ? Number(target.container_price) || 0 : null,
    deposit_price: target.kind === 'isi_ulang' ? Number(target.deposit_price) || 0 : null,
    photo_key: target.photo_key ?? existing?.photo_key ?? null, // unggah foto: MS-5.8 (belum ada)
    current_cost_c100: existing?.current_cost_c100 ?? 0,
    stock_qty: existing?.stock_qty ?? 0, // stok nyata lewat barang masuk/opname (fase lain)
    needs_check: existing?.needs_check ?? false,
    archived_at: existing?.archived_at ?? null,
    updated_at: new Date().toISOString(),
    change_seq: (existing?.change_seq ?? 0) + 1,
  };
  await db.master_products.put(row);
  await queueMaster('products', row, member?.id, existing);

  // Satuan dasar bawaan (AC1 "satuan"); konversi multi-satuan penuh: MS-2.2.
  const unitId = existing ? (await db.master_product_units.where('product_id').equals(id).first())?.id ?? uuid7() : uuid7();
  const unitRow = {
    id: unitId, product_id: id, nama: row.base_unit, factor: 1,
    price: Math.round(Number(target.price) || 0), // rupiah utuh (F-07): pecahan membuat bigint server menolak
    cost_price_c100: target.kind === 'layanan' && target.open_amount == null && target.cost_rp !== '' && target.cost_rp != null ? Math.round(Number(target.cost_rp) * 100) : null, is_default: true, is_purchase_unit: true,
  };
  const prevUnit = await db.master_product_units.get(unitId);
  await db.master_product_units.put(unitRow);
  await queueMaster('product_units', unitRow, member?.id);
  if (prevUnit) await logPrice({ product_id: id, unit_id: unitId, old: prevUnit.price, neu: unitRow.price, member_id: member?.id });

  // Barcode: diff terhadap set lama (F-06). Baris yang barcode-nya sama dipertahankan (id sama); yang dibuang dihapus di server; hanya yang baru dibuat.
  const want = [...new Set(target.barcodes ?? [])];
  for (const old of await db.master_product_barcodes.where('product_id').equals(id).toArray()) {
    if (want.includes(old.barcode)) continue;
    await db.master_product_barcodes.delete(old.id);
    await queueMasterDelete('product_barcodes', old.id, member?.id);
  }
  const have = new Set((await db.master_product_barcodes.where('product_id').equals(id).toArray()).map((b) => b.barcode));
  for (const barcode of want.filter((b) => !have.has(b))) {
    const bcRow = { id: uuid7(), barcode, toko_id, unit_id: unitId, product_id: id, is_store_generated: false };
    await db.master_product_barcodes.put(bcRow);
    // Temuan #21: product_id cuma field lokal (lookup cepat by produk) -- Model_data §6.7
    // tak punya kolom itu di server, jadi jangan dikirim sbg field-change (gagal generic-apply, tercatat applied=false percuma).
    const { product_id: _skip, ...bcRowSynced } = bcRow;
    await queueMaster('product_barcodes', bcRowSynced, member?.id);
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
  const oldRow = { ...row };
  row.archived_at = archived ? new Date().toISOString() : null;
  row.updated_at = new Date().toISOString();
  row.change_seq = (row.change_seq ?? 0) + 1;
  await db.master_products.put(row);
  await queueMaster('products', row, member?.id, oldRow);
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
    price: Math.round(Number(target.price) || 0), cost_price_c100: target.cost_price_c100 ?? null,
    is_default: !!target.is_default, is_purchase_unit: !!target.is_purchase_unit,
  };
  const prev = await db.master_product_units.get(id);
  if (prev) await logPrice({ product_id: productId, unit_id: id, old: prev.price, neu: row.price, member_id: member?.id });
  if (row.is_default) {
    // Hanya satu satuan default per produk (satuan dasar, factor 1).
    const others = await listProductUnits(productId);
    for (const u of others) if (u.id !== id && u.is_default) { u.is_default = false; await db.master_product_units.put(u); await queueMaster('product_units', u, member?.id); }
  }
  await db.master_product_units.put(row);
  await queueMaster('product_units', row, member?.id);

  // Harga eceran unit == tingkat min_qty=1 di daftar harga "Umum" (Model data §6.5, BR-HRG-01/02).
  const defaultList = await ensureDefaultPriceList();
  const existingBaseTier = (await listPriceTiers(id)).find((t) => t.price_list_id === defaultList.id && t.min_qty === 1);
  await upsertPriceTier(member, id, { id: existingBaseTier?.id, price_list_id: defaultList.id, min_qty: 1, price: row.price });

  return row;
}

export async function removeProductUnit(member, id) {
  if (!hasPerm(member, 'manage_products')) throw new Error('PERMISSION_REQUIRED: tidak berizin kelola produk');
  const row = await db.master_product_units.get(id);
  if (!row) return;
  if (row.is_default) throw new Error('VALIDATION_FAILED: satuan dasar tidak bisa dihapus');
  await db.master_product_units.delete(id);
  await queueMasterDelete('product_units', id, member.id);
}

// --- Harga bertingkat & promo (MS-2.3 / FR-PRD-04, BR-HRG-01..06) -------------
export async function listPriceLists() {
  return db.master_price_lists.toArray();
}

/** Daftar harga "Umum" dibuat otomatis sekali per toko (eceran/grosir bawaan, BR-HRG-01/02). */
export async function ensureDefaultPriceList() {
  const toko_id = await getTokoId();
  const existing = (await db.master_price_lists.toArray()).find((l) => l.is_default);
  if (existing) return existing;
  const row = { id: uuid7(), toko_id, nama: 'Umum', is_default: true };
  await db.master_price_lists.put(row);
  await queueMaster('price_lists', row);
  return row;
}

export async function upsertPriceList(member, { id, nama }) {
  if (!hasPerm(member, 'manage_products')) throw new Error('PERMISSION_REQUIRED: tidak berizin kelola produk');
  const toko_id = await getTokoId();
  const row = { id: id ?? uuid7(), toko_id, nama, is_default: false };
  await db.master_price_lists.put(row);
  await queueMaster('price_lists', row, member?.id);
  return row;
}

export async function listPriceTiers(unitId) {
  return db.master_price_tiers.where('unit_id').equals(unitId).toArray();
}

/** BR-HRG-02/03: tingkat harga per daftar harga. min_qty=1 di daftar default == harga eceran unit. */
export async function upsertPriceTier(member, unitId, { id, price_list_id, min_qty, price }) {
  if (!hasPerm(member, 'manage_products')) throw new Error('PERMISSION_REQUIRED: tidak berizin kelola produk');
  const qty = Math.trunc(Number(min_qty));
  if (!Number.isInteger(qty) || qty < 1) throw new Error('VALIDATION_FAILED: jumlah minimum harus bilangan bulat >= 1');
  const row = { id: id ?? uuid7(), unit_id: unitId, price_list_id, min_qty: qty, price: Math.round(Number(price) || 0) };
  await db.master_price_tiers.put(row);
  await queueMaster('price_tiers', row, member?.id);
  return row;
}

export async function removePriceTier(member, id, { isDefaultBaseTier = false } = {}) {
  if (!hasPerm(member, 'manage_products')) throw new Error('PERMISSION_REQUIRED: tidak berizin kelola produk');
  if (isDefaultBaseTier) throw new Error('VALIDATION_FAILED: harga eceran dasar tidak bisa dihapus, ubah lewat satuan produk');
  await db.master_price_tiers.delete(id);
  await queueMasterDelete('price_tiers', id, member?.id);
}

export async function listPromoPrices(unitId) {
  return db.master_promo_prices.where('unit_id').equals(unitId).toArray();
}

/** BR-HRG-05: promo berjangka, mulai/selesai otomatis (dicek saat kasir memilih harga, bukan di sini). */
export async function upsertPromoPrice(member, unitId, { id, price, starts_at, ends_at, nama }) {
  if (!hasPerm(member, 'manage_products')) throw new Error('PERMISSION_REQUIRED: tidak berizin kelola produk');
  if (new Date(starts_at) >= new Date(ends_at)) throw new Error('VALIDATION_FAILED: tanggal selesai promo harus setelah tanggal mulai');
  const row = { id: id ?? uuid7(), unit_id: unitId, price: Math.round(Number(price) || 0), starts_at, ends_at, nama: nama ?? null };
  await db.master_promo_prices.put(row);
  await queueMaster('promo_prices', row, member?.id);
  return row;
}

export async function removePromoPrice(member, id) {
  if (!hasPerm(member, 'manage_products')) throw new Error('PERMISSION_REQUIRED: tidak berizin kelola produk');
  await db.master_promo_prices.delete(id);
  await queueMasterDelete('promo_prices', id, member?.id);
}

/** FR-PRD-04 / FR-KSR: harga yg berlaku saat ini utk unit+qty+pelanggan (BR-HRG-06). Kasir (MS-2.4+) pakai ini. */
export async function computePrice(unitId, qty, customer = null) {
  const [tiers, defaultList, promos] = await Promise.all([
    listPriceTiers(unitId), ensureDefaultPriceList(), listPromoPrices(unitId),
  ]);
  const promo = activePromoFor(promos, Date.now());
  let customerSpecialPrice = null;
  if (customer?.id) {
    const cp = (await db.master_customer_prices.where('customer_id').equals(customer.id).toArray()).find((c) => c.unit_id === unitId);
    customerSpecialPrice = cp?.price ?? null;
  }
  return resolvePrice({
    qty, tiers, defaultPriceListId: defaultList.id,
    customerPriceListId: customer?.price_list_id ?? null, customerPriceListName: customer?.price_list_nama ?? null,
    customerSpecialPrice, activePromoPrice: promo?.price ?? null,
  });
}

/** BR-HRG-04: harga khusus satu pelanggan utk satu unit produk. */
export async function upsertCustomerPrice(member, customerId, unitId, price) {
  if (!hasPerm(member, 'manage_products')) throw new Error('PERMISSION_REQUIRED: tidak berizin kelola produk');
  const existing = (await db.master_customer_prices.where('customer_id').equals(customerId).toArray()).find((c) => c.unit_id === unitId);
  const row = { id: existing?.id ?? uuid7(), customer_id: customerId, unit_id: unitId, price: Math.round(Number(price) || 0) };
  await db.master_customer_prices.put(row);
  await queueMaster('customer_prices', row, member?.id);
  return row;
}

// --- Barcode tak dikenal (FR-PRD-08) ------------------------------------------
/** Temuan #21: dulu abaikan bc.unit_id, selalu resolve ke satuan dasar -- barcode yg
 * sengaja didaftarkan utk satuan tertentu (mis. barcode "slop") tak bisa pilih satuan itu.
 * Skr kembalikan {product, unit} -- unit null kalau unit_id barcode sudah dihapus/tak ketemu. */
export async function findByBarcode(barcode) {
  const bc = await db.master_product_barcodes.where('barcode').equals(barcode).first();
  if (!bc) return null;
  const product = await db.master_products.get(bc.product_id);
  if (!product) return null;
  const unit = bc.unit_id ? await db.master_product_units.get(bc.unit_id) : null;
  return { product, unit };
}

/** AC2: anggota tanpa izin mendaftarkan -> catat sbg "barang dicari". */
export async function recordUnmetRequest(member, { nama, est_price = null }) {
  const toko_id = await getTokoId();
  const row = { id: uuid7(), toko_id, nama, product_id: null, status: 'baru', merged_into: null, est_price };
  await db.master_unmet_requests.put(row);
  // Baris request BARU tak dikirim lewat queueMaster: cabang master sync_push hanya UPDATE baris
  // yg sudah ada. Server membuatnya dari `request` yg dibawa event (migrasi 0043).
  const ev = { id: uuid7(), request_id: row.id, qty: 1, customer_id: null, customer_name: null,
    photo_key: null, member_id: member?.id ?? null, occurred_at: new Date().toISOString() };
  await db.unmet_request_events.put(ev);
  await enqueueOutbox({ kind: 'event', entity: 'unmet_request_events', data: { ...ev, request: { nama, est_price } } });
  return row;
}

/** FR-PRD-07 AC1: barcode toko EAN-13 untuk barang tanpa barcode (BR-PRD-02). shortcut: acak (bukan urutan server), bentrok ditolak server unik(toko,barcode) -> Perlu perhatian. */
export async function addStoreBarcode(member, productId, prefix = '2001') {
  if (!hasPerm(member, 'manage_products')) throw new Error('PERMISSION_REQUIRED: tidak berizin kelola produk');
  const units = await listProductUnits(productId);
  const unit = units.find((u) => u.is_default) ?? units[0];
  if (!unit) throw new Error('VALIDATION_FAILED: produk belum punya satuan');
  const barcode = newStoreBarcode(prefix, new Set((await db.master_product_barcodes.toArray()).map((b) => b.barcode)));
  const row = { id: uuid7(), barcode, toko_id: await getTokoId(), unit_id: unit.id, product_id: productId, is_store_generated: true };
  await db.master_product_barcodes.put(row);
  const { product_id: _skip, ...synced } = row;
  await queueMaster('product_barcodes', synced, member?.id);
  return barcode;
}
