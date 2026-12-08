// MS-2.3 (FR-PRD-04, BR-HRG-01..06): resolusi harga jual. Fungsi murni, tanpa akses DB,
// supaya bisa dipakai sama di klien (kasir) dan diuji tanpa Dexie/browser.

/** Tingkat (price_tiers) dgn min_qty terbesar yg <= qty, utk satu price_list. null bila tak ada yg cocok. */
function bestTier(tiers, priceListId, qty) {
  const candidates = tiers.filter((t) => t.price_list_id === priceListId && t.min_qty <= qty);
  if (candidates.length === 0) return null;
  return candidates.reduce((best, t) => (t.min_qty > best.min_qty ? t : best));
}

/**
 * BR-HRG-06 urutan harga: (1) harga khusus pelanggan bila ada; (2) harga terendah di antara
 * promo aktif, daftar harga tipe pelanggan (dgn tingkatnya), dan harga eceran/Umum (dgn tingkatnya).
 *
 * @param qty bilangan satuan unit yg dibeli (dipakai cari tingkat grosir)
 * @param tiers semua price_tiers milik unit ini: [{id, price_list_id, min_qty, price}]
 * @param defaultPriceListId id price_list is_default (Umum)
 * @param customerPriceListId price_list pelanggan (null = pakai default/Umum saja)
 * @param customerSpecialPrice harga khusus pelanggan utk unit ini (null bila tak ada), BR-HRG-04
 * @param activePromoPrice harga promo yg sedang berjalan utk unit ini (null bila tak ada/tak aktif
 *   -- caller yg menyaring starts_at<=now<=ends_at, supaya fungsi ini tetap murni thd waktu)
 * @returns {price, source} source: 'Khusus' | 'Promo' | 'Eceran' | 'Grosir' | nama price_list pelanggan
 */
export function resolvePrice({ qty, tiers, defaultPriceListId, customerPriceListId = null, customerPriceListName = null, customerSpecialPrice = null, activePromoPrice = null }) {
  if (customerSpecialPrice != null) return { price: customerSpecialPrice, source: 'Khusus' };

  const candidates = [];
  if (activePromoPrice != null) candidates.push({ price: activePromoPrice, source: 'Promo' });

  const defaultTier = bestTier(tiers, defaultPriceListId, qty);
  if (defaultTier) candidates.push({ price: defaultTier.price, source: defaultTier.min_qty <= 1 ? 'Eceran' : 'Grosir' });

  if (customerPriceListId && customerPriceListId !== defaultPriceListId) {
    const custTier = bestTier(tiers, customerPriceListId, qty);
    if (custTier) candidates.push({ price: custTier.price, source: customerPriceListName ?? 'Langganan' });
  }

  if (candidates.length === 0) return { price: null, source: null };
  return candidates.reduce((min, c) => (c.price < min.price ? c : min));
}

/** Promo aktif pada `now` (ms epoch) di antara daftar promo_prices milik satu unit. null bila tak ada. */
export function activePromoFor(promos, now) {
  const active = promos.filter((p) => new Date(p.starts_at).getTime() <= now && now <= new Date(p.ends_at).getTime());
  if (active.length === 0) return null;
  // Promo termurah bila lebih dari satu tumpang tindih (jarang, tapi tak boleh ambigu).
  return active.reduce((min, p) => (p.price < min.price ? p : min));
}
