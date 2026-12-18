// MS-8.3 (FR-TGT-01, BR-TGT-01..05). Murni; angka realisasi datang dari server (`target_progress`).
const inSeason = (t, d) => t.season_from && t.season_to && d >= t.season_from && d <= t.season_to;
const weekend = (d) => { const w = new Date(d + 'T12:00:00').getDay(); return w === 0 || w === 6; };

/** BR-TGT-03: musim ramai > akhir pekan (hanya harian) > biasa. Target nonaktif dilewati (dimatikan, BR-TGT-01). */
export function pickTarget(targets, metric, period, date) {
  const c = targets.filter((t) => t.active && t.metric === metric && t.period === period);
  return c.find((t) => t.day_type === 'musim' && inSeason(t, date)) ?? (period === 'hari' && weekend(date) ? c.find((t) => t.day_type === 'akhir_pekan') : null) ?? c.find((t) => t.day_type === 'biasa') ?? null;
}

/** BR-TGT-04: persen dibulatkan ke bawah; warna selalu disertai teks. */
export function progress(actual, target) {
  const pct = Math.floor((actual * 100) / target);
  if (pct >= 100) return { pct, warna: 'hijau', teks: `Tercapai ${pct}%` };
  if (pct >= 70) return { pct, warna: 'kuning', teks: `${pct}% — sedikit lagi` };
  return { pct, warna: 'merah', teks: `${pct}%` };
}

/** BR-TGT-05: bahasa penyemangat, tidak menekan. */
export function endOfDay(actual, target, fmt = (n) => `Rp${n.toLocaleString('id-ID')}`) {
  return actual >= target ? `Target hari ini tercapai, lebih ${fmt(actual - target)}. Kerja bagus!` : `Kurang ${fmt(target - actual)} dari target. Besok kita kejar lagi.`;
}
