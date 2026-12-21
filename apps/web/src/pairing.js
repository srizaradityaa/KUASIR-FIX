// MS-1.2 (sisi klien): perangkat bergabung dgn kode/QR, menunggu persetujuan pemilik,
// lalu sign-in sbg akun PERANGKAT (role=device, KP-06). supabase-js menyimpan sesi ini
// sendiri (persistSession:true) -- itulah status "sudah dipasangkan" perangkat ini.
import { supabase } from './supabase.js';
import { SUPABASE_URL } from './config.js';

/** Kirim kode/QR undangan -> {request_id, poll_token} (FR-LOG-01 AC2). */
// `join` = kode 6 digit (string) atau {token} dari tautan /gabung/<token>.
export async function requestJoin(join, deviceName) {
  const id = typeof join === 'string' ? { code: join } : join;
  const res = await fetch(`${SUPABASE_URL}/functions/v1/device-invite-request`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...id, device_name: deviceName, platform: navigator.userAgent }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body?.error?.message ?? `HTTP ${res.status}`);
  return body; // {request_id, poll_token}
}

/** Tanya status sekali; 'pending'|'approved'|'rejected'|'claimed'. Panggil berulang (3 detik). */
export async function pollJoin(requestId, pollToken) {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/device-invite-poll`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ request_id: requestId, poll_token: pollToken }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body?.error?.message ?? `HTTP ${res.status}`);
  return body; // {status, login?, password?}
}

/** Setelah 'approved': sign-in sbg akun perangkat dgn kredensial sekali-pakai. */
export async function finishPairing(login, password) {
  const { error } = await supabase.auth.signInWithPassword({ email: login, password });
  if (error) throw error;
}

/** Perangkat ini sudah dipasangkan (punya sesi perangkat tersimpan)? */
export async function isPaired() {
  const { data } = await supabase.auth.getSession();
  return !!data?.session;
}

/** BR-LOG-10: pulihkan ke perangkat baru -- pemilik login password lalu daftarkan sendiri. */
export async function recoverAsOwner(email, password, deviceName) {
  const { error: loginErr } = await supabase.auth.signInWithPassword({ email, password });
  if (loginErr) throw loginErr;
  const { data, error } = await supabase.functions.invoke('device-register-owner', { body: { device_name: deviceName } });
  if (error) throw error;
  await supabase.auth.signOut();
  await finishPairing(data.login, data.password);
}
