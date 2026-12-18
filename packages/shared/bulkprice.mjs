// MS-9.2/9.3 (FR-PRD-05/06, BR-HRG-07..10). Murni.
export const MODES = { naik_rp: 'Naik Rp', turun_rp: 'Turun Rp', naik_pct: 'Naik %', turun_pct: 'Turun %', tetapkan: 'Tetapkan harga' };
const up = (n, step) => (step > 0 ? Math.ceil(n / step) * step : Math.round(n)); // dibulatkan ke atas ke kelipatan

/** AC1/AC2: 3.500 naik 7% bulat 100 -> 3.800. Tak pernah negatif. */
export function newPrice(old, mode, value, rounding = 0) {
  const v = Number(value) || 0;
  const raw = { naik_rp: old + v, turun_rp: old - v, naik_pct: old * (1 + v / 100), turun_pct: old * (1 - v / 100), tetapkan: v }[mode] ?? old;
  return Math.max(0, up(Math.round(raw * 1e6) / 1e6, rounding)); // buang noise float (mis. 3745.0000000001) sebelum ceil
}

/** items: [{kind,id,unit_id,product_id,nama,unit_nama,old,cost}] -> tambah new, below_cost (AC3), changed. */
export const planBulk = (items, { mode, value, rounding }) => items.map((i) => {
  const n = newPrice(i.old, mode, value, rounding);
  return { ...i, new: n, changed: n !== i.old, below_cost: i.cost != null && n < i.cost };
});

/** AC4: batal hanya dalam 24 jam; item yg harganya sudah berubah lagi (!= new) dilewati. current: {id -> harga sekarang}. */
export function undoPlan(batch, current, now = Date.now()) {
  if (batch.undone_at) return { error: 'Sudah dibatalkan' };
  if (now - new Date(batch.created_at).getTime() > 24 * 3600 * 1000) return { error: 'Lewat 24 jam' };
  const revert = [], skipped = [];
  for (const i of batch.items) (current[i.id] === i.new ? revert : skipped).push(i);
  return { revert, skipped };
}

/** BR-HRG-10: harga = modal / (1 - margin), dibulatkan ke atas. Rp2.000, 15%, 100 -> Rp2.400. */
export const suggestPrice = (cost, marginBp, rounding = 0) => (cost > 0 && marginBp > 0 && marginBp < 10000 ? up(cost / (1 - marginBp / 10000) - 1e-9, rounding) : null);
