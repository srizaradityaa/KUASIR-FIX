// MS-4.1 (FR-LAC-01/02, BR-LAC-03..07, 11): buka sesi laci + saldo perkiraan.
import { db, enqueueOutbox, getMeta, setMeta, correctedNow } from './db.js';
import { supabase } from './supabase.js';
import { uuid7 } from '../../../packages/shared/uuid7.mjs';
import { sessionCash } from '../../../packages/shared/laci.mjs';
import { getTokoId, getDeviceId } from './sales.js';
import { kickSync } from './sync.js';

/** Online: ambil daftar laci + pemegang sesi + HP yg antreannya belum terkirim (RPC drawer_list). */
export async function refreshDrawers() {
  const { data, error } = await supabase.rpc('drawer_list');
  if (error) throw error;
  await db.master_drawers.bulkPut(data.map(({ id, type, member_id, nama, active }) => ({ id, type, member_id, nama, active })));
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
 * Pecahan receh (opening_denoms) menyusul di MS-4.3. */
export async function openSession(member, drawer, openingCash) {
  const existing = await openSessionOf(drawer.id);
  if (existing) return existing;
  const cash = Math.round(Number(openingCash));
  if (!Number.isFinite(cash) || cash < 0) throw new Error('VALIDATION_FAILED: modal awal tak valid');
  const row = {
    id: uuid7(), toko_id: await getTokoId(), drawer_id: drawer.id, opened_by: member.id,
    opened_device_id: await getDeviceId(), occurred_at: (await correctedNow()).toISOString(),
    opening_cash: cash, opening_denoms: null, merged_into: null, status: 'open',
  };
  await db.drawer_sessions.put(row);
  await enqueueOutbox({ kind: 'event', entity: 'session_open', data: row });
  kickSync();
  return row;
}

/** FR-LAC-02: saldo perkiraan + penanda "menunggu sinkronisasi" (AC2) + tanda "Sesi digabung" utk pemilik (AC4). */
export async function drawerBalance(drawerId) {
  const session = await openSessionOf(drawerId);
  if (!session) return null;
  const [sessions, sales] = [await db.drawer_sessions.toArray(), await db.sales.toArray()];
  const { opening, cash, expected } = sessionCash(session.id, sessions, sales);
  const live = (await getMeta('drawer_live', {}))[drawerId];
  const waiting = [...(await db.outbox.count() > 0 ? ['HP ini'] : []), ...(live?.pending_devices ?? [])];
  const merged = sessions.filter((s) => s.status === 'merged' && s.merged_into === session.id)
    .map((s) => ({ id: s.id, opening_cash: s.opening_cash, differs: s.opening_cash !== session.opening_cash }));
  return { session, opening, cash, expected, waiting, merged };
}
