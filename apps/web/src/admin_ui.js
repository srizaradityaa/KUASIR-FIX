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

function Detail({ toko, onChanged }) {
  const [plan, setPlan] = useState(toko.plan === 'gratis' ? 'manual' : toko.plan); const [sampai, setSampai] = useState(plus(30));
  const [amount, setAmount] = useState(''); const [note, setNote] = useState(''); const [subs, setSubs] = useState([]);
  const [sales, setSales] = useState(null); const [hapus, setHapus] = useState(plus(3650)); const [msg, setMsg] = useState('');
  const run = async (f) => { setMsg(''); try { await f(); } catch (e) { setMsg(pesan(e)); } };
  const loadSubs = () => rpc('admin_subscriptions', { p_toko: toko.id }).then(setSubs).catch(() => {});
  useEffect(() => { loadSubs(); }, [toko.id]);
  return html`<div style="border:2px solid var(--line);border-radius:12px;padding:12px;margin-top:12px">
    <h3>${toko.nama}</h3>
    <label>Paket <select value=${plan} onChange=${(e) => setPlan(e.target.value)}>${['gratis', 'manual', 'langganan'].map((p) => html`<option value=${p}>${p}</option>`)}</select></label>
    ${plan !== 'gratis' ? html` <label>Aktif sampai <input type="date" value=${sampai} onInput=${(e) => setSampai(e.target.value)} /></label>` : null}
    ${plan === 'manual' ? html` <label>Dibayar (Rp) <input type="number" min="0" value=${amount} onInput=${(e) => setAmount(e.target.value)} /></label> <label>Catatan <input value=${note} onInput=${(e) => setNote(e.target.value)} /></label>` : null}
    <button class="primary" onClick=${() => run(async () => { await rpc('admin_set_plan', { p_toko: toko.id, p_plan: plan, p_active_until: plan === 'gratis' ? null : sampai, p_amount: Number(amount || 0), p_note: note || null }); setMsg('Paket tersimpan.'); loadSubs(); onChanged(); })}>Simpan paket</button>
    <h4>Reset password pemilik</h4>
    <p>Verifikasi identitas pemilik dulu di luar aplikasi (BR-LOG-13).</p>
    <form onSubmit=${(e) => { e.preventDefault(); const pw = new FormData(e.target).get('pw'); run(async () => { await fn('admin-reset-owner-password', { toko_id: toko.id, new_password: pw }); e.target.reset(); setMsg('Password pemilik diganti. Sampaikan password baru ke pemilik.'); }); }}>
      <label>Password baru <input name="pw" type="text" minlength="8" required autocomplete="off" /></label> <button type="submit">Reset password</button></form>
    <h4>Riwayat pembayaran</h4>
    ${subs.length ? html`<ul>${subs.map((s) => html`<li key=${s.id}>${tgl(s.period_start)} → ${tgl(s.period_end)} · ${idr(s.amount)} · ${s.source}${s.gateway_ref ? ` (${s.gateway_ref})` : ''}</li>`)}</ul>` : html`<p>Belum ada.</p>`}
    <h4>Data transaksi (akses dukungan: ${toko.support_access ? 'AKTIF' : 'mati'})</h4>
    <button onClick=${() => run(async () => setSales(await rpc('admin_support_sales', { p_toko: toko.id, p_limit: 50 })))}>Buka transaksi terakhir</button>
    ${sales ? html`<ul>${sales.map((s) => html`<li key=${s.id}>${tglJam(s.occurred_at)} · #${s.receipt_no ?? '-'} · ${s.kind} · ${s.status} · ${idr(s.total)}</li>`)}</ul>` : null}
    ${toko.deletion_requested_at ? html`<h4>Permintaan hapus akun (${tgl(toko.deletion_requested_at)})</h4>
      <p>${toko.deletion_scheduled_on ? html`Dijadwalkan hapus: <b>${tgl(toko.deletion_scheduled_on)}</b>` : html`Belum diproses. Masa simpan pembukuan usulan 10 tahun (belum dikonfirmasi penasihat hukum/pajak, BR-DAT-03).`}</p>
      <label>Tanggal penghapusan <input type="date" value=${hapus} onInput=${(e) => setHapus(e.target.value)} /></label>
      <button onClick=${() => run(async () => { await rpc('admin_process_deletion', { p_toko: toko.id, p_delete_on: hapus }); setMsg('Tanggal penghapusan dicatat.'); onChanged(); })}>Catat tanggal penghapusan</button>` : null}
    ${msg ? html`<p role="status"><b>${msg}</b></p>` : null}</div>`;
}

function BuatToko({ onDone }) {
  const [msg, setMsg] = useState('');
  const kirim = async (e) => {
    e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); setMsg('Membuat…');
    try {
      await fn('admin-create-toko', { toko: { nama: f.toko, timezone: f.tz }, pemilik: { nama: f.nama, login: f.login, password_awal: f.pw, pin: f.pin }, plan: f.plan, active_until: f.plan === 'gratis' ? null : f.sampai });
      e.target.reset(); setMsg(`Toko "${f.toko}" dibuat. Sampaikan login, password awal, dan PIN ke pemilik.`); onDone();
    } catch (err) { setMsg(pesan(err)); }
  };
  return html`<details style="margin:12px 0"><summary><b>Buat toko baru</b></summary>
    <form onSubmit=${kirim} style="display:grid;gap:8px;max-width:420px;margin-top:8px">
      <label>Nama toko <input name="toko" required /></label>
      <label>Zona waktu <select name="tz"><option>Asia/Jakarta</option><option>Asia/Makassar</option><option>Asia/Jayapura</option></select></label>
      <label>Nama pemilik <input name="nama" required /></label>
      <label>Login pemilik (email) <input name="login" type="email" required autocomplete="off" /></label>
      <label>Password awal <input name="pw" type="text" minlength="8" required autocomplete="off" /></label>
      <label>PIN pemilik (angka) <input name="pin" inputmode="numeric" pattern="[0-9]{4,6}" required autocomplete="off" /></label>
      <label>Paket <select name="plan"><option value="gratis">gratis</option><option value="manual">manual</option></select></label>
      <label>Aktif sampai (paket manual) <input name="sampai" type="date" value=${plus(30)} /></label>
      <button class="primary" type="submit">Buat toko</button>${msg ? html`<p role="status"><b>${msg}</b></p>` : null}</form></details>`;
}

export function AdminApp() {
  const [sess, setSess] = useState(undefined); const [list, setList] = useState([]); const [sel, setSel] = useState(null);
  const [msg, setMsg] = useState(''); const [secret, setSecret] = useState(null);
  const load = () => rpc('admin_toko_list').then(setList).catch((e) => setMsg(pesan(e)));
  useEffect(() => { sb.auth.getSession().then(({ data }) => setSess(data.session)); const { data: l } = sb.auth.onAuthStateChange((_e, s) => setSess(s)); return () => l.subscription.unsubscribe(); }, []);
  useEffect(() => { if (sess) load(); }, [sess?.user?.id]);
  if (sess === undefined) return html`<p style="padding:16px">Memuat…</p>`;
  if (!sess) {
    const masuk = async (e) => { e.preventDefault(); const f = new FormData(e.target); const { error } = await sb.auth.signInWithPassword({ email: f.get('email'), password: f.get('password') }); if (error) setMsg(error.message); };
    return html`<main style="padding:16px;max-width:360px;margin:0 auto"><h2>Admin Kuasir</h2>
      <form onSubmit=${masuk}><label>Email<br /><input name="email" type="email" required autocomplete="username" /></label>
      <label>Password<br /><input name="password" type="password" required autocomplete="current-password" /></label>
      <button class="primary" type="submit">Masuk</button></form>${msg ? html`<p role="alert">${msg}</p>` : null}</main>`;
  }
  const cur = list.find((t) => t.id === sel);
  return html`<main style="padding:16px;max-width:900px;margin:0 auto"><h2>Admin Kuasir</h2>
    <button onClick=${load}>Muat ulang</button> <button onClick=${() => sb.auth.signOut()}>Keluar</button>
    ${msg ? html`<p role="alert"><b>${msg}</b></p>` : null}
    <${BuatToko} onDone=${load} />
    <div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse"><thead><tr style="text-align:left"><th>Toko</th><th>Paket</th><th>Status</th><th>Aktif sampai</th><th>Perangkat</th><th>Sinkron terakhir</th><th>Hapus?</th></tr></thead>
      <tbody>${list.map((t) => html`<tr key=${t.id} onClick=${() => setSel(t.id)} style="cursor:pointer;border-top:1px solid var(--line);${t.id === sel ? 'background:#fef3c7;color:#000' : ''}">
        <td>${t.nama}</td><td>${t.plan}</td><td><b>${t.status}</b></td><td>${tgl(t.active_until)}</td><td>${t.device_count}</td><td>${tglJam(t.last_sync)}</td><td>${t.deletion_requested_at ? 'diminta' : ''}</td></tr>`)}</tbody></table></div>
    ${cur ? html`<${Detail} key=${cur.id} toko=${cur} onChanged=${load} />` : null}
    <h3>Webhook langganan</h3>
    <p>POST JSON <code>{"toko_id","ref","period_end":"YYYY-MM-DD","amount"}</code> ke <code>${SUPABASE_URL}/functions/v1/subscription-webhook</code> dengan header <code>x-signature</code> = HMAC-SHA256 hex dari isi body memakai rahasia berikut.</p>
    <button onClick=${() => rpc('admin_webhook_secret').then(setSecret).catch((e) => setMsg(pesan(e)))}>Tampilkan rahasia webhook</button>
    ${secret ? html`<p><code style="word-break:break-all">${secret}</code></p>` : null}</main>`;
}
