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

import { MODES, planBulk } from '../../../packages/shared/bulkprice.mjs';
import { priceItems, applyBulk, listBatches, undoBulk } from './bulkprice.js';
import { listSuppliers } from './purchases.js';
import { useEffect } from 'preact/hooks';

const rp = (n) => `Rp${Number(n ?? 0).toLocaleString('id-ID')}`;

/** FR-PRD-05: pilih (kategori/supplier/cari/centang) -> mode & pembulatan -> pratinjau -> simpan; batal 24 jam; tawarkan label. */
export function BulkPriceScreen({ member, onBack, onLabels }) {
  useBackLayer(true, onBack, '/produk/harga-massal');
  const [ps, setPs] = useState([]); const [cats, setCats] = useState([]); const [sups, setSups] = useState([]); const [batches, setBatches] = useState([]);
  const [f, setF] = useState({ cat: '', sup: '', q: '' }); const [sel, setSel] = useState({});
  const [o, setO] = useState({ mode: 'naik_pct', value: '', rounding: 100 });
  const [plan, setPlan] = useState(null); const [msg, setMsg] = useState(''); const [done, setDone] = useState(null);
  const load = async () => { setPs(await listProducts()); setCats(await listCategories()); setSups(await listSuppliers().catch(() => [])); setBatches(await listBatches()); };
  useEffect(() => { load(); }, []);
  const shown = ps.filter((p) => (!f.cat || p.category_id === f.cat) && (!f.sup || p.last_supplier_id === f.sup) && (!f.q || p.nama.toLowerCase().includes(f.q.toLowerCase())));
  const chosen = ps.filter((p) => sel[p.id]);
  const preview = async () => { setMsg(''); setPlan(planBulk(await priceItems(chosen), { ...o, value: Number(o.value) })); };
  const simpan = async () => {
    try { const b = await applyBulk(member, plan, { ...o, value: Number(o.value) }); setDone([...new Set(b.items.map((i) => i.product_id))]); setPlan(null); setSel({}); load(); }
    catch (e) { setMsg(e.message); }
  };
  const batal = async (id) => { try { const r = await undoBulk(member, id); setMsg(`Dibatalkan: ${r.revert.length} harga kembali, ${r.skipped.length} dilewati (sudah diubah lagi).`); load(); } catch (e) { setMsg(e.message); } };
  const bawah = plan?.filter((i) => i.below_cost).length ?? 0;
  return html`<main style="padding:16px;max-width:680px;margin:0 auto"><button onClick=${onBack} style="min-height:auto;border:none">← Kembali</button><h2>Ubah harga massal</h2>
    <div style="display:flex;gap:6px;flex-wrap:wrap">
      <select value=${f.cat} onChange=${(e) => setF({ ...f, cat: e.target.value })}><option value="">Semua kategori</option>${cats.map((c) => html`<option value=${c.id}>${c.nama}</option>`)}</select>
      <select value=${f.sup} onChange=${(e) => setF({ ...f, sup: e.target.value })}><option value="">Semua supplier</option>${sups.map((s) => html`<option value=${s.id}>${s.nama}</option>`)}</select>
      <input placeholder="Cari" value=${f.q} onInput=${(e) => setF({ ...f, q: e.target.value })} /></div>
    <button style="min-height:auto" onClick=${() => setSel({ ...sel, ...Object.fromEntries(shown.map((p) => [p.id, true])) })}>Centang semua yang tampil (${shown.length})</button>
    <div style="max-height:220px;overflow:auto;border:1px solid var(--line)">${shown.map((p) => html`<label key=${p.id} style="display:flex;gap:8px;padding:4px"><input type="checkbox" checked=${!!sel[p.id]} onChange=${(e) => setSel({ ...sel, [p.id]: e.target.checked })} /> ${p.nama}</label>`)}</div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
      <select value=${o.mode} onChange=${(e) => setO({ ...o, mode: e.target.value })}>${Object.entries(MODES).map(([k, l]) => html`<option value=${k}>${l}</option>`)}</select>
      <input type="number" min="0" placeholder="nilai" value=${o.value} onInput=${(e) => setO({ ...o, value: e.target.value })} style="width:110px" />
      <select value=${o.rounding} onChange=${(e) => setO({ ...o, rounding: Number(e.target.value) })}>${[0, 50, 100, 500].map((r) => html`<option value=${r}>${r ? `Bulatkan Rp${r}` : 'Tanpa pembulatan'}</option>`)}</select>
      <button class="primary" disabled=${!chosen.length || o.value === ''} onClick=${preview}>Pratinjau (${chosen.length} barang)</button></div>
    ${plan ? html`<div><table style="width:100%"><tbody>${plan.filter((i) => i.changed).map((i) => html`<tr key=${i.id}><td>${i.nama} <small>${i.label}</small></td><td>${rp(i.old)} → <b>${rp(i.new)}</b></td><td>${i.below_cost ? html`<b style="color:var(--danger,#b00)">Di bawah modal</b>` : ''}</td></tr>`)}</tbody></table>
      ${bawah ? html`<p role="alert">${bawah} harga di bawah modal.</p>` : null}
      <button class="primary" onClick=${simpan}>Simpan perubahan</button></div>` : null}
    ${done ? html`<p role="status"><b>Tersimpan.</b></p>${onLabels ? html`<button onClick=${() => onLabels(done)}>Cetak label untuk ${done.length} barang ini?</button>` : null}` : null}
    ${msg ? html`<p role="status">${msg}</p>` : null}
    ${batches.length ? html`<h3>Perubahan terakhir</h3>${batches.map((b) => html`<div key=${b.id} style="padding:4px 0">${new Date(b.created_at).toLocaleString('id-ID')} · ${MODES[b.mode]} ${b.value} · ${b.items.length} harga ${b.undone_at ? html`<em>(dibatalkan)</em>` : (Date.now() - new Date(b.created_at) < 864e5 ? html`<button style="min-height:auto" onClick=${() => batal(b.id)}>Batalkan perubahan</button>` : null)}</div>`)}` : null}
  </main>`;
}

import { addStoreBarcode } from './products.js';
import { ean13Modules, isEan13, labelData } from '../../../packages/shared/label.mjs';

const svgBars = (code) => {
  if (!isEan13(code)) return '';
  const m = ean13Modules(code);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 95 40" width="190" height="60" shape-rendering="crispEdges">${[...m].map((c, i) => (c === '1' ? `<rect x="${i}" y="0" width="1" height="34"/>` : '')).join('')}<text x="47.5" y="39" font-size="6" text-anchor="middle">${code}</text></svg>`;
};
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
function printLabels(list) {
  const w = window.open('', '_blank'); if (!w) throw new Error('Pop-up diblokir.');
  w.document.write(`<style>.l{display:inline-block;width:62mm;border:1px dashed #888;padding:3mm;margin:2mm;font:12px sans-serif;vertical-align:top;page-break-inside:avoid}</style>${list.map((d) => `<div class="l"><b>${esc(d.nama)}</b><br>${d.harga.map(esc).join('<br>')}${d.grosir.length ? '<br><small>' + d.grosir.map(esc).join('<br>') + '</small>' : ''}<br>${svgBars(d.barcode)}</div>`).join('')}`);
  w.document.close(); w.print();
}

/** FR-PRD-07 AC2: label rak per barang / pilihan / kategori / "harga berubah sejak". preset = id produk dari harga massal. */
export function LabelScreen({ member, onBack, preset = [] }) {
  useBackLayer(true, onBack, '/produk/label');
  const [ps, setPs] = useState([]); const [cats, setCats] = useState([]); const [sel, setSel] = useState(Object.fromEntries(preset.map((id) => [id, true])));
  const [f, setF] = useState({ q: '', cat: '', since: '' }); const [msg, setMsg] = useState('');
  useEffect(() => { listProducts().then(setPs); listCategories().then(setCats); }, []);
  const shown = ps.filter((p) => (!f.cat || p.category_id === f.cat) && (!f.q || p.nama.toLowerCase().includes(f.q.toLowerCase())));
  const sejak = async () => { const ids = new Set((await db.price_log.toArray()).filter((l) => l.occurred_at >= new Date(f.since).toISOString()).map((l) => l.product_id)); setSel(Object.fromEntries([...ids].map((i) => [i, true]))); };
  const cetak = async () => {
    try {
      const out = [];
      for (const p of ps.filter((x) => sel[x.id])) {
        let bc = (await db.master_product_barcodes.where('product_id').equals(p.id).first())?.barcode;
        if (!bc) bc = await addStoreBarcode(member, p.id); // barang tanpa barcode -> barcode toko otomatis
        const units = await db.master_product_units.where('product_id').equals(p.id).toArray();
        const tiers = await db.master_price_tiers.toArray(); const lists = await db.master_price_lists.toArray(); const def = lists.find((l) => l.is_default);
        out.push(labelData({ nama: p.nama, barcode: bc, units: units.map((u) => ({ nama: u.nama, harga: u.price, grosir: tiers.filter((t) => t.unit_id === u.id && t.price_list_id === def?.id && t.min_qty > 1) })) }));
      }
      if (!out.length) return setMsg('Pilih barang dulu.');
      printLabels(out);
    } catch (e) { setMsg(e.message); }
  };
  return html`<main style="padding:16px;max-width:640px;margin:0 auto"><button onClick=${onBack} style="min-height:auto;border:none">← Kembali</button><h2>Label rak</h2>
    <div style="display:flex;gap:6px;flex-wrap:wrap"><input placeholder="Cari" value=${f.q} onInput=${(e) => setF({ ...f, q: e.target.value })} />
      <select value=${f.cat} onChange=${(e) => setF({ ...f, cat: e.target.value })}><option value="">Semua kategori</option>${cats.map((c) => html`<option value=${c.id}>${c.nama}</option>`)}</select>
      <button style="min-height:auto" onClick=${() => setSel({ ...sel, ...Object.fromEntries(shown.map((p) => [p.id, true])) })}>Pilih yang tampil (${shown.length})</button></div>
    <div style="margin:6px 0">Harga berubah sejak <input type="date" value=${f.since} onChange=${(e) => setF({ ...f, since: e.target.value })} /> <button style="min-height:auto" disabled=${!f.since} onClick=${sejak}>Pilih</button></div>
    <div style="max-height:260px;overflow:auto;border:1px solid var(--line)">${shown.map((p) => html`<label key=${p.id} style="display:flex;gap:8px;padding:4px"><input type="checkbox" checked=${!!sel[p.id]} onChange=${(e) => setSel({ ...sel, [p.id]: e.target.checked })} /> ${p.nama}</label>`)}</div>
    <button class="primary" onClick=${cetak}>Cetak ${Object.values(sel).filter(Boolean).length} label</button>
    <p><small>Barang tanpa barcode otomatis diberi barcode toko (awalan 2001).</small></p>
    ${msg ? html`<p role="alert">${msg}</p>` : null}</main>`;
}

import { getMeta } from './db.js';
import { supabase } from './supabase.js';
import { suggestPrice } from '../../../packages/shared/bulkprice.mjs';
import { hasPerm } from '../../../packages/shared/cashbook.mjs';

/** FR-PRD-06 AC2/AC3: peringatan di bawah modal + saran harga dari target margin (modal / (1 - margin)). */
export function PriceInsight({ product, price, onUse }) {
  const [st, setSt] = useState({});
  useEffect(() => { getMeta('toko_settings').then((s) => setSt(s ?? {})); }, []);
  const cost = product?.current_cost_c100 ? Math.round(product.current_cost_c100 / 100) : 0;
  if (!cost) return null;
  const saran = suggestPrice(cost, st.target_margin_bp ?? 1500, st.price_rounding ?? 100);
  return html`<div>${Number(price) < cost ? html`<p role="alert"><b>Harga jual di bawah modal (${rp(cost)}).</b></p>` : null}
    ${saran ? html`<p>Saran harga: <b>${rp(saran)}</b> (margin ${(st.target_margin_bp ?? 1500) / 100}%) <button type="button" style="min-height:auto" onClick=${() => onUse(saran)}>Pakai</button></p>` : null}</div>`;
}

/** FR-PRD-06 AC1: riwayat harga jual (lokal) dan harga beli (server, butuh izin lihat modal & online). */
export function PriceHistory({ member, product }) {
  const [sell, setSell] = useState([]); const [buy, setBuy] = useState(null);
  useEffect(() => {
    (async () => {
      setSell((await db.price_log.where('product_id').equals(product.id).toArray()).sort((a, b) => b.occurred_at.localeCompare(a.occurred_at)));
      if (hasPerm(member, 'see_cost_profit') && navigator.onLine) {
        const { data } = await supabase.rpc('cost_history_list', { p_member: member.id, p_product: product.id });
        setBuy(data ?? []);
      }
    })();
  }, [product.id]);
  return html`<details><summary>Riwayat harga</summary>
    <b>Harga jual</b>${sell.length ? sell.map((l) => html`<div key=${l.id}><small>${new Date(l.occurred_at).toLocaleString('id-ID')} · ${rp(l.old_price)} → ${rp(l.new_price)} · ${l.source}</small></div>`) : html`<div><small>Belum ada perubahan.</small></div>`}
    ${buy ? html`<b>Harga beli</b>${buy.map((c, i) => html`<div key=${i}><small>${new Date(c.at).toLocaleDateString('id-ID')} · ${rp(Math.round(c.cost_c100 / 100))}</small></div>`)}` : null}</details>`;
}
