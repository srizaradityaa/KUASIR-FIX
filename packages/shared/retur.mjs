// MS-7.6 (FR-RTR-01, BR-RTR-01/03/04/08): hitung nilai retur & sisa. Server menghitung ulang (apply_sale_return_event).
/** Item yang boleh diretur: bukan barang pengganti receh / deposit wadah (BR-RTR-08). */
export const returnable = (it) => !it.is_receh_swap && !(it.product_id == null && it.refill_mode === 'deposit');
export const remainingQty = (it) => it.qty - (it.returned_qty ?? 0);
/** Nilai = line_total − bagian diskon transaksi, sebanding qty (BR-RTR-04: harga yang dibayar, tidak dihitung ulang). */
export function refundAmount(it, sale, qty) {
  const share = sale.subtotal > 0 ? Math.round(sale.discount_total * it.line_total / sale.subtotal) : 0;
  return Math.round((it.line_total - share) * qty / it.qty);
}
export function overTimeLimit(sale, days, now = Date.now()) {
  return now > new Date(sale.occurred_at).getTime() + days * 864e5;
}
/** sel: {sale_item_id: qty}; melebihi sisa -> galat (BR-RTR-01). */
export function returnTotal(items, sale, sel) {
  let total = 0;
  for (const it of items) {
    const q = sel[it.id] ?? 0;
    if (!q) continue;
    if (!returnable(it) || q < 0 || q > remainingQty(it)) throw new Error('VALIDATION_FAILED: jumlah retur melebihi sisa');
    total += refundAmount(it, sale, q);
  }
  return total;
}
