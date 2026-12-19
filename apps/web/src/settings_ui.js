import { html } from 'htm/preact';
import { useState, useEffect } from 'preact/hooks';
import { supabase } from './supabase.js';
import { getMeta, setMeta } from './db.js';

/** Tema & ukuran huruf berlaku segera (FR-SET-01). font_scale: normal|besar|sangat_besar; theme: terang|gelap. */
export function applyAppearance(st) {
  if (!st) return;
  const r = document.documentElement;
  r.dataset.theme = st.theme === 'gelap' ? 'dark' : 'light';
  r.style.setProperty('--font-scale', { normal: 0.9, besar: 1, sangat_besar: 1.25 }[st.font_scale] ?? 1);
}
export const loadAppearance = async () => applyAppearance(await getMeta('toko_settings'));

const rp = 'Rp';
// [kunci, label, tipe, opsi/satuan, pengali (tampil -> simpan)]
const GROUPS = [
  ['Pajak & modal', [['tax_enabled', 'Pajak (PPN) aktif', 'bool'], ['tax_rate_bp', 'Tarif pajak', 'num', '%', 100], ['hpp_method', 'Cara hitung modal', 'sel', [['last', 'Harga beli terakhir'], ['average', 'Rata-rata tertimbang']]]]],
  ['Kas & kembalian', [['selisih_threshold', 'Ambang selisih laci', 'num', rp], ['change_rounding_enabled', 'Pembulatan kembalian aktif', 'bool'], ['change_rounding_step', 'Kelipatan pembulatan', 'sel', [[100, 'Rp100'], [500, 'Rp500'], [1000, 'Rp1.000']]], ['change_rounding_account', 'Selisih pembulatan dicatat sebagai', 'sel', [['pendapatan_lain', 'Pendapatan lain'], ['biaya_promosi', 'Biaya promosi']]], ['small_discount_max', 'Batas potongan kecil', 'num', rp], ['receh_low_threshold', 'Receh menipis di bawah', 'num', rp], ['count_denominations', 'Hitung uang per pecahan', 'bool']]],
  ['Kasbon, stok, retur', [['default_kasbon_limit', 'Batas kasbon bawaan', 'num', rp], ['allow_negative_stock', 'Boleh jual saat stok minus', 'bool'], ['return_days', 'Batas retur (hari)', 'num', 'hari']]],
  ['Harga', [['price_rounding', 'Pembulatan harga massal', 'sel', [[50, 'Rp50'], [100, 'Rp100'], [500, 'Rp500']]], ['target_margin_bp', 'Target margin', 'num', '%', 100]]],
  ['Notifikasi', [['big_sale_threshold', 'Ambang transaksi besar', 'num', rp], ['daily_summary_hour', 'Jam ringkasan harian', 'num', 'jam'], ['expiry_reminder_days', 'Ingatkan kedaluwarsa (hari)', 'num', 'hari'], ['supplier_reminder_days', 'Ingatkan utang supplier (hari)', 'num', 'hari']]],
  ['Tampilan', [['grid_size', 'Kotak per halaman kasir', 'sel', [[6, '6'], [8, '8']]], ['theme', 'Tema', 'sel', [['terang', 'Terang'], ['gelap', 'Gelap']]], ['font_scale', 'Ukuran huruf', 'sel', [['normal', 'Normal'], ['besar', 'Besar'], ['sangat_besar', 'Sangat besar']]], ['idle_logout_minutes', 'Keluar otomatis (menit)', 'num', 'menit']]],
];
const ZONA = [['Asia/Jakarta', 'WIB'], ['Asia/Makassar', 'WITA'], ['Asia/Jayapura', 'WIT']];

/** FR-SET-01: profil toko + semua pengaturan; hanya pemilik / izin kelola anggota & pengaturan. Online (disimpan di server). */
export function SettingsScreen({ member, onBack }) {
  const [st, setSt] = useState(null); const [prof, setProf] = useState({}); const [bank, setBank] = useState('');
  const [msg, setMsg] = useState(''); const [hpp0, setHpp0] = useState(null);
  useEffect(() => {
    Promise.resolve(supabase.rpc('settings_get')).then(({ data, error }) => {
      if (error) return setMsg(navigator.onLine ? error.message : 'Perlu koneksi internet.');
      setSt(data); setProf(data.profil ?? {}); setHpp0(data.hpp_method); setBank((data.bank_accounts ?? []).map((b) => b.teks).join('\n'));
    });
  }, []);
  if (!st) return html`<main style="padding:16px"><button onClick=${onBack} style="min-height:auto;border:none">← Kembali</button><p>${msg || 'Memuat…'}</p></main>`;
  const set = (k, v) => setSt({ ...st, [k]: v });
  const simpan = async () => {
    const patch = {};
    for (const [, fs] of GROUPS) for (const [k, , t, , mul] of fs) patch[k] = t === 'num' ? (st[k] === '' || st[k] == null ? null : st[k]) : st[k];
    patch.bank_accounts = bank.split('\n').map((s) => s.trim()).filter(Boolean).map((teks) => ({ teks }));
    const { data, error } = await Promise.resolve(supabase.rpc('settings_save', { p_member: member.id, p_patch: patch, p_profil: { ...prof, day_start_hour: Number(prof.day_start_hour) } }));
    if (error) return setMsg(error.message);
    await setMeta('toko_settings', data); applyAppearance(data); setSt(data); setHpp0(data.hpp_method); setMsg('Tersimpan.');
  };
  const field = ([k, label, t, o, mul]) => html`<label key=${k} style="display:block;margin:6px 0">${label}<br />
    ${t === 'bool' ? html`<input type="checkbox" checked=${!!st[k]} onChange=${(e) => set(k, e.target.checked)} />`
      : t === 'sel' ? html`<select value=${st[k]} onChange=${(e) => set(k, typeof o[0][0] === 'number' ? Number(e.target.value) : e.target.value)}>${o.map(([v, l]) => html`<option value=${v}>${l}</option>`)}</select>`
      : html`<input type="number" min="0" value=${st[k] == null ? '' : st[k] / (mul ?? 1)} onInput=${(e) => set(k, e.target.value === '' ? null : Math.round(Number(e.target.value) * (mul ?? 1)))} /> ${o}`}</label>`;
  return html`<main style="padding:16px;max-width:640px;margin:0 auto"><button onClick=${onBack} style="min-height:auto;border:none">← Kembali</button><h2>Pengaturan toko</h2>
    <h3>Profil</h3>
    ${[['nama', 'Nama toko'], ['alamat', 'Alamat'], ['telepon', 'Telepon']].map(([k, l]) => html`<label key=${k} style="display:block;margin:6px 0">${l}<br /><input value=${prof[k] ?? ''} onInput=${(e) => setProf({ ...prof, [k]: e.target.value })} /></label>`)}
    <label style="display:block;margin:6px 0">Zona waktu<br /><select value=${prof.timezone} onChange=${(e) => setProf({ ...prof, timezone: e.target.value })}>${ZONA.map(([v, l]) => html`<option value=${v}>${l}</option>`)}</select></label>
    <label style="display:block;margin:6px 0">Hari buku mulai jam<br /><input type="number" min="0" max="23" value=${prof.day_start_hour ?? 4} onInput=${(e) => setProf({ ...prof, day_start_hour: e.target.value })} /></label>
    ${GROUPS.map(([g, fs]) => html`<h3 key=${g}>${g}</h3>${fs.map(field)}`)}
    ${st.hpp_method !== hpp0 ? html`<p role="status"><b>Berlaku mulai hari ini. Laporan sebelumnya tidak berubah.</b></p>` : null}
    <h3>Rekening / e-wallet</h3><textarea rows="3" placeholder="Satu per baris, mis. BCA 1234567 a.n. Toko" value=${bank} onInput=${(e) => setBank(e.target.value)} style="width:100%"></textarea>
    <h3>Paket & dukungan</h3>
    <p>Paket: <b>${st.paket?.plan ?? '-'}</b>${st.paket?.active_until ? html` · aktif sampai <b>${new Date(st.paket.active_until).toLocaleDateString('id-ID')}</b>` : null}</p>
    <label style="display:block;margin:6px 0"><input type="checkbox" checked=${!!st.paket?.support_access} onChange=${async (e) => { // NFR-SEC-09: admin hanya melihat transaksi bila diizinkan
      const on = e.target.checked; const { error } = await Promise.resolve(supabase.rpc('support_access_set', { p_member: member.id, p_on: on }));
      if (error) return setMsg(error.message); setSt({ ...st, paket: { ...st.paket, support_access: on } }); }} /> Izinkan akses dukungan (admin boleh melihat data transaksi untuk membantu Anda)</label>
    <button class="primary" onClick=${simpan}>Simpan pengaturan</button>
    ${msg ? html`<p role="status"><b>${msg}</b></p>` : null}</main>`;
}

import { loadToday } from './report_ui.js';
import { hasPerm } from '../../../packages/shared/cashbook.mjs';
const idr = (n) => `Rp${Number(n ?? 0).toLocaleString('id-ID')}`;

/** BR-MOD-01 / TS-MOD-01..02: beranda Mode Sederhana = kartu ringkasan (bukan tombol) + paling banyak 5 tombol besar. */
export function SimpleHome({ member, offline, onOpenCashier, onOpenKasbon, onOpenStok, onOpenLaci }) {
  const [t, setT] = useState(null); const [aman, setAman] = useState(null);
  useEffect(() => {
    loadToday(member).then(setT).catch(() => {});
    if (member.role === 'pemilik' && navigator.onLine) Promise.resolve(supabase.rpc('owner_aman', { p_member: member.id })).then(({ data }) => data && setAman(data));
  }, []);
  const card = (l, v) => html`<div style="border:2px solid var(--line);border-radius:12px;padding:12px;flex:1"><div style="color:var(--muted)">${l}</div><div style="font-size:1.6em;font-weight:900">${v}</div></div>`;
  const btn = (label, onClick, show = true, disabled = false) => (show ? html`<button class="primary main" style="width:100%;margin-top:10px" disabled=${disabled} onClick=${onClick}>${label}</button>` : null);
  return html`<div style="padding:16px;max-width:480px;margin:0 auto">
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      ${t ? (t.laba != null ? card('Untung hari ini', idr(t.laba)) : card('Penjualan hari ini', idr(t.omzet ?? t.pribadi?.omzet ?? 0))) : null}
      ${aman ? card('Uang aman diambil', idr(aman.aman)) : null}</div>
    ${aman ? html`<p style="color:var(--muted)">Kas di laci ${idr(aman.kas_laci)} · Kasbon belum tertagih ${idr(aman.kasbon)}</p>` : null}
    ${btn('Jual', onOpenCashier, hasPerm(member, 'sell'), offline.level === 'locked')}
    ${btn('Kasbon & saldo', onOpenKasbon, hasPerm(member, 'sell'))}
    ${btn('Barang masuk', () => onOpenStok('masuk'), hasPerm(member, 'purchase'))}
    ${btn('Cek harga', () => onOpenStok('cekharga'))}
    ${btn('Tutup laci', onOpenLaci, hasPerm(member, 'sell'))}</div>`;
}
