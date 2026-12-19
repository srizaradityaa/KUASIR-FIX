// Skema Dexie (IndexedDB) + antrean kirim (outbox) + jam terkoreksi. MS-0.4.
import Dexie from 'dexie';

// MS-9.6 (BR-TUT-02): mode latihan = basis data lokal TERPISAH ('kuasir_latihan'), dipilih saat modul dimuat (ganti mode = muat ulang).
export const LATIHAN = (() => { try { return localStorage.getItem('kuasir_mode') === 'latihan'; } catch { return false; } })();
export const db = new Dexie(LATIHAN ? 'kuasir_latihan' : 'kuasir');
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

db.version(4).stores({
  drawer_sessions: 'id, drawer_id, status', // MS-4.1, Model data §5.2 -- lokal + hasil sync_pull
  pulled: 'key, table', // baris sync_pull utk tabel yg belum punya toko lokal sendiri (jangan hilang saat kursor maju)
});

db.version(5).stores({
  drawer_segments: 'id, session_id', // MS-4.2, Model data §5.3 -- hasil sync_pull
});
db.version(6).stores({
  sales: 'id, toko_id, receipt_no, customer_id', // MS-5.2: riwayat per pelanggan
});

db.version(7).stores({
  media_pending: 'name', // MS-6.1/TS-SYN-11: foto nota diantre offline, diunggah saat online
});

db.version(8).stores({
  master_consignors: 'id, toko_id', // MS-7.1: penitip barang titipan
});

db.version(9).stores({
  price_log: 'id, product_id, unit_id', // MS-9.2/9.3: riwayat harga jual (lokal per perangkat)
  price_batches: 'id', // MS-9.2: batch harga massal (batal 24 jam, lokal)
});

db.version(10).stores({
  master_product_barcodes: 'id, barcode, product_id', // Temuan #51: upsertProduct/label memakai where('product_id') tapi indeks tak ada -> SchemaError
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

/** Temuan #27: prediksi jam server pakai jangkar performance.now() (monoton, tak ikut
 * berubah bila jam sistem diubah pengguna) -- bukan cuma "Date.now()+offset beku",
 * yg gagal deteksi jam berubah selama device offline (offset tak sempat diukur ulang). */
async function predictedServerNowMs() {
  const anchorPerf = await getMeta('clock_anchor_perf_ms');
  const anchorServerMs = await getMeta('clock_anchor_server_ms');
  if (anchorPerf == null || anchorServerMs == null) return Date.now() + (await getMeta('clock_offset_ms', 0));
  return anchorServerMs + (performance.now() - anchorPerf);
}

/** Jam terkoreksi: prediksi waktu server skr, tahan thdp jam sistem device diubah manual. */
export async function correctedNow() {
  return new Date(await predictedServerNowMs());
}

/** Temuan #27: cek apakah jam device "meloncat" (diubah manual) sejak jangkar terakhir --
 * dicek independen tiap mau catat kejadian, bukan dibandingkan 2 nilai offset beku yg sama
 * saat tak ada kontak server di antaranya (bug asal #27: TS-SYN-13 offline->ubah jam->jual->sync). */
export async function detectClockJump() {
  const predictedMs = await predictedServerNowMs();
  const rawNowMs = Date.now();
  return { jumped: Math.abs(rawNowMs - predictedMs) > 300000, correctedAt: new Date(predictedMs), rawNow: new Date(rawNowMs) };
}

/** Panggil saat online: ukur offset dari server_time (dipakai respons sync_push/sync_pull/health_ping). */
export async function recordServerTime(serverTimeIso) {
  const serverMs = new Date(serverTimeIso).getTime();
  const offsetMs = serverMs - Date.now();
  await setMeta('clock_offset_ms', offsetMs);
  await setMeta('clock_anchor_perf_ms', performance.now());
  await setMeta('clock_anchor_server_ms', serverMs);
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
