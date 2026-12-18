// MS-6.1: layar Supplier, Barang masuk, dan Persetujuan harga (lihat purchases.js).
import { h } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import htm from 'htm';
import { listProducts, listProductUnits, listCategories } from './products.js';
import { rollingToday, submitCount, approveCount, pendingCounts, flagDetail, flagList, setSetting, canApproveCount } from './opname.js';
import { listSuppliers, upsertSupplier, savePurchase, pendingPurchases, reviewPurchase, priceCompare, createSupplierOrder, markOrderSent, cancelSupplierOrder, listSupplierOrders, supplierOverview, paySupplier, returnToSupplier, settleSupplierReturn, openSupplierReturns } from './purchases.js';
import { getMeta } from './db.js';
import { adjustStock, containerReport, batchList, expirySoon, expiryCheck, stockCard, attentionList, canAdjustStock, ADJUST_REASONS, MOVE_LABEL } from './stock.js';
import { myDrawer, openSessionOf, drawerBalance } from './drawer.js';
import { summarize, orderMessage } from '../../../packages/shared/purchase.mjs';
import { buildRestock, restockCsv } from '../../../packages/shared/restock.mjs';
import { db } from './db.js';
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

export function PurchaseScreen({ member, onBack, order = null, preset = null }) {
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
    if (order || preset) {
      const ls = [];
      const src = order ? order.items.filter((x) => x.ordered > x.received).map((i) => ({ product_id: i.product_id, unit_id: i.unit_id, qty: i.ordered - i.received }))
        : preset;
      for (const i of src) {
        const units = await listProductUnits(i.product_id);
        ls.push({ key: crypto.randomUUID(), product_id: i.product_id, unit_id: i.unit_id, units, factor: units.find((x) => x.id === i.unit_id)?.factor ?? 1, qty: i.qty, unit_cost: 0 });
      }
      setLines(ls);
    }
  })(); }, []);

  const addLine = async (productId) => {
    if (!productId) return;
    const units = await listProductUnits(productId);
    const u = units.find((x) => x.is_purchase_unit) ?? units.find((x) => x.is_default) ?? units[0];
    if (!u) return alert('Barang ini belum punya satuan.');
    setLines([...lines, { key: crypto.randomUUID(), product_id: productId, unit_id: u.id, units, factor: u.factor, qty: 1, unit_cost: 0, expiry_date: '' }]);
  };
  const patch = (key, p) => setLines(lines.map((l) => (l.key === key ? { ...l, ...p } : l)));
  const sum = summarize(lines, { discount, shipping });
  const nama = (id) => products.find((p) => p.id === id)?.nama ?? '';
  const submit = async () => {
    const miss = lines.find((l) => products.find((p) => p.id === l.product_id)?.track_expiry && !l.expiry_date);
    if (miss) return alert(`Isi tanggal kedaluwarsa ${nama(miss.product_id)}.`); // FR-SUP-03 AC1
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
        ${products.find((p) => p.id === l.product_id)?.container_product_id ? html`<label>Wadah kosong diserahkan <input type="number" min="0" inputmode="numeric" value=${l.empty_returned ?? 0} onInput=${(e) => patch(l.key, { empty_returned: Number(e.target.value) })} /></label>` : null}
        ${products.find((p) => p.id === l.product_id)?.track_expiry ? html`<label>Kedaluwarsa <input type="date" value=${l.expiry_date} onInput=${(e) => patch(l.key, { expiry_date: e.target.value })} /></label>` : null}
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

/** FR-SUP-02 / FR-SUP-03: utang supplier (bayar gabungan, jatuh tempo H-3) dan retur + klaim. */
export function SupplierDebtScreen({ member, onBack }) {
  const [list, setList] = useState(null);
  const [sel, setSel] = useState(null);
  const [f, setF] = useState({ drawer: 0, outside: 0, owner: 0, purchaseId: '' });
  const [laci, setLaci] = useState(null);
  const [ret, setRet] = useState(null);
  const [openRets, setOpenRets] = useState([]);
  const [products, setProducts] = useState([]);
  const isOwner = member.role === 'pemilik';
  const load = async () => {
    try { setList(await supplierOverview()); setOpenRets(await openSupplierReturns()); } catch (e) { say('Perlu online: ' + e.message); setList([]); }
  };
  useEffect(() => { load(); listProducts().then(setProducts); (async () => { const d = await myDrawer(member); const b = d ? await drawerBalance(d.id) : null; setLaci(b ? { id: b.session.id, expected: b.expected } : null); })(); }, []);
  const soon = (d) => d && (new Date(d) - Date.now()) / 86400000 <= 3; // BR-BMS-07: pengingat H-3 (tampilan; notifikasi dorong menunggu penjadwal Fase 8)
  const pay = async () => {
    try {
      if (!isOwner && f.drawer > (laci?.expected ?? 0)) throw new Error(`VALIDATION_FAILED: uang laci hanya ${rp(laci?.expected ?? 0)}; sisanya tetap utang`);
      await paySupplier(member, { supplierId: sel.id, drawer: f.drawer, outside: f.outside, owner: isOwner ? f.owner : 0, purchaseId: f.purchaseId || null, sessionId: laci?.id ?? null });
      kickSync(); setSel(null); setF({ drawer: 0, outside: 0, owner: 0, purchaseId: '' }); setTimeout(load, 1500);
    } catch (e) { say(e); }
  };
  const doReturn = async () => {
    try { await returnToSupplier(member, { supplierId: ret.supplierId, claim: ret.claim, items: [{ product_id: ret.product_id, qty_base: Number(ret.qty), value: Number(ret.value) }] }); kickSync(); setRet(null); setTimeout(load, 1500); } catch (e) { say(e); }
  };
  if (ret) return html`<main><button onClick=${() => setRet(null)}>← Batal</button><h2>Retur ke supplier</h2>
    <label>Barang <select value=${ret.product_id ?? ''} onChange=${(e) => setRet({ ...ret, product_id: e.target.value })}><option value="">pilih…</option>${products.map((p) => html`<option value=${p.id}>${p.nama}</option>`)}</select></label>
    <label>Jumlah (satuan dasar) <input type="number" min="1" value=${ret.qty ?? ''} onInput=${(e) => setRet({ ...ret, qty: e.target.value })} /></label>
    <label>Nilai klaim <input type="number" min="0" value=${ret.value ?? ''} onInput=${(e) => setRet({ ...ret, value: e.target.value })} /></label>
    <label>Klaim <select value=${ret.claim} onChange=${(e) => setRet({ ...ret, claim: e.target.value })}>
      <option value="potong_utang">Potong utang</option><option value="uang_kembali">Uang kembali</option><option value="tukar_barang">Tukar barang</option></select></label>
    <button class="primary" onClick=${doReturn}>Simpan retur</button></main>`;
  if (sel) return html`<main><button onClick=${() => setSel(null)}>← Daftar</button><h2>Bayar ${sel.nama}</h2><p>Utang ${rp(sel.debt_balance)}</p>
    <label>Untuk faktur <select value=${f.purchaseId} onChange=${(e) => setF({ ...f, purchaseId: e.target.value })}><option value="">Utang terlama dulu</option>
      ${sel.debts.filter((d) => d.sisa > 0).map((d) => html`<option value=${d.purchase_id}>${new Date(d.occurred_at).toLocaleDateString('id-ID')} · sisa ${rp(d.sisa)}${d.due_date ? ` · tempo ${d.due_date}` : ''}</option>`)}</select></label>
    <label>Dari laci ${laci ? `(ada ${rp(laci.expected)})` : '(laci belum dibuka)'} <input type="number" min="0" value=${f.drawer} onInput=${(e) => setF({ ...f, drawer: Number(e.target.value) })} /></label>
    <label>Dari luar laci <input type="number" min="0" value=${f.outside} onInput=${(e) => setF({ ...f, outside: Number(e.target.value) })} /></label>
    ${isOwner ? html`<label>Dari uang pribadi (dicatat sebagai pinjaman ke usaha) <input type="number" min="0" value=${f.owner} onInput=${(e) => setF({ ...f, owner: Number(e.target.value) })} /></label>` : null}
    <p><strong>Total bayar ${rp(f.drawer + f.outside + (isOwner ? f.owner : 0))}</strong></p>
    <button class="primary" onClick=${pay}>Bayar</button></main>`;
  return html`<main><button onClick=${onBack}>← Kembali</button><h2>Utang supplier</h2>
    ${list == null ? html`<p>Memuat…</p>` : list.length === 0 ? html`<p>Tidak ada utang supplier.</p>` : list.map((s) => html`<div style="border:1px solid var(--line);border-radius:8px;padding:8px;margin:8px 0">
      <strong>${s.nama}</strong> · ${rp(s.debt_balance)}
      ${s.next_due ? html`<div style=${{ color: soon(s.next_due) ? 'var(--danger-text)' : 'var(--muted)', fontWeight: soon(s.next_due) ? 700 : 400 }}>Jatuh tempo terdekat ${s.next_due}${soon(s.next_due) ? ' (≤ 3 hari)' : ''}</div>` : null}
      <button class="primary" onClick=${() => setSel(s)}>Bayar</button>
      <button onClick=${() => setRet({ supplierId: s.id, claim: 'potong_utang' })}>Retur</button></div>`)}
    <button onClick=${() => setRet({ supplierId: (list ?? [])[0]?.id ?? '', claim: 'uang_kembali' })} disabled=${!list?.length}>Retur ke supplier</button>
    ${openRets.length ? html`<h3>Retur menunggu selesai</h3>${openRets.map((r) => html`<div>${r.supplier} · ${r.claim === 'uang_kembali' ? 'uang kembali' : 'tukar barang'} ${rp(r.value)}
      <button onClick=${async () => { await settleSupplierReturn(member, r.id, laci?.id ?? null); kickSync(); setTimeout(load, 1500); }}>Sudah diterima</button></div>`)}` : null}</main>`;
}

/** FR-KLK-01: daftar kulakan otomatis dari stok <= minimum; dihitung lokal, jalan tanpa internet. */
export function RestockScreen({ member, onBack }) {
  const [rows, setRows] = useState(null);
  const [toBuy, setToBuy] = useState(null); // preset untuk "Jadikan barang masuk"
  const [extra, setExtra] = useState([]);
  const [products, setProducts] = useState([]);
  const canEdit = member.role !== 'pegawai' && member.role !== 'pembantu'; // AC4: pegawai tanpa tombol ubah & modal
  const load = async () => {
    const [ps, units, sups] = [await db.master_products.toArray(), await db.master_product_units.toArray(), await listSuppliers()];
    setProducts(ps);
    const unitOf = (p) => units.find((u) => u.id === p.last_purchase_unit_id) ?? units.find((u) => u.product_id === p.id && u.is_purchase_unit) ?? units.find((u) => u.product_id === p.id && u.is_default);
    const auto = buildRestock(ps, unitOf).map((r) => ({ key: r.product.id, product_id: r.product.id, nama: r.product.nama, unit_id: r.unit.id, unit: r.unit.nama, factor: r.unit.factor,
      qty: r.qty, on: true, supplier_id: r.product.last_supplier_id ?? '', cost: Math.round(((r.product.current_cost_c100 ?? 0) * r.unit.factor) / 100) }));
    // MS-8.4 (BR-DCR-05): barang dicari yang dimasukkan ke kulakan.
    for (const pid of (await getMeta('kulakan_manual')) ?? []) {
      const p = ps.find((x) => x.id === pid); const us = units.filter((x) => x.product_id === pid); const u = us.find((x) => x.is_purchase_unit) ?? us.find((x) => x.is_default) ?? us[0];
      if (p && u && !auto.some((r) => r.key === pid)) auto.push({ key: pid, product_id: pid, nama: p.nama, unit_id: u.id, unit: u.nama, factor: u.factor, qty: 1, on: true, supplier_id: p.last_supplier_id ?? '', cost: Math.round(((p.current_cost_c100 ?? 0) * u.factor) / 100) });
    }
    setRows(auto.map((r) => ({ ...r, supplier: sups.find((s) => s.id === r.supplier_id)?.nama ?? 'Tanpa supplier', phone: sups.find((s) => s.id === r.supplier_id)?.phone_e164 ?? null, sales: sups.find((s) => s.id === r.supplier_id)?.sales_name ?? '' })));
  };
  useEffect(() => { load(); }, []);
  const patch = (key, p) => setRows(rows.map((r) => (r.key === key ? { ...r, ...p } : r)));
  const addManual = async (pid) => {
    if (!pid || rows.some((r) => r.key === pid)) return;
    const p = products.find((x) => x.id === pid); const units = await db.master_product_units.where('product_id').equals(pid).toArray();
    const u = units.find((x) => x.is_purchase_unit) ?? units.find((x) => x.is_default) ?? units[0]; if (!u) return;
    const sup = (await listSuppliers()).find((s) => s.id === p.last_supplier_id);
    setRows([...rows, { key: pid, product_id: pid, nama: p.nama, unit_id: u.id, unit: u.nama, factor: u.factor, qty: 1, on: true, supplier_id: p.last_supplier_id ?? '', cost: Math.round(((p.current_cost_c100 ?? 0) * u.factor) / 100), supplier: sup?.nama ?? 'Tanpa supplier', phone: sup?.phone_e164 ?? null, sales: sup?.sales_name ?? '' }]);
  };
  if (toBuy) return html`<${PurchaseScreen} member=${member} preset=${toBuy} onBack=${() => setToBuy(null)} />`;
  if (rows == null) return html`<main><p>Menghitung…</p></main>`;
  const chosen = rows.filter((r) => r.on);
  const groups = [...new Set(rows.map((r) => r.supplier))];
  const csv = () => { const b = new Blob([restockCsv(chosen.map((r) => ({ supplier: r.supplier, product: r.nama, qty: r.qty, unit: r.unit })))], { type: 'text/csv' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'daftar-kulakan.csv'; a.click(); };
  const wa = async (g) => {
    const rs = chosen.filter((r) => r.supplier === g); if (!rs.length) return;
    const toko = (await getMeta('toko_settings'))?.toko_nama ?? 'Toko';
    window.open(tagihLink(rs[0].phone, orderMessage({ toko, sales: rs[0].sales, items: rs.map((r) => ({ product: r.nama, qty: r.qty, unit: r.unit })) })), '_blank');
  };
  const jadikanPesanan = async () => {
    try {
      for (const g of groups) { const rs = chosen.filter((r) => r.supplier === g); if (rs.length) await createSupplierOrder(member, { supplierId: rs[0].supplier_id || null, lines: rs.map((r) => ({ product_id: r.product_id, unit_id: r.unit_id, qty: r.qty })) }); }
      kickSync(); alert('Pesanan dibuat. Lihat di menu Pesanan supplier.');
    } catch (e) { say(e); }
  };
  return html`<main><button onClick=${onBack}>← Kembali</button><h2>Daftar kulakan</h2>
    ${rows.length === 0 ? html`<p>Belum ada barang yang perlu dibeli.</p>` : null}
    ${groups.map((g) => html`<div style="border:1px solid var(--line);border-radius:8px;padding:8px;margin:8px 0"><strong>${g}</strong>
      ${rows.filter((r) => r.supplier === g).map((r) => html`<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        <input type="checkbox" checked=${r.on} disabled=${!canEdit} onChange=${() => patch(r.key, { on: !r.on })} />
        <span style="flex:1">${r.nama}</span>
        ${canEdit ? html`<input type="number" min="1" style="width:5em" value=${r.qty} onInput=${(e) => patch(r.key, { qty: Number(e.target.value) })} />` : html`<span>${r.qty}</span>`} ${r.unit}
        ${canEdit && r.cost ? html`<small>modal ${rp(r.cost)}</small>` : null}
        ${canEdit ? html`<button class="link-danger" style="min-height:auto" onClick=${() => setRows(rows.filter((x) => x.key !== r.key))}>Hapus</button>` : null}</div>`)}
      <button style="min-height:auto" onClick=${() => wa(g)}>WhatsApp ${g === 'Tanpa supplier' ? '' : 'ke supplier'}</button></div>`)}
    ${canEdit ? html`<label>Tambah manual <select value="" onChange=${(e) => { addManual(e.target.value); e.target.value = ''; }}><option value="">pilih barang…</option>${products.map((p) => html`<option value=${p.id}>${p.nama}</option>`)}</select></label>` : null}
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button onClick=${() => window.print()}>Cetak</button><button onClick=${csv}>Excel (CSV)</button>
      ${canEdit ? html`<button class="primary" disabled=${!chosen.length} onClick=${() => setToBuy(chosen.map((r) => ({ product_id: r.product_id, unit_id: r.unit_id, qty: r.qty })))}>Jadikan barang masuk</button>
        <button disabled=${!chosen.length} onClick=${jadikanPesanan}>Jadikan pesanan</button>` : null}</div></main>`;
}

/** FR-STK-01..03: kartu stok, penyesuaian, dan barang "Perlu dicek". */
export function StockScreen({ member, onBack }) {
  const [products, setProducts] = useState([]);
  const [pid, setPid] = useState('');
  const [card, setCard] = useState([]);
  const [att, setAtt] = useState([]);
  const [f, setF] = useState({ reason: 'rusak', qty: '', note: '' });
  const [batches, setBatches] = useState([]);
  const [wadah, setWadah] = useState([]);
  const can = canAdjustStock(member);
  const prod = products.find((p) => p.id === pid);
  const load = async () => {
    setProducts(await listProducts());
    try { setAtt(await attentionList()); } catch { /* offline */ }
    try { setWadah(await containerReport()); } catch { /* offline */ }
    if (pid) { try { setCard(await stockCard(pid)); } catch { setCard([]); } try { setBatches(await batchList(pid)); } catch { setBatches([]); } }
  };
  useEffect(() => { load(); }, [pid]);
  const apply = async (extra) => {
    try { await adjustStock(member, { productId: pid, reason: f.reason, qtyBase: Number(f.qty), note: f.note, ...extra }); kickSync(); setF({ ...f, qty: '', note: '' }); setTimeout(load, 1500); } catch (e) { say(e); }
  };
  const sesuaikan = async (p) => {
    const v = prompt(`Stok ${p.nama} sebenarnya (sekarang tercatat ${p.stock_qty}):`);
    if (v == null || v === '') return;
    try { await adjustStock(member, { productId: p.id, reason: 'koreksi', qtyBase: Number(v) - p.stock_qty, note: 'Sesuaikan stok minus' }); kickSync(); setTimeout(load, 1500); } catch (e) { say(e); }
  };
  return html`<main><button onClick=${onBack}>← Kembali</button><h2>Stok</h2>
    ${att.length ? html`<div style="background:var(--warn);color:#0b0f1a;padding:8px;border-radius:8px"><strong>Perlu dicek</strong>
      ${att.map((p) => html`<div>${p.nama}: ${p.stock_qty} ${p.base_unit ?? ''} ${can ? html`<button style="min-height:auto" onClick=${() => sesuaikan(p)}>Sesuaikan stok</button>` : null}</div>`)}</div>` : null}
    ${wadah.length ? html`<div style="border:1px solid var(--line);border-radius:8px;padding:8px;margin:8px 0"><strong>Isi ulang dan wadah</strong>
      ${wadah.map((w) => html`<div>${w.nama}: penuh ${w.penuh} · kosong ${w.kosong} · dipinjam ${w.dipinjam} · total wadah ${w.total}</div>`)}</div>` : null}
    <label>Kartu stok barang <select value=${pid} onChange=${(e) => setPid(e.target.value)}><option value="">pilih…</option>${products.map((p) => html`<option value=${p.id}>${p.nama}</option>`)}</select></label>
    ${prod && can ? html`<div style="border:1px solid var(--line);border-radius:8px;padding:8px;margin:8px 0"><strong>Penyesuaian ${prod.nama}</strong>
      <label>Alasan <select value=${f.reason} onChange=${(e) => setF({ ...f, reason: e.target.value })}>${Object.entries(ADJUST_REASONS).map(([k, v]) => html`<option value=${k}>${v}</option>`)}</select></label>
      <label>Jumlah (satuan dasar) <input type="number" min="1" value=${f.qty} onInput=${(e) => setF({ ...f, qty: e.target.value })} /></label>
      <label>Catatan <input value=${f.note} onInput=${(e) => setF({ ...f, note: e.target.value })} /></label>
      <button class="primary" disabled=${!(Number(f.qty) > 0)} onClick=${() => apply({})}>Simpan penyesuaian</button></div>` : null}
    ${batches.length ? html`<div style="border:1px solid var(--line);border-radius:8px;padding:8px;margin:8px 0"><strong>Batch (keluar lebih dulu yang paling dekat kedaluwarsa)</strong>
      ${batches.map((b) => html`<div>${b.expiry_date ? new Date(b.expiry_date).toLocaleDateString('id-ID') : 'tanpa tanggal'}: sisa ${b.qty_remaining}
        ${can && b.qty_remaining > 0 && b.expiry_date && new Date(b.expiry_date) <= new Date() ? html`<button style="min-height:auto" onClick=${() => { setF({ ...f, reason: 'kedaluwarsa' }); adjustStock(member, { productId: pid, reason: 'kedaluwarsa', qtyBase: b.qty_remaining, batchId: b.id, note: 'Buang batch kedaluwarsa' }).then(() => { kickSync(); setTimeout(load, 1500); }).catch(say); }}>Buang</button>` : null}</div>`)}</div>` : null}
    ${pid ? html`<table style="width:100%"><tr><th>Waktu</th><th>Jenis</th><th>Jumlah</th><th>Oleh</th><th>Alasan</th></tr>
      ${card.map((m) => html`<tr><td>${new Date(m.occurred_at).toLocaleString('id-ID')}</td><td>${MOVE_LABEL[m.type] ?? m.type}</td><td style=${{ color: m.qty_base < 0 ? 'var(--danger-text)' : 'inherit' }}>${m.qty_base > 0 ? '+' : ''}${m.qty_base}</td><td>${m.member ?? '—'}</td><td>${m.reason ?? ''}</td></tr>`)}</table>
      ${card.length === 0 ? html`<p>Belum ada mutasi (atau perlu online).</p>` : null}` : null}</main>`;
}

/** FR-STK-04 / FR-STK-06: opname (bergilir / per kategori), persetujuan, dan tanda selisih mencurigakan. */
export function OpnameScreen({ member, onBack }) {
  const [mode, setMode] = useState('bergilir');
  const [cats, setCats] = useState([]);
  const [cat, setCat] = useState('');
  const [rows, setRows] = useState([]);
  const [vals, setVals] = useState({});
  const [pend, setPend] = useState(null);
  const [flags, setFlags] = useState([]);
  const [detail, setDetail] = useState(null);
  const blind = !canApproveCount(member); // BR-STK-05: pegawai menghitung buta
  const loadRows = async () => {
    setVals({});
    if (mode === 'bergilir') setRows(await rollingToday());
    else setRows(cat ? (await listProducts()).filter((p) => p.category_id === cat) : []);
  };
  useEffect(() => { listCategories().then(setCats); flagList().then(setFlags).catch(() => {}); }, []);
  useEffect(() => { loadRows(); }, [mode, cat]);
  const submit = async () => {
    const items = rows.filter((p) => vals[p.id] !== undefined && vals[p.id] !== '').map((p) => ({ product_id: p.id, counted_qty: Number(vals[p.id]) }));
    try { await submitCount(member, { scope: mode === 'bergilir' ? 'bergilir' : 'kategori', categoryId: mode === 'kategori' ? cat : null, items }); kickSync(); alert(blind ? 'Terkirim. Hasil berlaku setelah disetujui pemilik.' : 'Opname tersimpan.'); setVals({}); } catch (e) { say(e); }
  };
  const loadPending = async () => { const pin = prompt('PIN Anda:'); if (!pin) return; try { setPend(await pendingCounts(member, pin)); } catch (e) { say(e); } };
  const showDetail = async (p) => { const pin = prompt('PIN Anda:'); if (!pin) return; try { setDetail({ p, d: await flagDetail(member, pin, p.id) }); } catch (e) { say(e); } };
  const setThr = async () => {
    const v = prompt('Ambang nilai selisih mencurigakan (Rp):'); if (v == null || v === '') return;
    const pin = prompt('PIN pemilik:'); if (!pin) return;
    try { await setSetting(member, pin, 'suspicious_value_threshold', Number(v)); alert('Ambang diperbarui.'); } catch (e) { say(e); }
  };
  if (detail) return html`<main><button onClick=${() => setDetail(null)}>← Kembali</button><h2>Tanda ${detail.d?.level} · ${detail.p.nama}</h2>
    ${detail.d ? html`<p>Kejadian ${detail.d.occurrences} · total selisih ${detail.d.total_difference} · nilai ${rp(detail.d.total_value)} · ambang ${rp(detail.d.threshold)}</p>
      <p>Tren selisih: ${detail.d.trend.join(', ')}</p><p><strong>Kemungkinan penyebab (saran, bukan tuduhan):</strong></p><ul>${detail.d.causes.map((c) => html`<li>${c}</li>`)}</ul><p>${detail.d.advice}</p>
      ${detail.d.by_member ? html`<p><strong>Per penjaga (hanya pemilik)</strong></p>${detail.d.by_member.map((m) => html`<div>${m.member ?? '—'}: ${m.difference} (${rp(m.value)})</div>`)}` : null}` : html`<p>Tanda sudah tidak berlaku.</p>`}</main>`;
  return html`<main><button onClick=${onBack}>← Kembali</button><h2>Opname</h2>
    <div><button class=${mode === 'bergilir' ? 'primary' : ''} onClick=${() => setMode('bergilir')}>Bergilir hari ini</button>
      <button class=${mode === 'kategori' ? 'primary' : ''} onClick=${() => setMode('kategori')}>Per kategori</button></div>
    ${mode === 'kategori' ? html`<label>Kategori <select value=${cat} onChange=${(e) => setCat(e.target.value)}><option value="">pilih…</option>${cats.map((c) => html`<option value=${c.id}>${c.nama}</option>`)}</select></label>` : null}
    ${rows.length === 0 ? html`<p>Tidak ada barang.</p>` : rows.map((p) => html`<div style="display:flex;gap:8px;align-items:center"><span style="flex:1">${p.nama}${p.suspicion_level ? ` ⚠ ${p.suspicion_level}` : ''}${blind ? '' : ` (sistem ${p.stock_qty ?? 0})`}</span>
      <input type="number" min="0" style="width:6em" placeholder="hitung" value=${vals[p.id] ?? ''} onInput=${(e) => setVals({ ...vals, [p.id]: e.target.value })} /> ${p.base_unit ?? ''}</div>`)}
    <button class="primary" disabled=${!Object.values(vals).some((v) => v !== '')} onClick=${submit}>Kirim hasil hitung</button>
    ${canApproveCount(member) ? html`<h3>Menunggu persetujuan</h3><button onClick=${loadPending}>Muat daftar</button>
      ${pend ? (pend.length === 0 ? html`<p>Tidak ada.</p>` : pend.map((c) => html`<div style="border:1px solid var(--line);border-radius:8px;padding:8px;margin:8px 0"><strong>${c.by}</strong> · ${c.scope}
        ${c.items.map((i) => html`<div>${i.product}: hitung ${i.counted} / sistem ${i.system} (${i.difference > 0 ? '+' : ''}${i.difference})</div>`)}
        <button class="primary" onClick=${async () => { await approveCount(member, c.id); kickSync(); setPend(pend.filter((x) => x.id !== c.id)); }}>Setujui</button></div>`)) : null}
      ${member.role === 'pemilik' ? html`<button onClick=${setThr}>Ubah ambang selisih</button>` : null}` : null}
    ${flags.length ? html`<h3>Selisih stok mencurigakan</h3>${flags.map((p) => html`<div>${p.nama}: <strong>${p.level}</strong> <button style="min-height:auto" onClick=${() => showDetail(p)}>Detail</button></div>`)}` : null}</main>`;
}

/** FR-SUP-03 AC3: batch yang hampir kedaluwarsa muncul di beranda; pemilik dapat pengingat (TS-STK-15). */
export function ExpiryBanner({ member }) {
  const [list, setList] = useState([]);
  useEffect(() => { (async () => { try { if (member?.role === 'pemilik') await expiryCheck(); setList(await expirySoon()); } catch { /* offline */ } })(); }, []);
  return list.length ? html`<div style="background:var(--warn);color:#0b0f1a;padding:8px 16px;font-weight:700">Segera kedaluwarsa: ${list.map((b) => `${b.nama} (${b.qty_remaining}, ${new Date(b.expiry_date).toLocaleDateString('id-ID')})`).join(', ')}</div>` : null;
}
