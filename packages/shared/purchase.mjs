// MS-6.1 (BR-HPP-05): bagi (ongkir - diskon) ke baris sebanding nilainya. Cermin purchase_allocate() di server;
// sisa pembulatan jatuh ke baris berikutnya sehingga jumlahnya selalu pas.
export function allocate(values, adj) {
  const sum = values.reduce((a, b) => a + b, 0);
  let cum = 0, prev = 0;
  return values.map((v) => {
    cum += v;
    const cur = sum === 0 ? 0 : Math.round((adj * cum) / sum);
    const out = cur - prev; prev = cur; return out;
  });
}

/** Ringkas isian barang masuk: nilai baris, tambahan modal per baris, total, dan modal per satuan dasar (1/100 rupiah). */
export function summarize(lines, { discount = 0, shipping = 0 } = {}) {
  const values = lines.map((l) => l.qty * l.unit_cost);
  const alloc = allocate(values, shipping - discount);
  const rows = lines.map((l, i) => ({ ...l, value: values[i], alloc: alloc[i],
    cost_c100: l.qty * (l.factor ?? 1) > 0 ? Math.round(((values[i] + alloc[i]) * 100) / (l.qty * (l.factor ?? 1))) : 0 }));
  return { rows, subtotal: values.reduce((a, b) => a + b, 0), total: values.reduce((a, b) => a + b, 0) - discount + shipping };
}

/** FR-BMS-02 AC1 / BR-BMS-10: isi pesan WhatsApp ke supplier (hanya tautan wa.me, BR-WA-01). */
export function orderMessage({ toko, sales = '', items }) {
  const rows = items.map((i) => `- ${i.product}: ${i.qty} ${i.unit}`).join('\n');
  return `Halo${sales ? ` ${sales}` : ''}, saya dari ${toko}. Mau pesan:\n${rows}\nTerima kasih.`;
}
