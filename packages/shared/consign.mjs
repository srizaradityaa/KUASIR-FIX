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

/** TS-OFF-01 / BR-OFF-01: ringkasan titipan tanpa server. cached = ringkasan server terakhir ({since, items}) atau null;
 * recv = penerimaan titipan yang belum terkirim (qty_base, occurred_at). Terjual tercatat = nilai terbesar antara server & jual lokal sejak setoran terakhir.
 * shortcut: penerimaan dari perangkat lain / yang baru terkirim setelah ringkasan terakhir diambil baru muncul saat online berikutnya. */
export function localOverview({ consignorId, cached, products, sales, saleItems, recv = [] }) {
  const since = cached?.since ? Date.parse(cached.since) : null;
  const after = (t) => since == null || Date.parse(t) > since;
  const valid = new Set(sales.filter((x) => x.status !== 'voided' && x.kind !== 'pesanan' && after(x.occurred_at)).map((x) => x.id));
  const sold = {};
  for (const it of saleItems) if (valid.has(it.sale_id)) sold[it.product_id] = (sold[it.product_id] ?? 0) + it.qty_base;
  return { consignor_id: consignorId, since: cached?.since ?? null, items: products.filter((p) => p.consignor_id === consignorId && p.kind === 'titipan').sort((a, b) => a.nama.localeCompare(b.nama)).map((p) => {
    const b = cached?.items?.find((i) => i.product_id === p.id);
    const r = recv.filter((x) => x.product_id === p.id && after(x.occurred_at)).reduce((a, x) => a + x.qty_base, 0);
    return { product_id: p.id, nama: p.nama, consign_price: p.consign_price, start_qty: b?.start_qty ?? 0, received: (b?.received ?? 0) + r, sold_recorded: Math.max(b?.sold_recorded ?? 0, sold[p.id] ?? 0), stock: p.stock_qty };
  }) };
}
