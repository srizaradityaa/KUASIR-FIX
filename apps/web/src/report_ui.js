// MS-8.1 (FR-LAP-01/04): layar "Hari ini" + rekap pribadi. Online: angka server (report_today); offline: perkiraan lokal.
import { html } from 'htm/preact';
import { useState, useEffect } from 'preact/hooks';
import { db } from './db.js';
import { supabase } from './supabase.js';
import { localToday, dayKey, WARN_LABEL } from '../../../packages/shared/today.mjs';

const rp = (n) => `Rp${Number(n ?? 0).toLocaleString('id-ID')}`;

export async function loadToday(member) {
  const full = member.role === 'pemilik' || !!member.permissions?.see_reports_export;
  if (navigator.onLine) {
    try {
      const { data, error } = await Promise.resolve(supabase.rpc('report_today', { p_member: member.id, p_date: null }));
      if (!error && data) return data;
    } catch { /* jatuh ke perkiraan lokal */ }
  }
  return localToday(await db.sales.toArray(), { memberId: member.id, full, day: dayKey(new Date().toISOString()) });
}

export function TodayScreen({ member, onBack, onOpenPL }) {
  const [r, setR] = useState(null);
  useEffect(() => { loadToday(member).then(setR); }, []);
  const big = (l, v) => html`<div style="border:2px solid var(--line);border-radius:12px;padding:10px"><div style="color:var(--muted)">${l}</div><div style="font-size:1.5em;font-weight:900">${v}</div></div>`;
  return html`<main style="padding:16px;max-width:480px;margin:0 auto"><button onClick=${onBack} style="min-height:auto;border:none">← Kembali</button>
    <h2>Hari ini</h2>
    ${!r ? html`<p>Memuat…</p>` : html`
      ${r.estimate ? html`<p style="background:var(--warn);color:#0b0f1a;padding:8px;border-radius:8px;font-weight:700">Perkiraan — dihitung dari data di HP ini (sedang offline).</p>` : null}
      ${r.omzet != null ? html`<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        ${big('Omzet', rp(r.omzet))}${big('Transaksi', r.transaksi)}
        ${r.laba != null ? big('Untung', rp(r.laba)) : null}
        ${r.kasbon_baru != null ? big('Kasbon baru', rp(r.kasbon_baru)) : null}${r.kasbon_diterima != null ? big('Kasbon diterima', rp(r.kasbon_diterima)) : null}
        ${r.menipis != null ? big('Barang menipis', r.menipis) : null}
        ${big('Target', 'belum diatur')}</div>` : null}
      ${r.laci?.length ? html`<h3>Uang di laci</h3>${r.laci.map((l) => html`<div style="display:flex;justify-content:space-between"><span>${l.nama}</span><b>${rp(l.kas)}</b></div>`)}` : null}
      ${r.peringatan?.length ? html`<h3>Perlu perhatian</h3>${r.peringatan.map((w) => html`<div key=${w.kode} style="border-left:6px solid var(--warn);padding:6px 10px;margin:4px 0">${WARN_LABEL[w.kode] ?? w.kode}${w.jumlah > 1 ? ` (${w.jumlah})` : ''}</div>`)}` : null}
      <h3>Rekap saya</h3>
      <div>${r.pribadi.transaksi} transaksi · penjualan ${rp(r.pribadi.penjualan)}</div>
      ${r.pribadi.diambil_pemilik ? html`<div>Diambil pemilik ${rp(r.pribadi.diambil_pemilik)}</div>` : null}
      ${r.pribadi.ditambah_pemilik ? html`<div>Ditambah pemilik ${rp(r.pribadi.ditambah_pemilik)}</div>` : null}
      ${r.omzet != null && onOpenPL ? html`<button style="margin-top:12px;width:100%" onClick=${onOpenPL}>Laba rugi bulanan</button>` : null}`}
  </main>`;
}
