// MS-7.1: layar penitip, barang titipan masuk, setoran, laporan per penitip.
import { h } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import htm from 'htm';
import { canCashService, recordCashService, listConsignors, upsertConsignor, receiveConsignment, consignmentOverview, consignmentReport, settleConsignment, canConsign } from './consign.js';
import { listProducts } from './products.js';
import { listProviders, upsertProvider, topUpProvider, ppobOverview } from './ppob.js';
import { settlementPreview, cashServiceEffect } from '../../../packages/shared/consign.mjs';
import { myDrawer, openSessionOf } from './drawer.js';
import { kickSync } from './sync.js';
import { parseRp } from '../../../packages/shared/rupiah.mjs';
const html = htm.bind(h);
const rp = (n) => `Rp${Number(n || 0).toLocaleString('id-ID')}`;
const say = (e) => alert(String(e?.message ?? e).replace(/^[A-Z_]+: /, ''));

export function ConsignScreen({ member, onBack }) {
  const [cons, setCons] = useState([]);
  const [products, setProducts] = useState([]);
  const [sel, setSel] = useState('');
  const [ov, setOv] = useState(null);
  const [rem, setRem] = useState({});
  const [ret, setRet] = useState({});
  const [paid, setPaid] = useState('laci');
  const [rep, setRep] = useState([]);
  const [recv, setRecv] = useState({ product: '', qty: '' });
  const load = async () => { setCons(await listConsignors()); setProducts(await listProducts()); try { setRep(await consignmentReport()); } catch { /* offline */ } };
  useEffect(() => { load(); }, []);
  useEffect(() => { setOv(null); setRem({}); setRet({}); if (sel) consignmentOverview(sel).then(setOv).catch(() => {}); }, [sel]);
  if (!canConsign(member)) return html`<main><button onClick=${onBack}>← Kembali</button><p>Menu titipan perlu izin pemilik.</p></main>`;
  const mine = products.filter((p) => p.consignor_id === sel && p.kind === 'titipan');
  const prev = ov ? settlementPreview(ov.items, rem) : null;
  const tambah = async () => { const nama = prompt('Nama penitip:'); if (!nama) return; try { const c = await upsertConsignor(member, { nama, phone_e164: prompt('Telepon (opsional):') || null }); kickSync(); await load(); setSel(c.id); } catch (e) { say(e); } };
  const terima = async () => { try { await receiveConsignment(member, { consignorId: sel, productId: recv.product, qty: Number(recv.qty) }); kickSync(); setRecv({ product: '', qty: '' }); setTimeout(load, 1200); } catch (e) { say(e); } };
  const setor = async () => {
    try {
      let sessionId = null;
      if (paid === 'laci') { const d = await myDrawer(member); sessionId = d ? (await openSessionOf(d.id))?.id ?? null : null; }
      const remaining = Object.fromEntries(prev.lines.map((l) => [l.product_id, l.sisa]));
      await settleConsignment(member, { consignorId: sel, remaining, returned: Object.fromEntries(Object.entries(ret).filter(([, v]) => Number(v) > 0).map(([k, v]) => [k, Number(v)])), paidFrom: paid, sessionId });
      kickSync(); setRem({}); setRet({}); setTimeout(() => { load(); consignmentOverview(sel).then(setOv).catch(() => {}); }, 1500);
    } catch (e) { say(e); }
  };
  return html`<main><button onClick=${onBack}>← Kembali</button><h2>Barang titipan</h2>
    <div style="display:flex;gap:8px"><select value=${sel} onChange=${(e) => setSel(e.target.value)}><option value="">pilih penitip…</option>${cons.map((c) => html`<option value=${c.id}>${c.nama}</option>`)}</select><button onClick=${tambah}>+ Penitip</button></div>
    ${sel ? html`<div style="border:1px solid var(--line);border-radius:8px;padding:8px;margin:8px 0"><strong>Terima titipan</strong>
      ${mine.length === 0 ? html`<p>Belum ada barang titipan untuk penitip ini. Buat di layar Produk (jenis "titipan", pilih penitip, isi harga setor).</p>` : html`
      <label>Barang <select value=${recv.product} onChange=${(e) => setRecv({ ...recv, product: e.target.value })}><option value="">pilih…</option>${mine.map((p) => html`<option value=${p.id}>${p.nama}</option>`)}</select></label>
      <label>Jumlah <input type="number" min="1" value=${recv.qty} onInput=${(e) => setRecv({ ...recv, qty: e.target.value })} /></label>
      <button class="primary" disabled=${!recv.product || !(Number(recv.qty) > 0)} onClick=${terima}>Catat masuk</button>`}</div>
    <div style="border:1px solid var(--line);border-radius:8px;padding:8px;margin:8px 0"><strong>Setoran (hitung sisa)</strong>
      ${!ov ? html`<p>Memuat data setoran…</p>` : ov.items.map((r) => html`<div style="margin:6px 0">${r.nama} · masuk ${r.start_qty + r.received} · tercatat laku ${r.sold_recorded} · harga setor ${rp(r.consign_price)}
        <div style="display:flex;gap:8px"><label>Sisa dihitung <input type="number" min="0" value=${rem[r.product_id] ?? ''} onInput=${(e) => setRem({ ...rem, [r.product_id]: e.target.value })} /></label>
        <label>Diretur <input type="number" min="0" value=${ret[r.product_id] ?? ''} onInput=${(e) => setRet({ ...ret, [r.product_id]: e.target.value })} /></label></div></div>`)}
      ${prev && prev.lines.length ? html`<div>${prev.lines.map((l) => html`<div>${l.nama}: terjual ${l.terjual} × = ${rp(l.jumlah)} ${l.selisih !== 0 ? html`<b style="color:var(--danger-text)">Selisih ${Math.abs(l.selisih)} pcs${l.selisih > 0 ? ' (hitungan lebih banyak dari catatan)' : ''}</b>` : null}</div>`)}
        <h3>Setoran ${rp(prev.total)}</h3>
        <label>Dibayar dari <select value=${paid} onChange=${(e) => setPaid(e.target.value)}><option value="laci">Laci</option><option value="luar">Luar laci</option></select></label>
        <button class="primary" disabled=${!prev.valid} onClick=${setor}>Bayar setoran</button>` : null}</div>` : null}
    <h3>Laporan per penitip</h3>
    ${rep.length === 0 ? html`<p>Belum ada data (atau perlu online).</p>` : html`<table style="width:100%"><tr><th>Penitip</th><th>Masuk</th><th>Terjual</th><th>Sisa</th><th>Setoran</th><th>Laba</th></tr>
      ${rep.map((r) => html`<tr><td>${r.nama}</td><td>${r.masuk}</td><td>${r.terjual}</td><td>${r.sisa}</td><td>${rp(r.setoran)}</td><td>${rp(r.laba)}</td></tr>`)}</table>`}</main>`;
}

/** FR-PPB-01 AC4/AC5: penyedia, saldo, isi saldo dari laci / luar laci. */
export function PpobScreen({ member, onBack }) {
  const [ov, setOv] = useState([]);
  const [local, setLocal] = useState([]);
  const load = async () => { setLocal(await listProviders()); try { setOv(await ppobOverview()); } catch { /* offline */ } };
  useEffect(() => { load(); }, []);
  if (!canConsign(member)) return html`<main><button onClick=${onBack}>← Kembali</button><p>Menu PPOB perlu izin pemilik.</p></main>`;
  const saldo = (id) => ov.find((x) => x.id === id);
  const tambah = async () => { const nama = prompt('Nama penyedia (mis. Agen A):'); if (!nama) return; const th = prompt('Ambang saldo rendah (Rp, boleh kosong):', ''); try { await upsertProvider(member, { nama, low_balance_threshold: th ? Number(th) : null }); kickSync(); await load(); } catch (e) { say(e); } };
  const isi = async (p) => {
    const amount = parseRp(prompt(`Isi saldo ${p.nama} (Rp):`)); if (!(amount > 0)) return;
    const fromDrawer = confirm('Diambil dari laci? (Batal = dari luar laci)');
    try {
      let sessionId = null;
      if (fromDrawer) { const d = await myDrawer(member); sessionId = d ? (await openSessionOf(d.id))?.id ?? null : null; }
      await topUpProvider(member, { providerId: p.id, amount, fromDrawer, sessionId }); kickSync(); setTimeout(load, 1500);
    } catch (e) { say(e); }
  };
  return html`<main><button onClick=${onBack}>← Kembali</button><h2>PPOB</h2>
    <button onClick=${tambah}>+ Penyedia</button>
    ${local.map((p) => html`<div style="border:1px solid var(--line);border-radius:8px;padding:8px;margin:8px 0"><strong>${p.nama}</strong>
      <div>Saldo ${saldo(p.id) ? rp(saldo(p.id).balance) : '— (perlu online)'} ${saldo(p.id)?.low ? html`<b style="color:var(--danger-text)"> · saldo menipis</b>` : null}</div>
      <button onClick=${() => isi(p)}>Isi saldo</button></div>`)}
    ${local.length === 0 ? html`<p>Belum ada penyedia.</p>` : null}</main>`;
}

/** FR-PPB-02: tarik tunai / transfer tunai. Hanya anggota berizin `cash_service` (BR-PPB-08). */
export function CashServiceScreen({ member, onBack }) {
  const [f, setF] = useState({ type: 'tarik_tunai', principal: '', admin: '' });
  if (!canCashService(member)) return html`<main><button onClick=${onBack}>← Kembali</button><p>Menu ini perlu izin.</p></main>`;
  const P = Number(f.principal) || 0, A = Number(f.admin) || 0;
  const ef = cashServiceEffect(f.type, P, A);
  const simpan = async () => {
    try {
      const d = await myDrawer(member); const s = d ? await openSessionOf(d.id) : null;
      await recordCashService(member, { type: f.type, principal: P, adminFee: A, sessionId: s?.id ?? null });
      kickSync(); setF({ ...f, principal: '', admin: '' }); alert('Tercatat.');
    } catch (e) { say(e); }
  };
  return html`<main><button onClick=${onBack}>← Kembali</button><h2>Jasa tunai</h2>
    <div style="display:flex;gap:8px">${[['tarik_tunai', 'Tarik tunai'], ['transfer_tunai', 'Transfer tunai']].map(([k, l]) => html`<button key=${k} class=${f.type === k ? 'primary' : ''} style="flex:1" onClick=${() => setF({ ...f, type: k })}>${l}</button>`)}</div>
    <label>Nominal (Rp) <input type="number" min="1" inputmode="numeric" value=${f.principal} onInput=${(e) => setF({ ...f, principal: e.target.value })} /></label>
    <label>Biaya admin (Rp) <input type="number" min="0" inputmode="numeric" value=${f.admin} onInput=${(e) => setF({ ...f, admin: e.target.value })} /></label>
    ${P > 0 ? html`<p>Laci ${ef.laci >= 0 ? 'bertambah' : 'berkurang'} <b>${rp(Math.abs(ef.laci))}</b> · pendapatan lain ${rp(ef.pendapatan)} (bukan omzet)</p>` : null}
    <button class="primary" disabled=${!(P > 0) || (f.type === 'tarik_tunai' && A > P)} onClick=${simpan}>Catat</button></main>`;
}
