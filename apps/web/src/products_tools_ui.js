import { html } from 'htm/preact';
import { useState } from 'preact/hooks';
import { db } from './db.js';
import { upsertProduct, listProducts, listCategories } from './products.js';
import { toCsv } from '../../../packages/shared/export.mjs';
import { IMPORT_COLUMNS, parseCsv, validateImport } from '../../../packages/shared/import.mjs';
import { useBackLayer } from './nav.js';

export const downloadCsv = (name, kolom, baris) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([toCsv(kolom, baris)], { type: 'text/csv;charset=utf-8' }));
  a.download = name + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

/** FR-PRD-02 AC3: ekspor seluruh produk aktif. */
export async function exportProducts() {
  const [ps, cats, units, bcs] = await Promise.all([listProducts(), listCategories(), db.master_product_units.toArray(), db.master_product_barcodes.toArray()]);
  const rows = ps.map((p) => {
    const u = units.find((x) => x.product_id === p.id && x.is_default) ?? units.find((x) => x.product_id === p.id);
    return [p.nama, p.kode_singkat, u?.nama ?? p.base_unit, u?.price ?? 0, cats.find((c) => c.id === p.category_id)?.nama, bcs.find((b) => b.product_id === p.id)?.barcode, p.min_stock, p.shelf_location, p.merek];
  });
  downloadCsv('produk', IMPORT_COLUMNS, rows);
}

/** FR-PRD-02 AC1/AC2: templat -> unggah -> pratinjau valid/gagal -> simpan hanya yang valid; laporan gagal diunduh. */
export function ImportScreen({ member, onBack }) {
  useBackLayer(true, onBack, '/produk/impor');
  const [res, setRes] = useState(null);
  const [msg, setMsg] = useState('');
  const pilih = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    const [ps, cats, bcs] = await Promise.all([listProducts({ includeArchived: true }), listCategories(), db.master_product_barcodes.toArray()]);
    setRes(validateImport(parseCsv(await f.text()), { barcodes: bcs.map((b) => b.barcode), kodes: ps.map((p) => p.kode_singkat).filter(Boolean), categories: Object.fromEntries(cats.map((c) => [c.nama.toLowerCase(), c.id])) }));
    setMsg('');
  };
  const simpan = async () => {
    let ok = 0, gagal = [...res.invalid];
    for (const v of res.valid) { try { await upsertProduct(member, v.target); ok++; } catch (e) { gagal.push({ line: v.line, reason: e.message, raw: v.target.nama }); } }
    setRes({ ...res, valid: [], invalid: gagal }); setMsg(`${ok} produk disimpan.`);
  };
  return html`<main style="padding:16px;max-width:640px;margin:0 auto"><button onClick=${onBack} style="min-height:auto;border:none">← Kembali</button>
    <h2>Impor produk</h2>
    <button onClick=${() => downloadCsv('templat_produk', IMPORT_COLUMNS, [['Beras 5kg', 'BR5', 'pcs', '65000', 'Sembako', '8991234567890', '5', 'Rak A1', 'Cap Pandan']])}>Unduh templat</button>
    <p><input type="file" accept=".csv,text/csv" onChange=${pilih} /></p>
    ${res?.error ? html`<p role="alert">${res.error}</p>` : null}
    ${res && !res.error ? html`<p><b>${res.valid.length}</b> baris valid · <b>${res.invalid.length}</b> baris gagal</p>
      ${res.valid.length ? html`<button class="primary" onClick=${simpan}>Simpan ${res.valid.length} produk valid</button>` : null}
      ${res.invalid.length ? html`<button onClick=${() => downloadCsv('baris_gagal', ['baris', 'alasan', 'isi'], res.invalid.map((x) => [x.line, x.reason, x.raw]))}>Unduh laporan baris gagal</button>
        <ul>${res.invalid.slice(0, 50).map((x) => html`<li key=${x.line}>Baris ${x.line}: ${x.reason}</li>`)}</ul>` : null}` : null}
    ${msg ? html`<p role="status"><b>${msg}</b></p>` : null}</main>`;
}
