// Login foto + PIN, ganti orang, kunci 5x-salah (MS-1.3 / FR-LOG-02, FR-LOG-03).
// Verifikasi PIN selalu LOKAL (offline) terhadap pin_hash/pin_salt yang disinkronkan dari
// server -- batas kepercayaan device (KP-06/KP-15, Tech_stack §3.5): server tidak
// memverifikasi keaslian member_id, hanya izinnya.
import { db, getMeta, setMeta } from './db.js';
import { verifyPinLocal } from '../../../packages/shared/pin.mjs';
import { supabase } from './supabase.js';

const LOCK_AFTER_FAILS = 5;
const LOCK_MS = 5 * 60 * 1000;
export const IDLE_LOGOUT_MS = 10 * 60 * 1000; // FR-LOG-03 AC2, dapat diatur/dimatikan

export async function listMembers() {
  return (await db.members.toArray()).filter((m) => m.active !== false);
}

function lockKey(memberId) {
  return `pin_lock:${memberId}`;
}

/** null bila tidak terkunci, atau {remainingMs} bila terkunci. */
export async function getLockStatus(memberId) {
  const lock = await getMeta(lockKey(memberId));
  if (!lock || !lock.lockedUntil) return null;
  const remaining = lock.lockedUntil - Date.now();
  if (remaining <= 0) return null;
  return { remainingMs: remaining };
}

async function recordFail(memberId) {
  const lock = (await getMeta(lockKey(memberId))) || { fails: 0, lockedUntil: null };
  lock.fails = (lock.fails || 0) + 1;
  if (lock.fails >= LOCK_AFTER_FAILS) {
    lock.lockedUntil = Date.now() + LOCK_MS;
    lock.fails = 0;
  }
  await setMeta(lockKey(memberId), lock);
  return lock;
}

async function clearFails(memberId) {
  await setMeta(lockKey(memberId), { fails: 0, lockedUntil: null });
}

/** FR-LOG-02 AC1/AC2/AC4: PIN diperiksa lokal, offline, dengan kunci 5 menit setelah 5 kali salah. */
export async function attemptLogin(memberId, pin) {
  const locked = await getLockStatus(memberId);
  if (locked) return { ok: false, reason: 'LOCKED', remainingMs: locked.remainingMs };

  const member = await db.members.get(memberId);
  if (!member) return { ok: false, reason: 'NOT_FOUND' };

  const ok = await verifyPinLocal(pin, member.pin_hash, member.pin_salt);
  if (!ok) {
    const lock = await recordFail(memberId);
    if (lock.lockedUntil) return { ok: false, reason: 'LOCKED', remainingMs: LOCK_MS };
    return { ok: false, reason: 'WRONG_PIN', failsLeft: LOCK_AFTER_FAILS - lock.fails };
  }
  await clearFails(memberId);
  await setMeta('active_member_id', memberId);
  await setMeta('session_started_at', new Date().toISOString());
  await setMeta('last_activity_at', new Date().toISOString());
  // MS-1.3 syarat lulus: device_members terisi saat anggota pertama masuk. Offline-tolerant:
  // gagal diam-diam (coba lagi login berikutnya) -- verifikasi PIN di atas sudah lokal/sah.
  Promise.resolve(supabase.rpc('member_touch_login', { p_member_id: memberId })).catch(() => {}); // builder supabase-js hanya punya then(), tak ada .catch
  return { ok: true, member };
}

// FR-LOG-03 AC3 (perangkat terikat laci pribadi hanya bisa dipakai jualan oleh pemilik laci itu)
// BELUM diterapkan di sini: perlu konsep laci/sesi (MS-4.1) yang belum dibangun. Anggota lain
// tetap bisa login untuk persetujuan PIN (FR-USR-02), tapi gerbang "hanya boleh jualan" akan
// ditambahkan saat layar kasir+laci ada.

export async function getActiveMember() {
  const id = await getMeta('active_member_id');
  if (!id) return null;
  return (await db.members.get(id)) ?? null;
}

/** FR-LOG-03 AC1: "Ganti orang" -- kembali ke layar foto tanpa menutup sesi laci. */
export async function gantiOrang() {
  await setMeta('active_member_id', null);
}

export async function touchActivity() {
  await setMeta('last_activity_at', new Date().toISOString());
}

/** FR-LOG-03 AC2: auto-keluar ke layar foto setelah idleMs tanpa sentuhan (0/null = dimatikan). */
export async function checkIdleTimeout(idleMs = IDLE_LOGOUT_MS) {
  if (!idleMs) return false;
  const last = await getMeta('last_activity_at');
  if (!last) return false;
  if (Date.now() - new Date(last).getTime() > idleMs) {
    await gantiOrang();
    return true;
  }
  return false;
}
