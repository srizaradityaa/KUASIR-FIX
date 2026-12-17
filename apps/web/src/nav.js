// Tumpukan navigasi tersinkron dengan history API: tiap layar/sub-layar yang dibuka = 1 entri riwayat.
// Tombol Kembali browser/HP (popstate) menutup HANYA lapisan teratas; tombol "← Kembali" di UI
// menutup lapisan lewat state lalu entri riwayatnya dibuang. Di beranda (tumpukan kosong) popstate
// tidak melakukan apa pun, jadi Back keluar dari app secara normal.
import { useEffect, useRef } from 'preact/hooks';

export function createNav(hist, listen, defer = queueMicrotask) {
  const layers = [];
  let ignore = 0; // popstate buatan kita sendiri (hasil go(-n)) tidak boleh menutup lapisan lain
  let drop = 0, scheduled = false;
  listen(() => {
    if (ignore > 0) { ignore--; return; }
    layers.pop()?.close();
  });
  return {
    depth: () => layers.length,
    open(close, name = '') {
      const layer = { close, popped: false };
      layers.push(layer);
      hist.pushState({ layer: layers.length }, '', name ? `#/${name}` : undefined); // alamat menunjukkan posisi; muat ulang tetap mulai dari awal (shortcut: URL belum dibuka-ulang jadi layar)
      return () => { // dipanggil saat layar ditutup lewat state (bukan popstate)
        const i = layers.indexOf(layer);
        if (i < 0) return; // sudah ditutup oleh popstate
        layers.splice(i, 1);
        drop++;
        if (!scheduled) {
          scheduled = true;
          // shortcut: satu go(-n) per commit; bila lapisan baru dibuka di commit yang sama (mis. Laci -> Kasir) riwayat tertinggal 1 entri basi, tak berbahaya.
          defer(() => { scheduled = false; if (drop > 0) { ignore++; hist.go(-drop); drop = 0; } });
        }
      };
    },
  };
}

let nav;
const get = () => (nav ??= createNav(window.history, (fn) => window.addEventListener('popstate', fn)));

/** Daftarkan layar/sub-layar: `open` true -> dorong entri riwayat; Back browser memanggil `close`. */
export function useBackLayer(open, close, name) {
  const ref = useRef(close); ref.current = close;
  useEffect(() => (open ? get().open(() => ref.current(), name) : undefined), [open]);
}

// URL basi (#/pelanggan) setelah muat ulang dibersihkan: app selalu mulai dari awal.
if (typeof window !== 'undefined' && window.location.hash.startsWith('#/')) window.history.replaceState(null, '', window.location.pathname);
