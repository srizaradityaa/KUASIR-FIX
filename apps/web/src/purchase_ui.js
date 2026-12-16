// MS-6.1: layar Supplier, Barang masuk, dan Persetujuan harga (lihat purchases.js).
import { h } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import htm from 'htm';
import { listProducts, listProductUnits } from './products.js';
import { listSuppliers, upsertSupplier, savePurchase, pendingPurchases, reviewPurchase, priceCompare, createSupplierOrder, markOrderSent, cancelSupplierOrder, listSupplierOrders } from './purchases.js';
import { getMeta } from './db.js';
import { summarize, orderMessage } from '../../../packages/shared/purchase.mjs';
import { kickSync } from './sync.js';
import { tagihLink } from '../../../packages/shared/piutang.mjs';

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

export function PurchaseScreen({ member, onBack, order = null }) {
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [supplierId, setSupplierId] = useState(order?.supplier_id ?? '');
  const [lines, setLines] = useState([]);
  const [discount, setDiscount] = useState(0);
  const [shipping, setShipping] = useState(0);
  const [payment, setPayment] = useState('lunas');
  const [dueDate, setDueDate] = useState('');
  const [photo, setPhoto] = useState(null);
  const [cmp, setCmp] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { (async () => {
    setProducts(await listProducts()); setSuppliers(await listSuppliers());
    // FR-BMS-02 AC2: terima dari pesanan -> baris terisi sisa yang belum datang; jumlah boleh dikurangi (terima parsial).
    if (order) {
      const ls = [];
      for (const i of order.items.filter((x) => x.ordered > x.received)) {
        const units = await listProductUnits(i.product_id);
        ls.push({ key: crypto.randomUUID(), product_id: i.product_id, unit_id: i.unit_id, units, factor: units.find((x) => x.id === i.unit_id)?.factor ?? 1, qty: i.ordered - i.received, unit_cost: 0 });
      }
      setLines(ls);
    }
  })(); }, []);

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
    try { await savePurchase(member, { orderId: order?.id ?? null, supplierId: supplierId || null, lines, discount, shipping, payment, dueDate: dueDate || null, photo }); kickSync(); onBack(); } catch (e) { say(e); }
    setBusy(false);
  };
  return html`<main><button onClick=${onBack}>← Kembali</button><h2>${order ? 'Terima pesanan' : 'Barang masuk'}</h2>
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

/** FR-BMS-02: buat pesanan ke supplier, kirim lewat WhatsApp, terima bertahap. */
export function SupplierOrdersScreen({ member, onBack }) {
  const [orders, setOrders] = useState(null);
  const [recv, setRecv] = useState(null);
  const [form, setForm] = useState(null);
  const load = async () => { try { setOrders(await listSupplierOrders()); } catch (e) { say('Perlu online: ' + e.message); setOrders([]); } };
  useEffect(() => { load(); }, []);
  if (recv) return html`<${PurchaseScreen} member=${member} order=${recv} onBack=${() => { setRecv(null); setTimeout(load, 1500); }} />`;
  if (form) return html`<${OrderForm} member=${member} onBack=${() => { setForm(null); setTimeout(load, 1500); }} />`;
  const wa = async (o) => {
    const toko = (await getMeta('toko_settings'))?.toko_nama ?? 'Toko';
    const sup = (await listSuppliers()).find((s) => s.id === o.supplier_id);
    const msg = orderMessage({ toko, sales: sup?.sales_name ?? '', items: o.items.filter((i) => i.ordered > i.received).map((i) => ({ product: i.product, qty: i.ordered - i.received, unit: i.unit })) });
    window.open(tagihLink(o.phone, msg), '_blank');
    await markOrderSent(o.id); kickSync(); setTimeout(load, 1500);
  };
  return html`<main><button onClick=${onBack}>← Kembali</button><h2>Pesanan supplier</h2>
    <button class="primary" onClick=${() => setForm(true)}>Pesanan baru</button>
    ${orders == null ? html`<p>Memuat…</p>` : orders.length === 0 ? html`<p>Tidak ada pesanan terbuka.</p>` : orders.map((o) => html`<div style="border:1px solid var(--line);border-radius:8px;padding:8px;margin:8px 0">
      <strong>${o.supplier ?? 'Tanpa supplier'}</strong> · ${o.status === 'sebagian' ? 'Diterima sebagian' : o.status}${o.sent_via_wa_at ? ' · sudah dikirim WA' : ''}
      ${o.items.map((i) => html`<div>${i.product}: ${i.received}/${i.ordered} ${i.unit}${i.ordered > i.received ? ` (sisa ${i.ordered - i.received})` : ' ✓'}</div>`)}
      <button onClick=${() => wa(o)}>Kirim lewat WhatsApp</button>
      <button class="primary" onClick=${() => setRecv(o)}>Terima barang</button>
      ${o.status === 'dipesan' ? html`<button class="link-danger" onClick=${async () => { await cancelSupplierOrder(o.id); kickSync(); setTimeout(load, 1500); }}>Batalkan</button>` : null}</div>`)}</main>`;
}

function OrderForm({ member, onBack }) {
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [supplierId, setSupplierId] = useState('');
  const [lines, setLines] = useState([]);
  useEffect(() => { (async () => { setProducts(await listProducts()); setSuppliers(await listSuppliers()); })(); }, []);
  const add = async (pid) => {
    if (!pid) return;
    const units = await listProductUnits(pid);
    const u = units.find((x) => x.is_purchase_unit) ?? units.find((x) => x.is_default) ?? units[0];
    if (u) setLines([...lines, { key: crypto.randomUUID(), product_id: pid, unit_id: u.id, units, qty: 1 }]);
  };
  const patch = (key, p) => setLines(lines.map((l) => (l.key === key ? { ...l, ...p } : l)));
  const save = async () => { try { await createSupplierOrder(member, { supplierId: supplierId || null, lines }); kickSync(); onBack(); } catch (e) { say(e); } };
  return html`<main><button onClick=${onBack}>← Batal</button><h2>Pesanan baru</h2>
    <label>Supplier <select value=${supplierId} onChange=${(e) => setSupplierId(e.target.value)}><option value="">(tanpa supplier)</option>${suppliers.map((s) => html`<option value=${s.id}>${s.nama}</option>`)}</select></label>
    <label>Tambah barang <select value="" onChange=${(e) => { add(e.target.value); e.target.value = ''; }}><option value="">pilih barang…</option>${products.map((p) => html`<option value=${p.id}>${p.nama}</option>`)}</select></label>
    ${lines.map((l) => html`<div>${products.find((p) => p.id === l.product_id)?.nama}
      <input type="number" min="1" style="width:5em" value=${l.qty} onInput=${(e) => patch(l.key, { qty: Number(e.target.value) })} />
      <select value=${l.unit_id} onChange=${(e) => patch(l.key, { unit_id: e.target.value })}>${l.units.map((u) => html`<option value=${u.id}>${u.nama}</option>`)}</select>
      <button class="link-danger" style="min-height:auto" onClick=${() => setLines(lines.filter((x) => x.key !== l.key))}>Hapus</button></div>`)}
    <button class="primary" disabled=${!lines.length} onClick=${save}>Simpan pesanan</button></main>`;
}
