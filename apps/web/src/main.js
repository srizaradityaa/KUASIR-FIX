// Entry point. Buildless: Preact+htm via esm.sh (deviation dari Tech_stack_dan_arsitektur.md
// yang mewajibkan React+Vite+TS+Tailwind -- npm belum bisa dipakai di sesi build ini).
import { h, render } from 'https://esm.sh/preact@10.23.1';
import { useEffect, useState, useCallback } from 'https://esm.sh/preact@10.23.1/hooks';
import htm from 'https://esm.sh/htm@3.1.1';
import { requestPersistentStorage, correctedNow, getMeta } from './db.js';
import { APP_VERSION } from './config.js';
import { seedDemoMembersIfEmpty } from './seed.js';
import {
  listMembers, attemptLogin, getActiveMember, gantiOrang, touchActivity, checkIdleTimeout,
  getLockStatus, IDLE_LOGOUT_MS,
} from './auth.js';
import { offlineStatus } from '../../../packages/shared/offline.mjs';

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

/** Placeholder beranda setelah login -- bilah atas + "Ganti orang" (FR-LOG-03). Kasir sungguhan: MS-2.x+. */
function Home({ member, online, offline, onGantiOrang }) {
  return html`
    <div>
      <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 16px;background:var(--navy);color:#fff">
        <button onClick=${onGantiOrang} style="display:flex;align-items:center;gap:8px;background:transparent;border:none;color:#fff;min-height:auto">
          <${Avatar} member=${member} size=${32} /> <span>${member.nama}</span>
        </button>
        <span style=${{ color: online ? '#fff' : 'var(--warn)' }}>${online ? 'ONLINE' : 'OFFLINE'}</span>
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

  const refreshMembers = useCallback(async () => setMembers(await listMembers()), []);

  useEffect(() => {
    (async () => {
      await requestPersistentStorage();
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

  if (!active) {
    if (picking) {
      return html`<${PinScreen} member=${picking} onBack=${() => setPicking(null)}
        onSuccess=${(m) => { setActive(m); setPicking(null); }} />`;
    }
    return html`<${PhotoPicker} members=${members} onPick=${setPicking} />`;
  }

  return html`<${Home} member=${active} online=${online} offline=${offline} onGantiOrang=${async () => { await gantiOrang(); setActive(null); }} />`;
}

render(html`<${App} />`, document.getElementById('app'));
