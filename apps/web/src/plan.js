// MS-10.1 (FR-ADM-02): status paket toko di perangkat. Server yang menentukan terkunci (BR-TOK-05);
// tenggang & sisa hari dihitung lokal dari masa aktif tersimpan agar pita juga tampil saat offline.
import { useState, useEffect } from 'preact/hooks';
import { supabase } from './supabase.js';
import { LATIHAN, getMeta, setMeta } from './db.js';
import { planStatus } from '../../../packages/shared/plan.mjs';

const EVT = 'kuasir-paket';
let lastFetch = 0;
const announce = () => window.dispatchEvent(new Event(EVT));

/** Ambil paket terbaru dari server: tiap 5 menit, atau tiap siklus sinkron selama terkunci (AC5: aktif lagi paling lambat sinkron berikutnya). */
export async function refreshPaket(force = false) {
  if (LATIHAN || !navigator.onLine) return;
  const cur = await getMeta('paket', null);
  if (!force && cur?.status !== 'terkunci' && Date.now() - lastFetch < 300000) return;
  lastFetch = Date.now();
  const { data, error } = await Promise.resolve(supabase.rpc('settings_get'));
  if (error || !data?.paket) return;
  await setMeta('paket', { ...data.paket, nama: data.toko_nama });
  announce();
}

/** sync_push menjawab TOKO_LOCKED. */
export async function markLocked() {
  await setMeta('paket', { ...((await getMeta('paket', null)) ?? {}), status: 'terkunci' });
  announce();
}

/** {locked, daysLeft, expiredOffline, nama} untuk UI; null di mode latihan / belum ada data paket. */
export function usePaket() {
  const [p, setP] = useState(null); const [, tick] = useState(0);
  useEffect(() => {
    if (LATIHAN) return;
    const load = () => getMeta('paket', null).then(setP);
    load(); window.addEventListener(EVT, load);
    const t = setInterval(() => tick((n) => n + 1), 60000);
    return () => { window.removeEventListener(EVT, load); clearInterval(t); };
  }, []);
  if (!p) return null;
  const local = planStatus(p);
  return { locked: p.status === 'terkunci', daysLeft: local.status === 'tenggang' ? local.daysLeft : null, expiredOffline: local.status === 'terkunci' && p.status !== 'terkunci', nama: p.nama };
}
