// MS-8.2 (FR-LAP-03): ekspor laporan. shortcut: "Excel" = CSV UTF-8 (terbuka di Excel/Sheets), "PDF" = cetak-ke-PDF peramban; upgrade bila perlu .xlsx asli.
const cell = (v) => {
  let s = v == null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+([.,]\d+)?$/.test(s)) s = "'" + s; // cegah injeksi rumus
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export const toCsv = (kolom, baris) => '\uFEFF' + [kolom, ...baris].map((r) => r.map(cell).join(',')).join('\r\n');
export const exportName = (judul, dari, sampai) => `${judul.replace(/[^\p{L}\p{N} ._-]/gu, '').trim().replace(/ +/g, '_')}_${dari}_${sampai}`;
export const periodRange = (key, now = new Date()) => {
  const p = (n) => String(n).padStart(2, '0'), f = (d) => `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  const day = (o) => { const d = new Date(now); d.setDate(d.getDate() + o); return d; };
  if (key === 'kemarin') return [f(day(-1)), f(day(-1))];
  if (key === '7hari') return [f(day(-6)), f(day(0))];
  if (key === 'bulan') return [f(new Date(now.getFullYear(), now.getMonth(), 1)), f(day(0))];
  return [f(day(0)), f(day(0))];
};
