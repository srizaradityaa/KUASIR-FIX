// MS-5.9 (FR-STR-02, BR-STR-03..05): isi struk sbg teks lebar tetap (58mm=32 kolom, 80mm=48), + byte ESC/POS.
const idr = (n) => Number(n).toLocaleString('id-ID');
const clip = (s, w) => (s.length > w ? s.slice(0, w) : s);
const lr = (l, r, w) => { const gap = w - l.length - r.length; return gap >= 1 ? l + ' '.repeat(gap) + r : `${clip(l, Math.max(1, w - r.length - 1))} ${r}`; };
const center = (s, w) => ' '.repeat(Math.max(0, Math.floor((w - s.length) / 2))) + clip(s, w);
const METHOD = { tunai: 'Tunai', qris: 'QRIS', transfer: 'Transfer', kasbon: 'Kasbon', saldo: 'Saldo', dp: 'DP' };
const ADJ = { pembulatan_kembalian: 'Pembulatan', potongan_kecil: 'Potongan kecil', ke_saldo: 'Ke saldo' };

/** tpl: {toko, alamat, penutup, tampil_kasir, tampil_pelanggan}. sale: baris sale lokal; items/payments/adjustments: baris anak. */
export function receiptLines({ tpl = {}, sale, items, payments = [], adjustments = [], kasir = '', pelanggan = '', saldo = null, width = 32 }) {
  const w = width, sep = '-'.repeat(w), L = [];
  L.push(center(tpl.toko || 'Toko', w)); if (tpl.alamat) L.push(center(tpl.alamat, w));
  L.push(sep, lr(sale.receipt_no ?? '', new Date(sale.occurred_at).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' }), w));
  if (tpl.tampil_kasir !== false && kasir) L.push(`Kasir: ${kasir}`);
  if (tpl.tampil_pelanggan !== false && pelanggan) L.push(`Pelanggan: ${pelanggan}`);
  L.push(sep);
  for (const it of items) {
    L.push(clip(it.free_name ?? it.nama ?? '?', w));
    L.push(lr(`  ${it.qty} x ${idr(it.unit_price)}`, idr(it.line_total), w));
    if (it.discount) L.push(lr('  Diskon', `-${idr(it.discount)}`, w));
  }
  L.push(sep);
  if (sale.discount_total) L.push(lr('Diskon total', `-${idr(sale.discount_total)}`, w));
  for (const a of adjustments) L.push(lr(ADJ[a.type] ?? a.type, `${a.type === 'potongan_kecil' ? '-' : ''}${idr(a.amount)}`, w));
  if (sale.tax_amount) L.push(lr('Pajak (sudah termasuk)', idr(sale.tax_amount), w)); // BR-TOK-08: informasi saja
  L.push(lr('TOTAL', idr(sale.total), w));
  for (const p of payments) L.push(lr(METHOD[p.method] ?? p.method, idr(p.amount), w));
  if (sale.cash_received) L.push(lr('Uang diterima', idr(sale.cash_received), w));
  if (sale.change_given) L.push(lr('Kembalian', idr(sale.change_given), w));
  if (saldo) { if (saldo.kasbon) L.push(lr('Sisa kasbon', idr(saldo.kasbon), w)); if (saldo.saldo) L.push(lr('Saldo', idr(saldo.saldo), w)); }
  L.push(sep, center(tpl.penutup || 'Terima kasih', w));
  return L;
}

const ascii = (s) => s.replace(/[^\x20-\x7e]/g, '?');
/** ESC @ init, teks per baris, feed 3 baris, potong parsial (GS V 1). */
export function escpos(lines) {
  const enc = new TextEncoder();
  const parts = [Uint8Array.of(0x1b, 0x40), ...lines.map((l) => enc.encode(ascii(l) + '\n')), Uint8Array.of(0x0a, 0x0a, 0x0a, 0x1d, 0x56, 0x01)];
  const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0));
  let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}
