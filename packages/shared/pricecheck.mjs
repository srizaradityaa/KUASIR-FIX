// MS-8.5 (FR-CEK-01, BR-CEK-01..03). Murni: susun info harga satu produk. Tanpa DOM/DB agar diuji di CI.
/** units: satuan produk; tiers: price_tiers; lists: price_lists; customerPrices: harga khusus per unit.
 * canCost=false -> harga beli & margin TIDAK ikut dikembalikan (BR-CEK-03). */
export function buildPriceInfo({ product, units, tiers, lists, customerPrices = [], canCost = false }) {
  const def = lists.find((l) => l.is_default);
  return {
    nama: product.nama, stok: product.stock_qty ?? 0, rak: product.shelf_location ?? null,
    units: units.map((u) => {
      const mine = tiers.filter((t) => t.unit_id === u.id);
      const row = {
        unit_id: u.id, nama: u.nama, harga: u.price ?? 0, is_default: !!u.is_default,
        grosir: mine.filter((t) => t.price_list_id === def?.id && t.min_qty > 1).sort((a, b) => a.min_qty - b.min_qty).map((t) => ({ min_qty: t.min_qty, price: t.price })),
        tipe: mine.filter((t) => def && t.price_list_id !== def.id).map((t) => ({ nama: lists.find((l) => l.id === t.price_list_id)?.nama ?? 'Langganan', min_qty: t.min_qty, price: t.price })),
        khusus: customerPrices.filter((c) => c.unit_id === u.id).length,
      };
      if (canCost && u.cost_price_c100 != null) {
        row.beli = Math.round(u.cost_price_c100 / 100);
        row.margin = row.harga - row.beli;
      }
      return row;
    }),
  };
}
