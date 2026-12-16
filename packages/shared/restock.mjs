// MS-6.5 (FR-KLK-01, BR-STK-07): daftar kulakan dihitung lokal dari stok dan batas minimum.
/** Saran jumlah dalam satuan beli: (target - stok) dibulatkan ke atas ke satuan beli. target bawaan = 2 x minimum. */
export function suggestQty({ stock, min, target, factor }) {
  const tgt = target > 0 ? target : min * 2;
  const need = tgt - stock;
  return need > 0 ? Math.ceil(need / Math.max(factor, 1)) : 0;
}

/** Barang stok <= minimum (minimum > 0), tanpa yang diarsipkan; hasil: [{product, qty, unit, factor}] */
export function buildRestock(products, unitOf) {
  return products
    .filter((p) => !p.archived_at && p.kind === 'stok' && (p.min_stock ?? 0) > 0 && (p.stock_qty ?? 0) <= p.min_stock)
    .map((p) => {
      const unit = unitOf(p);
      return unit ? { product: p, unit, qty: suggestQty({ stock: p.stock_qty ?? 0, min: p.min_stock, target: p.target_stock, factor: unit.factor }) } : null;
    })
    .filter((r) => r && r.qty > 0);
}

/** Cadangan "Excel": CSV (dibuka Excel) per baris barang. */
export const restockCsv = (rows) => ['Supplier,Barang,Jumlah,Satuan', ...rows.map((r) => [r.supplier, r.product, r.qty, r.unit].map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))].join('\n');
