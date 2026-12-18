// MS-8.1 (FR-LAP-01/04): layar "Hari ini" + rekap pribadi. Online: angka server (report_today); offline: perkiraan lokal.
import { html } from 'htm/preact';
import { useState, useEffect } from 'preact/hooks';
import { db } from './db.js';
import { supabase } from './supabase.js';
import { localToday, dayKey, WARN_LABEL } from '../../../packages/shared/today.mjs';
import { toCsv, exportName, periodRange } from '../../../packages/shared/export.mjs';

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

const KINDS = [
  ['Penjualan', [['per_hari', 'Per hari'], ['per_jam', 'Per jam'], ['per_produk', 'Per produk'], ['per_kategori', 'Per kategori'], ['per_kasir', 'Per kasir'], ['per_metode', 'Per metode bayar'], ['margin_produk', 'Margin produk'], ['margin_kategori', 'Margin kategori'], ['terlaris', 'Terlaris'], ['stok_mati', 'Stok mati']]],
  ['Stok', [['stok', 'Nilai persediaan'], ['menipis', 'Menipis'], ['minus', 'Minus'], ['kedaluwarsa', 'Kedaluwarsa dekat'], ['dibuang', 'Dibuang'], ['retur', 'Retur'], ['opname', 'Opname'], ['mencurigakan', 'Mencurigakan'], ['wadah', 'Wadah']]],
  ['Piutang & lainnya', [['piutang', 'Piutang (umur)'], ['utang', 'Utang supplier'], ['saldo_pelanggan', 'Saldo pelanggan'], ['deposit', 'Deposit wadah'], ['titipan', 'Titipan'], ['ppob', 'PPOB'], ['pembulatan', 'Pembulatan'], ['barang_dicari', 'Barang dicari']]],
];
const PERIODS = [['hari', 'Hari ini'], ['kemarin', 'Kemarin'], ['7hari', '7 hari'], ['bulan', 'Bulan ini'], ['pilih', 'Pilih tanggal']];

/** FR-LAP-02/03: laporan detail (online) + unduh Excel(CSV)/PDF(cetak). */
export function ReportDetailScreen({ member, onBack }) {
  const [kind, setKind] = useState('per_hari');
  const [per, setPer] = useState('bulan');
  const [custom, setCustom] = useState(['', '']);
  const [r, setR] = useState(null);
  const [err, setErr] = useState('');
  const [from, to] = per === 'pilih' ? custom : periodRange(per);
  useEffect(() => {
    setR(null); setErr('');
    if (!from || !to) return;
    if (!navigator.onLine) return setErr('Laporan detail perlu koneksi internet.');
    Promise.resolve(supabase.rpc('report_detail', { p_member: member.id, p_kind: kind, p_from: from, p_to: to }))
      .then(({ data, error }) => (error ? setErr(error.message) : setR(data)));
  }, [kind, per, from, to]);
  const unduh = () => { const b = new Blob([toCsv(r.kolom, r.baris)], { type: 'text/csv;charset=utf-8' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = exportName(r.judul, from, to) + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
  const fmt = (v) => (typeof v === 'number' ? v.toLocaleString('id-ID') : v ?? '');
  return html`<main style="padding:16px;max-width:720px;margin:0 auto"><button onClick=${onBack} style="min-height:auto;border:none">← Kembali</button>
    <h2>Laporan</h2>
    <div style="display:flex;gap:6px;flex-wrap:wrap">${PERIODS.map(([k, l]) => html`<button key=${k} class=${per === k ? 'primary' : ''} style="min-height:auto" onClick=${() => setPer(k)}>${l}</button>`)}</div>
    ${per === 'pilih' ? html`<div style="display:flex;gap:8px;margin:8px 0"><input type="date" value=${custom[0]} onInput=${(e) => setCustom([e.target.value, custom[1]])} /><input type="date" value=${custom[1]} onInput=${(e) => setCustom([custom[0], e.target.value])} /></div>` : null}
    <select value=${kind} onChange=${(e) => setKind(e.target.value)} style="margin:8px 0;width:100%">${KINDS.map(([g, ks]) => html`<optgroup label=${g}>${ks.map(([k, l]) => html`<option key=${k} value=${k}>${l}</option>`)}</optgroup>`)}</select>
    ${err ? html`<p>${err}</p>` : !r ? html`<p>Memuat…</p>` : html`
      ${r.belum_sinkron.map((d) => html`<p key=${d.nama} style="background:var(--warn);color:#0b0f1a;padding:8px;border-radius:8px;font-weight:700">Data dari ${d.nama} belum masuk${d.sejak ? ' sejak ' + new Date(d.sejak).toLocaleString('id-ID') : ''}.</p>`)}
      <h3>${r.judul} <small>${from} s/d ${to}</small></h3>
      ${r.baris.length ? html`<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse"><thead><tr>${r.kolom.map((c) => html`<th style="text-align:left;border-bottom:2px solid var(--line)">${c}</th>`)}</tr></thead>
        <tbody>${r.baris.map((row, i) => html`<tr key=${i}>${row.map((v) => html`<td style="padding:4px 6px 4px 0;border-bottom:1px solid var(--line)">${fmt(v)}</td>`)}</tr>`)}</tbody></table></div>` : html`<p>Tidak ada data.</p>`}
      <div style="display:flex;gap:8px;margin-top:12px" class="no-print"><button style="flex:1" onClick=${unduh}>Unduh Excel</button><button style="flex:1" onClick=${() => window.print()}>Unduh PDF</button></div>`}
  </main>`;
}
