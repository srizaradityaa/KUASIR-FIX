// Skema Dexie (IndexedDB) + antrean kirim (outbox) + jam terkoreksi. MS-0.4.
import Dexie from 'https://esm.sh/dexie@4.0.8';

export const db = new Dexie('kuasir');
db.version(1).stores({
  meta: 'key', // toko, perangkat, cursor, last_server_contact, clock_offset_ms, urutan struk, restore_epoch
  outbox: '++seq, kind, status', // antrean kirim: belum terkirim
  members: 'id',
  settings: 'key',
  master_categories: 'id, toko_id',
  master_products: 'id, toko_id, kode_singkat',
  master_product_units: 'id, product_id',
  master_price_lists: 'id, toko_id',
  master_price_tiers: 'id, unit_id',
  master_customer_prices: 'id, customer_id',
  master_promo_prices: 'id, unit_id',
  master_product_barcodes: 'id, barcode',
  master_customers: 'id, toko_id',
  master_suppliers: 'id, toko_id',
  master_consignors: 'id, toko_id',
  master_ppob_providers: 'id, toko_id',
  master_expense_categories: 'id, toko_id',
  master_drawers: 'id, toko_id',
});
db.version(2).stores({
  master_unmet_requests: 'id, toko_id', // MS-2.1 / FR-PRD-08 AC2 "barang dicari"
  unmet_request_events: 'id, request_id',
});
db.version(3).stores({
  held_carts: 'id, device_id', // MS-2.4/2.6, Model data §7.5 -- lokal saja, tak disinkron
  sales: 'id, toko_id, receipt_no', // MS-2.6 / FR-KSR-08, Model data §7.1
  sale_items: 'id, sale_id', // §7.2
  sale_payments: 'id, sale_id', // §7.3
});

/** Minta penyimpanan persisten agar data tak dibuang browser saat storage penuh. */
export async function requestPersistentStorage() {
  if (navigator.storage?.persist) {
    try { return await navigator.storage.persist(); } catch { return false; }
  }
  return false;
}

/** Ambil nilai meta (toko_id, device_id, clock_offset_ms, restore_epoch, dst). */
export async function getMeta(key, fallback = null) {
  const row = await db.meta.get(key);
  return row ? row.value : fallback;
}
export async function setMeta(key, value) {
  await db.meta.put({ key, value });
}

/** Jam terkoreksi: waktu lokal + offset yang diukur terhadap server saat online. */
export async function correctedNow() {
  const offsetMs = await getMeta('clock_offset_ms', 0);
  return new Date(Date.now() + offsetMs);
}

/** Panggil saat online: ukur offset dari server_time (dipakai respons sync_push/sync_pull/health_ping). */
export async function recordServerTime(serverTimeIso) {
  const serverMs = new Date(serverTimeIso).getTime();
  const offsetMs = serverMs - Date.now();
  await setMeta('clock_offset_ms', offsetMs);
  await setMeta('last_server_contact', new Date().toISOString());
  return offsetMs;
}

/** Tambah kejadian/master ke antrean kirim (belum terkirim). record = {kind, entity?, data} atau {kind:'master', ...}. */
export async function enqueueOutbox(record) {
  return db.outbox.add({ ...record, status: 'pending', created_at: new Date().toISOString() });
}

/** BR-LOG-06: perangkat dicabut -> hapus semua data lokal (dipanggil saat RPC apa pun
 *  mengembalikan DEVICE_REVOKED, setelah antrean terkirim/dibuang). Memaksa pendaftaran ulang. */
export async function wipeLocalData() {
  await db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((t) => t.clear()));
  });
}
