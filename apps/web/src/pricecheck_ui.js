import { html } from 'htm/preact';
import { useState } from 'preact/hooks';
import { db, setMeta } from './db.js';
import { listProducts, findByBarcode, recordUnmetRequest } from './products.js';
import { listMembers } from './auth.js';
import { verifyPinLocal } from '../../../packages/shared/pin.mjs';
import { hasPerm } from '../../../packages/shared/cashbook.mjs';
import { buildPriceInfo } from '../../../packages/shared/pricecheck.mjs';

const rp = (n) => `Rp${Number(n ?? 0).toLocaleString('id-ID')}`;
const permitted = (m) => m && (m.role === 'pemilik' || hasPerm(m, 'manage_products'));

async function infoFor(product, canCost) {
  const units = await db.master_product_units.where('product_id').equals(product.id).toArray();
  const ids = new Set(units.map((u) => u.id));
  const [tiers, lists, cp] = await Promise.all([db.master_price_tiers.toArray(), db.master_price_lists.toArray(), db.master_customer_prices.toArray()]);
  return { product, ...buildPriceInfo({ product, units, tiers: tiers.filter((t) => ids.has(t.unit_id)), lists, customerPrices: cp.filter((c) => ids.has(c.unit_id)), canCost }) };
}

/** FR-CEK-01/02. Baca-saja: tak membuat transaksi/mutasi (BR-CEK-02). member=null di mode kunci (layar pelanggan). */
export function PriceCheckScreen({ member, locked = false, onBack, onAddToCart, onLock, onUnlocked }) {
  const [q, setQ] = useState('');
  const [res, setRes] = useState(null); // null belum cari | [] tidak ketemu
  const [msg, setMsg] = useState('');
  const canCost = !locked && hasPerm(member, 'see_cost_profit');
  const cari = async () => {
    const s = q.trim().toLowerCase(); setMsg('');
    if (!s) return;
    const bc = await findByBarcode(s);
    const ps = bc ? [bc.product] : (await listProducts()).filter((p) => p.nama.toLowerCase().includes(s) || p.kode_singkat?.toLowerCase() === s).slice(0, 8);
    setRes(await Promise.all(ps.map((p) => infoFor(p, canCost))));
  };
  const catat = async () => { await recordUnmetRequest(member, { nama: q.trim() }); setMsg('Dicatat sebagai barang dicari.'); };
  const keluar = async () => { // BR-CEK-05: hanya PIN anggota berizin
    const pin = prompt('PIN pemilik / anggota berizin:');
    if (!pin) return;
    for (const m of (await listMembers()).filter(permitted)) if (await verifyPinLocal(pin, m.pin_hash, m.pin_salt)) { await setMeta('locked_mode', null); return onUnlocked(); }
    alert('PIN salah atau bukan anggota berizin.');
  };
  const big = locked ? 'font-size:1.6em' : '';
  return html`<main style="padding:16px;max-width:640px;margin:0 auto;${big}">
    ${locked ? null : html`<button onClick=${onBack} style="min-height:auto;border:none">← Kembali</button>`}
    <h2>Cek harga</h2>
    <form onSubmit=${(e) => { e.preventDefault(); cari(); }} style="display:flex;gap:8px">
      <input autofocus placeholder="Scan atau ketik nama barang" value=${q} onInput=${(e) => { setQ(e.target.value); setRes(null); }} style="flex:1" />
      <button class="primary" type="submit">Cari</button></form>
    ${msg ? html`<p role="status"><b>${msg}</b></p>` : null}
    ${res && !res.length ? html`<p>Barang tidak ditemukan.</p>${locked ? null : html`<button onClick=${catat}>Catat sebagai barang dicari tidak ada</button>`}` : null}
    ${(res ?? []).map((i) => html`<div key=${i.product.id} style="border:2px solid var(--line);border-radius:12px;padding:10px;margin:10px 0">
      <b>${i.nama}</b> <small>· stok ${i.stok}${i.rak ? ` · ${i.rak}` : ''}</small>
      ${i.units.map((u) => html`<div key=${u.unit_id} style="padding:4px 0"><b>${rp(u.harga)}</b> / ${u.nama}
        ${u.grosir.map((g) => html`<div><small>Grosir ≥${g.min_qty}: ${rp(g.price)}</small></div>`)}
        ${u.tipe.map((t) => html`<div><small>${t.nama}${t.min_qty > 1 ? ` ≥${t.min_qty}` : ''}: ${rp(t.price)}</small></div>`)}
        ${u.beli != null ? html`<div><small>Beli ${rp(u.beli)} · margin ${rp(u.margin)}</small></div>` : null}
        ${locked ? null : html`<button style="min-height:auto" onClick=${() => onAddToCart(i.product, u.unit_id)}>Tambah ke keranjang</button>`}</div>`)}</div>`)}
    ${locked ? html`<button style="min-height:auto;margin-top:24px;opacity:.6" onClick=${keluar}>Keluar mode (PIN)</button>`
      : permitted(member) ? html`<button style="margin-top:16px" onClick=${async () => { if (confirm('Kunci perangkat ini ke layar Cek harga? Keluar hanya dengan PIN.')) { await setMeta('locked_mode', 'cek_harga'); onLock(); } }}>Kunci perangkat ke layar ini</button>` : null}
  </main>`;
}
