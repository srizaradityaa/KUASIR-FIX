// MS-2.5 (FR-KSR-07, BR-SRA-01): angka rupiah -> kalimat bahasa Indonesia, utk suara kasir.
// Fungsi murni (tanpa Web Speech API) supaya bisa diuji tanpa browser.

const ONES = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];

function convert(n) {
  if (n < 12) return ONES[n];
  if (n < 20) return `${convert(n - 10)} belas`;
  if (n < 100) return `${convert(Math.floor(n / 10))} puluh${n % 10 ? ` ${convert(n % 10)}` : ''}`;
  if (n < 200) return `seratus${n % 100 ? ` ${convert(n % 100)}` : ''}`;
  if (n < 1000) return `${convert(Math.floor(n / 100))} ratus${n % 100 ? ` ${convert(n % 100)}` : ''}`;
  if (n < 2000) return `seribu${n % 1000 ? ` ${convert(n % 1000)}` : ''}`;
  if (n < 1000000) return `${convert(Math.floor(n / 1000))} ribu${n % 1000 ? ` ${convert(n % 1000)}` : ''}`;
  if (n < 1000000000) return `${convert(Math.floor(n / 1000000))} juta${n % 1000000 ? ` ${convert(n % 1000000)}` : ''}`;
  if (n < 1000000000000) return `${convert(Math.floor(n / 1000000000))} miliar${n % 1000000000 ? ` ${convert(n % 1000000000)}` : ''}`;
  return `${convert(Math.floor(n / 1000000000000))} triliun${n % 1000000000000 ? ` ${convert(n % 1000000000000)}` : ''}`;
}

/** TS-FTR-10: 0 -> "nol". Bilangan bulat non-negatif saja (rupiah selalu bulat). */
export function terbilang(n) {
  const v = Math.trunc(Math.abs(n));
  if (v === 0) return 'nol';
  return convert(v);
}

/** FR-KSR-07 AC1: BAYAR mengucapkan total. */
export function ucapkanTotal(total) {
  return `Total ${terbilang(total)} rupiah`;
}

/** FR-KSR-07 AC1: SELESAI mengucapkan kembalian, atau "Terima kasih" bila uang pas (kembalian 0). */
export function ucapkanKembalian(kembalian) {
  if (!kembalian || kembalian <= 0) return 'Terima kasih';
  return `Kembalian ${terbilang(kembalian)} rupiah`;
}
