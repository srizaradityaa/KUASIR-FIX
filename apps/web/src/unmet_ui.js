import { html } from 'htm/preact';
import { useState, useEffect } from 'preact/hooks';
import { db } from './db.js';
import { uploadMedia } from './media.js';
import { suggestUnmet, recordUnmet, unmetRanking, unmetWeekly, setUnmetStatus, mergeUnmet, addToRestock } from './unmet.js';
import { tagihLink } from '../../../packages/shared/piutang.mjs';

const rp = (n) => `Rp${Number(n ?? 0).toLocaleString('id-ID')}`;
const STATUS = [['baru', 'Baru'], ['dipertimbangkan', 'Dipertimbangkan'], ['tersedia', 'Sudah tersedia'], ['ditolak', 'Ditolak']];

/** FR-DCR-01: isian "Barang dicari tidak ada" dari kasir. products = katalog lokal (produk habis bisa dipilih). */
export function UnmetForm({ member, products, onDone }) {
  const [f, setF] = useState({ nama: '', qty: '1', cust: '', price: '' });
  const [sug, setSug] = useState([]);
  const [pick, setPick] = useState(null); // { requestId } | { productId, price }
  const [file, setFile] = useState(null);
  const [msg, setMsg] = useState('');
  const habis = products.filter((p) => (p.kind ?? 'stok') === 'stok' && p.stock_qty <= 0 && f.nama.length >= 2 && p.nama.toLowerCase().includes(f.nama.toLowerCase())).slice(0, 4);
  useEffect(() => { suggestUnmet(f.nama).then(setSug); }, [f.nama]);
  const simpan = async () => {
    try {
      let photoKey = null;
      if (file && navigator.onLine) photoKey = await uploadMedia(file).catch(() => null); // shortcut: foto dilewati bila offline
      await recordUnmet(member, { nama: f.nama, qty: Number(f.qty), customerName: f.cust || null, estPrice: f.price ? Number(f.price) : null, photoKey, ...(pick ?? {}) });
      setMsg('Dicatat.'); setTimeout(onDone, 600);
    } catch (e) { setMsg(e.message); }
  };
  return html`<div role="dialog" style="position:fixed;inset:0;background:var(--bg);padding:16px;overflow:auto;z-index:50"><h2>Barang dicari tidak ada</h2>
    <label>Nama barang <input value=${f.nama} onInput=${(e) => { setF({ ...f, nama: e.target.value }); setPick(null); }} /></label>
    ${sug.length ? html`<div>Pernah dicatat: ${sug.map((r) => html`<button key=${r.id} style="min-height:auto" onClick=${() => { setF({ ...f, nama: r.nama }); setPick({ requestId: r.id }); setSug([]); }}>${r.nama}</button>`)}</div>` : null}
    ${habis.length ? html`<div>Stok habis: ${habis.map((p) => html`<button key=${p.id} style="min-height:auto" onClick=${async () => { const u = (await db.master_product_units.where('product_id').equals(p.id).toArray()).find((x) => x.is_default); setF({ ...f, nama: p.nama, price: String(u?.price ?? '') }); setPick({ productId: p.id }); }}>${p.nama}</button>`)}</div>` : null}
    <label>Jumlah <input type="number" min="1" inputmode="numeric" value=${f.qty} onInput=${(e) => setF({ ...f, qty: e.target.value })} /></label>
    <label>Nama pelanggan (opsional) <input value=${f.cust} onInput=${(e) => setF({ ...f, cust: e.target.value })} /></label>
    <label>Perkiraan harga jual (opsional) <input type="number" min="0" inputmode="numeric" value=${f.price} onInput=${(e) => setF({ ...f, price: e.target.value })} /></label>
    <label>Foto (opsional) <input type="file" accept="image/*" capture="environment" onChange=${(e) => setFile(e.target.files[0] ?? null)} /></label>
    ${msg ? html`<p role="status"><b>${msg}</b></p>` : null}
    <div style="display:flex;gap:8px"><button class="primary" style="flex:1" disabled=${!f.nama.trim() && !pick} onClick=${simpan}>Catat</button><button style="flex:1" onClick=${onDone}>Batal</button></div></div>`;
}

/** FR-DCR-02: peringkat 7/30/90 hari, status, gabung manual, jadikan produk/kulakan, WhatsApp, ringkasan mingguan. Online. */
export function UnmetScreen({ member, onBack, onMakeProduct }) {
  const [days, setDays] = useState(30);
  const [rows, setRows] = useState(null);
  const [wk, setWk] = useState(null);
  const [merge, setMerge] = useState(null);
  const [err, setErr] = useState('');
  const load = () => { setErr(''); unmetRanking(member, days).then(setRows).catch((e) => setErr(navigator.onLine ? e.message : 'Perlu koneksi internet.')); };
  useEffect(load, [days]);
  useEffect(() => { unmetWeekly(member).then(setWk).catch(() => {}); }, []);
  const act = async (fn) => { try { await fn(); load(); } catch (e) { setErr(e.message); } };
  const wa = async (r) => { for (const c of r.pelanggan.filter((x) => x.phone)) window.open(tagihLink(c.phone, `Halo ${c.nama}, ${r.nama} yang Ibu/Bapak cari sekarang sudah tersedia di toko kami.`), '_blank'); };
  return html`<main style="padding:16px;max-width:560px;margin:0 auto"><button onClick=${onBack} style="min-height:auto;border:none">← Kembali</button><h2>Barang dicari</h2>
    ${wk ? html`<p style="border:2px solid var(--line);border-radius:10px;padding:8px">Seminggu ini: perkiraan omzet hilang <b>${rp(wk.omzet_hilang)}</b>${wk.layak_kulak.length ? html`<br />Paling layak dikulak: ${wk.layak_kulak.map((x) => `${x.nama} (${x.freq}×)`).join(', ')}` : ''}</p>` : null}
    <div style="display:flex;gap:6px">${[7, 30, 90].map((d) => html`<button key=${d} class=${days === d ? 'primary' : ''} style="min-height:auto" onClick=${() => setDays(d)}>${d} hari</button>`)}</div>
    ${err ? html`<p role="alert">${err}</p>` : null}${!rows && !err ? html`<p>Memuat…</p>` : null}
    ${(rows ?? []).map((r) => html`<div key=${r.id} style="border-bottom:1px solid var(--line);padding:8px 0">
      <div style="display:flex;justify-content:space-between"><b>${r.nama}</b><span>${r.freq}× · ${r.qty} unit</span></div>
      <small>Perkiraan hilang ${rp(r.lost)}${r.pelanggan.length ? ' · ' + r.pelanggan.map((c) => c.nama).join(', ') : ''}</small>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">
        <select value=${r.status} onChange=${(e) => act(() => setUnmetStatus(member, r.id, e.target.value))}>${STATUS.map(([k, l]) => html`<option value=${k}>${l}</option>`)}</select>
        ${r.status === 'tersedia' && r.pelanggan.some((c) => c.phone) ? html`<button style="min-height:auto" onClick=${() => wa(r)}>WhatsApp pelanggan</button>` : null}
        ${r.product_id ? html`<button style="min-height:auto" onClick=${async () => { await addToRestock(r.product_id); alert('Masuk daftar kulakan.'); }}>Masukkan kulakan</button>` : html`<button style="min-height:auto" onClick=${() => onMakeProduct(r.nama)}>Jadikan produk</button>`}
        ${merge === r.id ? html`<button style="min-height:auto" onClick=${() => setMerge(null)}>Batal gabung</button>` : html`<button style="min-height:auto" onClick=${() => setMerge(r.id)}>Gabungkan…</button>`}
        ${merge && merge !== r.id ? html`<button class="primary" style="min-height:auto" onClick=${() => act(async () => { await mergeUnmet(member, merge, r.id); setMerge(null); })}>Gabung ke sini</button>` : null}</div></div>`)}
    ${rows && !rows.length ? html`<p>Belum ada catatan.</p>` : null}</main>`;
}
