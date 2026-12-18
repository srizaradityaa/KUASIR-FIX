// MS-8.1 (FR-LAP-01/04): layar "Hari ini" + rekap pribadi. Online: angka server (report_today); offline: perkiraan lokal.
import { html } from 'htm/preact';
import { useState, useEffect } from 'preact/hooks';
import { db, getMeta, setMeta } from './db.js';
import { supabase } from './supabase.js';
import { localToday, dayKey, WARN_LABEL } from '../../../packages/shared/today.mjs';
import { pickTarget, progress, endOfDay } from '../../../packages/shared/target.mjs';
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

const rpc = (fn, args) => Promise.resolve(supabase.rpc(fn, args)).then(({ data, error }) => { if (error) throw error; return data; });
const METRIC = { omzet: 'Omzet', laba_kotor: 'Laba kotor', transaksi: 'Transaksi' };

/** Indikator target (BR-TGT-04). Online: hitung dari server & simpan; offline: tampil hasil terakhir berlabel. */
async function loadTargetBars(member) {
  try {
    const [targets, pr] = await Promise.all([rpc('targets_list', { p_member: member.id }), rpc('target_progress', { p_member: member.id, p_date: null })]);
    const bars = []; for (const period of ['hari', 'bulan']) for (const m of Object.keys(METRIC)) {
      const tg = pickTarget(targets, m, period, pr.date); const actual = pr[period]?.[m];
      if (tg && actual != null) bars.push({ label: `${METRIC[m]} ${period === 'hari' ? 'hari ini' : 'bulan ini'}`, actual, target: tg.value, m, period });
    }
    await setMeta('target_cache', { at: new Date().toISOString(), bars });
    return { bars, cached: false };
  } catch { const c = await getMeta('target_cache'); return { bars: c?.bars ?? [], cached: !!c, at: c?.at }; }
}
const WARNA = { hijau: '#2e7d32', kuning: '#f9a825', merah: '#c62828' };

export function TodayScreen({ member, onBack, onOpenPL }) {
  const [r, setR] = useState(null);
  const [tb, setTb] = useState(null);
  const full = member.role === 'pemilik' || !!member.permissions?.see_reports_export;
  useEffect(() => { loadToday(member).then(setR); if (full) loadTargetBars(member).then(setTb); }, []);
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
        </div>` : null}
      ${tb?.bars?.length ? html`<h3>Target${tb.cached ? ' (terakhir diketahui)' : ''}</h3>${tb.bars.map((b) => { const p = progress(b.actual, b.target); return html`<div key=${b.label} style="margin:6px 0"><div style="display:flex;justify-content:space-between"><span>${b.label}</span><b style=${'color:' + WARNA[p.warna]}>${p.teks}</b></div><div style="height:10px;background:var(--line);border-radius:5px"><div style=${'height:10px;border-radius:5px;width:' + Math.min(p.pct, 100) + '%;background:' + WARNA[p.warna]}></div></div>${b.period === 'hari' ? html`<small>${endOfDay(b.actual, b.target)}</small>` : null}</div>`; })}` : null}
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

const DAYT = [['biasa', 'Hari biasa'], ['akhir_pekan', 'Akhir pekan'], ['musim', 'Musim ramai']];
const PER = [['hari', 'Per hari'], ['bulan', 'Per bulan']];

/** FR-TGT-01: pemilik mengatur/mematikan target; "Sarankan" dari rata-rata 4 minggu. Perlu online. */
export function TargetsScreen({ member, onBack }) {
  const [rows, setRows] = useState(null);
  const [f, setF] = useState({ metric: 'omzet', period: 'hari', day_type: 'biasa', value: '', from: '', to: '' });
  const [err, setErr] = useState('');
  const load = () => rpc('targets_list', { p_member: member.id }).then(setRows).catch((e) => setErr(e.message || 'Perlu koneksi internet'));
  useEffect(() => { load(); }, []);
  const save = async (extra = {}) => { try { setErr(''); await rpc('target_upsert', { p_member: member.id, p_id: extra.id ?? null, p_metric: extra.metric ?? f.metric, p_period: extra.period ?? f.period, p_day_type: extra.day_type ?? f.day_type, p_from: (extra.season_from ?? f.from) || null, p_to: (extra.season_to ?? f.to) || null, p_value: Number(extra.value ?? f.value), p_active: extra.active ?? true }); setF({ ...f, value: '' }); load(); } catch (e) { setErr(e.message); } };
  const saran = async () => { try { const d = new Date(); const v = await rpc('target_suggest', { p_member: member.id, p_metric: f.metric, p_date: dayKey(d.toISOString()) }); if (v) setF({ ...f, value: String(v) }); else setErr('Belum cukup data 4 minggu terakhir.'); } catch (e) { setErr(e.message); } };
  return html`<main style="padding:16px;max-width:480px;margin:0 auto"><button onClick=${onBack} style="min-height:auto;border:none">← Kembali</button>
    <h2>Target</h2>${err ? html`<p role="alert"><b>${err}</b></p>` : null}
    ${(rows ?? []).map((t) => html`<div key=${t.id} style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--line);padding:6px 0;opacity:${t.active ? 1 : 0.5}">
      <span>${METRIC[t.metric]} · ${t.period} · ${DAYT.find((d) => d[0] === t.day_type)[1]}${t.season_from ? ` (${t.season_from} s/d ${t.season_to})` : ''}<br /><b>${t.metric === 'transaksi' ? t.value : 'Rp' + Number(t.value).toLocaleString('id-ID')}</b></span>
      <span style="display:flex;gap:4px"><button style="min-height:auto" onClick=${() => save({ ...t, active: !t.active })}>${t.active ? 'Matikan' : 'Nyalakan'}</button><button style="min-height:auto" onClick=${async () => { await rpc('target_delete', { p_member: member.id, p_id: t.id }); load(); }}>Hapus</button></span></div>`)}
    <h3>Tambah target</h3>
    <select value=${f.metric} onChange=${(e) => setF({ ...f, metric: e.target.value })}>${Object.entries(METRIC).map(([k, l]) => html`<option value=${k}>${l}</option>`)}</select>
    <select value=${f.period} onChange=${(e) => setF({ ...f, period: e.target.value })}>${PER.map(([k, l]) => html`<option value=${k}>${l}</option>`)}</select>
    <select value=${f.day_type} onChange=${(e) => setF({ ...f, day_type: e.target.value })}>${DAYT.map(([k, l]) => html`<option value=${k}>${l}</option>`)}</select>
    ${f.day_type === 'musim' ? html`<div style="display:flex;gap:8px"><input type="date" value=${f.from} onInput=${(e) => setF({ ...f, from: e.target.value })} /><input type="date" value=${f.to} onInput=${(e) => setF({ ...f, to: e.target.value })} /></div>` : null}
    <input type="number" min="1" inputmode="numeric" placeholder="Nilai target" value=${f.value} onInput=${(e) => setF({ ...f, value: e.target.value })} />
    <div style="display:flex;gap:8px;margin-top:8px"><button style="flex:1" onClick=${saran}>Sarankan</button><button class="primary" style="flex:1" disabled=${!(Number(f.value) > 0)} onClick=${() => save()}>Simpan</button></div>
  </main>`;
}
