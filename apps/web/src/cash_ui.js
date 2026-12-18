import { html } from 'htm/preact';
import { useState, useEffect } from 'preact/hooks';
import { db } from './db.js';
import { myDrawer, openSessionOf } from './drawer.js';
import { voidSale } from './sales.js';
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
      await recordCash(member, { kind, amount: Number(f.amount), description: f.note, expenseCategoryId: f.cat || null, approverId, targetSessionId: f.target || null });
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

/** Riwayat transaksi perangkat ini (60 hari) + Batalkan (FR-VOD-01). shortcut: hanya transaksi yang tersimpan di HP ini; riwayat lintas perangkat menunggu pull fakta. */
export function HistoryScreen({ member, onBack, onApprove, names }) {
  const [rows, setRows] = useState([]); const [msg, setMsg] = useState('');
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
      ${s.status === 'voided' ? html`<div style="color:var(--danger-text);font-weight:700">Dibatalkan oleh ${names?.[s.voided_by] ?? '—'}${s.void_approver ? `, disetujui ${names?.[s.void_approver] ?? '—'}` : ''}${s.void_reason ? ` (${s.void_reason})` : ''}</div>`
        : (hasPerm(member, 'void_return') || member.role === 'pegawai') ? html`<button onClick=${() => batal(s)} style="min-height:auto">Batalkan</button>` : null}</div>`)}</main>`;
}
