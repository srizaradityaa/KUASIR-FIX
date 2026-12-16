// MS-6.7 (FR-STK-04 AC2, BR-STK-04): opname bergilir dipilih lokal.
const RANK = { tinggi: 3, sedang: 2, rendah: 1 };

/**
 * Pilih n barang. Satu putaran: barang yang belum dihitung sejak `cycleStart` dulu (jadi tak ada yang berulang sebelum
 * semua tercakup); di dalamnya yang bertanda mencurigakan lebih dulu, lalu yang paling lama tak dihitung, lalu nama.
 * Bila semua sudah dihitung, putaran baru dimulai (`cycleStart` dikembalikan = sekarang).
 */
export function pickRolling(products, lastCounted, n, cycleStart, now = Date.now()) {
  const live = products.filter((p) => !p.archived_at && p.kind === 'stok');
  const t = (p) => (lastCounted[p.id] ? new Date(lastCounted[p.id]).getTime() : 0);
  let cycle = cycleStart ?? 0;
  let pool = live.filter((p) => t(p) < cycle || t(p) === 0);
  if (pool.length === 0) { cycle = now; pool = live; }
  pool.sort((a, b) => (RANK[b.suspicion_level] ?? 0) - (RANK[a.suspicion_level] ?? 0) || t(a) - t(b) || a.nama.localeCompare(b.nama));
  return { picks: pool.slice(0, n), cycleStart: cycle };
}
