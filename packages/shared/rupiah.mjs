// Audit F-07: input rupiah dari prompt/kolom teks. Titik = pemisah ribuan (gaya id-ID), koma = desimal; hasil dibulatkan ke rupiah utuh.
// shortcut: "1.5" dibaca 15 (titik selalu ribuan); nominal di bawah Rp100 tak realistis, upgrade bila perlu desimal.
export function parseRp(s) {
  if (s == null) return 0; // batal prompt
  const t = String(s).replace(/rp/gi, '').replace(/\s/g, '').replace(/\./g, '').replace(',', '.');
  if (t === '') return 0;
  const n = Number(t);
  return Number.isFinite(n) ? Math.round(n) : NaN;
}
