// MS-3.1 (FR-SYN-02): antrean kirim idempoten. Batch<=50, kunci antar tab (Web Locks API,
// TS-SYN-04), percobaan ulang bertahap saat gagal (TS-SYN-01/05), antrean di IndexedDB
// bertahan sendiri walau tab/browser ditutup (Dexie menulis synchronous ke disk per
// enqueueOutbox -- tak ada state tambahan yg perlu disimpan di sini).
import { db, LATIHAN, getMeta, setMeta, enqueueOutbox, recordServerTime } from './db.js';
import { supabase } from './supabase.js';
import { syncDeviceSelf } from './sales.js';
import { kickDispatch, kickScan } from './push.js';
import { drainMedia } from './media.js';
import { refreshPaket, markLocked } from './plan.js';
import { masterOps } from '../../../packages/shared/masterpull.mjs';
import { membersDiff } from '../../../packages/shared/memberspull.mjs';

const BATCH_SIZE = 50;
const BASE_INTERVAL_MS = 5000;
const MAX_BACKOFF_MS = 60000;
let backoffMs = BASE_INTERVAL_MS;
let loopTimer = null;

async function deviceId() {
  const { data } = await supabase.auth.getSession();
  return data?.session?.user?.app_metadata?.device_id ?? null;
}

export async function pendingCount() {
  return db.outbox.count();
}

/** FR-SYN-07 AC1 (BR-DAT-04): restore_epoch naik -> kirim ulang kejadian 60 hari terakhir dari
 * penyimpanan lokal (idempoten: server jawab accepted utk yg hilang, duplicate utk yg masih ada).
 * shortcut: baru menyurati ulang entitas 'sale' (satu2nya kejadian yg disimpan lokal sejauh
 * ini, lihat db.js v3) -- entitas lain (cash_entry dkk) ikut skema ini begitu ada tabel lokalnya. */
async function resendAfterRestore() {
  const cutoff = Date.now() - 60 * 24 * 60 * 60 * 1000;
  for (const sale of await db.sales.toArray()) {
    if (new Date(sale.occurred_at ?? sale.created_at ?? 0).getTime() < cutoff) continue;
    const items = await db.sale_items.where('sale_id').equals(sale.id).toArray();
    const payments = await db.sale_payments.where('sale_id').equals(sale.id).toArray();
    await enqueueOutbox({ kind: 'event', entity: 'sale', data: { ...sale, items, payments, adjustments: sale.adjustments ?? [] } });
  }
  await setMeta('restore_warning_at', new Date().toISOString());
}

/** Kirim satu batch (<=50). true bila batch penuh (kemungkinan masih ada sisa). */
async function pushBatch() {
  const devId = await deviceId();
  if (!devId || !navigator.onLine) return false;

  const batch = await db.outbox.orderBy('seq').limit(BATCH_SIZE).toArray();
  if (batch.length === 0) return false;

  const records = batch.map(({ seq, status, created_at, ...rest }) => rest);
  const { data, error } = await supabase.rpc('sync_push', {
    device_id: devId,
    app_version: (await getMeta('app_version')) ?? null,
    pending_outbox: await db.outbox.count(),
    clock_offset_ms: (await getMeta('clock_offset_ms')) ?? 0,
    records,
  });
  if (error) throw error;

  await recordServerTime(data.server_time);
  const seenEpoch = await getMeta('restore_epoch_seen', 0);
  if ((data.restore_epoch ?? 0) > seenEpoch) {
    await setMeta('restore_epoch_seen', data.restore_epoch);
    await resendAfterRestore();
  }
  const results = data.results ?? [];
  // BR-OFF-04/05: dihapus HANYA setelah server menjawab. 'rejected' juga dihapus dari antrean
  // lokal -- server sudah mencatatnya sbg "Perlu perhatian" (sync_rejections, AC4); mengulang
  // kirim id yg sama tak akan mengubah hasil yg sudah ditolak (BR-OFF-14 selesaikan di server).
  const doneSeqs = batch.filter((_, i) => results[i]).map((r) => r.seq);
  if (doneSeqs.length) await db.outbox.bulkDelete(doneSeqs);
  return batch.length === BATCH_SIZE;
}

// Temuan #33: klien dulu tak punya sync_pull sama sekali. Tabel yg sudah punya toko lokal
// ditimpa-gabung per id; sisanya disimpan mentah di `pulled` agar tak hilang saat kursor maju.
// shortcut: master_changes & tabel fakta lain belum diterapkan ke toko master lokal -- milestone pemiliknya.
const PULL_STORES = new Set(['drawer_sessions', 'drawer_segments', 'sales', 'sale_items', 'sale_payments']);

async function pullBatch() {
  if (!(await deviceId()) || !navigator.onLine) return false;
  await syncDeviceSelf().catch(() => {}); // F-01/F-02: kode perangkat + urutan struk dari server
  // Temuan #88: tarikan lama menyaring selisih/expected_cash jadi null untuk pemilik; tarik ulang sekali (put-gabung, aman diulang).
  // shortcut: bendera sekali jalan per perangkat, hapus setelah semua perangkat tertarik ulang.
  if (!(await getMeta('resync_88'))) { await setMeta('pull_cursor', 0); await setMeta('resync_88', 1); }
  const cursor = (await getMeta('pull_cursor')) ?? 0;
  const { data, error } = await supabase.rpc('sync_pull', { cursor, limit: 500 });
  if (error) throw error;
  await recordServerTime(data.server_time);
  await db.transaction('rw', db.drawer_sessions, db.drawer_segments, db.sales, db.sale_items, db.sale_payments, db.pulled, db.meta, async () => {
    for (const [table, rows] of Object.entries(data.changes ?? {})) {
      if (PULL_STORES.has(table)) {
        for (const r of rows) await db[table].put({ ...(await db[table].get(r.id)), ...r });
      } else {
        await db.pulled.bulkPut(rows.map((r) => ({ key: `${table}:${r.id}`, table, row: r })));
      }
    }
    await setMeta('pull_cursor', data.next_cursor);
  });
  return !!data.has_more;
}

// Temuan #65: data master dari server (perangkat lain / instal ulang). Hanya bila antrean kosong agar tak menimpa ubah lokal yg belum terkirim.
export async function pullMasterBatch() {
  if (!(await deviceId()) || !navigator.onLine || (await db.outbox.count())) return false;
  const { data, error } = await supabase.rpc('master_pull', { p_cursor: (await getMeta('master_cursor')) ?? 0, p_limit: 500 });
  if (error) throw error;
  await db.transaction('rw', db.tables, async () => {
    for (const [store, row, delId] of masterOps(data.changes)) { if (row) await db[store].put({ ...(await db[store].get(row.id)), ...row }); else await db[store].delete(delId); }
    await setMeta('master_cursor', data.next_cursor);
  });
  return !!data.has_more;
}

/** Temuan #80: salinan anggota toko (termasuk pin_hash/pin_salt, KP-06) ke Dexie agar layar PIN terisi di perangkat baru. */
export async function pullMembers() {
  if (!(await deviceId()) || !navigator.onLine) return false;
  const { data, error } = await supabase.rpc('members_pull');
  if (error) throw error;
  const { put, del } = membersDiff(await db.members.toCollection().primaryKeys(), data ?? []);
  if (!put.length && !del.length) return false;
  await db.transaction('rw', db.members, async () => {
    for (const m of put) await db.members.put({ ...(await db.members.get(m.id)), ...m });
    if (del.length) await db.members.bulkDelete(del);
  });
  window.dispatchEvent(new Event('kuasir:members'));
  return true;
}

async function pullNoLock() {
  try { await pullMembers(); } catch { /* coba lagi siklus berikut */ }
  try { let more = true; while (more) more = await pullBatch(); } catch { /* coba lagi siklus berikut */ }
  try { let more = true; while (more) more = await pullMasterBatch(); } catch { /* coba lagi siklus berikut */ }
}

async function pullWithLock() {
  if (!('locks' in navigator)) return pullNoLock();
  return navigator.locks.request('kuasir-sync-pull', { ifAvailable: true }, (lock) => lock && pullNoLock());
}

async function drainNoLock() {
  try {
    const had = await db.outbox.count();
    let more = true;
    while (more) more = await pushBatch();
    backoffMs = BASE_INTERVAL_MS;
    await drainMedia();
    if (had) kickDispatch(); // MS-4.4: notifikasi dibuat trigger saat push; kirim sekarang (tak ada scheduler DB)
  } catch (e) {
    if (String(e?.message).includes('TOKO_LOCKED')) markLocked(); // MS-10.1
    backoffMs = Math.min(backoffMs * 2, MAX_BACKOFF_MS);
  }
}

/** TS-SYN-04: dua tab terbuka -> hanya satu proses sinkron berjalan. */
async function drainWithLock() {
  if (!('locks' in navigator)) return drainNoLock();
  return navigator.locks.request('kuasir-sync-push', { ifAvailable: true }, (lock) => lock && drainNoLock());
}

/** Panggil sekali saat app siap: jalan langsung, lalu ulang saat 'online' dan berkala (mundur
 * bertahap sampai 60dtk bila gagal berturut-turut). Kembalikan fungsi utk berhenti (cleanup). */
export function startSyncLoop() {
  if (LATIHAN) return () => {}; // BR-TUT-02
  const tick = async () => { await drainWithLock(); await pullWithLock(); kickScan(); refreshPaket(); };
  tick();
  window.addEventListener('online', tick);
  const schedule = () => { loopTimer = setTimeout(async () => { await tick(); schedule(); }, backoffMs); };
  schedule();
  return () => { window.removeEventListener('online', tick); clearTimeout(loopTimer); };
}

/** Panggil segera setelah enqueueOutbox (mis. selesai transaksi) agar tak menunggu siklus. */
export function kickSync() {
  if (LATIHAN) return;
  drainWithLock();
}
