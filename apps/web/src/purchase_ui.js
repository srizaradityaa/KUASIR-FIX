// MS-6.1: layar Supplier, Barang masuk, dan Persetujuan harga (lihat purchases.js).
import { h } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import htm from 'htm';
import { listProducts, listProductUnits } from './products.js';
import { listSuppliers, upsertSupplier, savePurchase, pendingPurchases, reviewPurchase, priceCompare } from './purchases.js';
import { summarize } from '../../../packages/shared/purchase.mjs';
import { kickSync } from './sync.js';

const html = htm.bind(h);
const rp = (n) => `Rp${Math.round(n ?? 0).toLocaleString('id-ID')}`;
const HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const say = (e) => alert(String(e.message ?? e).replace('VALIDATION_FAILED: ', ''));

export function SuppliersScreen({ member, onBack }) {
  const [list, setList] = useState([]);
  const [f, setF] = useState(null);
  const load = async () => setList(await listSuppliers());
  useEffect(() => { load(); }, []);
  const save = async () => { try { await upsertSupplier(member, f); setF(null); kickSync(); load(); } catch (e) { say(e); } };
  if (f) {
    const days = f.visit_days ?? [];
    return html`<main><button onClick=${() => setF(null)}>← Daftar</button><h2>${f.id ? 'Ubah' : 'Tambah'} supplier</h2>
      <label>Nama supplier <input value=${f.nama ?? ''} onInput=${(e) => setF({ ...f, nama: e.target.value })} /></label>
      <label>Nama sales <input value=${f.sales_name ?? ''} onInput=${(e) => setF({ ...f, sales_name: e.target.value })} /></label>
      <label>No. WhatsApp <input inputmode="tel" value=${f.phone_e164 ?? ''} onInput=${(e) => setF({ ...f, phone_e164: e.target.value })} /></label>
      <p>Hari sales biasa datang:</p>
      <div style="display:flex;gap:6px;flex-wrap:wrap">${HARI.map((n, i) => html`<label><input type="checkbox" checked=${days.includes(i)}
        onChange=${() => setF({ ...f, visit_days: days.includes(i) ? days.filter((d) => d !== i) : [...days, i] })} /> ${n}</label>`)}</div>
      <button class="primary" onClick=${save}>Simpan</button></main>`;
  }
  return html`<main><button onClick=${onBack}>← Kembali</button><h2>Supplier</h2>
    <button class="primary" onClick=${() => setF({ nama: '', visit_days: [] })}>Tambah supplier</button>
    ${list.length === 0 ? html`<p>Belum ada supplier.</p>` : list.map((s) => html`<div style="padding:8px 0;border-bottom:1px solid var(--line)">
      <strong>${s.nama}</strong> ${s.sales_name ? `· ${s.sales_name}` : ''}<br />
      <small>${(s.visit_days ?? []).map((d) => HARI[d]).join(', ') || 'hari kunjungan belum diisi'}${s.debt_balance ? ` · utang ${rp(s.debt_balance)}` : ''}</small>
      <button style="min-height:auto" onClick=${() => setF({ ...s })}>Ubah</button></div>`)}</main>`;
}

export function PurchaseScreen({ member, onBack }) {
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [supplierId, setSupplierId] = useState('');
  const [lines, setLines] = useState([]);
  const [discount, setDiscount] = useState(0);
  const [shipping, setShipping] = useState(0);
  const [payment, setPayment] = useState('lunas');
  const [dueDate, setDueDate] = useState('');
  const [photo, setPhoto] = useState(null);
  const [cmp, setCmp] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { (async () => { setProducts(await listProducts()); setSuppliers(await listSuppliers()); })(); }, []);

  const addLine = async (productId) => {
    if (!productId) return;
    const units = await listProductUnits(productId);
    const u = units.find((x) => x.is_purchase_unit) ?? units.find((x) => x.is_default) ?? units[0];
    if (!u) return alert('Barang ini belum punya satuan.');
    setLines([...lines, { key: crypto.randomUUID(), product_id: productId, unit_id: u.id, units, factor: u.factor, qty: 1, unit_cost: 0 }]);
  };
  const patch = (key, p) => setLines(lines.map((l) => (l.key === key ? { ...l, ...p } : l)));
  const sum = summarize(lines, { discount, shipping });
  const nama = (id) => products.find((p) => p.id === id)?.nama ?? '';
  const submit = async () => {
    setBusy(true);
    try { await savePurchase(member, { supplierId: supplierId || null, lines, discount, shipping, payment, dueDate: dueDate || null, photo }); kickSync(); onBack(); } catch (e) { say(e); }
    setBusy(false);
  };
  return html`<main><button onClick=${onBack}>← Kembali</button><h2>Barang masuk</h2>
    <label>Supplier <select value=${supplierId} onChange=${(e) => setSupplierId(e.target.value)}>
      <option value="">(tanpa supplier)</option>${suppliers.map((s) => html`<option value=${s.id}>${s.nama}</option>`)}</select></label>
    <label>Tambah barang <select value="" onChange=${(e) => { addLine(e.target.value); e.target.value = ''; }}>
      <option value="">pilih barang…</option>${products.map((p) => html`<option value=${p.id}>${p.nama}</option>`)}</select></label>
    ${sum.rows.map((l) => html`<div style="border:1px solid var(--line);border-radius:8px;padding:8px;margin:8px 0">
      <strong>${nama(l.product_id)}</strong>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <label>Satuan <select value=${l.unit_id} onChange=${(e) => { const u = l.units.find((x) => x.id === e.target.value); patch(l.key, { unit_id: u.id, factor: u.factor }); }}>
          ${l.units.map((u) => html`<option value=${u.id}>${u.nama}</option>`)}</select></label>
        <label>Jumlah <input type="number" min="1" inputmode="numeric" value=${l.qty} onInput=${(e) => patch(l.key, { qty: Number(e.target.value) })} /></label>
        <label>Harga beli <input type="number" min="0" inputmode="numeric" value=${l.unit_cost} onInput=${(e) => patch(l.key, { unit_cost: Number(e.target.value) })} /></label>
      </div>
      <small>Nilai ${rp(l.value)} · tambahan modal ${l.alloc >= 0 ? '+' : '−'}${rp(Math.abs(l.alloc))}</small>
      <button style="min-height:auto" onClick=${async () => { try { setCmp({ product: nama(l.product_id), rows: await priceCompare(l.product_id) }); } catch (e) { say(e); } }}>Bandingkan harga</button>
      <button class="link-danger" style="min-height:auto" onClick=${() => setLines(lines.filter((x) => x.key !== l.key))}>Hapus</button></div>`)}
    ${cmp ? html`<div style="background:var(--surface-tint);padding:8px;border-radius:8px"><strong>Harga beli ${cmp.product}</strong>
      ${cmp.rows.length === 0 ? html`<p>Belum ada riwayat.</p>` : html`<table style="width:100%"><tr><th>Supplier</th><th>Harga</th><th>Tanggal</th></tr>
        ${cmp.rows.map((r) => html`<tr><td>${r.supplier_nama ?? '—'}</td><td>${rp(r.unit_cost)}/${r.unit_nama}</td><td>${new Date(r.occurred_at).toLocaleDateString('id-ID')}</td></tr>`)}</table>`}
      <button style="min-height:auto" onClick=${() => setCmp(null)}>Tutup</button></div>` : null}
    <label>Diskon <input type="number" min="0" inputmode="numeric" value=${discount} onInput=${(e) => setDiscount(Number(e.target.value))} /></label>
    <label>Ongkir <input type="number" min="0" inputmode="numeric" value=${shipping} onInput=${(e) => setShipping(Number(e.target.value))} /></label>
    <div><label><input type="radio" checked=${payment === 'lunas'} onChange=${() => setPayment('lunas')} /> Lunas</label>
      <label><input type="radio" checked=${payment === 'tempo'} onChange=${() => setPayment('tempo')} /> Tempo</label></div>
    ${payment === 'tempo' ? html`<label>Jatuh tempo <input type="date" value=${dueDate} onInput=${(e) => setDueDate(e.target.value)} /></label>` : null}
    <label>Foto nota <input type="file" accept="image/*" capture="environment" onChange=${(e) => setPhoto(e.target.files?.[0] ?? null)} /></label>
    <p><strong>Total ${rp(sum.total)}</strong></p>
    ${member.role === 'pegawai' ? html`<p style="color:var(--muted)">Harga beli menunggu persetujuan pemilik; stok langsung bertambah.</p>` : null}
    <button class="primary" disabled=${busy || lines.length === 0} onClick=${submit}>Simpan barang masuk</button></main>`;
}

export function PurchaseReviewScreen({ member, onBack }) {
  const [rows, setRows] = useState(null);
  const [edit, setEdit] = useState({});
  const load = async () => { try { setRows(await pendingPurchases()); } catch (e) { say('Perlu online: ' + e.message); setRows([]); } };
  useEffect(() => { load(); }, []);
  const decide = async (p, action) => {
    const items = action === 'correct' ? p.items.map((i) => ({ id: i.id, corrected_qty: Number(edit[i.id]?.qty ?? i.qty), corrected_unit_cost: Number(edit[i.id]?.cost ?? i.unit_cost) })) : [];
    try { await reviewPurchase(member, p.id, action, items); kickSync(); setTimeout(load, 1500); } catch (e) { say(e); }
  };
  return html`<main><button onClick=${onBack}>← Kembali</button><h2>Persetujuan harga beli</h2>
    ${rows == null ? html`<p>Memuat…</p>` : rows.length === 0 ? html`<p>Tidak ada yang menunggu.</p>` : rows.map((p) => html`<div style="border:1px solid var(--line);border-radius:8px;padding:8px;margin:8px 0">
      <strong>${p.supplier ?? 'Tanpa supplier'}</strong> · oleh ${p.member} · ${rp(p.total)}
      ${p.items.map((i) => html`<div>${i.product} (${i.unit})
        <input type="number" style="width:5em" value=${edit[i.id]?.qty ?? i.qty} onInput=${(e) => setEdit({ ...edit, [i.id]: { ...edit[i.id], qty: e.target.value } })} />
        ×<input type="number" style="width:7em" value=${edit[i.id]?.cost ?? i.unit_cost} onInput=${(e) => setEdit({ ...edit, [i.id]: { ...edit[i.id], cost: e.target.value } })} /></div>`)}
      <button class="primary" onClick=${() => decide(p, 'approve')}>Setujui</button>
      <button onClick=${() => decide(p, 'correct')}>Koreksi</button>
      <button class="link-danger" onClick=${() => decide(p, 'reject')}>Tolak</button></div>`)}</main>`;
}
