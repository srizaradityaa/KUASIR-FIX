// MS-9.4 (FR-PRD-07, BR-PRD-02, BR-LBL-01): barcode toko EAN-13 + isi label rak. Murni.
export const ean13Check = (d12) => (10 - ([...d12].reduce((s, c, i) => s + Number(c) * (i % 2 ? 3 : 1), 0) % 10)) % 10;
export const isEan13 = (s) => /^\d{13}$/.test(s) && Number(s[12]) === ean13Check(s.slice(0, 12));

/** prefix internal toko (bawaan '2001') + angka acak sampai 12 digit + digit cek. existing: Set barcode terpakai. */
export function newStoreBarcode(prefix = '2001', existing = new Set(), rnd = Math.random) {
  for (let t = 0; t < 50; t++) {
    let d = prefix; while (d.length < 12) d += Math.floor(rnd() * 10);
    d = d.slice(0, 12) + ean13Check(d.slice(0, 12));
    if (!existing.has(d)) return d;
  }
  throw new Error('Gagal membuat barcode unik');
}

const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const G = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'];
const R = ['1110010', '1100110', '1101100', '1000010', '1011100', '1001110', '1010000', '1000100', '1001000', '1110100'];
const PAR = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
/** 95 modul (1 = batang hitam) utk digambar sbg SVG. */
export function ean13Modules(code) {
  if (!isEan13(code)) throw new Error('Barcode bukan EAN-13 yang sah');
  const p = PAR[code[0]];
  let m = '101';
  for (let i = 0; i < 6; i++) m += (p[i] === 'L' ? L : G)[code[i + 1]];
  m += '01010';
  for (let i = 7; i < 13; i++) m += R[code[i]];
  return m + '101';
}

/** Isi label (AC2): nama, harga per satuan, grosir, barcode. units: [{nama, harga, grosir:[{min_qty,price}]}]. */
export const labelData = ({ nama, units, barcode }) => ({
  nama, barcode,
  harga: units.map((u) => `${u.nama}: Rp${u.harga.toLocaleString('id-ID')}`),
  grosir: units.flatMap((u) => (u.grosir ?? []).map((g) => `${u.nama} >=${g.min_qty}: Rp${g.price.toLocaleString('id-ID')}`)),
});
