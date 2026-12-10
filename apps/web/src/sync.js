// MS-3.1 (FR-SYN-02): antrean kirim idempoten. Batch<=50, kunci antar tab (Web Locks API,
// TS-SYN-04), percobaan ulang bertahap saat gagal (TS-SYN-01/05), antrean di IndexedDB
// bertahan sendiri walau tab/browser ditutup (Dexie menulis synchronous ke disk per
// enqueueOutbox -- tak ada state tambahan yg perlu disimpan di sini).
import { db, getMeta, recordServerTime } from './db.js';
import { supabase } from './supabase.js';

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
  const results = data.results ?? [];
  // BR-OFF-04/05: dihapus HANYA setelah server menjawab. 'rejected' juga dihapus dari antrean
  // lokal -- server sudah mencatatnya sbg "Perlu perhatian" (sync_rejections, AC4); mengulang
  // kirim id yg sama tak akan mengubah hasil yg sudah ditolak (BR-OFF-14 selesaikan di server).
  const doneSeqs = batch.filter((_, i) => results[i]).map((r) => r.seq);
  if (doneSeqs.length) await db.outbox.bulkDelete(doneSeqs);
  return batch.length === BATCH_SIZE;
}

async function drainNoLock() {
  try {
    let more = true;
    while (more) more = await pushBatch();
    backoffMs = BASE_INTERVAL_MS;
  } catch {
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
  const tick = () => drainWithLock();
  tick();
  window.addEventListener('online', tick);
  const schedule = () => { loopTimer = setTimeout(async () => { await tick(); schedule(); }, backoffMs); };
  schedule();
  return () => { window.removeEventListener('online', tick); clearTimeout(loopTimer); };
}

/** Panggil segera setelah enqueueOutbox (mis. selesai transaksi) agar tak menunggu siklus. */
export function kickSync() {
  drainWithLock();
}
