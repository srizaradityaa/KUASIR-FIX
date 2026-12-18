// MS-4.4: Web Push. Server (RPC push_subscribe, function notify-dispatch) yg kirim; klien cuma
// daftar langganan dan memicu dispatch. Teks push generik, detail lewat notification_list + PIN.
import { supabase } from './supabase.js';

const b64ToBytes = (s) => {
  const p = '='.repeat((4 - (s.length % 4)) % 4);
  const raw = atob((s + p).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

/** Minta izin + daftarkan langganan anggota ini. Lempar Error berpesan bila ditolak/gagal. */
export async function subscribePush(memberId) {
  if (!pushSupported()) throw new Error('Perangkat ini belum mendukung notifikasi.');
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('Izin notifikasi ditolak.');
  const { data, error } = await supabase.functions.invoke('notify-dispatch', { body: { action: 'vapid' } });
  if (error || !data?.public_key) throw new Error('Gagal mengambil kunci notifikasi (perlu online).');
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription())
    || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(data.public_key) });
  const { error: e2 } = await supabase.rpc('push_subscribe', { p_member_id: memberId, p_subscription: sub.toJSON() });
  if (e2) throw new Error(e2.message);
}

/** Fire-and-forget setelah push sinkron: server kirim notifikasi yg belum terkirim. */
export function kickDispatch() {
  supabase.functions.invoke('notify-dispatch', { body: {} }).catch(() => {});
}

export async function listNotifications(memberId, pin) {
  const { data, error } = await supabase.rpc('notification_list', { actor_member_id: memberId, pin });
  if (error) throw new Error(error.message);
  return data;
}

let lastScan = 0;
/** MS-8.6: pemindai harian (stok, jatuh tempo, ringkasan) di server; tanpa pg_cron dipicu klien <=15 menit sekali. */
export function kickScan() {
  if (!navigator.onLine || Date.now() - lastScan < 15 * 60 * 1000) return;
  lastScan = Date.now();
  Promise.resolve(supabase.rpc('notify_scan_device')).then(({ error }) => { if (!error) kickDispatch(); });
}

export async function notifPrefs(memberId, set = null) {
  const { data, error } = await supabase.rpc('notif_prefs', { p_member: memberId, p_set: set });
  if (error) throw new Error(error.message);
  return data;
}
