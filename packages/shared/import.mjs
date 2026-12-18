// MS-9.1 (FR-PRD-02, BR-PRD-05): impor produk dari CSV. Murni agar diuji di CI.
// shortcut: "Excel" = CSV UTF-8 (simpan dari Excel sebagai CSV), tanpa pustaka .xlsx; upgrade bila pemilik butuh unggah .xlsx langsung.
export const IMPORT_COLUMNS = ['nama', 'kode_singkat', 'satuan', 'harga_jual', 'kategori', 'barcode', 'stok_minimum', 'lokasi_rak', 'merek'];

export function parseCsv(text) {
  const t = text.replace(/^\uFEFF/, '');
  const delim = (t.split('\n')[0].match(/;/g) ?? []).length > (t.split('\n')[0].match(/,/g) ?? []).length ? ';' : ',';
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === delim) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(cell); cell = ''; if (row.some((x) => x.trim() !== '')) rows.push(row); row = []; }
    else cell += c;
  }
  row.push(cell); if (row.some((x) => x.trim() !== '')) rows.push(row);
  return rows;
}

/** rows: hasil parseCsv (baris pertama = judul kolom). existing: { barcodes:Set, kodes:Set, categories: {nama(lowercase)->id} }.
 * Kembalikan { valid:[{line, target}], invalid:[{line, reason, raw}] } -- line = nomor baris di berkas (1 = judul). */
export function validateImport(rows, existing = {}) {
  const head = (rows[0] ?? []).map((h) => h.trim().toLowerCase());
  const miss = ['nama', 'harga_jual'].filter((c) => !head.includes(c));
  if (miss.length) return { valid: [], invalid: [], error: `Kolom wajib tidak ada: ${miss.join(', ')}` };
  const bcs = new Set(existing.barcodes ?? []), kodes = new Set(existing.kodes ?? []);
  const valid = [], invalid = [];
  rows.slice(1).forEach((r, i) => {
    const line = i + 2, g = (k) => (r[head.indexOf(k)] ?? '').trim(), raw = r.join(',');
    const bad = (reason) => invalid.push({ line, reason, raw });
    const nama = g('nama'); if (!nama) return bad('Nama kosong');
    const hargaTxt = g('harga_jual').replace(/[. ]/g, '');
    if (!/^\d+$/.test(hargaTxt)) return bad('Harga jual harus angka bulat >= 0');
    const kode = g('kode_singkat') || null, bc = g('barcode') || null;
    if (kode && kodes.has(kode)) return bad(`Kode singkat ${kode} sudah dipakai`);
    if (bc && !/^\d{4,14}$/.test(bc)) return bad('Barcode harus 4-14 digit');
    if (bc && bcs.has(bc)) return bad(`Barcode ${bc} sudah dipakai`);
    const kat = g('kategori'); let category_id = null;
    if (kat) { category_id = existing.categories?.[kat.toLowerCase()] ?? null; if (!category_id) return bad(`Kategori "${kat}" tidak dikenal`); }
    const min = g('stok_minimum'); if (min && !/^\d+([.,]\d+)?$/.test(min)) return bad('Stok minimum harus angka');
    if (kode) kodes.add(kode); if (bc) bcs.add(bc);
    valid.push({ line, target: { nama, kode_singkat: kode, base_unit: g('satuan') || 'pcs', price: Number(hargaTxt), category_id, barcodes: bc ? [bc] : [], min_stock: min ? Number(min.replace(',', '.')) : null, shelf_location: g('lokasi_rak') || null, merek: g('merek') || null } });
  });
  return { valid, invalid };
}
