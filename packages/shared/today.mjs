// MS-8.1 (FR-LAP-01/04, BR-LAP-01): ringkasan "Hari ini". Offline dihitung lokal dari penjualan di perangkat -> selalu "perkiraan".
export const WARN_LABEL = {
  selisih: 'Ada selisih laci hari ini', stok_minus: 'Stok minus', persetujuan_tertunda: 'Persetujuan menunggu',
  utang_jatuh_tempo: 'Utang supplier jatuh tempo', kasbon_terlambat: 'Kasbon terlambat', kedaluwarsa_dekat: 'Barang hampir kedaluwarsa',
  saldo_ppob_rendah: 'Saldo PPOB rendah', rekonsiliasi_qris: 'QRIS belum dicocokkan', perangkat_belum_sinkron: 'Ada perangkat belum sinkron',
  pengambilan_melebihi_laba: 'Pengambilan bulan ini melebihi laba',
};
/** Hari buku lokal (YYYY-MM-DD, zona perangkat). shortcut: zona perangkat dianggap zona toko; upgrade bila toko beda zona. */
export const dayKey = (iso) => { const d = new Date(iso); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };

/** sales = baris penjualan lokal. full=false -> hanya rekap pribadi (BR-LAP-11). */
export function localToday(sales, { memberId, full, day }) {
  const ok = (s) => s.kind !== 'pesanan' && s.status !== 'voided' && dayKey(s.occurred_at) === day;
  const mine = sales.filter((s) => ok(s) && s.member_id === memberId);
  const pribadi = { transaksi: mine.length, penjualan: mine.reduce((a, s) => a + s.total, 0) };
  if (!full) return { date: day, estimate: true, pribadi };
  const all = sales.filter(ok);
  return { date: day, estimate: true, transaksi: all.length, omzet: all.reduce((a, s) => a + s.total, 0), pribadi };
}
