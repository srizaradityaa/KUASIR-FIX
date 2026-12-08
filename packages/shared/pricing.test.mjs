import test from 'node:test';
import assert from 'node:assert/strict';
import { resolvePrice, activePromoFor } from './pricing.mjs';

const UMUM = 'list-umum';
const RESELLER = 'list-reseller';

test('AC1: Indomie eceran 1-9 Rp3500, 10+ Rp3300 (BR-HRG-02)', () => {
  const tiers = [
    { price_list_id: UMUM, min_qty: 1, price: 3500 },
    { price_list_id: UMUM, min_qty: 10, price: 3300 },
  ];
  assert.deepEqual(resolvePrice({ qty: 1, tiers, defaultPriceListId: UMUM }), { price: 3500, source: 'Eceran' });
  assert.deepEqual(resolvePrice({ qty: 9, tiers, defaultPriceListId: UMUM }), { price: 3500, source: 'Eceran' });
  assert.deepEqual(resolvePrice({ qty: 10, tiers, defaultPriceListId: UMUM }), { price: 3300, source: 'Grosir' });
});

test('AC2: daftar harga Reseller Rp3200, pelanggan tipe Reseller -> Rp3200 (BR-HRG-03)', () => {
  const tiers = [
    { price_list_id: UMUM, min_qty: 1, price: 3500 },
    { price_list_id: RESELLER, min_qty: 1, price: 3200 },
  ];
  const r = resolvePrice({ qty: 1, tiers, defaultPriceListId: UMUM, customerPriceListId: RESELLER, customerPriceListName: 'Reseller' });
  assert.deepEqual(r, { price: 3200, source: 'Reseller' });
});

test('AC3: promo Rp3000 berlaku -> harga Rp3000 utk semua pembeli selama rentang, kembali normal sesudahnya', () => {
  const tiers = [{ price_list_id: UMUM, min_qty: 1, price: 3500 }];
  const promos = [{ price: 3000, starts_at: '2026-12-01T00:00:00Z', ends_at: '2026-12-07T23:59:59Z' }];
  const duringPromo = activePromoFor(promos, new Date('2026-12-03T10:00:00Z').getTime());
  assert.equal(duringPromo.price, 3000);
  assert.deepEqual(resolvePrice({ qty: 1, tiers, defaultPriceListId: UMUM, activePromoPrice: duringPromo.price }), { price: 3000, source: 'Promo' });

  const afterPromo = activePromoFor(promos, new Date('2026-12-08T00:00:01Z').getTime());
  assert.equal(afterPromo, null);
  assert.deepEqual(resolvePrice({ qty: 1, tiers, defaultPriceListId: UMUM, activePromoPrice: afterPromo }), { price: 3500, source: 'Eceran' });
});

test('AC4/TS-HRG-03: harga khusus pelanggan Rp3400 didahulukan walau grosir/promo lebih murah (BR-HRG-06)', () => {
  const tiers = [{ price_list_id: UMUM, min_qty: 10, price: 3300 }];
  const r = resolvePrice({ qty: 10, tiers, defaultPriceListId: UMUM, activePromoPrice: 3000, customerSpecialPrice: 3400 });
  assert.deepEqual(r, { price: 3400, source: 'Khusus' });
});

test('BR-HRG-06: harga terendah dipilih di antara promo, daftar tipe pelanggan, dan eceran', () => {
  const tiers = [
    { price_list_id: UMUM, min_qty: 1, price: 3500 },
    { price_list_id: RESELLER, min_qty: 1, price: 3200 },
  ];
  const r = resolvePrice({ qty: 1, tiers, defaultPriceListId: UMUM, customerPriceListId: RESELLER, customerPriceListName: 'Reseller', activePromoPrice: 2900 });
  assert.deepEqual(r, { price: 2900, source: 'Promo' });
});

test('tanpa tingkat yg cocok dan tanpa promo -> price null (data belum lengkap)', () => {
  assert.deepEqual(resolvePrice({ qty: 1, tiers: [], defaultPriceListId: UMUM }), { price: null, source: null });
});
