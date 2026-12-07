// Entry point. Buildless: Preact+htm via esm.sh (deviation dari Tech_stack_dan_arsitektur.md
// yang mewajibkan React+Vite+TS+Tailwind -- npm belum bisa dipakai di sesi build ini).
import { h, render } from 'https://esm.sh/preact@10.23.1';
import { useEffect, useState, useCallback } from 'https://esm.sh/preact@10.23.1/hooks';
import htm from 'https://esm.sh/htm@3.1.1';
import { db, requestPersistentStorage, getMeta, setMeta } from './db.js';
import { APP_VERSION } from './config.js';
import { seedDemoMembersIfEmpty } from './seed.js';
import {
  listMembers, attemptLogin, getActiveMember, gantiOrang, touchActivity, checkIdleTimeout,
  getLockStatus, IDLE_LOGOUT_MS,
} from './auth.js';
import { offlineStatus } from '../../../packages/shared/offline.mjs';
import { requestJoin, pollJoin, finishPairing, isPaired } from './pairing.js';
import { createInvite, listRequested, approveInvite } from './devices.js';
import { listMembersRemote, saveMember, listActivityLog, changePin, setViewMode } from './members.js';
import { isWeakPin } from '../../../packages/shared/pin.mjs';
import { PERMISSION_KEYS, OWNER_ONLY_KEYS, ROLE_PRESETS, defaultDrawerModeFor } from '../../../packages/shared/roles.mjs';

const html = htm.bind(h);

function initials(nama) {
  return (nama || '?').trim().slice(0, 1).toUpperCase();
}
const AVATAR_COLORS = ['#0A1F5C', '#16C75A', '#E5372B', '#FFD21F', '#6B7280'];
function avatarColor(id) {
  let sum = 0;
  for (const c of id) sum += c.charCodeAt(0);
  return AVATAR_COLORS[sum % AVATAR_COLORS.length];
}

function Avatar({ member, size = 96 }) {
  return html`
    <div style=${{
      width: `${size}px`, height: `${size}px`, borderRadius: '14px', border: '3px solid var(--line)',
      background: avatarColor(member.id), color: '#fff', display: 'flex', alignItems: 'center',
      justifyContent: 'center', fontSize: `${Math.round(size * 0.4)}px`, fontWeight: 900,
    }}>${initials(member.nama)}</div>
  `;
}

/** Layar "Pilih foto anggota" (UI-UX 4.1). */
function PhotoPicker({ members, onPick }) {
  return html`
    <div style="padding:24px 16px;text-align:center">
      <h2 style="font-size:calc(22px*var(--font-scale))">Siapa yang jaga sekarang?</h2>
      <div style="display:flex;flex-wrap:wrap;gap:16px;justify-content:center;margin-top:16px">
        ${members.map((m) => html`
          <button key=${m.id} onClick=${() => onPick(m)}
            style="display:flex;flex-direction:column;align-items:center;gap:8px;padding:12px;min-height:auto;border:none;background:transparent">
            <${Avatar} member=${m} size=${96} />
            <span style="font-size:calc(20px*var(--font-scale));font-weight:700">${m.nama}</span>
          </button>
        `)}
      </div>
      ${members.length === 0 ? html`<p style="color:var(--muted)">Belum ada anggota. Menunggu persetujuan perangkat & sinkron.</p>` : null}
    </div>
  `;
}

/** Layar PIN (UI-UX 4.1): foto besar, 4 titik, papan 3x4 >=72px, "Bukan saya". */
function PinScreen({ member, onBack, onSuccess }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(null);
  const [lockRemaining, setLockRemaining] = useState(null);

  useEffect(() => {
    let timer;
    const check = async () => {
      const lock = await getLockStatus(member.id);
      setLockRemaining(lock ? lock.remainingMs : null);
      if (lock) timer = setTimeout(check, 1000);
    };
    check();
    return () => clearTimeout(timer);
  }, [member.id]);

  const submit = useCallback(async (nextPin) => {
    if (lockRemaining) return;
    setError(null);
    const res = await attemptLogin(member.id, nextPin);
    if (res.ok) { onSuccess(res.member); return; }
    setPin('');
    if (res.reason === 'LOCKED') { setLockRemaining(res.remainingMs); setError('Terkunci 5 menit karena 5 kali salah.'); }
    else if (res.reason === 'WRONG_PIN') setError(`PIN salah. ${res.failsLeft} percobaan lagi.`);
    else setError('PIN salah.');
  }, [member.id, lockRemaining, onSuccess]);

  const tap = (d) => {
    if (lockRemaining) return;
    const next = (pin + d).slice(0, 4);
    setPin(next);
    if (next.length === 4) submit(next);
  };

  return html`
    <div style="padding:24px 16px;text-align:center">
      <${Avatar} member=${member} size=${120} />
      <h2 style="font-size:calc(22px*var(--font-scale))">${member.nama}</h2>
      <div style="display:flex;gap:12px;justify-content:center;margin:12px 0">
        ${[0, 1, 2, 3].map((i) => html`
          <div key=${i} style=${{
            width: '18px', height: '18px', borderRadius: '50%', border: '3px solid var(--line)',
            background: i < pin.length ? 'var(--navy)' : 'transparent',
          }}></div>
        `)}
      </div>
      ${lockRemaining
        ? html`<p style="color:var(--danger);font-weight:700">Terkunci. Coba lagi dalam ${Math.ceil(lockRemaining / 1000)} detik.</p>`
        : error ? html`<p style="color:var(--danger);font-weight:700">${error}</p>` : null}
      <div class="pin-pad" style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;max-width:280px;margin:16px auto">
        ${['1','2','3','4','5','6','7','8','9'].map((d) => html`<button key=${d} onClick=${() => tap(d)}>${d}</button>`)}
        <button onClick=${onBack} style="font-size:16px">Bukan saya</button>
        <button onClick=${() => tap('0')}>0</button>
        <button onClick=${() => setPin(pin.slice(0, -1))}>⌫</button>
      </div>
    </div>
  `;
}

/** FR-LOG-01 AC2 (sisi perangkat baru): masukkan kode, tunggu persetujuan pemilik. */
function PairingScreen({ onPaired, onSkipDev }) {
  const [code, setCode] = useState('');
  const [status, setStatus] = useState('idle'); // idle|requesting|waiting|rejected|error
  const [errorMsg, setErrorMsg] = useState(null);

  const submit = async () => {
    setStatus('requesting'); setErrorMsg(null);
    try {
      const { request_id, poll_token } = await requestJoin(code.trim(), 'Perangkat baru');
      setStatus('waiting');
      const tick = async () => {
        const r = await pollJoin(request_id, poll_token);
        if (r.status === 'pending') { setTimeout(tick, 3000); return; }
        if (r.status === 'approved') { await finishPairing(r.login, r.password); onPaired(); return; }
        if (r.status === 'rejected') { setStatus('rejected'); return; }
        setStatus('error'); setErrorMsg(`Status: ${r.status}`);
      };
      tick();
    } catch (e) {
      setStatus('error'); setErrorMsg(e.message);
    }
  };

  return html`
    <div style="padding:24px 16px;text-align:center;max-width:420px;margin:0 auto">
      <h2>Gabungkan perangkat ini</h2>
      <p style="color:var(--muted)">Minta kode 6 digit dari pemilik toko, lalu masukkan di sini.</p>
      <input value=${code} onInput=${(e) => setCode(e.target.value)} maxlength="6" inputmode="numeric"
        placeholder="123456" style="text-align:center;font-size:28px;letter-spacing:8px;width:100%;margin:12px 0" />
      <button class="primary main" style="width:100%" disabled=${status === 'requesting' || status === 'waiting' || code.length !== 6} onClick=${submit}>
        ${status === 'waiting' ? 'Menunggu persetujuan pemilik…' : 'Gabung'}
      </button>
      ${status === 'rejected' ? html`<p style="color:var(--danger)">Permintaan ditolak pemilik.</p>` : null}
      ${status === 'error' ? html`<p style="color:var(--danger)">${errorMsg}</p>` : null}
      <p style="margin-top:24px"><button onClick=${onSkipDev} style="min-height:auto;border:none;color:var(--muted)">Lewati (mode latihan, data lokal saja)</button></p>
    </div>
  `;
}

/** Layar "Perangkat" (pemilik/kerabat): buat kode undangan + setujui permintaan (FR-LOG-01). */
function DevicesScreen({ member, onBack }) {
  const [code, setCode] = useState(null);
  const [pending, setPending] = useState([]);
  const [msg, setMsg] = useState(null);

  const refresh = async () => {
    const pin = prompt('Masukkan PIN Anda untuk memuat daftar permintaan:');
    if (!pin) return;
    try { setPending(await listRequested(member.id, pin)); } catch (e) { setMsg(e.message); }
  };

  const makeInvite = async () => {
    const pin = prompt('Masukkan PIN Anda untuk membuat kode undangan:');
    if (!pin) return;
    try { const r = await createInvite(member.id, pin); setCode(r); } catch (e) { setMsg(e.message); }
  };

  const decide = async (inviteId, decision) => {
    const pin = prompt('Masukkan PIN Anda untuk mengonfirmasi:');
    if (!pin) return;
    try { await approveInvite(member.id, pin, inviteId, decision); setMsg('Selesai.'); await refresh(); }
    catch (e) { setMsg(e.message); }
  };

  return html`
    <div style="padding:16px;max-width:480px;margin:0 auto">
      <button onClick=${onBack} style="min-height:auto;border:none">← Kembali</button>
      <h2>Perangkat</h2>
      <button class="primary" onClick=${makeInvite}>Buat kode undangan</button>
      ${code ? html`<p style="font-size:32px;font-weight:900;letter-spacing:8px;text-align:center">${code.code}</p>
        <p style="color:var(--muted)">Berlaku 15 menit, sekali pakai.</p>` : null}
      <h3>Permintaan menunggu</h3>
      <button onClick=${refresh}>Muat ulang</button>
      ${pending.map((p) => html`
        <div key=${p.id} style="display:flex;justify-content:space-between;align-items:center;border:1px solid var(--line);border-radius:10px;padding:8px;margin:8px 0">
          <span>${p.requested_device_name}</span>
          <span>
            <button class="primary" onClick=${() => decide(p.id, 'approve')}>Setujui</button>
            <button class="danger" onClick=${() => decide(p.id, 'reject')}>Tolak</button>
          </span>
        </div>
      `)}
      ${msg ? html`<p>${msg}</p>` : null}
    </div>
  `;
}

const ROLE_OPTIONS = ['pemilik', 'kerabat', 'pegawai', 'pembantu'];

function emptyMember(role = 'pegawai') {
  return { nama: '', role, permissions: { ...ROLE_PRESETS[role] }, drawer_mode: defaultDrawerModeFor(role), active: true };
}

/** MS-1.5 / FR-USR-01: kelola anggota, peran, izin. FR-USR-04 AC1: log aktivitas. */
function MembersScreen({ member, onBack }) {
  const [list, setList] = useState([]);
  const [edit, setEdit] = useState(null); // member sedang diedit/ditambah
  const [log, setLog] = useState(null);
  const [msg, setMsg] = useState(null);

  const refresh = async () => {
    const pin = prompt('Masukkan PIN Anda untuk memuat daftar anggota:');
    if (!pin) return;
    try { setList(await listMembersRemote(member.id, pin)); setMsg(null); } catch (e) { setMsg(e.message); }
  };

  const save = async () => {
    const pin = prompt('Masukkan PIN Anda untuk menyimpan:');
    if (!pin) return;
    try { await saveMember(member.id, pin, edit); setEdit(null); setMsg('Tersimpan.'); await refresh(); }
    catch (e) { setMsg(e.message); }
  };

  const loadLog = async () => {
    const pin = prompt('Masukkan PIN Anda untuk melihat log aktivitas:');
    if (!pin) return;
    try { setLog(await listActivityLog(member.id, pin)); } catch (e) { setMsg(e.message); }
  };

  const setRole = (role) => setEdit((m) => ({ ...m, role, permissions: { ...ROLE_PRESETS[role] }, drawer_mode: defaultDrawerModeFor(role) }));
  const togglePerm = (k) => setEdit((m) => ({ ...m, permissions: { ...m.permissions, [k]: !m.permissions[k] } }));

  // FR-USR-05: Pemilik setel PIN baru utk anggota mana pun (BR-LOG-11), lewat langkah-PIN sendiri.
  const resetPin = async (target) => {
    const newPin = prompt(`PIN baru untuk ${target.nama} (4 digit):`);
    if (!newPin) return;
    if (isWeakPin(newPin)) { setMsg('PIN terlalu mudah ditebak, pilih yang lain.'); return; }
    const actorPin = prompt('Masukkan PIN Anda untuk mengonfirmasi:');
    if (!actorPin) return;
    try {
      await changePin({ memberId: target.id, newPin, actorMemberId: member.id, actorPin });
      setMsg('PIN berhasil diganti.');
    } catch (e) { setMsg(e.message); }
  };

  if (edit) {
    const lockP = edit.role !== 'pemilik';
    return html`
      <div style="padding:16px;max-width:480px;margin:0 auto">
        <button onClick=${() => setEdit(null)} style="min-height:auto;border:none">← Batal</button>
        <h2>${edit.id ? 'Ubah anggota' : 'Tambah anggota'}</h2>
        <label>Nama<br/><input value=${edit.nama} onInput=${(e) => setEdit({ ...edit, nama: e.target.value })} /></label>
        <label style="display:block;margin-top:8px">Peran<br/>
          <select value=${edit.role} onChange=${(e) => setRole(e.target.value)}>
            ${ROLE_OPTIONS.map((r) => html`<option value=${r}>${r}</option>`)}
          </select>
        </label>
        <label style="display:block;margin-top:8px">Laci<br/>
          <select value=${edit.drawer_mode} onChange=${(e) => setEdit({ ...edit, drawer_mode: e.target.value })}>
            <option value="bersama">Laci bersama</option>
            <option value="pribadi">Laci pribadi</option>
          </select>
        </label>
        <label style="display:block;margin-top:8px">
          <input type="checkbox" checked=${!!edit.is_minor}
            onChange=${(e) => setEdit({ ...edit, is_minor: e.target.checked, permissions: e.target.checked ? { ...edit.permissions, cash_service: false } : edit.permissions })} />
          Anggota di bawah 18 tahun (BR-ROL-09)
        </label>
        ${edit.is_minor ? html`
          <label style="display:block;margin-top:4px">
            <input type="checkbox" checked=${!!edit.guardian_consent} onChange=${(e) => setEdit({ ...edit, guardian_consent: e.target.checked })} />
            Persetujuan orang tua/wali dicatat (wajib sebelum unggah foto)
          </label>` : null}
        <h3>Izin</h3>
        ${PERMISSION_KEYS.map((k) => html`
          <label style="display:flex;align-items:center;gap:8px;opacity:${(lockP && OWNER_ONLY_KEYS.includes(k)) || (edit.is_minor && k === 'cash_service') ? 0.4 : 1}">
            <input type="checkbox" checked=${!!edit.permissions[k]}
              disabled=${(lockP && OWNER_ONLY_KEYS.includes(k)) || (edit.is_minor && k === 'cash_service')}
              onChange=${() => togglePerm(k)} /> ${k}${OWNER_ONLY_KEYS.includes(k) ? ' (P)' : ''}
          </label>
        `)}
        <div style="display:flex;gap:8px;margin-top:12px">
          <button class="primary" onClick=${save}>Simpan</button>
          ${edit.id ? html`<button onClick=${() => resetPin(edit)}>Setel PIN baru</button>` : null}
        </div>
        ${msg ? html`<p>${msg}</p>` : null}
      </div>
    `;
  }

  return html`
    <div style="padding:16px;max-width:480px;margin:0 auto">
      <button onClick=${onBack} style="min-height:auto;border:none">← Kembali</button>
      <h2>Anggota</h2>
      <button onClick=${refresh}>Muat ulang</button>
      <button class="primary" onClick=${() => setEdit(emptyMember())}>Tambah anggota</button>
      ${list.map((m) => html`
        <div key=${m.id} style="display:flex;justify-content:space-between;align-items:center;border:1px solid var(--line);border-radius:10px;padding:8px;margin:8px 0">
          <span>${m.nama} <small style="color:var(--muted)">(${m.role}${m.active ? '' : ', nonaktif'})</small></span>
          <button onClick=${() => setEdit(m)}>Ubah</button>
        </div>
      `)}
      <h3>Log aktivitas</h3>
      <button onClick=${loadLog}>Muat log</button>
      ${(log || []).map((a) => html`
        <div key=${a.id} style="font-size:0.85em;border-bottom:1px solid var(--line);padding:4px 0">
          ${new Date(a.occurred_at).toLocaleString()} — ${a.action} ${a.entity}
        </div>
      `)}
      ${msg ? html`<p>${msg}</p>` : null}
    </div>
  `;
}

/** Placeholder beranda setelah login -- bilah atas + "Ganti orang" (FR-LOG-03). Kasir sungguhan: MS-2.x+. */
function Home({ member, online, offline, onGantiOrang, onOpenDevices, onOpenMembers, onToggleMode, onChangeMyPin }) {
  const canSwitchMode = member.role === 'pemilik' || member.role === 'kerabat'; // FR-USR-03 AC1
  return html`
    <div>
      <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 16px;background:var(--navy);color:#fff">
        <button onClick=${onGantiOrang} style="display:flex;align-items:center;gap:8px;background:transparent;border:none;color:#fff;min-height:auto">
          <${Avatar} member=${member} size=${32} /> <span>${member.nama}</span>
        </button>
        <span style="display:flex;align-items:center;gap:12px">
          ${canSwitchMode ? html`<button onClick=${onToggleMode} style="min-height:auto;border:1px solid #fff;color:#fff;background:transparent">
            Mode ${member.view_mode === 'lengkap' ? 'sederhana' : 'lengkap'}</button>` : null}
          <button onClick=${onChangeMyPin} style="min-height:auto;border:1px solid #fff;color:#fff;background:transparent">Ganti PIN saya</button>
          ${(member.role === 'pemilik' || member.permissions?.manage_members_settings)
            ? html`<button onClick=${onOpenMembers} style="min-height:auto;border:1px solid #fff;color:#fff;background:transparent">Anggota</button>
              <button onClick=${onOpenDevices} style="min-height:auto;border:1px solid #fff;color:#fff;background:transparent">Perangkat</button>` : null}
          <span style=${{ color: online ? '#fff' : 'var(--warn)' }}>${online ? 'ONLINE' : 'OFFLINE'}</span>
        </span>
      </div>
      ${offline.level === 'warn' ? html`
        <div style="background:var(--warn);color:#0b0f1a;padding:8px 16px;font-weight:700">
          Offline ${offline.days} hari. Sambungkan ke internet dalam ${offline.daysLeft} hari lagi agar jualan tidak terkunci.
        </div>` : null}
      ${offline.level === 'locked' ? html`
        <div style="background:var(--danger);color:#fff;padding:8px 16px;font-weight:700">
          Offline lebih dari 7 hari (BR-OFF-10). Jualan dikunci sampai perangkat tersambung internet.
        </div>` : null}
      <div style="padding:16px;max-width:480px;margin:0 auto">
        <p style="color:var(--muted)">Kasir, laci, dan menu lain menyusul per milestone (lihat doc/Milestone.md).</p>
      </div>
    </div>
  `;
}

function App() {
  const [online, setOnline] = useState(navigator.onLine);
  const [members, setMembers] = useState([]);
  const [picking, setPicking] = useState(null); // member yang sedang masukkan PIN
  const [active, setActive] = useState(null);
  const [ready, setReady] = useState(false);
  const [offline, setOffline] = useState({ days: 0, level: 'none' });
  const [paired, setPaired] = useState(null); // null = belum dicek
  const [showDevices, setShowDevices] = useState(false);
  const [showMembers, setShowMembers] = useState(false);

  const refreshMembers = useCallback(async () => setMembers(await listMembers()), []);

  useEffect(() => {
    (async () => {
      await requestPersistentStorage();
      const devSkip = await getMeta('dev_skip_pairing', false);
      setPaired((await isPaired()) || devSkip);
      await seedDemoMembersIfEmpty();
      await refreshMembers();
      setActive(await getActiveMember());
      setReady(true);
    })();
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, [refreshMembers]);

  // FR-LOG-03 AC2: auto-keluar ke layar foto setelah idle; sentuhan/ketukan mereset.
  useEffect(() => {
    if (!active) return;
    const onActivity = () => touchActivity();
    ['pointerdown', 'keydown'].forEach((ev) => window.addEventListener(ev, onActivity));
    const t = setInterval(async () => {
      if (await checkIdleTimeout(IDLE_LOGOUT_MS)) setActive(null);
    }, 5000);
    return () => { ['pointerdown', 'keydown'].forEach((ev) => window.removeEventListener(ev, onActivity)); clearInterval(t); };
  }, [active]);

  // FR-LOG-05 / BR-OFF-10: hitung lama offline dari kontak server terakhir.
  useEffect(() => {
    const tick = async () => setOffline(offlineStatus(await getMeta('last_server_contact')));
    tick();
    const t = setInterval(tick, 60000);
    return () => clearInterval(t);
  }, []);

  if (!ready) return html`<div style="padding:24px">Memuat…</div>`;

  if (!paired) {
    return html`<${PairingScreen} onPaired=${() => setPaired(true)}
      onSkipDev=${async () => { await setMeta('dev_skip_pairing', true); setPaired(true); }} />`;
  }

  if (!active) {
    if (picking) {
      return html`<${PinScreen} member=${picking} onBack=${() => setPicking(null)}
        onSuccess=${(m) => { setActive(m); setPicking(null); }} />`;
    }
    return html`<${PhotoPicker} members=${members} onPick=${setPicking} />`;
  }

  if (showDevices) {
    return html`<${DevicesScreen} member=${active} onBack=${() => setShowDevices(false)} />`;
  }

  if (showMembers) {
    return html`<${MembersScreen} member=${active} onBack=${() => setShowMembers(false)} />`;
  }

  const toggleMode = async () => {
    const next = active.view_mode === 'lengkap' ? 'sederhana' : 'lengkap';
    try {
      await setViewMode(active.id, next);
      await db.members.update(active.id, { view_mode: next });
      setActive({ ...active, view_mode: next });
    } catch (e) { alert(e.message); }
  };

  const changeMyPin = async () => {
    const oldPin = prompt('PIN lama Anda:');
    if (!oldPin) return;
    const newPin = prompt('PIN baru (4 digit):');
    if (!newPin) return;
    if (isWeakPin(newPin)) { alert('PIN terlalu mudah ditebak, pilih yang lain.'); return; }
    try { await changePin({ memberId: active.id, newPin, oldPin }); alert('PIN berhasil diganti.'); }
    catch (e) { alert(e.message); }
  };

  return html`<${Home} member=${active} online=${online} offline=${offline}
    onGantiOrang=${async () => { await gantiOrang(); setActive(null); }} onOpenDevices=${() => setShowDevices(true)}
    onOpenMembers=${() => setShowMembers(true)} onToggleMode=${toggleMode} onChangeMyPin=${changeMyPin} />`;
}

render(html`<${App} />`, document.getElementById('app'));
