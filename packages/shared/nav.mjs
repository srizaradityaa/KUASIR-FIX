// Inti tumpukan navigasi (tanpa dependensi, agar bisa diuji di CI tanpa npm install).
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

