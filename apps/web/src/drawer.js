// MS-4.1 (FR-LAC-01/02, BR-LAC-03..07, 11): buka sesi laci + saldo perkiraan.
import { db, LATIHAN, enqueueOutbox, getMeta, setMeta, correctedNow } from './db.js';
import { supabase } from './supabase.js';
import { uuid7 } from '../../../packages/shared/uuid7.mjs';
import { sessionCash, sessionTotals, recehEstimate, recapByMember } from '../../../packages/shared/laci.mjs';
import { getTokoId, getDeviceId } from './sales.js';
import { kickSync } from './sync.js';

/** Online: ambil daftar laci + pemegang sesi + HP yg antreannya belum terkirim (RPC drawer_list). */
export async function refreshDrawers() {
  const { data, error } = await supabase.rpc('drawer_list');
  if (error) throw error;
  await db.master_drawers.bulkPut(data.map(({ id, type, member_id, nama, active }) => ({ id, type, member_id, nama, active })));
  try {
    const { data: st } = await supabase.rpc('settings_get');
    if (st) await setMeta('toko_settings', st);
  } catch { /* pakai cache */ }
  await setMeta('drawer_live', Object.fromEntries(data.map((d) => [d.id, { open_device_id: d.open_device_id, open_device_nama: d.open_device_nama, pending_devices: d.pending_devices }])));
  return data;
}

/** BR-LAC-04: laci mengikuti pengaturan anggota (pribadi / bersama terpilih), kasir tak memilih. */
export async function myDrawer(member) {
  const drawers = (await db.master_drawers.toArray()).filter((d) => d.active);
  if (member.drawer_mode === 'pribadi') return drawers.find((d) => d.type === 'pribadi' && d.member_id === member.id) ?? null;
  const shared = drawers.filter((d) => d.type === 'bersama');
  return shared.find((d) => d.id === member.default_drawer_id) ?? shared[0] ?? null;
}

/** Sesi terbuka yg berlaku utk laci: yg sudah dikenal server dulu (BR-LAC-11, server pakai yg diterima pertama). */
export async function openSessionOf(drawerId) {
  const open = (await db.drawer_sessions.where('drawer_id').equals(drawerId).toArray()).filter((s) => s.status === 'open');
  open.sort((a, b) => ((b.server_seq != null) - (a.server_seq != null)) || ((a.server_seq ?? 0) - (b.server_seq ?? 0))
    || String(a.occurred_at).localeCompare(String(b.occurred_at)));
  return open[0] ?? null;
}

/** Keadaan laci utk anggota ini. `busyBy` != null: laci pribadi sedang dipegang HP lain (FR-LAC-01 AC3, BR-LAC-06). */
export async function drawerState(member) {
  if (navigator.onLine) { try { await refreshDrawers(); } catch { /* pakai cache lokal */ } }
  const drawer = await myDrawer(member);
  if (!drawer) return { drawer: null, session: null, busyBy: null };
  const session = await openSessionOf(drawer.id);
  const live = (await getMeta('drawer_live', {}))[drawer.id];
  const me = await getDeviceId();
  const busyBy = drawer.type === 'pribadi' && session && session.opened_device_id && session.opened_device_id !== me
    ? (live?.open_device_nama ?? 'perangkat lain') : null;
  return { drawer, session, busyBy };
}

/** FR-LAC-01 AC2: buka sesi dgn modal awal. Sudah ada sesi terbuka -> bergabung (AC1), tanpa modal.
 * openingDenoms: {pecahan: lembar} bila toko menghitung pecahan (MS-4.3). */
export async function openSession(member, drawer, openingCash, openingDenoms = null) {
  const existing = await openSessionOf(drawer.id);
  if (existing) return existing;
  const cash = Math.round(Number(openingCash));
  if (!Number.isFinite(cash) || cash < 0) throw new Error('VALIDATION_FAILED: modal awal tak valid');
  const row = {
    id: uuid7(), toko_id: await getTokoId(), drawer_id: drawer.id, opened_by: member.id,
    opened_device_id: await getDeviceId(), occurred_at: (await correctedNow()).toISOString(),
    opening_cash: cash, opening_denoms: openingDenoms, merged_into: null, status: 'open',
  };
  await db.drawer_sessions.put(row);
  await enqueueOutbox({ kind: 'event', entity: 'session_open', data: row });
  kickSync();
  return row;
}

/** F-03: uang seharusnya versi server (arus kas lengkap + hitungan serah terima), sama dgn rumus tutup laci. Hanya bila online & antrean kosong; selain itu null (pakai perkiraan lokal). */
async function serverExpected(sessionId) {
  if (LATIHAN || !navigator.onLine || (await db.outbox.count()) > 0) return null;
  try { const { data, error } = await supabase.rpc('session_expected', { p_session: sessionId }); return error || data == null ? null : Number(data); } catch { return null; }
}

/** FR-LAC-02: saldo perkiraan + penanda "menunggu sinkronisasi" (AC2) + tanda "Sesi digabung" utk pemilik (AC4). */
export async function drawerBalance(drawerId) {
  const session = await openSessionOf(drawerId);
  if (!session) return null;
  const [sessions, sales] = [await db.drawer_sessions.toArray(), await db.sales.toArray()];
  const local = sessionCash(session.id, sessions, sales);
  const srv = await serverExpected(session.id);
  const { opening, cash } = local; const expected = srv ?? local.expected; // shortcut: offline/antre = perkiraan lokal (tanpa kas keluar, retur, jasa tunai)
  const live = (await getMeta('drawer_live', {}))[drawerId];
  const waiting = [...(await db.outbox.count() > 0 ? ['HP ini'] : []), ...(live?.pending_devices ?? [])];
  const merged = sessions.filter((s) => s.status === 'merged' && s.merged_into === session.id)
    .map((s) => ({ id: s.id, opening_cash: s.opening_cash, differs: s.opening_cash !== session.opening_cash }));
  const cfg = await getSettings();
  return { session, opening, cash, expected, exact: srv != null, waiting, merged,
    receh: recehEstimate(session, sales, cfg.receh_low_threshold), recap: recapByMember(session.id, sessions, sales) };
}

/** BR-SEL-02/03: hanya pemilik / see_selisih yg boleh melihat uang seharusnya & selisih. */
export const canSeeSelisih = (m) => m.role === 'pemilik' || !!m.permissions?.see_selisih;

/** Bawaan = Model_data §3.3 bila toko_settings belum terunduh. */
export async function getSettings() {
  return { selisih_threshold: 5000, receh_low_threshold: 2000, count_denominations: false, ...((await getMeta('toko_settings')) ?? {}) };
}

/** FR-LAC-03: serah terima. counted=null -> "Lanjut tanpa hitung" (segmen tanpa selisih). */
export async function handover(member, session, { receiverId, counted }) {
  const skipped = counted == null;
  const n = skipped ? null : Math.round(Number(counted));
  if (!receiverId) throw new Error('VALIDATION_FAILED: pilih penerima');
  if (!skipped && (!Number.isFinite(n) || n < 0)) throw new Error('VALIDATION_FAILED: hitungan tak valid');
  const ev = { id: uuid7(), session_id: session.id, handed_by: member.id, received_by: receiverId,
    counted_cash: n, skipped_count: skipped, occurred_at: (await correctedNow()).toISOString() };
  await enqueueOutbox({ kind: 'event', entity: 'segment_handover', data: ev });
  kickSync();
  return ev;
}

/** FR-LAC-04: tutup sesi. Angka final dihitung server; yg dikembalikan = perkiraan lokal utk yg berizin. */
export async function closeSession(member, session, counted, closingDenoms = null) {
  const n = Math.round(Number(counted));
  if (!Number.isFinite(n) || n < 0) throw new Error('VALIDATION_FAILED: hitungan tak valid');
  const [sessions, sales] = [await db.drawer_sessions.toArray(), await db.sales.toArray()];
  // F-03: kosongkan antrean (maks ~4 dtk) lalu minta angka server; gagal/offline -> perkiraan lokal.
  kickSync();
  for (let i = 0; i < 16 && !LATIHAN && navigator.onLine && (await db.outbox.count()) > 0; i++) await new Promise((r) => setTimeout(r, 250));
  const srv = await serverExpected(session.id);
  const expected = srv ?? sessionCash(session.id, sessions, sales).expected;
  const totals = sessionTotals(session.id, sessions, sales);
  const at = (await correctedNow()).toISOString();
  await enqueueOutbox({ kind: 'event', entity: 'session_close',
    data: { id: session.id, closed_by: member.id, counted_cash: n, closing_denoms: closingDenoms, occurred_at: at } });
  await db.drawer_sessions.update(session.id, { status: 'closed', closed_by: member.id, closed_at: at, counted_cash: n });
  kickSync();
  return { expected, exact: srv != null, counted: n, selisih: n - expected, ...totals };
}

/** Laporan sesi (FR-LAC-03 AC3, FR-LAC-04 AC6): segmen (hasil sync) + catatan tertunda (server, perlu online). */
export async function sessionReport(sessionId) {
  const segments = (await db.drawer_segments.where('session_id').equals(sessionId).toArray())
    .sort((a, b) => String(a.started_at).localeCompare(String(b.started_at)));
  let pending = null;
  if (navigator.onLine) {
    try { const { data } = await supabase.rpc('session_pending_notes', { p_session: sessionId }); pending = data; } catch { /* tanpa baris */ }
  }
  return { segments, pending };
}

/** Sesi terakhir (terbuka atau tertutup) laci ini, utk laporan. */
export async function latestSession(drawerId) {
  const all = (await db.drawer_sessions.where('drawer_id').equals(drawerId).toArray()).filter((s) => s.status !== 'merged');
  return all.sort((a, b) => String(b.occurred_at).localeCompare(String(a.occurred_at)))[0] ?? null;
}
