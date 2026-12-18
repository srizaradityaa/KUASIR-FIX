import { html } from 'htm/preact';
import { useState, useEffect } from 'preact/hooks';
import { db } from './db.js';
import { ownerBook, ownerAdd, ownerOverview, OWNER_TYPES } from './owner.js';
import { myDrawer, openSessionOf } from './drawer.js';
import { voidSale, returnSale } from './sales.js';
import { getSettings } from './drawer.js';
import { returnable, remainingQty, refundAmount, overTimeLimit } from '../../../packages/shared/retur.mjs';
import { CASH_KINDS, visibleKinds, needsApproval, hasPerm } from '../../../packages/shared/cashbook.mjs';
import { listExpenseCategories, addExpenseCategory, transferTargets, recordCash, profitLoss } from './cashbook.js';

const rp = (n) => `Rp${Number(n ?? 0).toLocaleString('id-ID')}`;

/** FR-KSK-01: tombol sesuai izin; onApprove(permKey,label) -> id penyetuju | null (PIN, dari main.js). */
export function CashBookScreen({ member, onBack, onApprove }) {
  const [kind, setKind] = useState(null);
  const [f, setF] = useState({ amount: '', note: '', cat: '', target: '' });
  const [cats, setCats] = useState([]);
  const [targets, setTargets] = useState([]);
  const [msg, setMsg] = useState('');
  useEffect(() => { listExpenseCategories().then(setCats); transferTargets(member).then(setTargets); }, []);
  const pick = (k) => { setKind(k); setMsg(''); setF({ amount: '', note: '', cat: '', target: '' }); };
  const simpan = async () => {
    try {
      let approverId = null;
      if (needsApproval(member, kind)) { approverId = await onApprove(CASH_KINDS[kind].perm === 'cash_in_transfer' ? 'cash_in_transfer' : 'owner_entries', CASH_KINDS[kind].label); if (!approverId) return; }
      await recordCash(member, { kind, amount: Number(f.amount), description: f.note, expenseCategoryId: f.cat || null, approverId, targetSessionId: f.target || null, fromSessionId: kind === 'ambil_pemilik' ? (f.target || null) : null, ownerType: kind === 'ambil_pemilik' ? (f.otype || 'ambil_pribadi') : null });
      setMsg('Tercatat.'); setKind(null);
    } catch (e) { setMsg(e.message); }
  };
  const tambahKategori = async () => { const n = prompt('Nama kategori baru:'); if (n) { const c = await addExpenseCategory(member, n); setCats(await listExpenseCategories()); setF({ ...f, cat: c.id }); } };
  const kinds = visibleKinds(member);
  return html`<main style="padding:16px;max-width:480px;margin:0 auto"><button onClick=${onBack} style="min-height:auto;border:none">← Kembali</button>
    <h2>Uang laci</h2>
    <p style="color:var(--muted)">Tukar receh dengan orang lain tidak perlu dicatat.</p>
    ${!kind ? html`<div style="display:grid;gap:8px">${kinds.map((k) => html`<button key=${k} onClick=${() => pick(k)}>${CASH_KINDS[k].label}</button>`)}</div>` : html`
      <h3>${CASH_KINDS[kind].label}</h3>
      <label>Nominal (Rp) <input type="number" min="1" inputmode="numeric" value=${f.amount} onInput=${(e) => setF({ ...f, amount: e.target.value })} /></label>
      ${kind === 'operasional' ? html`<label>Kategori <select value=${f.cat} onChange=${(e) => setF({ ...f, cat: e.target.value })}><option value="">Pilih…</option>${cats.map((c) => html`<option key=${c.id} value=${c.id}>${c.nama}</option>`)}</select></label>
        <button onClick=${tambahKategori} style="min-height:auto">+ Kategori baru</button>` : null}
      ${kind === 'ambil_pemilik' ? html`<label>Dari laci <select value=${f.target} onChange=${(e) => setF({ ...f, target: e.target.value })}><option value="">Laci saya</option>${targets.map((t) => html`<option key=${t.session.id} value=${t.session.id}>${t.drawer.nama}</option>`)}</select></label>
        <label>Jenis <select value=${f.otype ?? 'ambil_pribadi'} onChange=${(e) => setF({ ...f, otype: e.target.value })}><option value="ambil_pribadi">Pengambilan pribadi</option><option value="gaji">Gaji pemilik</option></select></label>` : null}
      ${kind === 'pindah' ? html`<label>Ke laci <select value=${f.target} onChange=${(e) => setF({ ...f, target: e.target.value })}><option value="">Pilih…</option>${targets.map((t) => html`<option key=${t.session.id} value=${t.session.id}>${t.drawer.nama}</option>`)}</select></label>
        ${targets.length === 0 ? html`<small>Belum ada laci lain yang terbuka.</small>` : null}` : null}
      <label>Keterangan <input value=${f.note} onInput=${(e) => setF({ ...f, note: e.target.value })} /></label>
      ${needsApproval(member, kind) ? html`<small>Perlu persetujuan PIN.</small>` : null}
      <div style="display:flex;gap:8px;margin-top:8px"><button class="primary" style="flex:1" disabled=${!(Number(f.amount) > 0)} onClick=${simpan}>Catat</button><button style="flex:1" onClick=${() => setKind(null)}>Batal</button></div>`}
    ${msg ? html`<p>${msg}</p>` : null}</main>`;
}

/** FR-KSK-02 AC1: laba rugi bulanan (butuh online). */
export function ProfitLossScreen({ onBack }) {
  const now = new Date(); const pad = (n) => String(n).padStart(2, '0');
  const [ym, setYm] = useState(`${now.getFullYear()}-${pad(now.getMonth() + 1)}`);
  const [r, setR] = useState(null); const [err, setErr] = useState('');
  useEffect(() => {
    const [y, m] = ym.split('-').map(Number); const last = new Date(y, m, 0).getDate();
    setR(null); setErr('');
    profitLoss(`${ym}-01`, `${ym}-${pad(last)}`).then(setR).catch((e) => setErr(e.message || 'Perlu koneksi internet'));
  }, [ym]);
  const row = (l, v, b) => html`<div style="display:flex;justify-content:space-between;padding:4px 0;${b ? 'font-weight:900;border-top:2px solid var(--line)' : ''}"><span>${l}</span><span>${rp(v)}</span></div>`;
  return html`<main style="padding:16px;max-width:480px;margin:0 auto"><button onClick=${onBack} style="min-height:auto;border:none">← Kembali</button>
    <h2>Laba rugi</h2><input type="month" value=${ym} onInput=${(e) => e.target.value && setYm(e.target.value)} />
    ${err ? html`<p>${err}</p>` : null}${!r && !err ? html`<p>Memuat…</p>` : null}
    ${r ? html`${row('Omzet', r.omzet)}${row('Laba kotor', r.laba_kotor)}
      ${r.operasional.map((o) => row('− ' + o.nama, o.jumlah))}${row('Pengeluaran operasional', r.operasional_total)}
      ${row('Kerugian (buang, pemutihan)', r.kerugian)}${row('+ Pendapatan lain', r.pendapatan_lain)}
      ${r.biaya_promosi ? row('− Biaya promosi', r.biaya_promosi) : null}${r.potongan_kecil ? row('− Potongan kecil', r.potongan_kecil) : null}
      ${row('Laba bersih', r.laba_bersih, true)}` : null}</main>`;
}

/** FR-RTR-01 AC1: baris dengan − / + (maks. sisa), kondisi rak/rusak, tujuan uang. */
function ReturPanel({ member, sale, onDone, onApprove }) {
  const [items, setItems] = useState([]); const [sel, setSel] = useState({}); const [reason, setReason] = useState('');
  const [to, setTo] = useState('tunai'); const [days, setDays] = useState(7); const [msg, setMsg] = useState('');
  useEffect(() => { db.sale_items.where('sale_id').equals(sale.id).toArray().then((l) => setItems(l.filter(returnable))); getSettings().then((c) => setDays(c.return_days ?? 7)); }, []);
  const set = (it, patch) => setSel({ ...sel, [it.id]: { qty: 0, condition: 'rak', ...sel[it.id], ...patch } });
  const total = items.reduce((a, it) => a + (sel[it.id]?.qty ? refundAmount(it, sale, sel[it.id].qty) : 0), 0);
  const over = overTimeLimit(sale, days);
  const kirim = async () => {
    try {
      if (!reason.trim()) { setMsg('Alasan wajib.'); return; }
      const approverId = await onApprove('void_return', over ? 'Retur lewat batas waktu' : 'Retur barang'); if (!approverId) return;
      const drawer = await myDrawer(member); const sess = drawer ? await openSessionOf(drawer.id) : null;
      await returnSale(member, sale, items, sel, { reason, approverId: approverId === member.id ? null : approverId, refundTo: to, sessionId: sess?.id });
      onDone();
    } catch (e) { setMsg(e.message); }
  };
  return html`<div style="border:2px solid var(--line);border-radius:12px;padding:12px;margin-top:8px">
    ${over ? html`<div style="font-weight:700;color:var(--danger-text)">Lewat batas retur (${days} hari) — perlu anggota berizin.</div>` : null}
    ${items.map((it) => html`<div key=${it.id} style="display:flex;align-items:center;gap:6px;padding:4px 0">
      <span style="flex:1">${it.free_name ?? it.product_id?.slice(0, 6)} · sisa ${remainingQty(it)}</span>
      <button disabled=${!(sel[it.id]?.qty > 0)} onClick=${() => set(it, { qty: sel[it.id].qty - 1 })} style="min-height:auto">−</button>
      <b>${sel[it.id]?.qty ?? 0}</b>
      <button disabled=${(sel[it.id]?.qty ?? 0) >= remainingQty(it)} onClick=${() => set(it, { qty: (sel[it.id]?.qty ?? 0) + 1 })} style="min-height:auto">+</button>
      <select value=${sel[it.id]?.condition ?? 'rak'} onChange=${(e) => set(it, { condition: e.target.value })}><option value="rak">Ke rak</option><option value="rusak">Rusak</option></select></div>`)}
    <label>Uang kembali <select value=${to} onChange=${(e) => setTo(e.target.value)}><option value="tunai">Tunai dari laci</option>${sale.customer_id ? html`<option value="saldo">Ke saldo pelanggan</option>` : null}</select></label>
    <input placeholder="Alasan" value=${reason} onInput=${(e) => setReason(e.target.value)} style="width:100%" />
    <div style="font-weight:900;margin:6px 0">Nilai retur ${rp(total)}</div>${msg ? html`<p>${msg}</p>` : null}
    <div style="display:flex;gap:8px"><button class="primary" style="flex:1" disabled=${!(total > 0)} onClick=${kirim}>Retur</button><button style="flex:1" onClick=${onDone}>Batal</button></div></div>`;
}

/** Riwayat transaksi perangkat ini (60 hari) + Batalkan (FR-VOD-01). shortcut: hanya transaksi yang tersimpan di HP ini; riwayat lintas perangkat menunggu pull fakta. */
export function HistoryScreen({ member, onBack, onApprove, names }) {
  const [rows, setRows] = useState([]); const [msg, setMsg] = useState(''); const [retur, setRetur] = useState(null);
  const load = async () => setRows((await db.sales.toArray()).filter((s) => s.kind === 'jual').sort((a, b) => b.occurred_at.localeCompare(a.occurred_at)).slice(0, 100));
  useEffect(() => { load(); }, []);
  const batal = async (s) => {
    try {
      const reason = prompt(`Alasan membatalkan ${s.receipt_no}:`); if (!reason?.trim()) return;
      const approverId = await onApprove('void_return', 'Batalkan transaksi'); if (!approverId) return;
      const drawer = await myDrawer(member); const sess = drawer ? await openSessionOf(drawer.id) : null;
      await voidSale(member, s, { reason, approverId: approverId === member.id ? null : approverId, sessionId: sess?.id });
      setMsg('Dibatalkan.'); await load();
    } catch (e) { setMsg(e.message); }
  };
  return html`<main style="padding:16px;max-width:480px;margin:0 auto"><button onClick=${onBack} style="min-height:auto;border:none">← Kembali</button>
    <h2>Riwayat transaksi</h2>${msg ? html`<p>${msg}</p>` : null}
    ${rows.length === 0 ? html`<p style="color:var(--muted)">Belum ada transaksi di HP ini.</p>` : null}
    ${rows.map((s) => html`<div key=${s.id} style="border-top:1px solid var(--line);padding:8px 0">
      <div style="display:flex;justify-content:space-between"><b>${s.receipt_no}</b><span>${rp(s.total)}</span></div>
      <small>${new Date(s.occurred_at).toLocaleString('id-ID')}</small>
      ${s.has_return ? html`<div style="font-weight:700">Ada retur</div>` : null}
      ${retur === s.id ? html`<${ReturPanel} member=${member} sale=${s} onApprove=${onApprove} onDone=${() => { setRetur(null); load(); }} />` : null}
      ${s.status === 'voided' ? html`<div style="color:var(--danger-text);font-weight:700">Dibatalkan oleh ${names?.[s.voided_by] ?? '—'}${s.void_approver ? `, disetujui ${names?.[s.void_approver] ?? '—'}` : ''}${s.void_reason ? ` (${s.void_reason})` : ''}</div>`
        : (hasPerm(member, 'void_return') || member.role === 'pegawai') ? html`<div style="display:flex;gap:8px"><button onClick=${() => setRetur(s.id)} style="min-height:auto">Retur barang</button>${s.has_return ? null : html`<button onClick=${() => batal(s)} style="min-height:auto">Batalkan</button>`}</div>` : null}</div>`)}</main>`;
}

/** FR-PMK-01: hanya pemilik; PIN diminta tiap dibuka dan diperiksa server (BR-ROL-08). Tak ada data pos pemilik di perangkat. */
export function OwnerScreen({ member, onBack }) {
  const now = new Date(); const [ym, setYm] = useState(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);
  const [pin, setPin] = useState(''); const [open, setOpen] = useState(false); const [book, setBook] = useState(null); const [msg, setMsg] = useState('');
  const [f, setF] = useState({ type: 'ambil_pribadi', amount: '', note: '', laci: false }); const [ov, setOv] = useState(null);
  if (member.role !== 'pemilik') return html`<main><button onClick=${onBack}>← Kembali</button><p>Menu ini khusus pemilik.</p></main>`;
  const muat = async (p = pin, m = ym) => { try { setBook(await ownerBook(member, p, m)); setOv(await ownerOverview(member, p)); setOpen(true); setMsg(''); } catch (e) { setMsg(e.message); } };
  const catat = async () => {
    try {
      const drawer = f.laci ? await myDrawer(member) : null; const sess = drawer ? await openSessionOf(drawer.id) : null;
      if (f.laci && !sess) { setMsg('Laci belum dibuka.'); return; }
      await ownerAdd(member, pin, { type: f.type, amount: Number(f.amount), note: f.note, sessionId: sess?.id ?? null });
      setF({ ...f, amount: '', note: '' }); await muat();
    } catch (e) { setMsg(e.message); }
  };
  if (!open) return html`<main style="padding:16px;max-width:480px;margin:0 auto"><button onClick=${onBack} style="min-height:auto;border:none">← Kembali</button>
    <h2>Uang pribadi</h2><p>Masukkan PIN pemilik. Perlu koneksi internet.</p>
    <input type="password" inputmode="numeric" value=${pin} onInput=${(e) => setPin(e.target.value)} style="font-size:1.4em" />
    ${msg ? html`<p>${msg}</p>` : null}<button class="primary" style="width:100%" disabled=${!pin} onClick=${() => muat()}>Buka</button></main>`;
  return html`<main style="padding:16px;max-width:480px;margin:0 auto"><button onClick=${onBack} style="min-height:auto;border:none">← Kembali</button>
    <h2>Uang pribadi</h2>
    ${ov ? html`<div style="border:2px solid var(--line);border-radius:12px;padding:12px;margin-bottom:8px">
      <div style="color:var(--muted)">Aman diambil bulan ini</div>
      <div style="font-size:1.8em;font-weight:900;color:var(--money)">${rp(ov.aman)}</div>
      ${ov.aman === 0 ? html`<small>Belum ada yang aman diambil bulan ini.</small>` : null}
      <small style="display:block">Laba bersih ${rp(ov.laba_bersih)} − utang supplier jatuh tempo ${rp(ov.utang_jatuh_tempo)} − daftar kulakan ${rp(ov.kulakan)} − sudah diambil ${rp(ov.ambil)} (pribadi + gaji). Konsumsi barang sendiri ${rp(ov.konsumsi)} tidak ikut.</small>
      <div style="margin-top:6px">Kas tunai di laci <b>${rp(ov.kas_laci)}</b> · Kasbon belum tertagih <b>${rp(ov.kasbon)}</b></div>
      ${ov.aman > ov.kas_laci ? html`<div style="font-weight:700">Sebagian untung ada di kasbon atau rekening, bukan di laci.</div>` : null}
      ${ov.ambil_melebihi_laba ? html`<div style="background:var(--warn);color:#0b0f1a;padding:8px;border-radius:8px;margin-top:6px">Pengambilan bulan ini lebih besar dari laba. Modal usaha mulai berkurang.</div>` : null}
      <${ModalChart} series=${ov.modal} /></div>` : null}
    <input type="month" value=${ym} onInput=${(e) => { if (e.target.value) { setYm(e.target.value); muat(pin, e.target.value); } }} />
    ${Object.entries(OWNER_TYPES).map(([k, l]) => html`<div key=${k} style="display:flex;justify-content:space-between"><span>${l}</span><b>${rp(book?.totals?.[k] ?? 0)}</b></div>`)}
    <h3>Catat</h3>
    <select value=${f.type} onChange=${(e) => setF({ ...f, type: e.target.value })}>${Object.entries(OWNER_TYPES).map(([k, l]) => html`<option key=${k} value=${k}>${l}</option>`)}</select>
    <input type="number" min="1" inputmode="numeric" placeholder="Nominal (Rp)" value=${f.amount} onInput=${(e) => setF({ ...f, amount: e.target.value })} />
    <input placeholder="Catatan" value=${f.note} onInput=${(e) => setF({ ...f, note: e.target.value })} />
    ${f.type !== 'konsumsi' ? html`<label><input type="checkbox" checked=${f.laci} onChange=${(e) => setF({ ...f, laci: e.target.checked })} /> Lewat laci saya (uang laci ikut berubah)</label>` : html`<small>Dinilai harga modal; mencatat lewat Ubah stok > konsumsi.</small>`}
    ${msg ? html`<p>${msg}</p>` : null}<button class="primary" style="width:100%" disabled=${!(Number(f.amount) > 0) || f.type === 'konsumsi'} onClick=${catat}>Catat</button>
    <h3>Riwayat</h3>${(book?.entries ?? []).map((e) => html`<div key=${e.id} style="border-top:1px solid var(--line);padding:4px 0">${new Date(e.occurred_at).toLocaleDateString('id-ID')} · ${OWNER_TYPES[e.type]} · <b>${rp(e.amount)}</b>${e.note ? ` · ${e.note}` : ''}${e.from_laci ? ' · lewat laci' : ''}</div>`)}</main>`;
}

/** FR-PMK-02 AC4: modal usaha 12 bulan terakhir (batang; negatif ke bawah). */
function ModalChart({ series }) {
  const max = Math.max(1, ...series.map((s) => Math.abs(s.modal)));
  return html`<div style="margin-top:8px"><small>Modal usaha 12 bulan</small><div style="display:flex;align-items:center;gap:2px;height:80px">
    ${series.map((s) => html`<div key=${s.ym} title=${`${s.ym}: ${rp(s.modal)}`} style=${`flex:1;height:${Math.max(2, Math.round(Math.abs(s.modal) / max * 70))}px;background:${s.modal < 0 ? 'var(--danger-text)' : 'var(--money)'};align-self:${s.modal < 0 ? 'flex-end' : 'flex-start'}`}></div>`)}</div></div>`;
}
