// Modul uang dan kuantitas bersama (klien + server). MS-0.2.
// Uang = bigint/integer rupiah. Modal = integer 1/100 rupiah (_c100). Qty = integer satuan terkecil.
// Semua fungsi murni, tanpa floating point pada hasil akhir.

/** Bulatkan ke atas ke kelipatan `step` (step > 0). */
export function roundUpTo(value, step) {
  if (step <= 0) return value;
  return Math.ceil(value / step) * step;
}

/** Bulatkan ke kelipatan terdekat `step` (bankers' round-half-up). */
export function roundTo(value, step) {
  if (step <= 0) return value;
  return Math.round(value / step) * step;
}

/** Pajak termasuk harga: tax = round(total * rateBp / (10000 + rateBp)). rateBp = basis poin (100 = 1%). */
export function taxFromTotal(total, rateBp) {
  if (!rateBp) return 0;
  return Math.round((total * rateBp) / (10000 + rateBp));
}

/** Harga dari margin: harga = modal / (1 - marginBp/10000), dibulatkan ke atas ke kelipatan `rounding`. */
export function priceFromMargin(costPerUnit, marginBp, rounding) {
  const raw = costPerUnit / (1 - marginBp / 10000);
  return roundUpTo(raw, rounding || 1);
}

/** Margin dari harga dan modal: (harga - modal) / harga, dalam basis poin. */
export function marginFromPrice(price, costPerUnit) {
  if (price <= 0) return 0;
  return Math.round(((price - costPerUnit) / price) * 10000);
}

/**
 * Bagi proporsional `totalToAllocate` ke baris `weights` (mis. qty*unit_cost per baris).
 * Sisa pembulatan masuk ke baris dengan weight terbesar (indeks pertama bila seri).
 * Mengembalikan array integer yang jumlahnya persis `totalToAllocate`.
 */
export function allocateProportional(weights, totalToAllocate) {
  const sumWeight = weights.reduce((a, b) => a + b, 0);
  if (sumWeight === 0 || weights.length === 0) return weights.map(() => 0);
  const raw = weights.map((w) => (w * totalToAllocate) / sumWeight);
  const floored = raw.map((r) => Math.floor(r));
  let remainder = totalToAllocate - floored.reduce((a, b) => a + b, 0);
  const order = weights.map((w, i) => i).sort((a, b) => weights[b] - weights[a]);
  const result = [...floored];
  for (let i = 0; i < order.length && remainder > 0; i++) {
    result[order[i]] += 1;
    remainder -= 1;
  }
  return result;
}

/** Total baris timbang: round(gram * harga_per_kg / 1000). */
export function weighedLineTotal(gram, pricePerKg) {
  return Math.round((gram * pricePerKg) / 1000);
}

/** Kebalikan: dari nominal yang diketik kasir, hitung gram. round(nominal * 1000 / harga_per_kg). */
export function weighedQtyFromAmount(amount, pricePerKg) {
  return Math.round((amount * 1000) / pricePerKg);
}

/** Modal rata-rata baru: (stok*modalLama + qtyMasuk*biayaMasuk) / (stok+qtyMasuk); stok<=0 -> biayaMasuk. Semua c100. */
export function averageCostC100(stockQty, oldCostC100, qtyIn, costInC100) {
  if (stockQty <= 0) return costInC100;
  const totalQty = stockQty + qtyIn;
  if (totalQty === 0) return costInC100;
  return Math.round((stockQty * oldCostC100 + qtyIn * costInC100) / totalQty);
}

/**
 * FR-PRD-03 AC2 / BR-SAT-02: stok (bilangan bulat satuan dasar) jadi label satuan nyaman,
 * contoh 245 pcs dengan dus isi 40 -> "6 dus 5 pcs". `units`: [{nama, factor}], factor dlm
 * satuan dasar, bilangan bulat > 0. Dipakai mulai factor terbesar (greedy), sisa dlm satuan dasar.
 */
export function formatStock(stockQty, units, baseUnitName) {
  const sorted = [...units].filter((u) => u.factor > 1).sort((a, b) => b.factor - a.factor);
  let remaining = Math.abs(stockQty);
  const parts = [];
  for (const u of sorted) {
    const count = Math.floor(remaining / u.factor);
    if (count > 0) { parts.push(`${count} ${u.nama}`); remaining -= count * u.factor; }
  }
  if (remaining > 0 || parts.length === 0) parts.push(`${remaining} ${baseUnitName}`);
  return (stockQty < 0 ? '-' : '') + parts.join(' ');
}

/** FR-PRD-03 AC5: tombol cepat timbang = kelipatan 1..4x langkah produk (bawaan 0,25 kg -> ¼,½,¾,1 kg). */
export function quickWeighSteps(weighStep) {
  return [1, 2, 3, 4].map((n) => n * weighStep);
}

/** Temuan #25: inti hitung baris jual (dulu cuma ada di sales.js, tak diuji) -- murni, tanpa I/O.
 * `row`: {qty, unit_price, discount_c, is_weighed}. Baris timbang pakai weighedLineTotal (gram*rp/kg/1000). */
export function saleLineTotal(row) {
  const lineBase = row.is_weighed ? weighedLineTotal(row.qty, row.unit_price) : row.qty * row.unit_price;
  return Math.max(0, lineBase - (row.discount_c || 0));
}

/** Total jual dari baris yang sudah dihitung line_total-nya + diskon total keranjang (BR-TRX-19: tak boleh negatif). */
export function saleTotals(items, cartDiscount) {
  const subtotal = items.reduce((a, it) => a + it.line_total, 0);
  const discount_total = Math.min(cartDiscount, subtotal);
  return { subtotal, discount_total, total: subtotal - discount_total };
}
