// Tumpukan navigasi tersinkron dengan history API: tiap layar/sub-layar yang dibuka = 1 entri riwayat.
// Tombol Kembali browser/HP (popstate) menutup HANYA lapisan teratas; tombol "← Kembali" di UI
// menutup lapisan lewat state lalu entri riwayatnya dibuang. Di beranda (tumpukan kosong) popstate
// tidak melakukan apa pun, jadi Back keluar dari app secara normal.
import { useEffect, useRef } from 'preact/hooks';
import { createNav } from '../../../packages/shared/nav.mjs';

let nav;
const get = () => (nav ??= createNav(window.history, (fn) => window.addEventListener('popstate', fn)));

/** Daftarkan layar/sub-layar: `open` true -> dorong entri riwayat; Back browser memanggil `close`. */
export function useBackLayer(open, close, name) {
  const ref = useRef(close); ref.current = close;
  useEffect(() => (open ? get().open(() => ref.current(), name) : undefined), [open]);
}

// Sisa URL hash lama (#/pelanggan) dibuang; path sungguhan ditangani layar masing-masing (routes.mjs).
if (typeof window !== 'undefined' && window.location.hash.startsWith('#/')) window.history.replaceState(null, '', window.location.pathname);
