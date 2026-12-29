// MS-10.1 (FR-ADM-02/03): konsol admin di /admin. Sesi admin memakai klien Supabase TERPISAH (storageKey sendiri)
// agar tidak menimpa sesi perangkat. Semua tindakan lewat RPC yang menolak non-admin (ADMIN_ONLY).
import { html } from 'htm/preact';
import { useState, useEffect } from 'preact/hooks';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, storageKey: 'kuasir-admin-auth' } });
const rpc = async (fn, args) => { const { data, error } = await Promise.resolve(sb.rpc(fn, args)); if (error) throw error; return data; };
// Edge function admin: JWT admin ikut otomatis; pesan galat server ada di body respons.
const fn = async (name, body) => {
  const { data, error } = await sb.functions.invoke(name, { body });
  if (error) { const j = await error.context?.json?.().catch(() => null); throw new Error(j?.error?.message ?? error.message); }
  return data;
};
const tgl = (d) => (d ? new Date(d).toLocaleDateString('id-ID') : '—');
const tglJam = (d) => (d ? new Date(d).toLocaleString('id-ID') : '—');
const idr = (n) => `Rp${Number(n ?? 0).toLocaleString('id-ID')}`;
const PESAN = { ADMIN_ONLY: 'Akun ini bukan admin platform.', SUPPORT_ACCESS_OFF: 'Pemilik belum mengizinkan akses dukungan.', NO_DELETION_REQUEST: 'Tidak ada permintaan hapus akun.' };
const pesan = (e) => PESAN[String(e?.message).split(':')[0]] ?? e?.message ?? String(e);
const plus = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);

const STATUS = { aktif: ['Aktif', 'ok'], tenggang: ['Tenggang', 'warn'], terkunci: ['Terkunci', 'lock'] };
const Badge = ({ status }) => { const [t, c] = STATUS[status] ?? [status ?? '—', '']; return html`<span class="badge ${c}">${t}</span>`; };
const Field = ({ label, children }) => html`<label class="field">${label}${children}</label>`;

function Detail({ toko, onChanged, onClose }) {
  const [plan, setPlan] = useState(toko.plan === 'gratis' ? 'manual' : toko.plan); const [sampai, setSampai] = useState(plus(30));
  const [amount, setAmount] = useState(''); const [note, setNote] = useState(''); const [subs, setSubs] = useState([]);
  const [sales, setSales] = useState(null); const [hapus, setHapus] = useState(plus(3650)); const [msg, setMsg] = useState('');
  const run = async (f) => { setMsg(''); try { await f(); } catch (e) { setMsg(pesan(e)); } };
  const loadSubs = () => rpc('admin_subscriptions', { p_toko: toko.id }).then(setSubs).catch(() => {});
  useEffect(() => { loadSubs(); }, [toko.id]);
  return html`<section class="adm-card" aria-label="Detail ${toko.nama}">
    <div class="adm-row" style="justify-content:space-between;align-items:center">
      <h3 style="margin:0">${toko.nama} <${Badge} status=${toko.status} /></h3><button onClick=${onClose}>Tutup</button></div>
    <div class="adm-sec"><h4>Paket</h4>
      <div class="adm-form">
        <${Field} label="Paket"><select value=${plan} onChange=${(e) => setPlan(e.target.value)}>${['gratis', 'manual', 'langganan'].map((p) => html`<option value=${p}>${p}</option>`)}</select><//>
        ${plan !== 'gratis' ? html`<${Field} label="Aktif sampai"><input type="date" value=${sampai} onInput=${(e) => setSampai(e.target.value)} /><//>` : null}
        ${plan === 'manual' ? html`<${Field} label="Dibayar (Rp)"><input type="number" min="0" inputmode="numeric" value=${amount} onInput=${(e) => setAmount(e.target.value)} /><//>
          <${Field} label="Catatan"><input value=${note} onInput=${(e) => setNote(e.target.value)} /><//>` : null}
      </div>
      <p><button class="primary" onClick=${() => run(async () => { await rpc('admin_set_plan', { p_toko: toko.id, p_plan: plan, p_active_until: plan === 'gratis' ? null : sampai, p_amount: Number(amount || 0), p_note: note || null }); setMsg('Paket tersimpan.'); loadSubs(); onChanged(); })}>Simpan paket</button></p>
      <h4>Riwayat pembayaran</h4>
      ${subs.length ? html`<ul class="adm-hist">${subs.map((s) => html`<li key=${s.id}>${tgl(s.period_start)} → ${tgl(s.period_end)} · <b>${idr(s.amount)}</b> · ${s.source}${s.gateway_ref ? ` (${s.gateway_ref})` : ''}</li>`)}</ul>` : html`<p class="adm-note">Belum ada pembayaran.</p>`}
    </div>
    <div class="adm-sec"><h4>Reset password pemilik</h4>
      <p class="adm-note">Verifikasi identitas pemilik dulu di luar aplikasi (BR-LOG-13).</p>
      <form class="adm-row" onSubmit=${(e) => { e.preventDefault(); const pw = new FormData(e.target).get('pw'); run(async () => { await fn('admin-reset-owner-password', { toko_id: toko.id, new_password: pw }); e.target.reset(); setMsg('Password pemilik diganti. Sampaikan password baru ke pemilik.'); }); }}>
        <${Field} label="Password baru (min. 8 karakter)"><input name="pw" type="text" minlength="8" required autocomplete="off" /><//>
        <button type="submit">Reset password</button></form>
    </div>
    <div class="adm-sec"><h4>Data transaksi <span class="badge ${toko.support_access ? 'ok' : ''}">akses dukungan ${toko.support_access ? 'aktif' : 'mati'}</span></h4>
      <button onClick=${() => run(async () => setSales(await rpc('admin_support_sales', { p_toko: toko.id, p_limit: 50 })))}>Buka transaksi terakhir</button>
      ${sales ? html`<ul class="adm-hist">${sales.map((x) => html`<li key=${x.id}>${tglJam(x.occurred_at)} · #${x.receipt_no ?? '-'} · ${x.kind} · ${x.status} · <b>${idr(x.total)}</b></li>`)}</ul>` : null}
    </div>
    ${toko.deletion_requested_at ? html`<div class="adm-sec"><h4>Permintaan hapus akun (${tgl(toko.deletion_requested_at)})</h4>
      <p class="adm-note">${toko.deletion_scheduled_on ? html`Dijadwalkan hapus: <b>${tgl(toko.deletion_scheduled_on)}</b>` : html`Belum diproses. Masa simpan pembukuan usulan 10 tahun (belum dikonfirmasi penasihat hukum/pajak, BR-DAT-03).`}</p>
      <div class="adm-row"><${Field} label="Tanggal penghapusan"><input type="date" value=${hapus} onInput=${(e) => setHapus(e.target.value)} /><//>
      <button onClick=${() => run(async () => { await rpc('admin_process_deletion', { p_toko: toko.id, p_delete_on: hapus }); setMsg('Tanggal penghapusan dicatat.'); onChanged(); })}>Catat tanggal penghapusan</button></div></div>` : null}
    ${msg ? html`<p class="adm-msg" role="status">${msg}</p>` : null}</section>`;
}

function BuatToko({ onDone }) {
  const [msg, setMsg] = useState('');
  const kirim = async (e) => {
    e.preventDefault(); const form = e.target; const f = Object.fromEntries(new FormData(form)); setMsg('Membuat…');
    try {
      await fn('admin-create-toko', { toko: { nama: f.toko, timezone: f.tz }, pemilik: { nama: f.nama, login: f.login, password_awal: f.pw, pin: f.pin }, plan: f.plan, active_until: f.plan === 'gratis' ? null : f.sampai });
      form.reset(); setMsg(`Toko "${f.toko}" dibuat. Sampaikan login, password awal, dan PIN ke pemilik.`); onDone();
    } catch (err) { setMsg(pesan(err)); }
  };
  return html`<details class="adm-card"><summary>Buat toko baru</summary>
    <form onSubmit=${kirim}><div class="adm-form">
      <${Field} label="Nama toko"><input name="toko" required /><//>
      <${Field} label="Zona waktu"><select name="tz"><option>Asia/Jakarta</option><option>Asia/Makassar</option><option>Asia/Jayapura</option></select><//>
      <${Field} label="Nama pemilik"><input name="nama" required /><//>
      <${Field} label="Login pemilik (email)"><input name="login" type="email" required autocomplete="off" /><//>
      <${Field} label="Password awal (min. 8 karakter)"><input name="pw" type="text" minlength="8" required autocomplete="off" /><//>
      <${Field} label="PIN pemilik (4–6 angka)"><input name="pin" inputmode="numeric" pattern="[0-9]{4,6}" required autocomplete="off" /><//>
      <${Field} label="Paket"><select name="plan"><option value="gratis">gratis</option><option value="manual">manual</option></select><//>
      <${Field} label="Aktif sampai (paket manual)"><input name="sampai" type="date" value=${plus(30)} /><//>
      <button class="primary wide" type="submit">Buat toko</button></div>
      ${msg ? html`<p class="adm-msg" role="status">${msg}</p>` : null}</form></details>`;
}

export function AdminApp() {
  const [sess, setSess] = useState(undefined); const [list, setList] = useState([]); const [sel, setSel] = useState(null);
  const [msg, setMsg] = useState(''); const [secret, setSecret] = useState(null);
  const load = () => rpc('admin_toko_list').then(setList).catch((e) => setMsg(pesan(e)));
  useEffect(() => { sb.auth.getSession().then(({ data }) => setSess(data.session)); const { data: l } = sb.auth.onAuthStateChange((_e, s) => setSess(s)); return () => l.subscription.unsubscribe(); }, []);
  // Hanya akun di platform_admins yang boleh memakai konsol; akun pemilik toko dikeluarkan (RLS: tiap akun hanya melihat barisnya sendiri).
  useEffect(() => { if (!sess) return; sb.from('platform_admins').select('user_id').maybeSingle().then(({ data }) => { if (data) load(); else { setMsg('Akun ini bukan admin platform. Pemilik toko masuk lewat aplikasi kasir, bukan di sini.'); sb.auth.signOut(); } }); }, [sess?.user?.id]);
  if (sess === undefined) return html`<p style="padding:16px">Memuat…</p>`;
  if (!sess) {
    const masuk = async (e) => { e.preventDefault(); const f = new FormData(e.target); setMsg(''); const { error } = await sb.auth.signInWithPassword({ email: f.get('email'), password: f.get('password') }); if (error) setMsg(error.message); };
    return html`<main class="adm-login"><div class="adm-brand" style="margin-bottom:8px"><span class="adm-logo">K</span>Kuasir Admin</div>
      <form class="adm-card" onSubmit=${masuk}><h3>Masuk</h3><div class="adm-form" style="grid-template-columns:1fr">
        <${Field} label="Email"><input name="email" type="email" required autocomplete="username" /><//>
        <${Field} label="Password"><input name="password" type="password" required autocomplete="current-password" /><//>
        <button class="primary" type="submit">Masuk</button></div>${msg ? html`<p class="adm-msg" role="alert">${msg}</p>` : null}</form></main>`;
  }
  const cur = list.find((t) => t.id === sel);
  const n = (st) => list.filter((t) => t.status === st).length;
  return html`<header class="adm-top"><div><span class="adm-brand"><span class="adm-logo">K</span>Kuasir Admin</span>
      <button onClick=${load}>Segarkan</button><button onClick=${() => sb.auth.signOut()}>Keluar</button></div></header>
    <main class="adm">
    ${msg ? html`<p class="adm-msg" role="alert">${msg}</p>` : null}
    <div class="adm-stats"><div class="adm-stat"><b>${list.length}</b><span>Toko</span></div><div class="adm-stat"><b>${n('aktif')}</b><span>Aktif</span></div><div class="adm-stat"><b>${n('tenggang') + n('terkunci')}</b><span>Tenggang / terkunci</span></div></div>
    <${BuatToko} onDone=${load} />
    <section class="adm-card"><h3>Daftar toko</h3>
      ${list.length ? html`<div class="adm-list">${list.map((t) => html`<button key=${t.id} class="adm-toko" aria-pressed=${t.id === sel} onClick=${() => setSel(t.id === sel ? null : t.id)}>
        <span class="nm">${t.nama} <${Badge} status=${t.status} /></span>
        <span class="meta"><span>Paket ${t.plan}</span><span>Aktif sampai ${tgl(t.active_until)}</span><span>${t.device_count} perangkat</span><span>Sinkron ${tglJam(t.last_sync)}</span>${t.deletion_requested_at ? html`<b style="color:var(--danger-text)">Minta hapus akun</b>` : null}</span></button>`)}</div>` : html`<p class="adm-note">Belum ada toko. Buka "Buat toko baru" di atas.</p>`}</section>
    ${cur ? html`<${Detail} key=${cur.id} toko=${cur} onChanged=${load} onClose=${() => setSel(null)} />` : null}
    <details class="adm-card"><summary>Integrasi pembayaran otomatis (lanjutan)</summary>
      <p class="adm-note">Hanya untuk layanan pembayaran yang memperpanjang langganan otomatis. Selama paket diatur manual, bagian ini tidak dipakai.</p>
      <p>Kirim POST JSON <code>{"toko_id","ref","period_end":"YYYY-MM-DD","amount"}</code> ke:</p>
      <p class="adm-code">${SUPABASE_URL}/functions/v1/subscription-webhook</p>
      <p>Header <code>x-signature</code> = HMAC-SHA256 hex dari isi body memakai rahasia webhook.</p>
      <button onClick=${() => (secret ? setSecret(null) : rpc('admin_webhook_secret').then(setSecret).catch((e) => setMsg(pesan(e))))}>${secret ? 'Sembunyikan rahasia' : 'Tampilkan rahasia webhook'}</button>
      ${secret ? html`<p class="adm-code" style="margin-top:12px">${secret}</p>` : null}</details></main>`;
}
