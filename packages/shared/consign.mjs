// MS-7.1 (BR-TTP-03): pratinjau setoran titipan dihitung lokal dari baseline server + sisa yang dihitung kasir.
/** rows: [{product_id,nama,consign_price,start_qty,received,sold_recorded}]; remaining: {product_id: sisa}. */
export function settlementPreview(rows, remaining) {
  const lines = rows.filter((r) => remaining[r.product_id] !== undefined && remaining[r.product_id] !== '').map((r) => {
    const sisa = Number(remaining[r.product_id]);
    const terjual = r.start_qty + r.received - sisa;
    return { product_id: r.product_id, nama: r.nama, masuk: r.start_qty + r.received, sisa, terjual, tercatat: r.sold_recorded, selisih: terjual - r.sold_recorded, jumlah: terjual * (r.consign_price ?? 0), valid: sisa >= 0 && terjual >= 0 };
  });
  return { lines, total: lines.reduce((a, l) => a + l.jumlah, 0), selisih: lines.reduce((a, l) => a + l.selisih, 0), valid: lines.every((l) => l.valid) };
}

/** MS-7.3 (BR-PPB-05/06): pengaruh ke laci; pendapatan = biaya admin (pendapatan lain, bukan omzet). */
export function cashServiceEffect(type, principal, adminFee) {
  return { laci: type === 'transfer_tunai' ? principal + adminFee : -(principal - adminFee), pendapatan: adminFee };
}
