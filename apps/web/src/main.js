// Entry point. Preact+htm dibundel Vite (lihat doc/Temuan_audit.md -- deviation tercatat dari
// Tech_stack_dan_arsitektur.md yg mewajibkan React+TS+Tailwind; keputusan ganti/pertahankan
// stack menunggu pemilik, build sudah jalan lewat Vite per sesi ini).
import { h, render } from 'preact';
import { useEffect, useState, useCallback, useRef } from 'preact/hooks';
import htm from 'htm';
import { db, LATIHAN, requestPersistentStorage, getMeta, setMeta, wipeLocalData } from './db.js';
import { seedLatihanIfEmpty } from './latihan.js';
import { DataScreen } from './backup_ui.js';
import { HelpScreen, LatihanBar, Tour } from './help_ui.js';
import { usePaket } from './plan.js';
import { PlanBanner, LockedScreen } from './plan_ui.js';
import { AdminApp } from './admin_ui.js';
import { supabase } from './supabase.js';
import { APP_VERSION } from './config.js';
import { seedDemoMembersIfEmpty } from './seed.js';
import {
  listMembers, attemptLogin, getActiveMember, gantiOrang, touchActivity, checkIdleTimeout,
  getLockStatus, IDLE_LOGOUT_MS,
} from './auth.js';
import { offlineStatus } from '../../../packages/shared/offline.mjs';
import { requestJoin, pollJoin, finishPairing, isPaired, recoverAsOwner } from './pairing.js';
import { QUICK_CASH, suggestCash, changeReceh, composePay } from '../../../packages/shared/kembalian.mjs';
import { useBackLayer } from './nav.js';
import { resolveRoute } from '../../../packages/shared/routes.mjs';
import { ConsignScreen } from './consign_ui.js';
import { listConsignors } from './consign.js';
import { listProviders, ppobOverview } from './ppob.js';
import { PpobScreen, CashServiceScreen } from './consign_ui.js';
import { canCashService } from './consign.js';
import { CashBookScreen, ProfitLossScreen, HistoryScreen, OwnerScreen } from './cash_ui.js';
import { UnmetForm, UnmetScreen } from './unmet_ui.js';
import { PriceCheckScreen } from './pricecheck_ui.js';
import { SettingsScreen, SimpleHome, loadAppearance } from './settings_ui.js';
import { ImportScreen, exportProducts, BulkPriceScreen, LabelScreen, PriceInsight, PriceHistory } from './products_tools_ui.js';
import { TodayScreen, ReportDetailScreen, TargetsScreen } from './report_ui.js';
import { hasPerm } from '../../../packages/shared/cashbook.mjs';
import { listCustomers, refreshCustomers, upsertCustomer, isiSaldo, cairkanSaldo, terimaDeposit, kembalikanDeposit, tabungKembali, anonymizeCustomer, customerStats, specialToday } from './customers.js';
import { SuppliersScreen, ExpiryBanner, PurchaseScreen, PurchaseReviewScreen, SupplierOrdersScreen, SupplierDebtScreen, RestockScreen, StockScreen, OpnameScreen } from './purchase_ui.js';
import { suppliersVisitingToday, savePurchase } from './purchases.js';
import { kasbonOverview, kasbonDetail, bayarKasbon, putihkanKasbon } from './kasbon.js';
import { kartuPiutangText, tagihMessage, tagihLink } from '../../../packages/shared/piutang.mjs';
import { waLink } from '../../../packages/shared/phone.mjs';
import { receiptLines } from '../../../packages/shared/receipt.mjs';
import { receiptFor, getTpl, saveTpl, printBle, printBrowser, receiptWaLink } from './print.js';
import { subscribePush, pushSupported, listNotifications, notifPrefs } from './push.js';
import { createInvite, listRequested, approveInvite, listDevices, revokeDevice } from './devices.js';
import { listMembersRemote, saveMember, listActivityLog, changePin } from './members.js';
import { isWeakPin } from '../../../packages/shared/pin.mjs';
import { PERMISSION_KEYS, OWNER_ONLY_KEYS, ROLE_PRESETS, defaultDrawerModeFor } from '../../../packages/shared/roles.mjs';
import {
  listCategories, upsertCategory, listProducts, upsertProduct, duplicateProduct, setArchived,
  listProductUnits, upsertProductUnit, removeProductUnit,
  ensureDefaultPriceList, listPriceTiers, upsertPriceTier, removePriceTier,
  listPromoPrices, upsertPromoPrice, removePromoPrice, computePrice, findByBarcode, recordUnmetRequest,
} from './products.js';
import { formatStock, quickWeighSteps, weighedLineTotal, allocateProportional } from '../../../packages/shared/money.mjs';
import { searchProducts } from '../../../packages/shared/search.mjs';
import { verifyPinLocal } from '../../../packages/shared/pin.mjs';
import { uuid7 } from '../../../packages/shared/uuid7.mjs';
import { dayKey } from '../../../packages/shared/today.mjs';
import { parseRp } from '../../../packages/shared/rupiah.mjs';
import { drawerStale, DENOMS, denomTotal } from '../../../packages/shared/laci.mjs';
import { ucapkanTotal, ucapkanKembalian } from '../../../packages/shared/terbilang.mjs';
import { saveSale, getDeviceId, cancelOrder, listOpenOrders, lastBasket } from './sales.js';
import { startSyncLoop, kickSync, pendingCount, pullMembers } from './sync.js';
import { listOpenRejections, resolveRejection } from './review.js';
import { drawerState, openSession, drawerBalance, myDrawer, openSessionOf, canSeeSelisih, getSettings, handover, closeSession, sessionReport, latestSession } from './drawer.js';

const html = htm.bind(h);

function initials(nama) {
  return (nama || '?').trim().slice(0, 1).toUpperCase();
}
// UI-UX §2.1d.6: tanpa kotak navy/hitam; pastel dari palet chip, teks gelap sepasang.
const AVATAR_COLORS = [['#f6d37a', '#7a4b00'], ['#a9dde0', '#0b4a57'], ['#f6cfd6', '#7a1f33'], ['#d9cdef', '#3e2466'], ['#c7ead2', '#1f5c33'], ['#cfe3f7', '#163a64']];
function avatarColor(id) {
  let sum = 0;
  for (const c of id) sum += c.charCodeAt(0);
  return AVATAR_COLORS[sum % AVATAR_COLORS.length];
}

function Avatar({ member, size = 96 }) {
  return html`
    <div style=${{
      width: `${size}px`, height: `${size}px`, borderRadius: '14px', border: '3px solid var(--line)',
      background: avatarColor(member.id)[0], color: avatarColor(member.id)[1], display: 'flex', alignItems: 'center',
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
            style="display:flex;flex-direction:column;align-items:center;gap:8px;padding:12px;border:none;background:transparent">
            <${Avatar} member=${m} size=${96} />
            <span style="font-size:calc(20px*var(--font-scale));font-weight:700">${m.nama}</span>
          </button>
        `)}
      </div>
      ${members.length === 0 ? html`<p style="color:var(--muted)">Belum ada anggota. Menunggu persetujuan perangkat & sinkron.</p>` : null}
    </div>
  `;
}

/** Layar PIN (UI-UX 4.1): foto besar, titik 4–6, papan 3x4, tombol OK, "Bukan saya". */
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
    setPin((pin + d).slice(0, 6)); // PIN 4–6 angka (form /admin); masuk lewat tombol OK, bukan otomatis di angka ke-4
  };

  return html`
    <div style="padding:24px 16px;text-align:center">
      <${Avatar} member=${member} size=${120} />
      <h2 style="font-size:calc(22px*var(--font-scale))">${member.nama}</h2>
      <div style="display:flex;gap:12px;justify-content:center;margin:12px 0">
        ${Array.from({ length: Math.max(4, pin.length) }, (_, i) => i).map((i) => html`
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
        <button onClick=${onBack} >Bukan saya</button>
        <button onClick=${() => tap('0')}>0</button>
        <button onClick=${() => setPin(pin.slice(0, -1))}>⌫</button>
      </div>
      <button class="primary main" style="width:100%;max-width:280px" disabled=${pin.length < 4 || !!lockRemaining} onClick=${() => submit(pin)}>OK</button>
    </div>
  `;
}

/** FR-LOG-01 AC2 (sisi perangkat baru): masukkan kode, tunggu persetujuan pemilik. */
function PairingScreen({ onPaired, onSkipDev }) {
  const [code, setCode] = useState('');
  const [status, setStatus] = useState('idle'); // idle|requesting|waiting|rejected|error
  const [errorMsg, setErrorMsg] = useState(null);

  const submit = async (join = code.trim()) => {
    setStatus('requesting'); setErrorMsg(null);
    try {
      const { request_id, poll_token } = await requestJoin(join, 'Perangkat baru');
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

  // Tautan undangan /gabung/<token> (WA/QR dari device-invite-create): langsung kirim permintaan.
  useEffect(() => {
    const token = location.pathname.match(/^\/gabung\/([\w-]+)/)?.[1];
    if (token) { history.replaceState(null, '', '/'); submit({ token }); }
  }, []);

  return html`
    <div style="padding:24px 16px;text-align:center;max-width:420px;margin:0 auto">
      <h2>Gabungkan perangkat ini</h2>
      <p style="color:var(--muted)">Minta kode 6 digit dari pemilik toko, lalu masukkan di sini.</p>
      <input value=${code} onInput=${(e) => setCode(e.target.value)} maxlength="6" inputmode="numeric"
        placeholder="123456" style="text-align:center;font-size:28px;letter-spacing:8px;width:100%;margin:12px 0" />
      <button class="primary main" style="width:100%" disabled=${status === 'requesting' || status === 'waiting' || code.length !== 6} onClick=${() => submit()}>
        ${status === 'waiting' ? 'Menunggu persetujuan pemilik…' : 'Gabung'}
      </button>
      ${status === 'rejected' ? html`<p style="color:var(--danger)">Permintaan ditolak pemilik.</p>` : null}
      ${status === 'error' ? html`<p style="color:var(--danger)">${errorMsg}</p>` : null}
      ${/* Temuan #2 (BR-LOG-10): pulihkan ke perangkat baru lewat login password pemilik. */ ''}
      <p style="margin-top:12px"><button onClick=${async () => {
        const email = prompt('Email pemilik:');
        if (!email) return;
        const password = prompt('Kata sandi:');
        if (!password) return;
        try { await recoverAsOwner(email, password, 'Perangkat baru'); onPaired(); }
        catch (e) { setStatus('error'); setErrorMsg(e.message); }
      }} style="border:none;color:var(--muted)">Pulihkan sbg pemilik (lupa semua perangkat)</button></p>
      ${import.meta.env.DEV || localStorage.getItem('kuasir_dev') === '1' ? html`<p style="margin-top:12px"><button onClick=${onSkipDev} style="border:none;color:var(--muted)">Lewati (khusus pengembang, data lokal saja)</button></p>` : null}
    </div>
  `;
}

/** Layar "Perangkat" (pemilik/kerabat): buat kode undangan + setujui permintaan (FR-LOG-01). */
function DevicesScreen({ member, onBack }) {
  const [code, setCode] = useState(null);
  const [pending, setPending] = useState([]);
  const [devices, setDevices] = useState([]);
  const [msg, setMsg] = useState(null);

  const refresh = async () => {
    if (!requireOnline()) return;
    const pin = prompt('Masukkan PIN Anda untuk memuat daftar permintaan:');
    if (!pin) return;
    try { setPending(await listRequested(member.id, pin)); } catch (e) { setMsg(e.message); }
  };

  // Temuan #2 (FR-LOG-04): revokeDevice() sudah ada di lib tapi tak ada UI pemanggilnya.
  const refreshDevices = async () => {
    if (!requireOnline()) return;
    const pin = prompt('Masukkan PIN Anda untuk memuat daftar perangkat:');
    if (!pin) return;
    try { setDevices(await listDevices(member.id, pin)); } catch (e) { setMsg(e.message); }
  };
  const revoke = async (deviceId, nama) => {
    if (!confirm(`Cabut akses perangkat "${nama || deviceId}"? Perangkat itu harus dipasangkan ulang.`)) return;
    if (!requireOnline()) return;
    const pin = prompt('Masukkan PIN Anda utk mengonfirmasi:');
    if (!pin) return;
    try { await revokeDevice(member.id, pin, deviceId); setMsg('Perangkat dicabut.'); await refreshDevices(); }
    catch (e) { setMsg(e.message); }
  };
  // Temuan #26: satu2nya cara kembali ke PairingScreen dulu hapus data situs manual lewat DevTools.
  const resetThisDevice = async () => {
    if (!confirm('Lepas/reset perangkat INI? Semua data lokal (antrean kirim yg belum terkirim jg) akan dihapus dan app kembali ke layar pemasangan.')) return;
    await wipeLocalData();
    location.reload();
  };

  const makeInvite = async () => {
    if (!requireOnline()) return;
    const pin = prompt('Masukkan PIN Anda untuk membuat kode undangan:');
    if (!pin) return;
    try { const r = await createInvite(member.id, pin); setCode(r); } catch (e) { setMsg(e.message); }
  };

  const decide = async (inviteId, decision) => {
    if (!requireOnline()) return;
    const pin = prompt('Masukkan PIN Anda untuk mengonfirmasi:');
    if (!pin) return;
    try { await approveInvite(member.id, pin, inviteId, decision); setMsg('Selesai.'); await refresh(); }
    catch (e) { setMsg(e.message); }
  };

  return html`
    <div style="padding:16px;max-width:480px;margin:0 auto">
      <button onClick=${onBack} style="border:none">← Kembali</button>
      <h2>Perangkat</h2>
      <button class="primary" onClick=${makeInvite}>Buat kode undangan</button>
      ${code ? html`<p style="font-size:32px;font-weight:900;letter-spacing:8px;text-align:center">${code.code}</p>
        ${/* Temuan #5: qr_payload/wa_url dulu dibuang client, cuma kode teks yg ditampilkan. */ ''}
        ${code.url ? html`<p style="text-align:center"><a href=${code.url} target="_blank" rel="noopener">${code.url}</a></p>` : null}
        ${code.wa_url ? html`<p style="text-align:center"><a class="outline-accent" style="display:inline-block" href=${code.wa_url} target="_blank" rel="noopener">Bagikan via WhatsApp</a></p>` : null}
        <p style="color:var(--muted)">Berlaku 15 menit, sekali pakai.</p>` : null}
      <h3>Permintaan menunggu</h3>
      <button onClick=${refresh}>Muat ulang</button>
      ${pending.map((p) => html`
        <div key=${p.id} style="display:flex;justify-content:space-between;align-items:center;border:1px solid var(--line);border-radius:10px;padding:8px;margin:8px 0">
          <span>${p.requested_device_name}<br/><small style="color:var(--muted)">${new Date(p.requested_at).toLocaleString('id-ID')}</small></span>
          <span>
            <button class="primary" onClick=${() => decide(p.id, 'approve')}>Setujui</button>
            <button class="danger" onClick=${() => decide(p.id, 'reject')}>Tolak</button>
          </span>
        </div>
      `)}
      <h3>Perangkat terdaftar</h3>
      <button onClick=${refreshDevices}>Muat ulang</button>
      ${devices.map((d) => html`
        <div key=${d.id} style="display:flex;justify-content:space-between;align-items:center;border:1px solid var(--line);border-radius:10px;padding:8px;margin:8px 0">
          <span>${d.code} -- ${d.nama || '(tanpa nama)'}${d.revoked_at ? html` <b style="color:var(--danger-text)">(dicabut)</b>` : null}<br/>
            <small style="color:var(--muted)">terakhir aktif: ${d.last_seen_at ? new Date(d.last_seen_at).toLocaleString('id-ID') : '-'}</small></span>
          ${!d.revoked_at ? html`<button class="danger" onClick=${() => revoke(d.id, d.nama)}>Cabut</button>` : null}
        </div>
      `)}
      ${msg ? html`<p>${msg}</p>` : null}
      <h3>Perangkat ini</h3>
      <button class="danger" onClick=${resetThisDevice}>Lepas/reset perangkat ini</button>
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
  const [logMemberId, setLogMemberId] = useState(''); // Temuan #10: filter log aktivitas
  const [logAction, setLogAction] = useState('');
  const [logSince, setLogSince] = useState('');
  const [logUntil, setLogUntil] = useState('');
  const [msg, setMsg] = useState(null);

  const refresh = async () => {
    if (!requireOnline()) return;
    const pin = prompt('Masukkan PIN Anda untuk memuat daftar anggota:');
    if (!pin) return;
    try { setList(await listMembersRemote(member.id, pin)); setMsg(null); } catch (e) { setMsg(e.message); }
  };

  const save = async () => {
    if (!requireOnline()) return;
    const pin = prompt('Masukkan PIN Anda untuk menyimpan:');
    if (!pin) return;
    try { await saveMember(member.id, pin, edit); setEdit(null); setMsg('Tersimpan.'); await refresh(); }
    catch (e) { setMsg(e.message); }
  };

  const loadLog = async () => {
    if (!requireOnline()) return;
    const pin = prompt('Masukkan PIN Anda untuk melihat log aktivitas:');
    if (!pin) return;
    try {
      setLog(await listActivityLog(member.id, pin, 100, {
        memberId: logMemberId || null, action: logAction.trim() || null,
        since: logSince ? new Date(logSince).toISOString() : null,
        until: logUntil ? new Date(logUntil).toISOString() : null,
      }));
    } catch (e) { setMsg(e.message); }
  };

  const setRole = (role) => setEdit((m) => ({ ...m, role, permissions: { ...ROLE_PRESETS[role] }, drawer_mode: defaultDrawerModeFor(role) }));
  const togglePerm = (k) => setEdit((m) => ({ ...m, permissions: { ...m.permissions, [k]: !m.permissions[k] } }));

  // FR-USR-05: Pemilik setel PIN baru utk anggota mana pun (BR-LOG-11), lewat langkah-PIN sendiri.
  const resetPin = async (target) => {
    if (!requireOnline()) return;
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
        <button onClick=${() => setEdit(null)} style="border:none">← Batal</button>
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
      <button onClick=${onBack} style="border:none">← Kembali</button>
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
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px">
        <select value=${logMemberId} onInput=${(e) => setLogMemberId(e.target.value)}>
          <option value="">Semua anggota</option>
          ${list.map((m) => html`<option key=${m.id} value=${m.id}>${m.nama}</option>`)}
        </select>
        <input placeholder="jenis aksi (mis. device_revoke)" value=${logAction} onInput=${(e) => setLogAction(e.target.value)} />
        <input type="date" value=${logSince} onInput=${(e) => setLogSince(e.target.value)} />
        <input type="date" value=${logUntil} onInput=${(e) => setLogUntil(e.target.value)} />
      </div>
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

/** MS-5.2 (FR-PLG-01, FR-KAS-05/06): pelanggan, saldo, deposit wadah, anonimisasi. */
function CustomersScreen({ member, onBack }) {
  const [list, setList] = useState([]);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(null); // pelanggan terpilih
  const [form, setForm] = useState(null); // null | objek form
  useBackLayer(!!sel, () => setSel(null), '/pelanggan/' + (sel?.id ?? '')); // Back: detail -> daftar, bukan beranda
  useBackLayer(!!form, () => setForm(null), '/pelanggan/form');
  const [stats, setStats] = useState(null);
  const [today, setToday] = useState([]);
  const [lists, setLists] = useState([]);
  const [msg, setMsg] = useState(null);
  const rp = (n) => `Rp${(n ?? 0).toLocaleString('id-ID')}`;
  const load = async () => {
    setList(await listCustomers(q)); setToday(await specialToday());
    setLists(await db.master_price_lists.toArray());
    if (sel) setSel((await db.master_customers.get(sel.id)) ?? null);
  };
  useEffect(() => { refreshCustomers().catch(() => {}).then(load); }, []);
  useEffect(() => { load(); }, [q]);
  useEffect(() => { if (sel) customerStats(sel.id).then(setStats); else setStats(null); }, [sel?.id, sel?.saldo_balance]);
  const run = async (fn) => { try { await fn(); setMsg(null); await load(); } catch (e) { setMsg(e.message.replace('VALIDATION_FAILED: ', '')); } };
  const sessionOf = async () => { const d = await myDrawer(member); return d ? (await openSessionOf(d.id))?.id ?? null : null; };
  const money = (label, fn, needSession) => run(async () => {
    const v = parseRp(prompt(label));
    if (!(v > 0)) return;
    const sid = await sessionOf();
    if (needSession && !sid && (await getDeviceId())) throw new Error('Laci belum dibuka.');
    await fn(member, sel, v, sid);
  });
  const kembaliTabung = () => run(async () => {
    const ws = (await db.master_products.toArray()).filter((p) => p.kind === 'wadah');
    const w = ws.length === 1 ? ws[0] : ws.find((p) => p.nama === prompt(`Wadah apa? (${ws.map((p) => p.nama).join(', ')})`));
    if (!w) return;
    const v = parseRp(prompt('Deposit yang dikembalikan (Rp):', sel.deposit_balance || ''));
    if (!(v > 0)) return;
    const sid = await sessionOf();
    if (!sid && (await getDeviceId())) throw new Error('Laci belum dibuka.');
    await tabungKembali(member, sel, v, sid, w.id, confirm('Kembalikan ke saldo pelanggan? (Batal = tunai dari laci)'));
  });
  const save = () => run(async () => { const r = await upsertCustomer(member, form); setForm(null); setSel(r); });
  const anon = () => run(async () => {
    if (!confirm(`Anonimkan ${sel.nama}? Data pribadi dihapus permanen; riwayat uang tetap.`)) return;
    const pin = prompt(`PIN ${member.nama}:`); if (!pin) return;
    await anonymizeCustomer(member, sel.id, pin); setSel(null);
  });
  const f = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  if (form) return html`<main><button onClick=${() => setForm(null)}>← Batal</button><h2>${form.id ? 'Ubah' : 'Tambah'} pelanggan</h2>
    ${msg ? html`<p role="alert">${msg}</p>` : null}
    <label>Nama panggilan * <input value=${form.nama ?? ''} onInput=${f('nama')} /></label>
    <label>Telepon <input value=${form.phone ?? ''} onInput=${f('phone')} inputmode="tel" /></label>
    <label>Alamat singkat <input value=${form.alamat ?? ''} onInput=${f('alamat')} /></label>
    <label>Catatan <input value=${form.catatan ?? ''} onInput=${f('catatan')} /></label>
    <label>Tipe pelanggan (daftar harga) <select value=${form.price_list_id ?? ''} onChange=${f('price_list_id')}><option value="">Eceran</option>${lists.map((l) => html`<option value=${l.id}>${l.nama}</option>`)}</select></label>
    <label>Preferensi receh <select value=${form.receh_pref ?? ''} onChange=${f('receh_pref')}><option value="">Bawaan toko</option><option value="mau">Mau receh</option><option value="tidak_mau">Tidak mau receh</option></select></label>
    <label>Tanggal khusus <input type="date" value=${form.special_date ?? ''} onInput=${f('special_date')} /></label>
    <label>Keterangan tanggal <input value=${form.special_label ?? ''} onInput=${f('special_label')} placeholder="mis. Ulang tahun" /></label>
    <button class="primary" onClick=${save}>Simpan</button></main>`;
  if (sel) return html`<main><button onClick=${() => setSel(null)}>← Daftar</button><h2>${sel.nama}</h2>
    ${msg ? html`<p role="alert">${msg}</p>` : null}
    <p>${sel.phone_e164 ? html`<a href=${waLink(sel.phone_e164)}>WhatsApp ${sel.phone_e164}</a>` : 'Tanpa telepon'} ${sel.alamat ? ` · ${sel.alamat}` : ''}</p>
    <p>Kasbon <b>${rp(sel.kasbon_balance)}</b> · Saldo <b>${rp(sel.saldo_balance)}</b> · Deposit <b>${rp(sel.deposit_balance)}</b></p>
    ${stats ? html`<p>Total belanja ${rp(stats.total)} (${stats.count} nota). Sering dibeli: ${stats.top.map((t) => t.nama).join(', ') || '—'}</p>` : null}
    <div style="display:flex;flex-wrap:wrap;gap:8px">
      <button onClick=${() => setForm({ ...sel, phone: sel.phone_e164 })}>Ubah</button>
      <button onClick=${() => money('Isi saldo (Rp):', isiSaldo, true)}>Isi saldo</button>
      <button onClick=${() => money('Cairkan saldo tunai (Rp):', cairkanSaldo, true)}>Cairkan saldo</button>
      <button onClick=${() => money('Terima deposit wadah (Rp):', terimaDeposit, true)}>Terima deposit</button>
      <button onClick=${kembaliTabung}>Tabung kembali</button>
      ${member.role === 'pemilik' ? html`<button class="link-danger" onClick=${anon}>Anonimkan</button>` : null}
    </div>
    ${stats?.history?.length ? html`<h3>Riwayat belanja</h3>${stats.history.map((s) => html`<div key=${s.id}>${new Date(s.occurred_at).toLocaleDateString('id-ID')} · ${s.receipt_no} · ${rp(s.total)}</div>`)}` : null}
  </main>`;
  return html`<main><button onClick=${onBack}>← Kembali</button><h2>Pelanggan</h2>
    ${today.length ? html`<div class="card"><b>Hari ini:</b> ${today.map((c) => html`<span key=${c.id}> ${c.nama} (${c.special_label ?? 'hari spesial'}) ${c.phone_e164 ? html`<a href=${waLink(c.phone_e164, `Selamat ${c.special_label ?? 'hari spesial'}, ${c.nama}!`)}>Kirim ucapan</a>` : null}</span>`)}</div>` : null}
    <input placeholder="Cari nama / telepon" value=${q} onInput=${(e) => setQ(e.target.value)} />
    <button class="primary" onClick=${() => setForm({})}>+ Tambah pelanggan</button>
    ${list.map((c) => html`<button key=${c.id} style="display:block;width:100%;text-align:left" onClick=${() => setSel(c)}>${c.nama} <small>${c.kasbon_balance ? `kasbon ${rp(c.kasbon_balance)}` : ''}</small></button>`)}
    ${list.length === 0 ? html`<p>Belum ada pelanggan.</p>` : null}
  </main>`;
}

/** MS-5.3 (FR-KAS-01..03): daftar & detail kasbon, bayar (FIFO / utang pilihan), pemutihan. */
function KasbonScreen({ member, onBack }) {
  const [ov, setOv] = useState(null);
  const [sort, setSort] = useState('terbesar');
  const [sel, setSel] = useState(null);
  const [det, setDet] = useState(null);
  const [card, setCard] = useState(null);
  const [msg, setMsg] = useState(null);
  const rp = (n) => `Rp${(n ?? 0).toLocaleString('id-ID')}`;
  const load = async () => {
    try { setOv(await kasbonOverview()); setMsg(null); } catch (e) { setMsg('Perlu online: ' + e.message); }
    if (sel) { try { setDet(await kasbonDetail(sel.id)); } catch { /* offline */ } }
  };
  useEffect(() => { load(); }, [sel?.id]);
  const act = async (fn) => { try { await fn(); kickSync(); setTimeout(load, 1500); } catch (e) { alert(e.message.replace('VALIDATION_FAILED: ', '')); } };
  const bayar = (debtId) => act(async () => {
    const c = await db.master_customers.get(sel.id);
    const v = parseRp(prompt(`Bayar kasbon ${c.nama} (sisa ${rp(c.kasbon_balance)}):`));
    if (!(v > 0)) return;
    const d = await myDrawer(member);
    const sid = d ? (await openSessionOf(d.id))?.id ?? null : null;
    if (!sid && (await getDeviceId())) throw new Error('Laci belum dibuka.');
    await bayarKasbon(member, c, v, { sessionId: sid, appliesTo: debtId ?? null });
  });
  const putih = () => act(async () => {
    const c = await db.master_customers.get(sel.id);
    const reason = prompt(`Putihkan sisa ${rp(c.kasbon_balance)} milik ${c.nama}. Alasan:`);
    if (reason == null) return;
    await putihkanKasbon(member, c, reason);
  });
  if (sel) {
    const open = (det?.debts ?? []).filter((d) => d.status !== 'lunas');
    return html`<main><button onClick=${() => { setSel(null); setDet(null); }}>← Daftar</button><h2>Kasbon ${sel.nama}</h2>
      <button class="primary" onClick=${() => bayar(null)}>Bayar (utang terlama dulu)</button>
      ${member.role === 'pemilik' ? html`<button class="link-danger" onClick=${putih}>Putihkan sisa</button>` : null}
      <button onClick=${async () => { const toko = (await getMeta('toko_settings'))?.toko_nama ?? 'Toko'; const c = await db.master_customers.get(sel.id); window.open(tagihLink(c?.phone_e164, tagihMessage({ toko, nama: sel.nama, debts: det?.debts ?? [] })), '_blank'); }}>Tagih lewat WhatsApp</button>
      <button onClick=${async () => { const toko = (await getMeta('toko_settings'))?.toko_nama ?? 'Toko'; setCard(kartuPiutangText({ toko, nama: sel.nama, debts: det?.debts ?? [], payments: det?.payments ?? [] })); }}>Kartu piutang</button>
      ${card ? html`<div class="card"><pre style="white-space:pre-wrap">${card}</pre>
        <button onClick=${() => navigator.clipboard?.writeText(card)}>Salin</button>
        <button onClick=${() => { const w = window.open('', '_blank'); if (w) { w.document.write(`<pre style="font:16px monospace">${card.replace(/</g, '&lt;')}</pre>`); w.document.close(); w.print(); } }}>Cetak / simpan PDF</button>
        <button onClick=${() => setCard(null)}>Tutup</button></div>` : null}
      <h3>Utang</h3>
      ${(det?.debts ?? []).map((d) => html`<div class="card" key=${d.id}>
        ${new Date(d.occurred_at).toLocaleDateString('id-ID')} · ${rp(d.amount)} · sisa <b>${rp(d.sisa)}</b> · ${d.status === 'terlambat' ? html`<b style="color:var(--danger-text)">Terlambat</b>` : d.status}
        <div><small>${d.isi ?? ''} · diberi ${d.pemberi ?? '?'}${d.due_date ? ` · jatuh tempo ${d.due_date}` : ''}</small></div>
        ${d.status !== 'lunas' ? html`<button onClick=${() => bayar(d.id)}>Bayar utang ini</button>` : null}</div>`)}
      ${open.length === 0 ? html`<p>Tidak ada utang terbuka.</p>` : null}
      <h3>Pembayaran</h3>
      ${(det?.payments ?? []).map((p) => html`<div key=${p.id}>${new Date(p.occurred_at).toLocaleDateString('id-ID')} · ${p.type} ${rp(p.amount)} · ${p.penerima ?? '?'}${p.laci ? ` · ${p.laci}` : ''}${p.reason ? ` · ${p.reason}` : ''}</div>`)}
    </main>`;
  }
  const rows = [...(ov?.customers ?? [])].sort((a, b) => (sort === 'terbesar' ? b.sisa - a.sisa : new Date(a.tertua) - new Date(b.tertua)));
  return html`<main><button onClick=${onBack}>← Kembali</button><h2>Kasbon</h2>
    ${msg ? html`<p role="alert">${msg}</p>` : null}
    ${ov ? html`<p>Total piutang <b>${rp(ov.total)}</b>${ov.aging ? html` · 0–7 hari ${rp(ov.aging.d0_7)} · 8–30 hari ${rp(ov.aging.d8_30)} · >30 hari ${rp(ov.aging.d30p)}` : ' (saldo lokal, perkiraan)'}</p>` : null}
    <button class=${sort === 'terbesar' ? 'primary' : ''} onClick=${() => setSort('terbesar')}>Terbesar</button>
    <button class=${sort === 'terlama' ? 'primary' : ''} onClick=${() => setSort('terlama')}>Terlama</button>
    ${rows.map((c) => html`<button key=${c.id} style="display:block;width:100%;text-align:left" onClick=${async () => setSel((await db.master_customers.get(c.id)) ?? c)}>${c.nama} — ${rp(c.sisa)} ${c.terlambat ? html`<b style="color:var(--danger-text)">Terlambat</b>` : ''}</button>`)}
    ${ov && rows.length === 0 ? html`<p>Tidak ada kasbon.</p>` : null}
  </main>`;
}

/** MS-5.6 (BR-TRX-05, FR-BYR-04 AC3): pemilik mencocokkan total QRIS harian; selisih memicu notifikasi di server. */
function QrisScreen({ member, onBack }) {
  const [date, setDate] = useState(dayKey(new Date().toISOString()));
  const [total, setTotal] = useState('');
  const [res, setRes] = useState(null);
  const [msg, setMsg] = useState(null);
  const rp = (n) => `Rp${(n ?? 0).toLocaleString('id-ID')}`;
  const go = async () => {
    const pin = prompt(`PIN ${member.nama}:`); if (!pin) return;
    const { data, error } = await supabase.rpc('qris_reconcile', { actor_member_id: member.id, pin, p_date: date, p_merchant_total: Number(total) });
    if (error) { setMsg(/STEPUP/.test(error.message) ? 'PIN salah.' : 'Gagal (perlu online): ' + error.message); return; }
    setMsg(null); setRes(data);
  };
  return html`<main><button onClick=${onBack}>← Kembali</button><h2>Cocokkan QRIS</h2>
    <label>Tanggal <input type="date" value=${date} onInput=${(e) => setDate(e.target.value)} /></label>
    <label>Total masuk di aplikasi merchant (Rp) <input type="number" inputmode="numeric" value=${total} onInput=${(e) => setTotal(e.target.value)} /></label>
    <button class="primary" disabled=${!(Number(total) >= 0) || total === ''} onClick=${go}>Cocokkan</button>
    ${msg ? html`<p role="alert">${msg}</p>` : null}
    ${res ? html`<p>Catatan aplikasi ${rp(res.app_total)} · merchant ${rp(res.merchant_total)} · <b style=${{ color: res.difference ? 'var(--danger-text)' : 'var(--accent)' }}>${res.difference ? `Selisih ${rp(res.difference)}` : 'Cocok'}</b></p>` : null}
  </main>`;
}

/** MS-5.9 (FR-STR-01, BR-STR-02/03): Pengaturan > Printer: lebar, template, uji printer, pratinjau. Tersimpan di perangkat. */
function PrinterScreen({ member, onBack }) {
  const [tpl, setTpl] = useState(null);
  const [msg, setMsg] = useState(null);
  useEffect(() => { getTpl().then(setTpl); }, []);
  if (!tpl) return null;
  const set = (k, v) => { const n = { ...tpl, [k]: v }; setTpl(n); saveTpl(n); };
  const sample = receiptLines({ tpl, sale: { receipt_no: 'UJI-000001', occurred_at: new Date().toISOString(), total: 24500, discount_total: 0, tax_amount: 0, cash_received: 30000, change_given: 5500 },
    items: [{ nama: 'Indomie goreng', qty: 2, unit_price: 3500, line_total: 7000 }, { nama: 'Gula 1 kg', qty: 1, unit_price: 17500, line_total: 17500 }],
    payments: [{ method: 'tunai', amount: 24500 }], kasir: member.nama, pelanggan: 'Bu Siti', width: tpl.lebar === 80 ? 48 : 32 });
  const uji = async (how) => { try { if (how === 'ble') await printBle(sample); else printBrowser(sample); setMsg('Halaman uji terkirim.'); } catch (e) { setMsg(e.message); } };
  return html`<main><button onClick=${onBack}>← Kembali</button><h2>Printer & struk</h2>
    <label>Lebar kertas <select value=${tpl.lebar} onChange=${(e) => set('lebar', Number(e.target.value))}><option value="58">58 mm</option><option value="80">80 mm</option></select></label>
    <label>Nama di struk (kosong = nama toko) <input value=${tpl.toko ?? ''} onInput=${(e) => set('toko', e.target.value)} /></label>
    <label>Alamat <input value=${tpl.alamat ?? ''} onInput=${(e) => set('alamat', e.target.value)} /></label>
    <label>Kalimat penutup <input value=${tpl.penutup ?? ''} onInput=${(e) => set('penutup', e.target.value)} /></label>
    <label><input type="checkbox" checked=${tpl.tampil_kasir !== false} onChange=${(e) => set('tampil_kasir', e.target.checked)} /> Tampilkan kasir</label>
    <label><input type="checkbox" checked=${tpl.tampil_pelanggan !== false} onChange=${(e) => set('tampil_pelanggan', e.target.checked)} /> Tampilkan pelanggan</label>
    <button class="primary" onClick=${() => uji('ble')}>Uji printer (Bluetooth)</button>
    <button onClick=${() => uji('browser')}>Uji lewat browser</button>
    ${msg ? html`<p role="status">${msg}</p>` : null}
    <h3>Pratinjau</h3><pre style="background:#fff;color:#000;padding:8px;overflow:auto">${sample.join('\n')}</pre></main>`;
}

/** MS-4.4 (NFR-SEC-10): detail notifikasi baru terbuka setelah anggota berwenang memasukkan PIN. */
const NOTIF_LABEL = { selisih_laci: 'Selisih laci', catatan_tertunda: 'Catatan perlu perhatian', rekonsiliasi_qris: 'Selisih rekonsiliasi QRIS', transaksi_besar: 'Transaksi besar', kasbon_baru: 'Kasbon baru', batal_retur: 'Pembatalan / retur', stok_menipis: 'Stok menipis', kedaluwarsa: 'Kedaluwarsa dekat', kasbon_jatuh_tempo: 'Kasbon jatuh tempo', utang_supplier: 'Utang supplier jatuh tempo', saldo_ppob: 'Saldo PPOB rendah', ringkasan_harian: 'Ringkasan harian' };
/** FR-NTF-01 AC2/AC3: nyalakan/matikan tiap jenis (BR-NTF-02), ambang transaksi besar, jam ringkasan harian. */
function NotifPrefsPanel({ member }) {
  const [p, setP] = useState(null);
  const [msg, setMsg] = useState('');
  useEffect(() => { notifPrefs(member.id).then(setP).catch((e) => setMsg(e.message)); }, []);
  const save = async (next) => { setP(next); try { await notifPrefs(member.id, next); setMsg('Tersimpan.'); } catch (e) { setMsg(e.message); } };
  if (!p) return html`<p>${msg || 'Memuat pengaturan…'}</p>`;
  return html`<details><summary>Pengaturan jenis notifikasi</summary>
    ${Object.entries(NOTIF_LABEL).map(([k, l]) => html`<label key=${k} style="display:flex;gap:8px;align-items:center"><input type="checkbox" checked=${p.prefs[k] !== false} onChange=${(e) => save({ ...p, prefs: { ...p.prefs, [k]: e.target.checked } })} /> ${l}</label>`)}
    <label>Ambang transaksi besar (Rp) <input type="number" min="0" value=${p.threshold} onChange=${(e) => save({ ...p, threshold: Number(e.target.value) })} /></label>
    <label>Jam ringkasan harian <input type="number" min="0" max="23" value=${p.hour} onChange=${(e) => save({ ...p, hour: Number(e.target.value) })} /></label>
    ${msg ? html`<p role="status">${msg}</p>` : null}</details>`;
}
function NotifScreen({ member, onBack }) {
  const [list, setList] = useState(null);
  const [msg, setMsg] = useState(null);
  const rp = (n) => `Rp${Number(n).toLocaleString('id-ID')}`;
  const detailText = (n) => {
    const d = n.detail || {};
    if (n.type === 'selisih_laci') return `${d.drawer ?? 'Laci'}: selisih ${rp(d.selisih ?? 0)}`;
    if (n.type === 'catatan_tertunda') return d.message ?? d.entity ?? '';
    if (n.type === 'rekonsiliasi_qris') return `${d.business_date ?? ''}: selisih ${rp(d.difference ?? 0)}`;
    return d.info ?? '';
  };
  const open = async () => {
    const pin = prompt(`PIN ${member.nama} untuk membuka notifikasi:`);
    if (!pin) return;
    try { setList(await listNotifications(member.id, pin)); setMsg(null); }
    catch (e) { setMsg(/STEPUP/.test(e.message) ? 'PIN salah.' : 'Gagal (perlu online): ' + e.message); }
  };
  const enable = async () => {
    try { await subscribePush(member.id); setMsg('Notifikasi aktif di perangkat ini.'); }
    catch (e) { setMsg(e.message); }
  };
  return html`<main>
    <button onClick=${onBack}>← Kembali</button>
    <h2>Notifikasi</h2>
    ${msg ? html`<p role="status">${msg}</p>` : null}
    ${pushSupported() ? html`<button onClick=${enable}>Aktifkan notifikasi di perangkat ini</button>` : html`<p>Perangkat ini belum mendukung notifikasi.</p>`}
    <${NotifPrefsPanel} member=${member} />
    <button onClick=${open}>Buka notifikasi (PIN)</button>
    ${list ? (list.length ? list.map((n) => html`<div class="card" key=${n.id}>
      <b>${NOTIF_LABEL[n.type] ?? n.type}</b> <small>${new Date(n.created_at).toLocaleString('id-ID')}</small>
      <div>${detailText(n)}</div></div>`) : html`<p>Belum ada notifikasi.</p>`) : null}
  </main>`;
}

/** MS-3.6 (BR-OFF-11, BR-OFF-14): "Perlu perhatian" -- catatan tertunda (ditolak server, mis.
 * INVARIANT_VIOLATION) belum diselesaikan. Pemilik selesaikan: terima apa adanya, perbaiki dan
 * kirim ulang, atau buang dengan alasan -- tiap aksi lewat langkah PIN server. */
function ReviewScreen({ member, onBack }) {
  const [list, setList] = useState([]);
  const [msg, setMsg] = useState(null);

  const refresh = async () => {
    try { setList(await listOpenRejections(member.id)); setMsg(null); }
    catch (e) { setMsg(e.message); }
  };
  useEffect(() => { refresh(); }, []);

  const resolve = async (row, action) => {
    if (!requireOnline()) return;
    let reason = null;
    if (action === 'buang') {
      reason = prompt('Alasan buang catatan ini:');
      if (!reason) return;
    }
    const pin = prompt(`PIN Anda utk ${action === 'terima' ? 'terima apa adanya' : action === 'perbaiki' ? 'tandai perlu kirim ulang' : 'buang'} catatan ini:`);
    if (!pin) return;
    try { await resolveRejection(member.id, pin, row.id, action, reason); setMsg('Selesai.'); await refresh(); }
    catch (e) { setMsg(e.message); }
  };

  return html`
    <div style="padding:16px;max-width:480px;margin:0 auto">
      <button onClick=${onBack} style="border:none">← Kembali</button>
      <h2>Perlu perhatian</h2>
      <button onClick=${refresh}>Muat ulang</button>
      ${list.length === 0 ? html`<p style="color:var(--muted)">Tidak ada catatan tertunda.</p>` : null}
      ${list.map((r) => html`
        <div key=${r.id} style="border:1px solid var(--line);border-radius:10px;padding:8px;margin:8px 0">
          <div><strong>${r.entity}</strong> — <small style="color:var(--muted)">${r.code}</small></div>
          <div style="font-size:0.9em">${r.message}</div>
          <div style="font-size:0.8em;color:var(--muted)">${new Date(r.created_at).toLocaleString()}</div>
          <div style="display:flex;gap:6px;margin-top:6px">
            <button onClick=${() => resolve(r, 'terima')}>Terima apa adanya</button>
            <button onClick=${() => resolve(r, 'perbaiki')}>Perbaiki & kirim ulang</button>
            <button onClick=${() => resolve(r, 'buang')}>Buang dgn alasan</button>
          </div>
        </div>
      `)}
      ${msg ? html`<p>${msg}</p>` : null}
    </div>
  `;
}

/** FR-LAC-05 AC1: hitung per pecahan, total otomatis; `onChange(total, map)`. Tanpa pecahan = satu kolom total. */
function CountInput({ perDenom, value, onChange }) {
  const [map, setMap] = useState({});
  if (!perDenom) {
    return html`<input type="number" inputmode="numeric" min="0" placeholder="Jumlah uang (Rp)" value=${value}
      onInput=${(e) => onChange(e.target.value, null)} style="width:100%;font-size:1.3em;padding:12px" />`;
  }
  const set = (d, n) => { const next = { ...map, [d]: Math.max(0, Number(n) || 0) }; setMap(next); onChange(String(denomTotal(next)), next); };
  return html`<div>
    ${DENOMS.map((d) => html`<div key=${d} style="display:flex;align-items:center;gap:8px;margin:4px 0">
      <span style="width:90px">Rp${d.toLocaleString('id-ID')}</span>
      <input type="number" inputmode="numeric" min="0" value=${map[d] ?? ''} onInput=${(e) => set(d, e.target.value)} style="flex:1;padding:8px;font-size:1.1em" />
    </div>`)}
    <div style="font-weight:900">Total Rp${denomTotal(map).toLocaleString('id-ID')}</div>
  </div>`;
}

/** MS-4.1/4.2 FR-LAC-01..04: buka laci, saldo perkiraan, serah terima, tutup (hitung buta bila tanpa see_selisih). */
function LaciScreen({ member, onBack, onOpened }) {
  const [st, setSt] = useState(null);
  const [bal, setBal] = useState(null);
  const [rep, setRep] = useState(null); // laporan sesi terakhir
  const [names, setNames] = useState({});
  const [others, setOthers] = useState([]);
  const [modal, setModal] = useState('');
  const [modalDenoms, setModalDenoms] = useState(null);
  const [countDenoms, setCountDenoms] = useState(null);
  const [cfg, setCfg] = useState({});
  const [mode, setMode] = useState(null); // null | 'handover' | 'close'
  const [count, setCount] = useState('');
  const [receiver, setReceiver] = useState('');
  const [result, setResult] = useState(null);
  const [msg, setMsg] = useState(null);
  useBackLayer(!!mode, () => { setMode(null); setCount(''); }, mode === 'close' ? '/tutup-laci' : '/serah-terima');
  const canSee = canSeeSelisih(member); // shortcut: "berizin lihat saldo" (FR-LAC-02 AC1) = pemilik atau see_selisih; BR-ROL-06 belum menamai kunci khusus
  const fmt = (n) => (n == null ? '—' : `Rp${n.toLocaleString('id-ID')}`);

  const load = async () => {
    const s = await drawerState(member);
    setSt(s);
    setCfg(await getSettings());
    setBal(s.drawer && s.session ? await drawerBalance(s.drawer.id) : null);
    const ms = await listMembers();
    setNames(Object.fromEntries(ms.map((m) => [m.id, m.nama])));
    setOthers(ms.filter((m) => m.id !== member.id && m.active !== false));
    const last = s.drawer ? await latestSession(s.drawer.id) : null;
    setRep(last && canSee ? { session: last, ...(await sessionReport(last.id)) } : null);
  };
  useEffect(() => { load(); const t = setInterval(load, 10000); return () => clearInterval(t); }, []);

  const buka = async () => {
    try {
      await openSession(member, st.drawer, modal, modalDenoms);
      setMsg(null);
      if (onOpened) onOpened(); else await load();
    } catch (e) { setMsg(e.message); }
  };

  const doHandover = async (skip) => {
    try {
      if (skip && !canSee && !(await requestApproval(member, 'see_selisih', 'Lanjut tanpa hitung'))) return;
      await handover(member, st.session, { receiverId: receiver, counted: skip ? null : count });
      setMode(null); setCount(''); setReceiver('');
      setMsg(skip ? 'Serah terima dicatat tanpa hitung.' : 'Serah terima dicatat. Selisih segmen tampil di laporan setelah sinkron.');
      await load();
    } catch (e) { setMsg(e.message); }
  };

  const doClose = async () => {
    try {
      const r = await closeSession(member, st.session, count, countDenoms);
      setMode(null); setCount(''); setMsg(null); setResult(r);
      await load();
    } catch (e) { setMsg(e.message); }
  };

  const seg = (g) => `${new Date(g.started_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}–${g.ended_at ? new Date(g.ended_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : 'kini'}`;

  return html`
    <div style="padding:16px;max-width:480px;margin:0 auto">
      <button onClick=${onBack} style="border:none">← Kembali</button>
      <h2>${st && !st.session && !result ? 'Buka laci dulu' : 'Laci'}${st?.drawer ? ` — ${st.drawer.nama}` : ''}</h2>
      ${!st ? html`<p>Memuat…</p>` : null}
      ${st && !st.drawer ? html`<p style="color:var(--muted)">Laci belum tersedia di perangkat ini. Sambungkan ke internet sekali agar daftar laci terunduh.</p>` : null}
      ${st?.busyBy ? html`<p style="font-weight:700;color:var(--danger-text)">Laci ${st.drawer.nama} sedang dipakai di ${st.busyBy}.</p>` : null}
      ${result ? html`
        <div style="border:2px solid var(--line);border-radius:12px;padding:12px;margin:8px 0">
          <strong>Laci ditutup.</strong>
          <div>${result.count} transaksi · penjualan ${fmt(result.total)}</div>
          ${canSee ? html`
            <div>Uang seharusnya ${fmt(result.expected)} · terhitung ${fmt(result.counted)}</div>
            <div style="font-weight:900">Selisih ${fmt(result.selisih)}</div>
            ${result.exact ? null : html`<small>Perkiraan (belum online); angka final muncul di laporan setelah sinkron.</small>`}` : null}
        </div>` : null}
      ${st?.drawer && !st.busyBy && !st.session && !result ? html`
        <p>Hitung uang modal yang ada di laci, isi di bawah, lalu tekan <b>Buka laci</b>. Setelah itu Kasir siap dipakai.</p>
        <${CountInput} perDenom=${cfg.count_denominations} value=${modal} onChange=${(v, m) => { setModal(v); setModalDenoms(m); }} />
        <button class="primary" style="width:100%;margin-top:8px" disabled=${modal === ''} onClick=${buka}>Buka laci</button>` : null}
      ${st?.session && !st.busyBy ? html`
        <p style="color:var(--muted)">Laci terbuka${bal?.session?.occurred_at ? ` sejak ${new Date(bal.session.occurred_at).toLocaleTimeString('id-ID')}` : ''}.</p>
        ${canSee && bal ? html`
          <div style="border:2px solid var(--line);border-radius:12px;padding:12px">
            <div style="color:var(--muted)">Saldo laci perkiraan</div>
            <div style="font-size:1.8em;font-weight:900;color:var(--money)">${fmt(bal.expected)}</div>
            <small>${bal.exact ? 'Sudah termasuk kas masuk/keluar, retur, kasbon & jasa tunai' : html`Modal ${fmt(bal.opening)} + tunai penjualan ${fmt(bal.cash)}`}</small>
            ${bal.waiting.length ? html`<div style="margin-top:6px;font-weight:700">Perkiraan · menunggu sinkronisasi ${bal.waiting.join(', ')}</div>` : null}
          </div>` : null}
        ${bal?.receh?.low ? html`<div style="background:var(--warn);color:#0b0f1a;padding:8px;border-radius:8px;margin-top:8px;font-weight:700">Receh hampir habis (perkiraan Rp${bal.receh.estimate.toLocaleString('id-ID')}).</div>` : null}
        ${bal && (canSee || member.permissions?.see_own_recap) ? html`
          <h3 style="margin-top:12px">Rekap per orang</h3>
          ${bal.recap.filter((r) => canSee || r.member_id === member.id).map((r) => html`
            <div key=${r.member_id} style="display:flex;justify-content:space-between;border-top:1px solid var(--line);padding:4px 0">
              <span>${names[r.member_id] ?? '—'}</span><span>${r.count} transaksi · ${fmt(r.total)}</span>
            </div>`)}
          ${bal.recap.length === 0 ? html`<p style="color:var(--muted)">Belum ada penjualan.</p>` : null}` : null}
        ${member.role === 'pemilik' && bal?.merged.length ? html`
          <div style="background:var(--warn);color:#0b0f1a;padding:8px;border-radius:8px;margin-top:8px;font-weight:700">
            Sesi digabung: ${bal.merged.length} sesi dari perangkat lain digabung ke sesi ini${bal.merged.some((m) => m.differs) ? ' (modal awalnya berbeda — periksa)' : ''}.
          </div>` : null}
        ${!mode ? html`
          <div style="display:flex;gap:8px;margin-top:12px">
            <button style="flex:1" onClick=${() => { setMode('handover'); setResult(null); }}>Serah terima</button>
            <button class="primary" style="flex:1" onClick=${() => { setMode('close'); setResult(null); }}>Tutup laci</button>
          </div>` : null}
        ${mode ? html`
          <div style="border:1px solid var(--line);border-radius:12px;padding:12px;margin-top:12px">
            <strong>${mode === 'handover' ? 'Serah terima' : 'Tutup laci'}</strong>
            ${mode === 'handover' ? html`
              <select value=${receiver} onChange=${(e) => setReceiver(e.target.value)} style="width:100%;margin:8px 0;padding:10px">
                <option value="">Diserahkan ke…</option>
                ${others.map((m) => html`<option key=${m.id} value=${m.id}>${m.nama}</option>`)}
              </select>` : null}
            <p style="margin:6px 0">Hitung uang di laci${canSee ? '' : ' (tanpa melihat uang seharusnya)'}:</p>
            <${CountInput} perDenom=${cfg.count_denominations && mode === 'close'} value=${count} onChange=${(v, m) => { setCount(v); setCountDenoms(m); }} />
            <div style="display:flex;gap:8px;margin-top:8px">
              ${mode === 'handover'
                ? html`<button class="primary" style="flex:1" disabled=${count === '' || !receiver} onClick=${() => doHandover(false)}>Hitung uang</button>
                       <button style="flex:1" disabled=${!receiver} onClick=${() => doHandover(true)}>Lanjut tanpa hitung</button>`
                : html`<button class="primary" style="flex:1" disabled=${count === ''} onClick=${doClose}>Tutup laci</button>`}
              <button style="flex:1" onClick=${() => { setMode(null); setCount(''); }}>Batal</button>
            </div>
          </div>` : null}
        ${onOpened ? html`<button class="primary" style="width:100%;margin-top:8px" onClick=${onOpened}>Lanjut ke kasir</button>` : null}` : null}
      ${rep ? html`
        <h3 style="margin-top:16px">Laporan sesi ${rep.session.status === 'open' ? '(berjalan)' : '(ditutup)'}</h3>
        ${rep.session.status === 'closed' ? html`
          <div>Uang seharusnya ${fmt(rep.session.expected_cash)} · terhitung ${fmt(rep.session.counted_cash)} ·
            <strong>selisih ${fmt(rep.session.selisih)}</strong></div>` : null}
        ${rep.segments.map((g) => html`
          <div key=${g.id} style="border-top:1px solid var(--line);padding:6px 0;font-size:0.95em">
            ${seg(g)} · penjaga ${names[g.received_by] ?? names[rep.session.opened_by] ?? '—'}
            ${g.skipped_count ? html` · <em>tanpa hitung</em>` : g.ended_at ? html` · selisih ${fmt(g.selisih)}` : null}
          </div>`)}
        ${rep.pending && rep.pending.count > 0 ? html`
          <div style="background:var(--warn);color:#0b0f1a;padding:8px;border-radius:8px;margin-top:8px">
            Catatan tertunda ${fmt(rep.pending.amount)} (${rep.pending.count} catatan)
            ${rep.session.selisih < 0 && -rep.session.selisih <= rep.pending.amount ? ' — selisih ini dapat dijelaskan oleh catatan tertunda.' : ''}
          </div>` : null}` : null}
      ${msg ? html`<p style="color:var(--danger-text)">${msg}</p>` : null}
    </div>
  `;
}

const CHIP_COLORS = ['amber', 'peach', 'teal', 'rose', 'violet', 'mint', 'sky', 'sand'];
function emptyProduct() {
  return { nama: '', category_id: null, kode_singkat: '', barcodes: '', base_unit: 'pcs', price: 0, is_weighed: false, min_stock: '', target_stock: '', is_favorite: false };
}

/** MS-2.1 / FR-PRD-01 + FR-PRD-08: daftar produk (pola kartu UI-UX §2.1b), tambah/ubah, arsip, barcode tak dikenal. */
function ProductsScreen({ member, onBack, prefill }) {
  const [products, setProducts] = useState([]);
  const [showImport, setShowImport] = useState(false);
  const [tool, setTool] = useState(null); // 'harga' | 'label'
  const [labelIds, setLabelIds] = useState([]);
  useEffect(() => { if (prefill) { setEdit({ ...emptyProduct(), nama: prefill }); setUnits([]); setPricingUnit(null); } }, []);
  const [consignors, setConsignors] = useState([]);
  const [providers, setProviders] = useState([]);
  useEffect(() => { listConsignors().then(setConsignors); listProviders().then(setProviders); }, []);
  const [categories, setCategories] = useState([]);
  const [prices, setPrices] = useState({}); // product_id -> harga satuan dasar
  const [allUnits, setAllUnits] = useState({}); // product_id -> satuan[] (utk formatStock)
  const [filter, setFilter] = useState('all');
  const [edit, setEdit] = useState(null);
  const [units, setUnits] = useState([]); // satuan tambahan produk yg sedang diedit (MS-2.2)
  const [newUnit, setNewUnit] = useState({ nama: '', factor: '', price: '' });
  const [pricingUnit, setPricingUnit] = useState(null); // unit sedang dikelola harga/promo-nya (MS-2.3)
  const [tiers, setTiers] = useState([]);
  const [promos, setPromos] = useState([]);
  const [newTier, setNewTier] = useState({ min_qty: '', price: '' });
  const [newPromo, setNewPromo] = useState({ nama: '', price: '', starts_at: '', ends_at: '' });
  const [msg, setMsg] = useState(null);
  const canManage = member.role === 'pemilik' || !!member.permissions?.manage_products;

  const addCategory = async () => {
    const nama = (prompt('Nama kategori baru (mis. Beras, Minuman):') ?? '').trim();
    if (!nama) return;
    try { const c = await upsertCategory(member, { nama }); await refresh(); setEdit((e) => ({ ...e, category_id: c.id })); } catch (e) { setMsg(e.message); }
  };
  const refresh = async () => {
    const [prods, cats] = await Promise.all([listProducts(), listCategories()]);
    setProducts(prods);
    setCategories(cats);
    const priceMap = {};
    const unitMap = {};
    for (const p of prods) {
      const us = await listProductUnits(p.id);
      unitMap[p.id] = us;
      priceMap[p.id] = us.find((u) => u.is_default)?.price ?? us[0]?.price ?? 0;
    }
    setPrices(priceMap);
    setAllUnits(unitMap);
  };
  useEffect(() => { refresh(); }, []);

  const catColor = (id) => {
    const i = categories.findIndex((c) => c.id === id);
    return i < 0 ? 'sky' : CHIP_COLORS[i % CHIP_COLORS.length];
  };
  const catName = (id) => categories.find((c) => c.id === id)?.nama ?? 'Tanpa kategori';

  const save = async () => {
    try {
      const cost = edit.current_cost_c100 ? Math.round(edit.current_cost_c100 / 100) : 0;
      if (cost && Number(edit.price) < cost && !confirm(`Harga jual di bawah modal (Rp${cost.toLocaleString('id-ID')}). Tetap simpan?`)) return;
      const awal = Number(edit.stok_awal) || 0;
      if (!edit.id && awal > 0 && !(Number(edit.harga_beli) > 0)) { setMsg('Isi harga beli bila stok awal diisi.'); return; }
      const row = await upsertProduct(member, {
        ...edit,
        barcodes: edit.barcodes.split(',').map((s) => s.trim()).filter(Boolean),
        tags: typeof edit.tags === 'string' ? edit.tags.split(',').map((s) => s.trim()).filter(Boolean) : (edit.tags ?? []),
        min_stock: edit.min_stock === '' ? null : Number(edit.min_stock),
        target_stock: edit.target_stock === '' ? null : Number(edit.target_stock),
        price: Number(edit.price) || 0,
      });
      // Stok awal = Barang masuk pertama (satu jalur untuk stok dan modal; tak ada angka stok yang diketik langsung).
      if (!edit.id && awal > 0) {
        const unit = (await listProductUnits(row.id))[0];
        await savePurchase(member, { lines: [{ product_id: row.id, unit_id: unit.id, factor: 1, qty: awal, unit_cost: Number(edit.harga_beli) }] });
      }
      setEdit(null); setMsg('Tersimpan.'); await refresh();
    } catch (e) { setMsg(e.message); }
  };

  const openEdit = async (p) => {
    const unit = await db.master_product_units.where('product_id').equals(p.id).first();
    const bcs = await db.master_product_barcodes.where('product_id').equals(p.id).toArray();
    setEdit({ ...p, price: unit?.price ?? 0, cost_rp: unit?.cost_price_c100 != null ? unit.cost_price_c100 / 100 : '', min_stock: p.min_stock ?? '', target_stock: p.target_stock ?? '',
      tags: (p.tags ?? []).join(', '), barcodes: bcs.map((b) => b.barcode).join(', ') });
    setUnits(p.id ? await listProductUnits(p.id) : []);
    setNewUnit({ nama: '', factor: '', price: '' });
    setPricingUnit(null);
  };

  const addUnit = async () => {
    if (!edit.id) { setMsg('Simpan produk dulu sebelum menambah satuan.'); return; }
    try {
      await upsertProductUnit(member, edit.id, newUnit);
      setUnits(await listProductUnits(edit.id));
      setNewUnit({ nama: '', factor: '', price: '' });
    } catch (e) { setMsg(e.message); }
  };
  const delUnit = async (id) => {
    try { await removeProductUnit(member, id); setUnits(await listProductUnits(edit.id)); } catch (e) { setMsg(e.message); }
  };

  const openPricing = async (unit) => {
    setPricingUnit(unit);
    const defaultList = await ensureDefaultPriceList();
    setTiers((await listPriceTiers(unit.id)).map((t) => ({ ...t, isBase: t.price_list_id === defaultList.id && t.min_qty === 1 })));
    setPromos(await listPromoPrices(unit.id));
    setNewTier({ min_qty: '', price: '' });
    setNewPromo({ nama: '', price: '', starts_at: '', ends_at: '' });
  };
  const addTier = async () => {
    try {
      const defaultList = await ensureDefaultPriceList();
      await upsertPriceTier(member, pricingUnit.id, { price_list_id: defaultList.id, min_qty: newTier.min_qty, price: newTier.price });
      await openPricing(pricingUnit);
    } catch (e) { setMsg(e.message); }
  };
  const delTier = async (t) => {
    try { await removePriceTier(member, t.id, { isDefaultBaseTier: t.isBase }); await openPricing(pricingUnit); } catch (e) { setMsg(e.message); }
  };
  const addPromo = async () => {
    try { await upsertPromoPrice(member, pricingUnit.id, newPromo); await openPricing(pricingUnit); } catch (e) { setMsg(e.message); }
  };
  const delPromo = async (id) => {
    try { await removePromoPrice(member, id); await openPricing(pricingUnit); } catch (e) { setMsg(e.message); }
  };

  const doDuplicate = async (id) => {
    try { await duplicateProduct(member, id); setMsg('Disalin.'); await refresh(); } catch (e) { setMsg(e.message); }
  };
  const toggleArchive = async (p) => {
    try { await setArchived(member, p.id, !p.archived_at); await refresh(); } catch (e) { setMsg(e.message); }
  };

  if (tool === 'harga') return html`<${BulkPriceScreen} member=${member} onBack=${() => { setTool(null); refresh(); }} onLabels=${(ids) => { setLabelIds(ids); setTool('label'); }} />`;
  if (tool === 'label') return html`<${LabelScreen} member=${member} preset=${labelIds} onBack=${() => { setTool(null); setLabelIds([]); }} />`;
  if (showImport) return html`<${ImportScreen} member=${member} onBack=${() => { setShowImport(false); refresh?.(); }} />`;
  if (edit) {
    return html`
      <div style="padding:16px;max-width:480px;margin:0 auto">
        <button onClick=${() => setEdit(null)} style="border:none">← Batal</button>
        <h2>${edit.id ? 'Ubah produk' : 'Tambah produk'}</h2>
        <label>Nama<br/><input value=${edit.nama} onInput=${(e) => setEdit({ ...edit, nama: e.target.value })} /></label>
        <div style="display:flex;gap:8px;margin-top:8px"><div style="flex:1">        <label style="display:block">Harga jual<br/>
          <input type="number" value=${edit.price} onInput=${(e) => setEdit({ ...edit, price: e.target.value })} /></label>
</div><div style="flex:1">        <label style="display:block">Satuan dasar<br/>
          <input value=${edit.base_unit} onInput=${(e) => setEdit({ ...edit, base_unit: e.target.value })} /></label>
</div></div>
        ${!edit.id && (edit.kind ?? 'stok') === 'stok' && hasPerm(member, 'purchase') ? html`<div class="stok-awal">
          <b>Sudah ada barangnya di rak? (opsional)</b>
          <div style="display:flex;gap:8px;margin-top:6px">
            <label style="flex:1">Stok awal<br/><input type="number" min="0" inputmode="numeric" value=${edit.stok_awal ?? ''} onInput=${(e) => setEdit({ ...edit, stok_awal: e.target.value })} /></label>
            <label style="flex:1">Harga beli (modal) per ${edit.base_unit || 'satuan'}<br/><input type="number" min="0" inputmode="numeric" value=${edit.harga_beli ?? ''} onInput=${(e) => setEdit({ ...edit, harga_beli: e.target.value })} /></label>
          </div>
          <small style="color:var(--muted)">Dicatat sebagai Barang masuk pertama, jadi modal dan untung terhitung. Kulakan berikutnya lewat menu Barang masuk.</small></div>` : null}
        <${PriceInsight} product=${edit} price=${edit.price} onUse=${(v) => setEdit({ ...edit, price: v })} />
        <label style="display:block;margin-top:8px">Kategori<br/>
          <select value=${edit.category_id ?? ''} onChange=${(e) => setEdit({ ...edit, category_id: e.target.value || null })}>
            <option value="">Tanpa kategori</option>
            ${categories.map((c) => html`<option value=${c.id}>${c.nama}</option>`)}
          </select>
          ${canManage ? html` <button type="button" onClick=${addCategory}>+ Kategori baru</button>` : null}
        </label>
        <label style="display:block;margin-top:8px">Barcode <small style="color:var(--muted)">(klik kolom, lalu scan; beberapa dipisah koma)</small><br/>
          <input inputmode="numeric" placeholder="Scan atau ketik barcode" value=${edit.barcodes} onInput=${(e) => setEdit({ ...edit, barcodes: e.target.value })} /></label>
        ${/* Temuan #14 (FR-PRD-01 AC1): field berikut sudah didukung skema tapi dulu tak ada input. */ ''}
        <label style="display:block;margin-top:8px">Jenis<br/>
          <select value=${edit.kind ?? 'stok'} onChange=${(e) => setEdit({ ...edit, kind: e.target.value })}>
            ${['stok', 'titipan', 'isi_ulang', 'wadah', 'jasa', 'layanan'].map((k) => html`<option value=${k}>${k}</option>`)}
          </select>
        </label>
        ${edit.kind === 'isi_ulang' ? html`<div style="border:1px solid var(--line);border-radius:8px;padding:8px;margin-top:8px"><strong>Isi ulang (BR-ISI-01)</strong>
          <label style="display:block">Barang wadah kosong<br/><select value=${edit.container_product_id ?? ''} onChange=${(e) => setEdit({ ...edit, container_product_id: e.target.value })}><option value="">pilih…</option>${products.filter((p) => p.kind === 'wadah').map((p) => html`<option value=${p.id}>${p.nama}</option>`)}</select></label>
          <label style="display:block">Harga wadah (Beli baru)<br/><input type="number" min="0" value=${edit.container_price ?? ''} onInput=${(e) => setEdit({ ...edit, container_price: e.target.value })} /></label>
          <label style="display:block">Deposit wadah (Pinjam)<br/><input type="number" min="0" value=${edit.deposit_price ?? ''} onInput=${(e) => setEdit({ ...edit, deposit_price: e.target.value })} /></label></div>` : null}
        ${edit.kind === 'layanan' ? html`<div style="border:1px solid var(--line);border-radius:8px;padding:8px;margin-top:8px"><strong>Layanan PPOB (BR-PPB-01)</strong>
          <label style="display:block">Penyedia (saldo)<br/><select value=${edit.ppob_provider_id ?? ''} onChange=${(e) => setEdit({ ...edit, ppob_provider_id: e.target.value })}><option value="">pilih…</option>${providers.map((p) => html`<option value=${p.id}>${p.nama}</option>`)}</select></label>
          <label style="display:block"><input type="checkbox" checked=${edit.open_amount != null} onChange=${(e) => setEdit({ ...edit, open_amount: e.target.checked ? 0 : null })} /> Nominal bebas (tagihan; harga beli = nominal)</label>
          ${edit.open_amount != null ? html`<label style="display:block">Biaya admin toko bawaan (Rp)<br/><input type="number" min="0" value=${edit.admin_fee ?? ''} onInput=${(e) => setEdit({ ...edit, admin_fee: e.target.value })} /></label>`
            : html`<label style="display:block">Harga beli (Rp)<br/><input type="number" min="0" value=${edit.cost_rp ?? ''} onInput=${(e) => setEdit({ ...edit, cost_rp: e.target.value })} /></label>`}</div>` : null}
        ${edit.kind === 'titipan' ? html`<div style="border:1px solid var(--line);border-radius:8px;padding:8px;margin-top:8px"><strong>Barang titipan (BR-TTP-01)</strong>
          <label style="display:block">Penitip<br/><select value=${edit.consignor_id ?? ''} onChange=${(e) => setEdit({ ...edit, consignor_id: e.target.value })}><option value="">pilih…</option>${consignors.map((c) => html`<option value=${c.id}>${c.nama}</option>`)}</select></label>
          <label style="display:block">Harga setor per satuan dasar<br/><input type="number" min="0" value=${edit.consign_price ?? ''} onInput=${(e) => setEdit({ ...edit, consign_price: e.target.value })} /></label></div>` : null}
        <div style="display:flex;gap:8px;margin-top:12px">
          <button class="primary" onClick=${save}>Simpan</button>
        </div>
        ${msg ? html`<p>${msg}</p>` : null}
        <details class="more-fields"><summary>Pengaturan lain (opsional)</summary>
        <label style="display:block;margin-top:8px">Kode singkat<br/>
          <input value=${edit.kode_singkat ?? ''} onInput=${(e) => setEdit({ ...edit, kode_singkat: e.target.value })} /></label>
        <label style="display:block;margin-top:8px">Merek<br/>
          <input value=${edit.merek ?? ''} onInput=${(e) => setEdit({ ...edit, merek: e.target.value })} /></label>
        <label style="display:block;margin-top:8px">Deskripsi<br/>
          <textarea value=${edit.deskripsi ?? ''} onInput=${(e) => setEdit({ ...edit, deskripsi: e.target.value })}></textarea></label>
        <label style="display:block;margin-top:8px">Tag (pisah koma)<br/>
          <input value=${Array.isArray(edit.tags) ? edit.tags.join(', ') : (edit.tags ?? '')} onInput=${(e) => setEdit({ ...edit, tags: e.target.value })} /></label>
        <label style="display:block;margin-top:8px">Lokasi rak<br/>
          <input value=${edit.shelf_location ?? ''} onInput=${(e) => setEdit({ ...edit, shelf_location: e.target.value })} /></label>
        <div style="display:flex;gap:8px;margin-top:8px">
          <label style="flex:1">Stok minimum<br/>
            <input type="number" value=${edit.min_stock ?? ''} onInput=${(e) => setEdit({ ...edit, min_stock: e.target.value })} /></label>
          <label style="flex:1">Stok target<br/>
            <input type="number" value=${edit.target_stock ?? ''} onInput=${(e) => setEdit({ ...edit, target_stock: e.target.value })} /></label>
        </div>
        <label style="display:block;margin-top:8px">
          <input type="checkbox" checked=${!!edit.is_receh_item} onChange=${(e) => setEdit({ ...edit, is_receh_item: e.target.checked })} /> Barang receh (tukar kembalian, BR-TRX-13)
        </label>
        <label style="display:block;margin-top:4px">
          <input type="checkbox" checked=${!!edit.track_expiry} onChange=${(e) => setEdit({ ...edit, track_expiry: e.target.checked })} /> Lacak tanggal kedaluwarsa (FEFO)
        </label>
        <label style="display:block;margin-top:8px">
          <input type="checkbox" checked=${!!edit.is_weighed} onChange=${(e) => setEdit({ ...edit, is_weighed: e.target.checked })} /> Produk timbang
        </label>
        ${edit.is_weighed ? html`
          <label style="display:block;margin-top:4px">Langkah timbang (gram, BR-SAT-04)<br/>
            <input type="number" value=${edit.weigh_step ?? 250} onInput=${(e) => setEdit({ ...edit, weigh_step: Number(e.target.value) })} /></label>
          <p style="color:var(--muted);font-size:0.85em">Tombol cepat: ${quickWeighSteps(Number(edit.weigh_step) || 250).map((g) => `${g} g`).join(', ')}</p>
        ` : null}
        <label style="display:block;margin-top:8px">
          <input type="checkbox" checked=${!!edit.is_favorite} onChange=${(e) => setEdit({ ...edit, is_favorite: e.target.checked })} /> Favorit (tampil atas di kasir)
        </label>
        ${edit.id ? html`<${PriceHistory} member=${member} product=${edit} />` : null}
        </details>

        <h3 style="margin-top:16px">Satuan lain (mis. slop, dus)</h3>
        ${units.map((u) => html`
          <div key=${u.id} style="display:flex;justify-content:space-between;align-items:center;border:1px solid var(--line);border-radius:10px;padding:8px;margin:6px 0">
            <span>${u.nama} = ${u.factor} ${edit.base_unit}${u.is_default ? ' (dasar)' : ''} · Rp${u.price.toLocaleString('id-ID')}</span>
            <span style="display:flex;gap:6px">
              <button onClick=${() => openPricing(u)}>Harga</button>
              ${!u.is_default ? html`<button class="link-danger" onClick=${() => delUnit(u.id)}>Hapus</button>` : null}
            </span>
          </div>
        `)}
        <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">
          <input placeholder="nama (mis. slop)" value=${newUnit.nama} onInput=${(e) => setNewUnit({ ...newUnit, nama: e.target.value })} style="flex:1;min-width:100px" />
          <input type="number" placeholder="faktor" value=${newUnit.factor} onInput=${(e) => setNewUnit({ ...newUnit, factor: e.target.value })} style="width:90px" />
          <input type="number" placeholder="harga" value=${newUnit.price} onInput=${(e) => setNewUnit({ ...newUnit, price: e.target.value })} style="width:110px" />
          <button onClick=${addUnit}>Tambah satuan</button>
        </div>

        ${pricingUnit ? html`
          <div style="border:1px solid var(--line);border-radius:10px;padding:10px;margin-top:10px">
            <div style="display:flex;justify-content:space-between"><h4>Harga: ${pricingUnit.nama}</h4><button onClick=${() => setPricingUnit(null)}>Tutup</button></div>
            <p style="color:var(--muted);font-size:0.85em">Grosir bertingkat (BR-HRG-02): tambah jumlah minimum di atas 1 utk harga lebih murah.</p>
            ${tiers.map((t) => html`
              <div key=${t.id} style="display:flex;justify-content:space-between;border-bottom:1px solid var(--line);padding:4px 0">
                <span>Min ${t.min_qty} → Rp${t.price.toLocaleString('id-ID')}${t.isBase ? ' (eceran dasar)' : ''}</span>
                ${!t.isBase ? html`<button class="link-danger" onClick=${() => delTier(t)}>Hapus</button>` : null}
              </div>
            `)}
            <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">
              <input type="number" placeholder="min. jumlah" value=${newTier.min_qty} onInput=${(e) => setNewTier({ ...newTier, min_qty: e.target.value })} style="width:110px" />
              <input type="number" placeholder="harga" value=${newTier.price} onInput=${(e) => setNewTier({ ...newTier, price: e.target.value })} style="width:110px" />
              <button onClick=${addTier}>Tambah tingkat</button>
            </div>
            <p style="color:var(--muted);font-size:0.85em;margin-top:10px">Promo berjangka (BR-HRG-05): berlaku otomatis mulai-selesai.</p>
            ${promos.map((p) => html`
              <div key=${p.id} style="display:flex;justify-content:space-between;border-bottom:1px solid var(--line);padding:4px 0">
                <span>${p.nama ?? 'Promo'}: Rp${p.price.toLocaleString('id-ID')} (${new Date(p.starts_at).toLocaleDateString('id-ID')}–${new Date(p.ends_at).toLocaleDateString('id-ID')})</span>
                <button class="link-danger" onClick=${() => delPromo(p.id)}>Hapus</button>
              </div>
            `)}
            <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">
              <input placeholder="nama promo" value=${newPromo.nama} onInput=${(e) => setNewPromo({ ...newPromo, nama: e.target.value })} style="flex:1;min-width:90px" />
              <input type="number" placeholder="harga" value=${newPromo.price} onInput=${(e) => setNewPromo({ ...newPromo, price: e.target.value })} style="width:100px" />
              <input type="datetime-local" value=${newPromo.starts_at} onInput=${(e) => setNewPromo({ ...newPromo, starts_at: e.target.value })} />
              <input type="datetime-local" value=${newPromo.ends_at} onInput=${(e) => setNewPromo({ ...newPromo, ends_at: e.target.value })} />
              <button onClick=${addPromo}>Tambah promo</button>
            </div>
          </div>
        ` : null}
      </div>
    `;
  }

  const shown = products.filter((p) => filter === 'all' || p.category_id === filter);
  return html`
    <div style="padding:16px;max-width:720px;margin:0 auto">
      <button onClick=${onBack} style="border:none">← Kembali</button>
      <h2>Produk</h2>
      ${canManage ? html`<button onClick=${() => setShowImport(true)}>Impor</button> <button onClick=${exportProducts}>Ekspor</button> <button onClick=${() => setTool('harga')}>Harga massal</button> <button onClick=${() => setTool('label')}>Label rak</button>` : null}
      ${canManage ? html`<button class="primary" onClick=${() => { setEdit(emptyProduct()); setUnits([]); setPricingUnit(null); }}>Tambah produk</button>` : null}
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0">
        <button class="filter-pill ${filter === 'all' ? 'active' : ''}" onClick=${() => setFilter('all')}>Semua</button>
        ${categories.map((c) => html`
          <button key=${c.id} class="filter-pill ${filter === c.id ? 'active' : ''}" onClick=${() => setFilter(c.id)}>${c.nama}</button>
        `)}
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:12px">
        ${shown.map((p) => html`
          <div key=${p.id} class="card" style=${{ opacity: p.archived_at ? 0.5 : 1 }}>
            <div class="qty-badge">${p.stock_qty ?? 0}</div>
            <div class="photo">${p.photo_key ? html`<img src=${p.photo_key} />` : (p.nama || '?').trim().slice(0, 1).toUpperCase()}</div>
            <div class="chip chip--${catColor(p.category_id)}" style="margin-top:8px">${catName(p.category_id)}</div>
            <div style="font-weight:700;margin-top:4px">${p.nama}</div>
            <div style="color:var(--money);font-weight:900">Rp${(prices[p.id] ?? 0).toLocaleString('id-ID')}</div>
            <div style="color:var(--muted);font-size:0.8em">${formatStock(p.stock_qty ?? 0, (allUnits[p.id] || []).filter((u) => !u.is_default), p.base_unit)}</div>
            ${canManage ? html`
              <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">
                <button onClick=${() => openEdit(p)}>Ubah</button>
                <button onClick=${() => doDuplicate(p.id)}>Salin</button>
                <button class="link-danger" onClick=${() => toggleArchive(p)}>${p.archived_at ? 'Aktifkan' : 'Arsipkan'}</button>
              </div>` : null}
          </div>
        `)}
      </div>
      ${shown.length === 0 ? html`<p style="color:var(--muted)">Belum ada produk.</p>` : null}
      ${msg ? html`<p>${msg}</p>` : null}
    </div>
  `;
}

/** Bunyi bip singkat saat barang berhasil ditambah lewat scan (FR-KSR-01 AC1). */
function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = 1500;
    gain.gain.value = 0.15;
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + 0.08);
  } catch { /* audio tak tersedia -- bukan kegagalan fatal */ }
}

/**
 * FR-KSR-02 AC2/AC3, BR-TRX-10: aksi yg perlu izin (ubah harga, diskon) -- kalau anggota aktif
 * tak berizin, minta persetujuan PIN anggota lain yg berizin (shortcut: verifikasi PIN langsung
 * tanpa kunci 5x-gagal; step-up server dgn kunci sudah ada utk aksi sensitif lain di MS-1.6,
 * tambahkan di sini juga kalau penyalahgunaan jadi masalah nyata).
 */
/** Temuan #15: dulu kembalikan boolean saja -- identitas approver dibuang, tak pernah masuk
 * ke sale_items.approver_id (jejak audit BR-TRX-10 hilang). Skr kembalikan id approver (atau
 * null kalau ditolak/batal) supaya pemanggil bisa simpan siapa yg menyetujui. */
async function requestApproval(member, permKey, label) {
  if (member.role === 'pemilik' || member.permissions?.[permKey]) return member.id;
  const members = await listMembers();
  const approverName = prompt(`"${label}" perlu persetujuan. Nama anggota berwenang:`);
  if (!approverName) return null;
  const approver = members.find((m) => m.nama.toLowerCase() === approverName.trim().toLowerCase() && (m.role === 'pemilik' || m.permissions?.[permKey]));
  if (!approver) { alert('Anggota tidak ditemukan atau tidak berwenang.'); return null; }
  const pin = prompt(`PIN ${approver.nama}:`);
  if (!pin) return null;
  const ok = await verifyPinLocal(pin, approver.pin_hash, approver.pin_salt);
  if (!ok) { alert('PIN salah.'); return null; }
  return approver.id;
}

const STOK_PATH = { masuk: '/barang-masuk', supplier: '/barang-masuk/supplier', review: '/barang-masuk/persetujuan', pesanan: '/barang-masuk/pesanan', pengaturan: '/pengaturan/toko', bantuan: '/bantuan', data: '/pengaturan/data', utang: '/barang-masuk/utang', kulakan: '/kulakan', stok: '/stok', opname: '/stok/opname', kas: '/kas', riwayat: '/riwayat', pribadi: '/pos-pemilik', hariini: '/laporan', laporan: '/laporan/rinci', target: '/laporan/target', dicari: '/barang-dicari', cekharga: '/cek-harga', labarugi: '/laporan/laba-rugi', titipan: '/titipan', ppob: '/ppob', jasatunai: '/jasa' };
const PATH_STOK = Object.fromEntries(Object.entries(STOK_PATH).map(([k, v]) => [v, k]));

function defaultUnitOf(units) { return units.find((u) => u.is_default) ?? units[0]; }

/** Temuan #8 (MS-1.6 syarat lulus): aksi langkah-PIN server (cabut perangkat, undang,
 * setujui, dll) butuh internet -- dulu tanpa ini cuma muncul error jaringan mentah. */
function requireOnline() {
  if (!navigator.onLine) { alert('Aksi ini perlu koneksi internet (langkah PIN diverifikasi server). Coba lagi setelah online.'); return false; }
  return true;
}

/** FR-KSR-07: suara kasir (id-ID), diatur per perangkat (BR-SRA-01). Tanpa suara id-ID ->
 *  diam saja, kasir tetap jalan (BR-SRA-02 AC2) -- panduan teks ditampilkan oleh pemanggil. */
function speak(text) {
  if (!window.speechSynthesis) return false;
  const voices = window.speechSynthesis.getVoices();
  const hasId = voices.length === 0 || voices.some((v) => v.lang?.toLowerCase().startsWith('id'));
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'id-ID';
  window.speechSynthesis.speak(u);
  return hasId;
}

/** MS-2.4 / FR-KSR-01..03: tambah barang (scan/ketik/grid) + keranjang. */
/** MS-5.1 (FR-BYR-01/02): layar bayar tunai. BAYAR -> Uang Pas -> SELESAI = 3 ketukan. */
function PayPanel({ member, initialCustId, total: shop, cfg, products, unitsByProduct, saving, onCancel, onDone }) {
  const [received, setReceived] = useState(null);
  const [kasbonAmt, setKasbonAmt] = useState(0);
  const [useSaldo, setUseSaldo] = useState(false);
  const [kasbonPay, setKasbonPay] = useState(0);
  const [dueDays, setDueDays] = useState(0);
  const [method, setMethod] = useState('tunai'); // tunai | qris | transfer
  const [ref, setRef] = useState('');
  const [qr, setQr] = useState(null);
  const [banks, setBanks] = useState([]);
  useEffect(() => { (async () => { setQr(await getMeta('qris_image')); setBanks(cfg.bank_accounts?.length ? cfg.bank_accounts : ((await getMeta('bank_accounts_local')) ?? [])); })(); }, []);
  const pickQr = (e) => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = async () => { await setMeta('qris_image', r.result); setQr(r.result); }; r.readAsDataURL(f); };
  const addBank = async () => { const t = prompt('Rekening / e-wallet (mis. BCA 1234567 a.n. Toko):'); if (!t) return; const nb = [...banks, { teks: t }]; await setMeta('bank_accounts_local', nb); setBanks(nb); };
  const [custs, setCusts] = useState([]);
  const [cust, setCust] = useState(null);
  useEffect(() => { listCustomers().then((l) => { setCusts(l); const c = l.find((x) => x.id === initialCustId); if (c) { setCust(c); if (c.receh_pref === 'tidak_mau') setMode('bulat'); } }); }, []);
  // BR-KMB-03/FR-BYR-02 AC5: pelanggan "tidak mau receh" -> Dibulatkan terpilih otomatis.
  const pickCust = (id) => { const c = custs.find((x) => x.id === id) ?? null; setCust(c); setMode(c?.receh_pref === 'tidak_mau' ? 'bulat' : 'pas'); setSwap(null); setKasbonAmt(0); setUseSaldo(false); setKasbonPay(0); };
  const saldoUse = cust && useSaldo ? Math.min(cust.saldo_balance ?? 0, shop - kasbonAmt) : 0;
  const total = shop - kasbonAmt - saldoUse + kasbonPay; // tunai yang harus diterima
  const limit = cust ? (cust.kasbon_limit ?? cfg.default_kasbon_limit ?? null) : null;
  const overLimit = cust && kasbonAmt > 0 && limit != null && (cust.kasbon_balance ?? 0) + kasbonAmt > limit;
  const [mode, setMode] = useState('pas');
  const [swap, setSwap] = useState(null); // {product, unit, price}
  const rp = (n) => `Rp${n.toLocaleString('id-ID')}`;
  const opt = { enabled: cfg.change_rounding_enabled ?? true, step: cfg.change_rounding_step ?? 1000 };
  const receh = received == null ? 0 : changeReceh(total, received, opt);
  const smallMax = cfg.small_discount_max ?? 1000;
  const gap = received != null ? total - received : 0;
  const kurang = received != null && received < total && mode !== 'potong';
  const needSmallApproval = mode === 'potong' && !(member.role === 'pemilik' || member.permissions?.small_discount);
  // BR-KMB-07: barang receh = ditandai pemilik; bila belum ada, sarankan harga jual <= Rp1.000.
  const [swapList, setSwapList] = useState([]);
  useEffect(() => {
    (async () => {
      const marked = products.filter((p) => p.is_receh_item);
      const pool = marked.length ? marked : products;
      const out = [];
      for (const p of pool) {
        const units = unitsByProduct[p.id] || [];
        const unit = units.find((u) => u.is_default) ?? units[0];
        if (!unit) continue;
        const { price } = await computePrice(unit.id, 1);
        const pr = price ?? unit.price;
        if (marked.length || pr <= 1000) out.push({ product: p, unit, price: pr });
        if (out.length >= 8) break;
      }
      setSwapList(out);
    })();
  }, [products]);
  const pick = (v) => { setReceived(v); setMode('pas'); setSwap(null); };
  let res = null, err = null;
  if (received != null) {
    try { res = composePay({ total: shop, received, kasbon: kasbonAmt, saldoUse, kasbonPay, mode, swapPrice: swap?.price ?? 0, hasCustomer: !!cust, ...opt, account: cfg.change_rounding_account ?? 'pendapatan_lain' }); }
    catch (e) { err = e.message.replace('VALIDATION_FAILED: ', ''); }
  }
  const sug = suggestCash(total);
  const nonCashAmt = shop - kasbonAmt - saldoUse;
  const doneNonCash = () => onDone({ method, reference: ref, kasbon: kasbonAmt, saldoUse, kasbonPay: 0, customerId: cust?.id ?? null, customerName: cust?.nama ?? null, dueDate: kasbonAmt > 0 && dueDays ? dayKey(new Date(Date.now() + dueDays * 864e5).toISOString()) : null, getApproval: overLimit ? () => requestApproval(member, 'kasbon_over_limit', 'Kasbon melewati batas') : null });
  const methodBar = html`<div style="display:flex;gap:8px;margin:8px 0;flex-wrap:wrap">${[['tunai', 'Tunai'], ['qris', 'QRIS'], ['transfer', 'Transfer']].map(([k, l]) => html`<button key=${k} class="filter-pill ${method === k ? 'active' : ''}" onClick=${() => setMethod(k)}>${l}</button>`)}</div>`;
  if (method !== 'tunai') return html`<div class="pay" style="text-align:center">
    <h2>Bayar ${method === 'qris' ? 'QRIS' : 'transfer'}</h2>${methodBar}
    <div style="font-size:3em;font-weight:900;color:var(--money)">${rp(nonCashAmt)}</div>
    ${method === 'qris' ? (qr ? html`<img src=${qr} alt="QR toko" style="max-width:90%;max-height:50vh" />` : html`<p>QR toko belum ada di perangkat ini.</p>`) : null}
    ${method === 'qris' ? html`<label>${qr ? 'Ganti' : 'Unggah'} gambar QR toko <input type="file" accept="image/*" onChange=${pickQr} /></label>` : html`<div>${banks.length ? banks.map((b, i) => html`<p key=${i} style="font-size:1.3em">${b.teks ?? `${b.bank} ${b.nomor} a.n. ${b.nama}`}</p>`) : html`<p>Belum ada rekening/e-wallet toko.</p>`}<button onClick=${addBank}>+ Tambah rekening (perangkat ini)</button></div>`}
    <label>Referensi (opsional) <input value=${ref} onInput=${(e) => setRef(e.target.value)} /></label>
    <p><small>Periksa notifikasi aplikasi merchant/bank lebih dulu. Tidak menambah uang laci.</small></p>
    <div style="display:flex;gap:8px;margin-top:12px"><button onClick=${onCancel}>Batal</button>
      <button class="primary" style="flex:1;font-size:1.2em" disabled=${saving || nonCashAmt < 0} onClick=${doneNonCash}>Sudah diterima</button></div></div>`;
  const shortfall = swap && receh > 0 && swap.price > receh ? swap.price - receh : 0;
  const digit = (d) => pick(Number(`${received ?? ''}${d}`) || (d === '0' || d === '000' ? 0 : null));
  const back = () => { const t = String(received ?? '').slice(0, -1); pick(t === '' ? null : Number(t)); };
  const finish = (print) => onDone({ print, received, mode, kasbon: kasbonAmt, saldoUse, kasbonPay, dueDate: kasbonAmt > 0 && dueDays ? dayKey(new Date(Date.now() + dueDays * 864e5).toISOString()) : null, getApproval: (overLimit || needSmallApproval) ? async () => { if (overLimit) { const a = await requestApproval(member, 'kasbon_over_limit', 'Kasbon melewati batas'); if (!a) return null; } if (needSmallApproval) return requestApproval(member, 'small_discount', 'Potongan kecil'); return member.id; } : null, customerId: cust?.id ?? null, customerName: cust?.nama ?? null, swapRow: swap ? { id: uuid7(), product_id: swap.product.id, unit_id: swap.unit.id, nama: swap.product.nama, unit_nama: swap.unit.nama, qty: 1, unit_price: swap.price, price_source: 'Eceran', discount_c: 0, note: '', is_free: false } : null });
  return html`<div class="pay">
    <div class="pay-top"><button onClick=${onCancel}>◀ Kembali</button><div class="pay-total">TOTAL <span class="rp">Rp</span>${shop.toLocaleString('id-ID')}${total !== shop ? html` <small>· tunai ${rp(total)}</small>` : null}</div></div>
    ${methodBar}
    <div class="pay-cols">
      <div>
        <div class="pay-label">Uang diterima</div>
        <div class="pay-input">${received == null ? 'Rp0' : rp(received)}</div>
        <div class="pay-quick">
          <button class="primary" onClick=${() => pick(total)}>Uang Pas</button>
          ${QUICK_CASH.map((v) => html`<button key=${v} onClick=${() => pick(v)}>${rp(v)}</button>`)}
          ${sug ? html`<button class="outline-accent" onClick=${() => pick(sug)}>${rp(sug)}</button>` : null}
        </div>
        <div class="pay-pad">
          ${['7', '8', '9', '4', '5', '6', '1', '2', '3', '000', '0'].map((d) => html`<button key=${d} onClick=${() => digit(d)}>${d}</button>`)}
          <button aria-label="Hapus angka" onClick=${back}>⌫</button>
        </div>
      </div>
      <div>
        <div class="pay-change"><div class="pay-label">KEMBALIAN</div><div class="pay-change-n">${res ? rp(res.change_given) : kurang ? html`<small>kurang ${rp(total - received)}</small>` : 'Rp0'}</div>${res && res.total !== total ? html`<small>(total nota ${rp(res.total)})</small>` : null}</div>
        <label>Pelanggan (opsional) <select value=${cust?.id ?? ''} onChange=${(e) => pickCust(e.target.value)}><option value="">— tanpa pelanggan —</option>${custs.map((c) => html`<option value=${c.id}>${c.nama}</option>`)}</select></label>
    ${cust ? html`<div class="card">
      <small>Kasbon ${rp(cust.kasbon_balance)} · Saldo ${rp(cust.saldo_balance)}</small>
      ${(cust.saldo_balance ?? 0) > 0 ? html`<label><input type="checkbox" checked=${useSaldo} onChange=${(e) => setUseSaldo(e.target.checked)} /> Pakai saldo ${rp(Math.min(cust.saldo_balance, shop - kasbonAmt))}</label>` : null}
      <label>Dikasbonkan (Rp) <input type="number" inputmode="numeric" value=${kasbonAmt || ''} onInput=${(e) => setKasbonAmt(Math.max(0, Math.min(shop - saldoUse, Number(e.target.value) || 0)))} /></label>
      ${kasbonAmt > 0 ? html`<label>Jatuh tempo <select value=${dueDays} onChange=${(e) => setDueDays(Number(e.target.value))}><option value="0">Tanpa</option><option value="7">7 hari</option><option value="14">14 hari</option><option value="30">30 hari</option></select></label>` : null}
      ${overLimit ? html`<p style="color:var(--danger-text);font-weight:700">Melewati batas kasbon ${rp(limit)}. Perlu persetujuan PIN.</p>` : null}
      ${(cust.kasbon_balance ?? 0) > 0 ? html`<label>Sekalian bayar kasbon lama (Rp) <input type="number" inputmode="numeric" value=${kasbonPay || ''} onInput=${(e) => setKasbonPay(Math.max(0, Math.min(cust.kasbon_balance, Number(e.target.value) || 0)))} /></label>` : null}
    </div>` : null}
    ${kurang ? html`<p style="color:var(--danger-text);font-weight:700">Uang kurang ${rp(total - received)}</p>` : null}
    ${kurang && gap <= smallMax ? html`<button onClick=${() => setMode('potong')}>Potong ${rp(gap)}</button>` : null}
    ${mode === 'potong' && received != null ? html`<p>Kekurangan ${rp(gap)} diikhlaskan (potongan kecil). <button onClick=${() => setMode('pas')}>Batal potong</button></p>` : null}
    ${received != null && !kurang && receh > 0 ? html`<div>
      <p><b>Kembalian ${rp(received - total)} mengandung receh ${rp(receh)}. Pilih:</b></p>
      <label><input type="radio" name="m" checked=${mode === 'pas'} onChange=${() => { setMode('pas'); setSwap(null); }} /> Kembalian pas ${rp(received - total)}</label><br/>
      <label><input type="radio" name="m" checked=${mode === 'bulat'} onChange=${() => { setMode('bulat'); setSwap(null); }} /> Dibulatkan ${rp(received - total - receh)} (pembulatan ${rp(receh)})</label><br/>
      ${cust ? html`<label><input type="radio" name="m" checked=${mode === 'saldo'} onChange=${() => { setMode('saldo'); setSwap(null); }} /> Simpan ${rp(receh)} sebagai saldo ${cust.nama} (kembalian ${rp(received - total - receh)})</label><br/>` : null}
      <label><input type="radio" name="m" checked=${mode === 'barang'} onChange=${() => setMode('barang')} /> ${rp(received - total - receh)} + barang pengganti</label>
      ${mode === 'barang' ? html`<div style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0">
        ${swapList.length ? swapList.map((it) => html`<button key=${it.product.id} class=${swap?.product.id === it.product.id ? 'primary' : ''} onClick=${() => setSwap(it)}>${it.product.nama} ${rp(it.price)}</button>`) : html`<span>Belum ada barang receh. Tandai di layar Produk.</span>`}
      </div>` : null}
      ${shortfall ? html`<p style="color:var(--danger-text)">Kurang ${rp(shortfall)}</p>` : null}
    </div>` : null}
    ${err && !kurang && received != null ? html`<p style="color:var(--danger-text)">${err}</p>` : null}
        <div class="pay-actions">
          <button class="primary" disabled=${!res || saving || received == null} onClick=${() => finish(false)}>SELESAI</button>
          <button class="primary" disabled=${!res || saving || received == null} onClick=${() => finish(true)}>SELESAI + CETAK STRUK</button>
        </div>
      </div>
    </div>
  </div>`;
}

/** Rel navigasi global (UI-UX versi modern §3): kiri di tablet/desktop, baris atas di HP. State dipublikasi App lewat setShell. */
let shellState = { on: false, member: null, current: '', go: () => {} };
const shellSubs = new Set();
const setShell = (p) => { shellState = { ...shellState, ...p }; shellSubs.forEach((f) => f(shellState)); };
function Shell({ children }) {
  const [st, set] = useState(shellState);
  useEffect(() => { shellSubs.add(set); set(shellState); return () => shellSubs.delete(set); }, []);
  const m = st.member;
  const items = !st.on ? [] : [
    ['kasir', '💳', 'Kasir', true], ['produk', '📦', 'Produk', hasPerm(m, 'manage_products')],
    ['kasbon', '📝', 'Kasbon', hasPerm(m, 'sell')], ['riwayat', '🕘', 'Riwayat', hasPerm(m, 'sell') || hasPerm(m, 'see_own_recap')],
    ['laporan', '📊', 'Laporan', hasPerm(m, 'see_reports_export') || hasPerm(m, 'see_own_recap')],
    ['beranda', '⋯', 'Lainnya', true],
  ].filter((i) => i[3]);
  // Pohon tetap sama saat rel muncul/hilang, supaya App tidak ter-mount ulang (state login hilang).
  return html`<div class="shell">
    ${st.on ? html`<nav class="side-rail" aria-label="Menu utama">
      <img class="rail-logo" src="/logo.png" alt="Kuasir" />
      ${items.map(([k, ico, label]) => html`<button key=${k} class=${k === st.current ? 'on' : ''} onClick=${() => st.go(k)}><span aria-hidden="true">${ico}</span>${label}</button>`)}
      <div class="rail-spacer"></div>
      <button class="rail-exit" onClick=${() => st.go('keluar')}><span aria-hidden="true">🚪</span>Keluar</button>
    </nav>`: null}
    <div class="shell-main">${children}</div>
  </div>`;
}

function CashierScreen({ member, onBack, initialPay = false }) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [unitsByProduct, setUnitsByProduct] = useState({});
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(0);
  const [query, setQuery] = useState('');
  const [cart, setCart] = useState([]);
  const [cartNote, setCartNote] = useState('');
  const [buyerName, setBuyerName] = useState('');
  const [cartDiscount, setCartDiscount] = useState(0);
  const [heldCarts, setHeldCarts] = useState([]);
  const [openRow, setOpenRow] = useState(null);
  const [showCartMenu, setShowCartMenu] = useState(false); // Temuan #23: satu menu "..." level-keranjang (AC3)
  const [oneHand, setOneHand] = useState(false); // FR-KSR-06 AC2
  const [soundOn, setSoundOn] = useState(true); // BR-SRA-01: diatur per perangkat
  const [voiceMsg, setVoiceMsg] = useState(null);
  const searchRef = useRef(null);
  const draftReady = useRef(false);
  // FR-KSR-09 AC2: keranjang tahan muat ulang & Kembali -- disimpan di perangkat (meta 'cart_draft'), bukan hanya state.
  useEffect(() => { (async () => {
    const d = await getMeta('cart_draft');
    if (d?.cart?.length) { setCart(d.cart); setCartNote(d.cartNote ?? ''); setBuyerName(d.buyerName ?? ''); setCartDiscount(d.cartDiscount ?? 0); if (initialPay) { setPayCfg((await getMeta('toko_settings')) ?? {}); setShowPay(true); } }
    const pa = await getMeta('pending_add'); // dari Cek harga (BR-CEK-04)
    if (pa) { await setMeta('pending_add', null); const p = await db.master_products.get(pa.product_id); const u = await db.master_product_units.get(pa.unit_id); if (p && u) await addToCart(p, u); }
    draftReady.current = true;
  })(); }, []);
  useEffect(() => { if (draftReady.current) setMeta('cart_draft', cart.length ? { cart, cartNote, buyerName, cartDiscount } : null); }, [cart, cartNote, buyerName, cartDiscount]);
  // Temuan #19 (FR-KSR-01 AC3): dulu grid favorit hard-code 2 kolom x 6 -- skr 6 (ponsel)
  // atau 8 (layar lebar/tablet, auto dari lebar layar) kotak/halaman, bisa ditimpa manual.
  const [pageSize, setPageSize] = useState(window.innerWidth >= 768 ? 8 : 6);
  useEffect(() => { (async () => { const saved = await getMeta('kasir_grid_size'); if (saved) setPageSize(saved); })(); }, []);
  const togglePageSize = async () => { const v = pageSize === 8 ? 6 : 8; setPageSize(v); setPage(0); await setMeta('kasir_grid_size', v); };
  const PAGE_SIZE = pageSize;

  useEffect(() => { (async () => setSoundOn((await getMeta('kasir_suara_aktif')) ?? true))(); }, []);
  const toggleSound = async () => { const v = !soundOn; setSoundOn(v); await setMeta('kasir_suara_aktif', v); };

  useEffect(() => {
    (async () => {
      const prods = (await listProducts()).filter((p) => !p.archived_at);
      setProducts(prods);
      setCategories(await listCategories());
      const map = {};
      for (const p of prods) map[p.id] = await listProductUnits(p.id);
      setUnitsByProduct(map);
    })();
  }, []);

  // Temuan #17: held_carts (Model_data §7.5) dulu cuma state React -- hilang saat
  // refresh/navigasi (lgr BR-TRX-07 "transaksi tertahan tersimpan di perangkat"). Skr dimuat
  // dari Dexie saat layar Kasir dibuka, dan ditulis/dihapus tiap tahan/lanjutkan.
  useEffect(() => {
    (async () => {
      const deviceId = await getDeviceId();
      const rows = await db.held_carts.where('device_id').equals(deviceId || '').toArray();
      setHeldCarts(rows.map((r) => ({ id: r.id, label: r.label, cart: r.cart, buyerName: r.buyerName, cartNote: r.cartNote, cartDiscount: r.cartDiscount })));
    })();
  }, []);

  const addToCart = async (product, unit, qty = 1) => {
    if (!unit) { alert('Produk belum punya satuan. Lengkapi di layar Produk.'); return; }
    // Temuan #20: dulu gerbang ini dilewati total utk produk timbang (`!product.is_weighed`),
    // padahal BR-STK-02 tak mengecualikan produk timbang dari status allow_negative_stock.
    if ((product.stock_qty ?? 0) <= 0 && !['jasa', 'layanan'].includes(product.kind)) { // jasa/PPOB tanpa stok (BR-PPB-07)
      const allowNegative = (await getMeta('allow_negative_stock')) ?? true; // BR-STK-02, bawaan diizinkan
      if (!allowNegative && !(await requestApproval(member, 'adjust_stock', 'Jual barang stok 0'))) return;
    }
    let ppob = {};
    if (product.kind === 'layanan' && product.ppob_provider_id) { // FR-PPB-01 AC2/AC3/AC5
      if (product.open_amount != null) {
        const nominal = parseRp(prompt(`Nominal ${product.nama} (Rp):`, product.open_amount || ''));
        if (!(nominal > 0)) return;
        const admin = parseRp(prompt('Biaya admin toko (Rp):', product.admin_fee ?? 0));
        if (!Number.isFinite(admin) || admin < 0) return;
        ppob = { ppob_amount: nominal, ppob_admin_fee: admin, fixedPrice: nominal + admin };
      }
      const ref = prompt('Nomor pelanggan / token (boleh kosong):', '');
      if (ref) ppob.ppob_ref = ref.trim();
      ppobOverview().then((ov) => { const pv = ov.find((x) => x.id === product.ppob_provider_id); if (pv?.low) alert(`Saldo PPOB ${pv.nama} menipis (Rp${pv.balance.toLocaleString('id-ID')}). Isi saldo segera.`); }).catch(() => {});
    }
    const { price, source } = await computePrice(unit.id, qty);
    setCart((c) => [...c, {
      ...(ppob.ppob_amount != null || ppob.ppob_ref ? { ppob_ref: ppob.ppob_ref ?? null, ppob_amount: ppob.ppob_amount ?? null, ppob_admin_fee: ppob.ppob_admin_fee ?? null } : {}),
      id: uuid7(), product_id: product.id, unit_id: unit.id, nama: product.nama, unit_nama: unit.nama,
      is_weighed: !!product.is_weighed, weigh_step: product.weigh_step || 250, qty,
      unit_price: ppob.fixedPrice ?? price ?? unit.price, price_source: ppob.fixedPrice ? 'Manual' : (source ?? 'Eceran'), discount_c: 0, note: '', is_free: false,
      ...(product.kind === 'isi_ulang' && product.container_product_id ? { refill_mode: 'tukar', refill: { base_price: price ?? unit.price, container_price: product.container_price ?? 0, deposit_price: product.deposit_price ?? 0, container_product_id: product.container_product_id } } : {}),
    }]);
  };

  const addFreeItem = () => {
    const nama = prompt('Nama barang:');
    if (!nama) return;
    const harga = parseRp(prompt('Harga:', '0'));
    if (!Number.isFinite(harga) || harga < 0) return;
    setCart((c) => [...c, {
      id: uuid7(), product_id: null, unit_id: null, nama, unit_nama: '', is_weighed: false,
      qty: 1, unit_price: harga, price_source: 'Bebas', discount_c: 0, note: '', is_free: true,
    }]);
  };

  const onScanOrSearch = async () => {
    const q = query.trim();
    if (!q) return;
    const found = await findByBarcode(q);
    if (found) {
      // Temuan #21: pakai satuan yg didaftarkan ke barcode ini kalau ada (mis. barcode "slop"),
      // jangan selalu jatuh ke satuan dasar.
      await addToCart(found.product, found.unit ?? defaultUnitOf(unitsByProduct[found.product.id] || []));
      beep(); setQuery(''); return;
    }
    const matches = searchProducts(products, q);
    if (matches.length === 1) { await addToCart(matches[0], defaultUnitOf(unitsByProduct[matches[0].id] || [])); setQuery(''); return; }
    // Temuan #13 (FR-PRD-08 AC1/AC2): barcode tak dikenal & nama tak cocok persis 1 hasil --
    // tawarkan daftarkan (berizin) atau catat sbg "barang dicari" (anggota lain), bukan diam saja.
    if (looksLikeBarcode(q) || matches.length === 0) await handleUnknownBarcode(q);
  };

  // Temuan #13 (FR-PRD-08 AC1/AC2): barcode/nama tak ketemu -- tawarkan daftarkan (berizin
  // register_barcode) atau catat sbg "barang dicari" (anggota lain), bukan diam saja.
  const looksLikeBarcode = (q) => /^\d{6,}$/.test(q);
  const handleUnknownBarcode = async (code) => {
    const canRegister = member.role === 'pemilik' || member.permissions?.register_barcode;
    if (canRegister) {
      if (!confirm(`Barang "${code}" belum terdaftar. Daftarkan sekarang?`)) return;
      const nama = prompt('Nama barang baru:');
      if (!nama) return;
      const harga = parseRp(prompt('Harga jual:', '0'));
      if (!Number.isFinite(harga) || harga < 0) return;
      const barcodes = looksLikeBarcode(code) ? [code] : [];
      const product = await upsertProduct(member, { nama, base_unit: 'pcs', price: harga, barcodes });
      const units = await listProductUnits(product.id);
      setProducts((ps) => [...ps, product]);
      setUnitsByProduct((m) => ({ ...m, [product.id]: units }));
      await addToCart(product, defaultUnitOf(units));
      setQuery('');
    } else {
      if (!confirm(`Barang "${code}" belum terdaftar. Catat sbg "barang dicari"?`)) return;
      await recordUnmetRequest(member, { nama: `Barang dicari: ${code}` });
      alert('Dicatat sbg barang dicari.');
      setQuery('');
    }
  };

  const results = query.trim().length >= 2 ? searchProducts(products, query).slice(0, 8) : [];
  // shortcut: bila belum ada favorit, tampilkan semua barang agar grid tidak kosong; ganti dgn 'favorit dulu' bila katalog besar.
  const hasFav = products.some((p) => p.is_favorite);
  const favorites = products.filter((p) => (!hasFav || p.is_favorite) && (filter === 'all' || p.category_id === filter));
  const pageItems = favorites.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);
  const maxPage = Math.max(0, Math.ceil(favorites.length / PAGE_SIZE) - 1);

  const changeQty = (row, qty) => setCart((c) => c.map((r) => (r.id === row.id || r.linked_to === row.id ? { ...r, qty } : r)));
  const removeRow = (id) => setCart((c) => c.filter((r) => r.id !== id && r.linked_to !== id));
  // FR-ISI-01 AC1/AC2: Tukar isi (harga isi) | Beli baru (isi + wadah) | Pinjam + deposit (isi + baris deposit, uang titipan).
  const setRefillMode = (row, mode) => setCart((c) => {
    const r0 = row.refill;
    const rest = c.filter((r) => r.linked_to !== row.id).map((r) => (r.id === row.id ? { ...r, refill_mode: mode, unit_price: r0.base_price + (mode === 'baru' ? r0.container_price : 0) } : r));
    if (mode !== 'deposit') return rest;
    const i = rest.findIndex((r) => r.id === row.id);
    const dep = { id: uuid7(), product_id: null, unit_id: null, nama: `Deposit ${row.nama}`, unit_nama: '', is_weighed: false, qty: row.qty, unit_price: r0.deposit_price, price_source: 'Khusus', discount_c: 0, note: '', is_free: true, refill_mode: 'deposit', container_product_id: r0.container_product_id, linked_to: row.id };
    return [...rest.slice(0, i + 1), dep, ...rest.slice(i + 1)];
  });

  const changeUnit = async (row) => {
    const units = unitsByProduct[row.product_id] || [];
    const nama = prompt(`Ganti ke satuan apa? (${units.map((u) => u.nama).join(', ')})`, row.unit_nama);
    const unit = units.find((u) => u.nama === nama);
    if (!unit) return;
    const { price, source } = await computePrice(unit.id, row.qty);
    setCart((c) => c.map((r) => (r.id === row.id ? { ...r, unit_id: unit.id, unit_nama: unit.nama, unit_price: price ?? unit.price, price_source: source ?? r.price_source } : r)));
  };
  const changePrice = async (row) => {
    // Temuan #15: simpan approver_id ke baris cart -> sale_items (jejak audit BR-TRX-10).
    const approverId = await requestApproval(member, 'price_override', 'Ubah harga');
    if (!approverId) return;
    const harga = parseRp(prompt('Harga baru:', row.unit_price));
    if (!Number.isFinite(harga) || harga < 0) return;
    setCart((c) => c.map((r) => (r.id === row.id ? { ...r, unit_price: harga, price_source: 'Manual', approver_id: approverId } : r)));
  };
  const discountItem = async (row) => {
    const approverId = await requestApproval(member, 'discount', 'Diskon item');
    if (!approverId) return;
    const nominal = parseRp(prompt('Diskon baris (Rp):', row.discount_c || 0));
    if (!Number.isFinite(nominal) || nominal < 0) return;
    setCart((c) => c.map((r) => (r.id === row.id ? { ...r, discount_c: nominal, approver_id: approverId } : r)));
  };
  const noteItem = (row) => {
    const note = prompt('Catatan baris:', row.note || '');
    if (note == null) return;
    setCart((c) => c.map((r) => (r.id === row.id ? { ...r, note } : r)));
  };

  const setTotalDiscount = async () => {
    if (!(await requestApproval(member, 'discount', 'Diskon total'))) return;
    const nominal = parseRp(prompt('Diskon total (Rp):', cartDiscount || 0));
    if (Number.isFinite(nominal) && nominal >= 0) setCartDiscount(nominal);
  };
  const setBuyerAndNote = () => {
    const name = prompt('Nama pembeli (opsional):', buyerName);
    if (name != null) setBuyerName(name);
    const note = prompt('Catatan transaksi (opsional):', cartNote);
    if (note != null) setCartNote(note);
  };
  const holdCart = async () => {
    if (cart.length === 0) return;
    const label = prompt('Nama utk transaksi tertahan (mis. "Bu Siti"):');
    if (!label) return;
    const id = uuid7();
    const deviceId = await getDeviceId();
    await db.held_carts.put({ id, device_id: deviceId || '', label, cart, buyerName, cartNote, cartDiscount });
    setHeldCarts((h) => [...h, { id, label, cart, buyerName, cartNote, cartDiscount }]);
    setCart([]); setBuyerName(''); setCartNote(''); setCartDiscount(0);
  };
  const resumeHeld = async (idx) => {
    const h = heldCarts[idx];
    setCart(h.cart); setBuyerName(h.buyerName); setCartNote(h.cartNote); setCartDiscount(h.cartDiscount);
    await db.held_carts.delete(h.id);
    setHeldCarts((hs) => hs.filter((_, i) => i !== idx));
  };
  const cancelAll = () => {
    if (cart.length > 0 && !confirm('Batalkan semua barang di keranjang?')) return;
    setCart([]); setBuyerName(''); setCartNote(''); setCartDiscount(0); setActiveOrder(null);
  };

  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(null);
  /** FR-KSR-08 AC1: SELESAI -- simpan atomik lalu kosongkan keranjang. Uang pas saja (Fase 5: bayar lengkap). */
  const [showPay, setShowPay] = useState(false);
  const [showUnmet, setShowUnmet] = useState(false);
  useBackLayer(showUnmet, () => setShowUnmet(false), '/barang-dicari/catat');
  useBackLayer(showPay, () => setShowPay(false), '/kasir/bayar'); // aturan path 5: SELESAI menutup lapisan -> Kembali tak membuka Bayar lagi
  const [payCfg, setPayCfg] = useState({});
  const [lastSale, setLastSale] = useState(null); // {id, receipt_no} utk cetak/cetak ulang
  const [printMsg, setPrintMsg] = useState(null);
  const [activeOrder, setActiveOrder] = useState(null); // pesanan yang sedang diselesaikan {id, dp}
  const [custs, setCusts] = useState([]);
  const [custId, setCustId] = useState('');
  const [orders, setOrders] = useState(null); // null = tertutup
  const [basket, setBasket] = useState(0);
  useEffect(() => { listCustomers().then(setCusts); }, []);
  useEffect(() => { setBasket(0); if (custId) lastBasket(custId).then((b) => setBasket(b.length)); }, [custId]);
  const sessionIdNow = async () => { const d = await myDrawer(member); return d ? (await openSessionOf(d.id))?.id ?? null : null; };
  const custName = () => custs.find((c) => c.id === custId)?.nama ?? null;
  /** FR-KSR-04 AC3 (BR-TRX-08): simpan keranjang sbg pesanan + DP tunai; harga terkunci, stok belum berkurang. */
  const jadikanPesanan = async () => {
    if (cart.length === 0) return;
    const dp = parseRp(prompt(`Uang muka (DP) tunai, maks Rp${grandTotal.toLocaleString('id-ID')}:`));
    if (!(dp > 0)) return;
    setSaving(true);
    try {
      const sid = await sessionIdNow();
      if (!sid && (await getDeviceId())) throw new Error('Laci belum dibuka. Buka laci dulu di menu Laci.');
      const { receipt_no } = await saveSale(member, { cart, buyerName, note: cartNote, cartDiscount, sessionId: sid, pay: { asOrder: true, dp, customerId: custId || null, customerName: custName() } });
      kickSync();
      setCart([]); setBuyerName(''); setCartNote(''); setCartDiscount(0);
      setSavedMsg(`Pesanan ${receipt_no} tersimpan, DP Rp${dp.toLocaleString('id-ID')}`); setTimeout(() => setSavedMsg(null), 6000);
    } catch (e) { alert(e.message.replace('VALIDATION_FAILED: ', '')); } finally { setSaving(false); }
  };
  const cetak = async (how, sale = lastSale) => {
    try {
      const { lines, phone } = await receiptFor(sale.id, member);
      if (how === 'ble') await printBle(lines);
      else if (how === 'browser') printBrowser(lines);
      else window.open(receiptWaLink(phone, lines), '_blank');
      setPrintMsg(null);
    } catch (e) { setPrintMsg(`Struk belum tercetak. ${e.message}`); } // TS-KSR-10: transaksi tetap tersimpan
  };
  const bukaPesanan = async () => setOrders(await listOpenOrders());
  const dpOf = async (o) => (await db.sale_payments.where('sale_id').equals(o.id).toArray()).filter((p) => p.stage === 'dp').reduce((a, p) => a + p.amount, 0);
  /** AC4: muat isi pesanan ke keranjang dgn harga terkunci; bayar = sisa setelah DP (metode dp). */
  const selesaikanPesanan = async (o) => {
    if (cart.length > 0 && !confirm('Keranjang berisi barang. Kosongkan dan muat pesanan?')) return;
    const items = await db.sale_items.where('sale_id').equals(o.id).toArray();
    const rows = [];
    for (const it of items) {
      const p = it.product_id ? await db.master_products.get(it.product_id) : null;
      const u = it.unit_id ? await db.master_product_units.get(it.unit_id) : null;
      rows.push({ id: uuid7(), product_id: it.product_id, unit_id: it.unit_id, nama: it.free_name ?? p?.nama ?? '?', unit_nama: u?.nama ?? '',
        is_weighed: !!p?.is_weighed, weigh_step: p?.weigh_step || 250, qty: it.qty, unit_price: it.unit_price, price_source: 'Manual', discount_c: it.discount || 0, note: it.note || '', is_free: !it.product_id });
    }
    setCart(rows); setCartDiscount(o.discount_total || 0); setBuyerName(o.buyer_name || ''); setCustId(o.customer_id || '');
    setActiveOrder({ id: o.id, dp: await dpOf(o) }); setOrders(null);
  };
  const batalkanPesanan = async (o) => {
    const dp = await dpOf(o);
    let to = 'tunai';
    if (o.customer_id && confirm(`Kembalikan DP Rp${dp.toLocaleString('id-ID')} ke saldo pelanggan? (Batal = tunai dari laci)`)) to = 'saldo';
    else if (!confirm(`Batalkan pesanan dan kembalikan DP Rp${dp.toLocaleString('id-ID')} tunai dari laci?`)) return;
    try { await cancelOrder(member, o, { refundTo: to, sessionId: await sessionIdNow() }); kickSync(); setOrders(await listOpenOrders()); } catch (e) { alert(e.message); }
  };
  /** BR-TRX-12 / FR-KSR-05 AC1: isi keranjang dgn belanja terakhir pelanggan, harga saat ini. */
  const ulangiTerakhir = async () => {
    for (const it of await lastBasket(custId)) {
      const p = it.product_id ? products.find((x) => x.id === it.product_id) : null;
      const u = (unitsByProduct[it.product_id] || []).find((x) => x.id === it.unit_id);
      if (p && u) await addToCart(p, u, it.qty);
    }
  };
  const bayar = async () => { if (cart.length === 0) return; setPayCfg((await getMeta('toko_settings')) ?? {}); setShowPay(true); };
  const payLock = useRef(false);
  const selesai = async (pay) => {
    if (cart.length === 0 || payLock.current) return; // Temuan #92: `saving` (state) baru terbaca setelah render; dua ketukan cepat = dua penjualan
    payLock.current = true;
    setSaving(true);
    try {
      if (activeOrder) pay = { ...pay, order: activeOrder };
      if (pay?.getApproval) { const ap = await pay.getApproval(); if (!ap) { setSaving(false); payLock.current = false; return; } pay = { ...pay, approverId: ap }; }
      const drawer = await myDrawer(member);
      const session = drawer ? await openSessionOf(drawer.id) : null;
      // Mode latihan (perangkat belum dipasangkan, tanpa laci server) tetap boleh jual tanpa sesi.
      if (!session && (await getDeviceId())) throw new Error('Laci belum dibuka. Buka laci dulu di menu Laci.');
      const { id: saleIdOut, receipt_no, total, change_given } = await saveSale(member, { cart, buyerName, note: cartNote, cartDiscount, sessionId: session?.id ?? null, pay });
      setShowPay(false); setActiveOrder(null);
      kickSync(); // MS-3.1: jangan tunggu siklus berkala, coba kirim segera
      // Temuan #18: SELESAI dulu salah ucapkan speakTotal() (sama sprt tombol TOTAL/BAYAR) --
      // skr ucapkanKembalian (uang pas di MS-2.6 -> "Terima kasih", bukan ulang sebut total).
      if (soundOn) speak(ucapkanKembalian(change_given));
      setCart([]); setBuyerName(''); setCartNote(''); setCartDiscount(0);
      setLastSale({ id: saleIdOut, receipt_no }); setPrintMsg(null);
      if (pay?.print) cetak('ble', { id: saleIdOut }); // SELESAI + CETAK STRUK (§4.3); gagal -> pesan + tombol cetak lain tetap ada
      setSavedMsg(`Tersimpan. Struk ${receipt_no} — Rp${total.toLocaleString('id-ID')}`);
      setTimeout(() => setSavedMsg(null), 6000);
    } catch (e) { alert(e.message); } finally { setSaving(false); payLock.current = false; }
  };

  const speakTotal = () => {
    if (!soundOn) return;
    const ok = speak(ucapkanTotal(grandTotal));
    setVoiceMsg(ok ? null : 'Suara bahasa Indonesia tak tersedia di perangkat ini (BR-SRA-02). Kasir tetap berjalan normal.');
  };

  // FR-KSR-06 AC1: pintasan keyboard desktop. F2 cari, F4 tahan, F9 selesai (ucapkan kembalian/terima kasih), Esc batal.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'F2') { e.preventDefault(); searchRef.current?.focus(); }
      else if (e.key === 'F4') { e.preventDefault(); holdCart(); }
      else if (e.key === 'F9') { e.preventDefault(); bayar(); }
      else if (e.key === 'Escape') { e.preventDefault(); cancelAll(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
  };

  const lineBase = (row) => (row.is_weighed ? weighedLineTotal(row.qty, row.unit_price) : row.qty * row.unit_price);
  const lineAfterItemDiscount = (row) => Math.max(0, lineBase(row) - (row.discount_c || 0));
  const subtotals = cart.map(lineAfterItemDiscount);
  const totalAlloc = cartDiscount > 0 ? allocateProportional(subtotals, Math.min(cartDiscount, subtotals.reduce((a, b) => a + b, 0))) : cart.map(() => 0);
  const lineFinal = (i) => subtotals[i] - totalAlloc[i];
  const grandTotal = subtotals.reduce((a, b) => a + b, 0) - totalAlloc.reduce((a, b) => a + b, 0);

  return html`
    <div>
      <div class="kasir-bar">
        ${heldCarts.length > 0 ? html`<span>Tertahan (${heldCarts.length})</span>` : null}
        <button class="outline-accent" onClick=${toggleSound} aria-label="Suara kasir">${soundOn ? '🔊' : '🔇'}</button>
        <button class="outline-accent" onClick=${toggleFullscreen} aria-label="Layar penuh">⛶</button>
      </div>
      ${voiceMsg ? html`<div style="background:var(--warn);color:#0b0f1a;padding:6px 16px;font-size:0.85em">${voiceMsg}</div>` : null}
      ${savedMsg ? html`<div style="background:var(--go);color:#0b0f1a;padding:8px 16px;font-weight:700">${savedMsg}</div>` : null}
      ${lastSale ? html`<div style="padding:6px 16px;display:flex;gap:6px;flex-wrap:wrap;align-items:center">
        <small>Struk ${lastSale.receipt_no}:</small>
        <button onClick=${() => cetak('ble')}>Cetak (Bluetooth)</button>
        <button onClick=${() => cetak('browser')}>Cetak lewat browser</button>
        <button onClick=${() => cetak('wa')}>Kirim WhatsApp</button>
        <button class="link-danger" onClick=${() => setLastSale(null)}>Tutup</button>
        ${printMsg ? html`<span role="alert" style="color:var(--danger-text)">${printMsg}</span>` : null}</div>` : null}
      <div class="kasir-grid">
        <div>
          <input ref=${searchRef} placeholder="Scan barcode atau ketik nama/kode (>= 2 huruf)… [F2]" value=${query}
            onInput=${(e) => setQuery(e.target.value)} onKeyDown=${(e) => { if (e.key === 'Enter') onScanOrSearch(); }}
            style="width:100%" />
          ${results.length > 0 ? html`
            <div style="border:1px solid var(--line);border-radius:10px;margin-top:4px">
              ${results.map((p) => html`
                <div key=${p.id} onClick=${() => { addToCart(p, defaultUnitOf(unitsByProduct[p.id] || [])); setQuery(''); }}
                  style="padding:8px;cursor:pointer;border-bottom:1px solid var(--line)">${p.nama} <small style="color:var(--muted)">${p.kode_singkat || ''}</small></div>
              `)}
            </div>` : null}

          <div style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0">
            <button class="filter-pill ${filter === 'all' ? 'active' : ''}" onClick=${() => { setFilter('all'); setPage(0); }}>Semua</button>
            ${categories.map((c) => html`<button key=${c.id} class="filter-pill ${filter === c.id ? 'active' : ''}" onClick=${() => { setFilter(c.id); setPage(0); }}>${c.nama}</button>`)}
          </div>
          <div class="hint">Ketuk kartu barang untuk menambahkannya ke pesanan</div>
          <div class="p-grid">
            ${pageItems.map((p) => {
              const ci = categories.findIndex((c) => c.id === p.category_id);
              const inCart = cart.filter((r) => r.product_id === p.id && !r.linked_to).reduce((a, r) => a + (r.is_weighed ? 1 : r.qty), 0);
              const empty = (p.stock_qty ?? 0) <= 0;
              return html`
              <button key=${p.id} class="card ${inCart ? 'card--sel' : ''}" style="text-align:left" onClick=${() => addToCart(p, defaultUnitOf(unitsByProduct[p.id] || []))}>
                ${ci >= 0 ? html`<span class="chip chip--${CHIP_COLORS[ci % CHIP_COLORS.length]} tag">${categories[ci].nama}</span>` : null}
                ${inCart ? html`<span class="qty-badge">${inCart}</span>` : null}
                <div class="photo">${p.photo_key ? html`<img src=${p.photo_key} />` : (p.nama || '?').trim().slice(0, 1).toUpperCase()}</div>
                <div class="p-name">${p.nama}</div>
                <div class="p-price">Rp${(defaultUnitOf(unitsByProduct[p.id] || [])?.price ?? 0).toLocaleString('id-ID')}</div>
                <div class=${empty || p.stock_qty <= 3 ? 'p-stock p-stock--out' : 'p-stock'}>${empty ? 'Habis' : `Stok ${p.stock_qty}`}</div>
              </button>`;
            })}
          </div>
          ${favorites.length > PAGE_SIZE ? html`
            <div style="display:flex;justify-content:center;gap:12px;margin-top:10px">
              <button disabled=${page === 0} onClick=${() => setPage((p) => p - 1)}>◀</button>
              <button disabled=${page >= maxPage} onClick=${() => setPage((p) => p + 1)}>▶</button>
            </div>` : null}
          <div style="margin-top:12px">
            <button onClick=${addFreeItem}>+ Barang lain</button>
            <button onClick=${() => setShowUnmet(true)}>Barang dicari tidak ada</button>
          </div>
          ${heldCarts.length > 0 ? html`
            <div style="margin-top:12px">
              <h4>Tertahan</h4>
              ${heldCarts.map((h, i) => html`<button key=${i} style="margin:4px" onClick=${() => resumeHeld(i)}>${h.label}</button>`)}
            </div>` : null}
        </div>

        <div class="cart-panel">
          <div style="display:flex;justify-content:space-between;align-items:center"><h3 style="margin:0">Pesanan</h3>
            <span>
              <button onClick=${() => setShowCartMenu((v) => !v)}>⋯</button>
            </span>
          </div>
          ${/* Temuan #23 (AC3): satu menu gabungan -- diskon total, catatan&nama pembeli, tahan, batalkan. */ ''}
          ${showCartMenu ? html`
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0;padding:8px;background:var(--surface-tint);border-radius:10px">
              <button onClick=${() => { setShowCartMenu(false); setTotalDiscount(); }}>Diskon total</button>
              <button onClick=${() => { setShowCartMenu(false); setBuyerAndNote(); }}>Catatan & nama pembeli</button>
              <button onClick=${() => { setShowCartMenu(false); holdCart(); }}>Tahan [F4]</button>
              ${!activeOrder ? html`<button onClick=${() => { setShowCartMenu(false); jadikanPesanan(); }}>Jadikan pesanan (DP)</button>` : null}
              <button onClick=${() => { setShowCartMenu(false); bukaPesanan(); }}>Pesanan terbuka</button>
              <button class="link-danger" onClick=${() => { setShowCartMenu(false); cancelAll(); }}>Batalkan semua [Esc]</button>
            </div>` : null}
          ${activeOrder ? html`<p style="margin:4px 0"><b>Menyelesaikan pesanan.</b> DP Rp${activeOrder.dp.toLocaleString('id-ID')} dipakai sbg pembayaran.</p>` : null}
          <select aria-label="Pembeli" value=${custId} onChange=${(e) => setCustId(e.target.value)} style="margin:4px 0"><option value="">Pembeli umum</option>${custs.map((c) => html`<option value=${c.id}>${c.nama}</option>`)}</select>
          ${custId && basket > 0 && !activeOrder ? html`<button onClick=${ulangiTerakhir}>Ulangi belanja terakhir (${basket} barang)</button>` : null}
          <div style="overflow-y:auto;flex:1">
            ${cart.map((row, i) => html`
              <div key=${row.id} style="border-bottom:1px solid var(--line);padding:8px 0">
                <div style="display:flex;justify-content:space-between">
                  <span style="font-weight:700">${row.nama} ${row.is_free ? html`<small>(bebas)</small>` : null}</span>
                  <button onClick=${() => setOpenRow(openRow === row.id ? null : row.id)}>⋯</button>
                </div>
                <div style="color:var(--muted);font-size:0.85em">${row.unit_nama || 'pcs'} · ${row.price_source}</div>
                ${row.refill ? html`<div style="display:flex;gap:6px;margin-top:4px">${[['tukar', 'Tukar isi'], ['baru', 'Beli baru'], ['deposit', 'Pinjam + deposit']].map(([k, l]) => html`<button key=${k} class=${row.refill_mode === k ? 'primary' : ''} style="flex:1;font-size:1.05em" onClick=${() => setRefillMode(row, k)}>${l}</button>`)}</div>` : null}
                <div class="qty-stepper" style="display:flex;align-items:center;gap:8px;margin-top:4px">
                  <button class="minus" onClick=${() => changeQty(row, Math.max(row.is_weighed ? 0 : 1, row.qty - (row.is_weighed ? row.weigh_step : 1)))}>−</button>
                  <span onClick=${() => { const v = Number(prompt(row.is_weighed ? 'Berat (gram):' : 'Jumlah:', row.qty)); if (Number.isFinite(v) && v > 0) changeQty(row, v); }}
                    style="min-width:60px;text-align:center;cursor:pointer">${row.is_weighed ? `${row.qty} g` : row.qty}</span>
                  <button class="plus" onClick=${() => changeQty(row, row.qty + (row.is_weighed ? row.weigh_step : 1))}>+</button>
                  <span style="margin-left:auto;font-weight:900;color:var(--money)">Rp${lineFinal(i).toLocaleString('id-ID')}</span>
                </div>
                ${row.is_weighed ? html`
                  <div style="display:flex;gap:6px;margin-top:4px">
                    ${quickWeighSteps(row.weigh_step).map((g) => html`<button key=${g} onClick=${() => changeQty(row, g)}>${g} g</button>`)}
                  </div>` : null}
                ${row.note ? html`<div style="font-size:0.8em;color:var(--muted)">📝 ${row.note}</div>` : null}
                ${openRow === row.id ? html`
                  <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">
                    ${!row.is_free ? html`<button onClick=${() => changeUnit(row)}>Ganti satuan</button>` : null}
                    <button onClick=${() => changePrice(row)}>Ubah harga</button>
                    <button onClick=${() => discountItem(row)}>Diskon item</button>
                    <button onClick=${() => noteItem(row)}>Catatan</button>
                    <button class="link-danger" onClick=${() => removeRow(row.id)}>Hapus</button>
                  </div>` : null}
              </div>
            `)}
            ${cart.length === 0 ? html`<p style="color:var(--muted)">Keranjang kosong.</p>` : null}
          </div>
          <div class="kasir-total">
            <div class="tot-row"><span>${cart.length} barang</span><span class="tot-lbl">TOTAL BAYAR</span></div>
            <div class="tot-num" role="button" tabindex="0" title="Ketuk: ucapkan total" onClick=${speakTotal}>Rp${grandTotal.toLocaleString('id-ID')}</div>
            <button class="primary block" disabled=${cart.length === 0 || saving} onClick=${bayar}>Bayar [F9]</button>
            <button class="link-danger block" disabled=${cart.length === 0} onClick=${cancelAll}>Kosongkan pesanan</button>
          </div>
        </div>
      </div>
      ${orders ? html`<div style="position:fixed;inset:0;background:var(--surface);z-index:25;overflow:auto;padding:16px">
        <button onClick=${() => setOrders(null)}>← Kembali</button><h2>Pesanan terbuka</h2>
        ${orders.length === 0 ? html`<p>Tidak ada pesanan terbuka.</p>` : null}
        ${orders.map((o) => html`<div class="card" key=${o.id}><b>${o.receipt_no}</b> ${o.buyer_name ?? ''} · Rp${o.total.toLocaleString('id-ID')}
          <div style="display:flex;gap:8px"><button class="primary" onClick=${() => selesaikanPesanan(o)}>Selesaikan</button><button class="link-danger" onClick=${() => batalkanPesanan(o)}>Batalkan</button></div></div>`)}
      </div>` : null}
      ${showUnmet ? html`<${UnmetForm} member=${member} products=${products} onDone=${() => setShowUnmet(false)} />` : null}
      ${showPay ? html`<${PayPanel} member=${member} initialCustId=${custId} total=${grandTotal - (activeOrder?.dp ?? 0)} cfg=${payCfg} products=${products} unitsByProduct=${unitsByProduct} saving=${saving} onCancel=${() => setShowPay(false)} onDone=${selesai} />` : null}
      ${oneHand ? html`<div style="height:140px"></div>` : null}
    </div>
  `;
}

/** Placeholder beranda setelah login -- bilah atas + "Ganti orang" (FR-LOG-03). Kasir sungguhan: MS-2.x+. */
// FR-SUP-01 AC1: "Sales <supplier> biasanya datang hari ini".
function VisitBanner() {
  const [list, setList] = useState([]);
  useEffect(() => { suppliersVisitingToday().then(setList).catch(() => {}); }, []);
  return list.length ? html`<div style="background:var(--surface-tint);padding:8px 16px;font-weight:700">${list.map((s) => `Sales ${s.nama}${s.sales_name ? ` (${s.sales_name})` : ''} biasanya datang hari ini.`).join(' ')}</div>` : null;
}

function Home({ onOpenStok, member, online, offline, pending, restoreWarning, onDismissRestoreWarning, onGantiOrang, onOpenDevices, onOpenMembers, onOpenLaci, staleDrawer, onOpenReview, onOpenNotif, onOpenCustomers, onOpenQris, onOpenPrinter, onChangeMyPin }) {
  const own = member.role === 'pemilik';
  const manage = own || !!member.permissions?.manage_members_settings;
  const status = online ? (pending > 0 ? `ONLINE · Mengirim ${pending} data…` : 'ONLINE · Semua data terkirim')
                        : (pending > 0 ? `OFFLINE · ${pending} transaksi menunggu kirim` : 'OFFLINE');
  // Satu menu bagi semua orang, digerbang izin (bukan mode Sederhana/Lengkap). Rel kiri sudah memuat Kasir/Produk/Kasbon/Riwayat/Laporan, jadi tak diulang di sini.
  const sections = [
    ['Jualan', [
      ['🗄️', 'Laci (buka/tutup)', onOpenLaci, hasPerm(member, 'sell')],
      ['🏷️', 'Cek harga', () => onOpenStok('cekharga'), true],
      ['💵', 'Jasa tunai', () => onOpenStok('jasatunai'), canCashService(member)],
      ['📱', 'PPOB (pulsa, token)', () => onOpenStok('ppob'), true],
      ['👥', 'Pelanggan', onOpenCustomers, true],
    ]],
    ['Barang', [
      ['📥', 'Barang masuk (kulakan)', () => onOpenStok('masuk'), true],
      ['📦', 'Stok', () => onOpenStok('stok'), true],
      ['🧮', 'Opname', () => onOpenStok('opname'), true],
      ['🛒', 'Daftar kulakan', () => onOpenStok('kulakan'), true],
      ['🚚', 'Supplier', () => onOpenStok('supplier'), true],
      ['📑', 'Pesanan supplier', () => onOpenStok('pesanan'), true],
      ['🧾', 'Utang supplier', () => onOpenStok('utang'), true],
      ['🤝', 'Titipan', () => onOpenStok('titipan'), true],
      ['🔎', 'Barang dicari', () => onOpenStok('dicari'), hasPerm(member, 'manage_products')],
      ['✅', 'Persetujuan harga', () => onOpenStok('review'), own || !!member.permissions?.approve_purchase_count],
    ]],
    ['Uang', [
      ['💰', 'Uang laci', () => onOpenStok('kas'), ['cash_out_daily', 'cash_out_operational', 'cash_in_transfer', 'owner_entries'].some((k) => hasPerm(member, k))],
      ['👛', 'Uang pribadi', () => onOpenStok('pribadi'), own],
      ['🔁', 'Cocokkan QRIS', onOpenQris, own],
    ]],
    ['Laporan', [
      ['📅', 'Hari ini', () => onOpenStok('hariini'), own || hasPerm(member, 'see_reports_export') || !!member.permissions?.see_own_recap],
      ['📈', 'Laba rugi', () => onOpenStok('labarugi'), hasPerm(member, 'see_reports_export')],
      ['🎯', 'Target', () => onOpenStok('target'), own],
      ['⚠️', 'Perlu perhatian', onOpenReview, own || !!member.permissions?.see_activity_log],
    ]],
    ['Pengaturan', [
      ['⚙️', 'Pengaturan toko', () => onOpenStok('pengaturan'), manage],
      ['🧑‍🤝‍🧑', 'Anggota', onOpenMembers, manage],
      ['📲', 'Perangkat', onOpenDevices, manage],
      ['🖨️', 'Printer', onOpenPrinter, true],
      ['🔔', 'Notifikasi', onOpenNotif, own],
      ['💾', 'Data toko', () => onOpenStok('data'), own],
    ]],
    ['Akun', [
      ['❓', 'Bantuan', () => onOpenStok('bantuan'), true, 'bantuan'],
      ['🔑', 'Ganti PIN saya', onChangeMyPin, true],
      ['🔄', 'Ganti orang', onGantiOrang, true],
    ]],
  ];
  return html`
    <div>
      <div class="menu-top">
        <button class="menu-who" onClick=${onGantiOrang} aria-label="Ganti orang">
          <${Avatar} member=${member} size=${36} /> <span><b>${member.nama}</b><small>${member.role}</small></span>
        </button>
        <span class="menu-status" style=${{ color: online ? 'var(--accent)' : 'var(--danger-text)' }}>${/* FR-SYN-01 AC1 */ status}</span>
      </div>
      ${offline.level === 'warn' ? html`
        <div style="background:var(--warn);color:#0b0f1a;padding:8px 16px;font-weight:700">
          Offline ${offline.days} hari. Sambungkan ke internet dalam ${offline.daysLeft} hari lagi agar jualan tidak terkunci.
        </div>` : null}
      ${offline.level === 'locked' ? html`
        <div style="background:var(--danger);color:#fff;padding:8px 16px;font-weight:700">
          Offline lebih dari 7 hari (BR-OFF-10). Jualan dikunci sampai perangkat tersambung internet.
        </div>` : null}
      ${restoreWarning && member.role === 'pemilik' ? html`
        <div style="background:var(--warn);color:#0b0f1a;padding:8px 16px;font-weight:700;display:flex;justify-content:space-between;align-items:center;gap:12px">
          <span>Server baru dipulihkan dari cadangan. Periksa harga & produk yang diubah sekitar waktu pemulihan (FR-SYN-07).</span>
          <button class="outline-accent" onClick=${onDismissRestoreWarning}>Mengerti</button>
        </div>` : null}
      ${staleDrawer ? html`
        <div style="background:var(--warn);color:#0b0f1a;padding:8px 16px;font-weight:700;display:flex;justify-content:space-between;align-items:center;gap:12px">
          <span>Laci bersama belum ditutup sejak hari buku kemarin (BR-LAC-12).</span>
          <button class="outline-accent" onClick=${onOpenLaci}>Buka menu Laci</button>
        </div>` : null}
      <${VisitBanner} />
      <${ExpiryBanner} member=${member} />
      <${Tour} />
      <${SimpleHome} member=${member} />
      <div class="menu-page">
        ${sections.map(([title, tiles]) => {
          const vis = tiles.filter((t) => t[3]);
          return vis.length ? html`<section class="menu-sec" key=${title}><h3>${title}</h3>
            <div class="menu-grid">${vis.map(([ico, label, fn, , tour]) => html`<button key=${label} class="menu-tile" data-tour=${tour} onClick=${fn}><span aria-hidden="true">${ico}</span>${label}</button>`)}</div></section>` : null;
        })}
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
  const [pending, setPending] = useState(0);
  const [restoreWarning, setRestoreWarning] = useState(null); // FR-SYN-07 AC2
  const waitingWorkerRef = useRef(null); // FR-SYN-05 AC1
  const safeToUpdateRef = useRef(false);
  const [paired, setPaired] = useState(null); // null = belum dicek
  const [showDevices, setShowDevices] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [showProducts, setShowProducts] = useState(false);
  const [prefillNama, setPrefillNama] = useState(null);
  const paket = usePaket(); // MS-10.1: pita tenggang / layar terkunci
  const [locked, setLocked] = useState(false); // BR-CEK-05: meta locked_mode per perangkat
  const [showCashier, setShowCashier] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [showNotif, setShowNotif] = useState(false);
  const [showCustomers, setShowCustomers] = useState(false);
  const [showKasbon, setShowKasbon] = useState(false);
  const [showStok, setShowStok] = useState(null); // 'masuk' | 'supplier' | 'review' | 'pesanan'
  const [showQris, setShowQris] = useState(false);
  const [showPrinter, setShowPrinter] = useState(false);
  const [staleDrawer, setStaleDrawer] = useState(false);
  const [showLaci, setShowLaci] = useState(null); // null | 'menu' | 'untuk-kasir'
  // Back browser/HP menutup layar teratas satu langkah (nav.js), bukan loncat ke beranda.
  useBackLayer(showDevices, () => setShowDevices(false), '/pengaturan/perangkat');
  useBackLayer(showMembers, () => setShowMembers(false), '/pengaturan/anggota');
  useBackLayer(showProducts, () => setShowProducts(false), '/produk');
  useBackLayer(showCashier, () => setShowCashier(false), '/kasir');
  useBackLayer(showReview, () => setShowReview(false), '/perlu-perhatian');
  useBackLayer(showNotif, () => setShowNotif(false), '/notifikasi');
  useBackLayer(showCustomers, () => setShowCustomers(false), '/pelanggan');
  useBackLayer(showKasbon, () => setShowKasbon(false), '/kasbon');
  useBackLayer(!!showStok, () => setShowStok(null), STOK_PATH[showStok] ?? '/stok');
  useBackLayer(showQris, () => setShowQris(false), '/pengaturan/qris');
  useBackLayer(showPrinter, () => setShowPrinter(false), '/pengaturan/printer');
  useBackLayer(!!showLaci, () => setShowLaci(null), '/buka-laci');
  useBackLayer(!!picking, () => setPicking(null), '/masuk/pin'); // Back dari layar PIN -> daftar anggota
  // FR-KSR-09 / UI-UX §3a: path layar. Muat ulang / buka langsung path -> penjaga rute -> layar (tumpukan Kembali: '/' lalu layar).
  const [notice, setNotice] = useState(null); // { type: 'deny' | 'offline', path }
  useBackLayer(!!notice, () => setNotice(null), notice?.path ?? '/');
  const payDeep = useRef(false);
  const deepDone = useRef(false);
  const initialPath = useRef(window.location.pathname); // alamat saat dimuat; layar PIN menulis ulang URL ke /masuk, jadi harus dicatat dulu (Temuan #86)
  const hasDeep = !(initialPath.current === '/' || initialPath.current.startsWith('/masuk'));
  useEffect(() => {
    if (!ready || !paired || !active || deepDone.current) return; // tunggu PIN; jangan menghapus tautan dalam sebelum masuk
    deepDone.current = true;
    const path = initialPath.current;
    if (!hasDeep) return;
    window.history.replaceState(null, '', '/');
    (async () => {
      const d = await drawerState(active).catch(() => null);
      const draft = await getMeta('cart_draft');
      const ctx = { member: active, hasSession: !!d?.session, online: navigator.onLine, cartCount: draft?.cart?.length ?? 0 };
      let r = resolveRoute(path, ctx);
      for (let i = 0; i < 3 && r.action === 'redirect'; i++) r = resolveRoute(r.to, ctx);
      if (r.action === 'deny' || r.action === 'offline') return setNotice({ type: r.action, path: r.path });
      if (r.action !== 'show') return;
      const p = r.path;
      if (PATH_STOK[p]) return setShowStok(PATH_STOK[p]);
      const open = { '/kasir': () => setShowCashier(true), '/kasir/bayar': () => { payDeep.current = true; setShowCashier(true); },
        '/buka-laci': () => setShowLaci('menu'), '/serah-terima': () => setShowLaci('menu'), '/tutup-laci': () => setShowLaci('menu'),
        '/produk': () => setShowProducts(true), '/kasbon': () => setShowKasbon(true), '/pelanggan': () => setShowCustomers(true),
        '/perlu-perhatian': () => setShowReview(true), '/pengaturan/anggota': () => setShowMembers(true), '/pengaturan/perangkat': () => setShowDevices(true) };
      open[p]?.();
    })();
  }, [ready, paired, active?.id]);
  useEffect(() => { // alamat mengikuti status masuk: belum masuk -> /masuk, sudah masuk -> /
    if (!ready || !paired) return;
    const t = setTimeout(() => {
      const on = window.location.pathname.startsWith('/masuk');
      if (!active && !on) window.history.replaceState(null, '', '/masuk');
      else if (active && on) window.history.replaceState(null, '', '/');
    }, 60);
    return () => clearTimeout(t);
  }, [ready, paired, active?.id]);
  useEffect(() => { // FR-LAC-04 AC5: pengingat laci bersama belum ditutup (cek saat masuk)
    if (!active) { setStaleDrawer(false); return; }
    drawerState(active).then((d) => setStaleDrawer(d.drawer?.type === 'bersama' && drawerStale(d.session))).catch(() => {});
  }, [active?.id, showLaci]);

  const refreshMembers = useCallback(async () => setMembers(await listMembers()), []);

  useEffect(() => {
    (async () => {
      await requestPersistentStorage();
      await seedLatihanIfEmpty();
      const devSkip = await getMeta('dev_skip_pairing', false);
      setPaired((await isPaired()) || devSkip);
      setLocked((await getMeta('locked_mode')) === 'cek_harga');
      loadAppearance();
      await seedDemoMembersIfEmpty();
      await refreshMembers();
      setActive(await getActiveMember());
      setReady(true);
      startSyncLoop(); // MS-3.1: mulai antrean-kirim berkala sejak app siap
    })();
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    window.addEventListener('kuasir:members', refreshMembers);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); window.removeEventListener('kuasir:members', refreshMembers); };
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

  // FR-SYN-01 AC1: jumlah antrean kirim utk bilah status.
  useEffect(() => {
    const tick = () => pendingCount().then(setPending);
    tick();
    const t = setInterval(tick, 5000);
    return () => clearInterval(t);
  }, []);

  // FR-SYN-07 AC2: peringatan periksa harga/produk muncul setelah sync.js menandai restore_warning_at.
  useEffect(() => {
    const tick = () => getMeta('restore_warning_at').then(setRestoreWarning);
    tick();
    const t = setInterval(tick, 10000);
    return () => clearInterval(t);
  }, []);

  // FR-SYN-05 AC1 (TS-SYN-08): versi baru SW nunggu di 'waiting' sampai aman (antrean kosong,
  // tak sedang di layar Kasir, dan tak ada keranjang tertahan -- Temuan #29: dulu cuma cek
  // !showCashier, held_carts tak diverifikasi langsung meski itu satu2nya tempat lain yg bisa simpan transaksi tertahan).
  useEffect(() => {
    (async () => {
      const heldCount = await db.held_carts.count();
      safeToUpdateRef.current = pending === 0 && !showCashier && heldCount === 0;
    })();
  }, [pending, showCashier]);
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    let stopped = false;
    const updateAppliedRef = { current: false }; // Temuan #30: hanya reload kalau KITA yg minta SKIP_WAITING
    const applyIfSafe = () => {
      if (waitingWorkerRef.current && safeToUpdateRef.current) {
        updateAppliedRef.current = true;
        waitingWorkerRef.current.postMessage('SKIP_WAITING');
        waitingWorkerRef.current = null;
      }
    };
    // Temuan #30: controllerchange jg terpicu pd aktivasi SW PERTAMA KALI (tak ada controller
    // sebelumnya) -- reload cuma kalau ini akibat SKIP_WAITING yg kita minta sendiri.
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (updateAppliedRef.current) location.reload();
    });
    navigator.serviceWorker.getRegistration().then((reg) => {
      if (!reg || stopped) return;
      if (reg.waiting) { waitingWorkerRef.current = reg.waiting; applyIfSafe(); }
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        if (!nw) return;
        nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) {
            waitingWorkerRef.current = nw;
            applyIfSafe();
          }
        });
      });
    });
    const t = setInterval(applyIfSafe, 5000);
    return () => { stopped = true; clearInterval(t); };
  }, []);

  // FR-LAC-01 AC2: laci belum terbuka -> layar "Buka laci" dulu.
  const openCashier = async () => {
    if (!(await getDeviceId())) { setShowCashier(true); return; } // mode latihan
    const st = await drawerState(active);
    if (st.drawer && st.session && !st.busyBy) setShowCashier(true); else setShowLaci('untuk-kasir');
  };
  const closeAll = () => { payDeep.current = false; [setShowDevices, setShowMembers, setShowProducts, setShowCashier, setShowPrinter, setShowQris, setShowKasbon, setShowCustomers, setShowNotif, setShowReview].forEach((f) => f(false)); setShowLaci(null); setShowStok(null); setNotice(null); };
  // Rel navigasi global (Shell): tujuan -> layar; "Lainnya" = beranda; "Keluar" = ganti orang.
  const goNav = async (k) => {
    closeAll();
    if (k === 'keluar') { await gantiOrang(); setActive(null); return; }
    if (k === 'kasir') return openCashier();
    ({ produk: () => setShowProducts(true), kasbon: () => setShowKasbon(true), riwayat: () => setShowStok('riwayat'), laporan: () => setShowStok('hariini') })[k]?.();
  };
  const navCurrent = showCashier ? 'kasir' : showProducts ? 'produk' : showKasbon ? 'kasbon' : showStok === 'riwayat' ? 'riwayat' : showStok === 'hariini' || showStok === 'laporan' ? 'laporan'
    : (showDevices || showMembers || showLaci || showPrinter || showQris || showCustomers || showNotif || showReview || showStok || notice) ? '' : 'beranda';
  // Alamat harus mengikuti layar yang tampil; menutup satu lapisan lalu membuka lapisan lain dalam satu langkah (menu kiri) meninggalkan alamat lama (Temuan #86), sehingga muat ulang membuka layar yang salah.
  useEffect(() => {
    const path = showCashier ? '/kasir' : showProducts ? '/produk' : showKasbon ? '/kasbon' : showStok ? (STOK_PATH[showStok] ?? '/stok') : null;
    if (!active || !path) return;
    const t = setTimeout(() => { if (window.location.pathname !== path) window.history.replaceState(window.history.state, '', path); }, 250); // setelah go(-n) dari tumpukan nav selesai
    return () => clearTimeout(t);
  }, [showCashier, showProducts, showKasbon, showStok, active?.id]);
  useEffect(() => {
    setShell({ on: !!(ready && paired && active && !locked && !paket?.locked), member: active, current: navCurrent, go: goNav });
  });
  // Setelah masuk dengan PIN, langsung ke Kasir bila berhak menjual (landasan utama aplikasi).
  useEffect(() => { if (ready && paired && active && !paket?.locked && hasPerm(active, 'sell') && !hasDeep) openCashier(); }, [active?.id, ready, paired]); // tautan dalam (/produk dst.) tidak dibelokkan

  if (!ready) return html`<div style="padding:24px">Memuat…</div>`;

  if (!paired) {
    return html`<${PairingScreen} onPaired=${() => { setPaired(true); pullMembers().catch(() => {}); }}
      onSkipDev=${async () => { await setMeta('dev_skip_pairing', true); await seedDemoMembersIfEmpty(); await refreshMembers(); setPaired(true); }} />`;
  }

  if (locked) return html`<${PriceCheckScreen} member=${null} locked onUnlocked=${() => setLocked(false)} />`;

  if (!active) {
    if (picking) {
      return html`<${PinScreen} member=${picking} onBack=${() => setPicking(null)}
        onSuccess=${(m) => { setActive(m); setPicking(null); }} />`;
    }
    return html`<${PhotoPicker} members=${members} onPick=${setPicking} />`;
  }

  if (paket?.locked) return html`<${LockedScreen} member=${active} paket=${paket} onGantiOrang=${async () => { await gantiOrang(); setActive(null); }} />`;

  if (notice) {
    return html`<main style="padding:24px;text-align:center"><h2>${notice.type === 'offline' ? 'Perlu internet' : 'Tidak diizinkan'}</h2>
      <p>${notice.type === 'offline' ? 'Layar ini hanya bisa dibuka saat ada koneksi internet.' : 'Anda belum punya izin untuk layar ini.'}</p>
      <button class="primary" style="font-size:1.3em" onClick=${() => setNotice(null)}>Ke Beranda</button></main>`;
  }

  if (showDevices) {
    return html`<${DevicesScreen} member=${active} onBack=${() => setShowDevices(false)} />`;
  }

  if (showMembers) {
    return html`<${MembersScreen} member=${active} onBack=${() => setShowMembers(false)} />`;
  }

  if (showProducts) {
    return html`<${ProductsScreen} member=${active} prefill=${prefillNama} onBack=${() => { setShowProducts(false); setPrefillNama(null); }} />`;
  }

  if (showLaci) {
    return html`<${LaciScreen} member=${active} onBack=${() => setShowLaci(null)}
      onOpened=${showLaci === 'untuk-kasir' ? () => { setShowLaci(null); setShowCashier(true); } : null} />`;
  }

  if (showCashier) {
    return html`<${CashierScreen} member=${active} initialPay=${payDeep.current} onBack=${() => { payDeep.current = false; setShowCashier(false); }} />`;
  }

  if (showPrinter) {
    return html`<${PrinterScreen} member=${active} onBack=${() => setShowPrinter(false)} />`;
  }

  if (showQris) {
    return html`<${QrisScreen} member=${active} onBack=${() => setShowQris(false)} />`;
  }

  if (showStok === 'kas') return html`<${CashBookScreen} member=${active} onBack=${() => setShowStok(null)} onApprove=${(k, l) => requestApproval(active, k, l)} />`;
  if (showStok === 'riwayat') return html`<${HistoryScreen} member=${active} onBack=${() => setShowStok(null)} onApprove=${(k, l) => requestApproval(active, k, l)} names=${Object.fromEntries(members.map((m) => [m.id, m.nama]))} />`;
  if (showStok === 'pribadi') return html`<${OwnerScreen} member=${active} onBack=${() => setShowStok(null)} />`;
  if (showStok === 'cekharga') return html`<${PriceCheckScreen} member=${active} onBack=${() => setShowStok(null)} onLock=${() => setLocked(true)} onAddToCart=${async (p, uid) => { await setMeta('pending_add', { product_id: p.id, unit_id: uid }); setShowStok(null); setShowCashier(true); }} />`;
  if (showStok === 'data') return html`<${DataScreen} member=${active} onBack=${() => setShowStok(null)} />`;
  if (showStok === 'bantuan') return html`<${HelpScreen} onBack=${() => setShowStok(null)} />`;
  if (showStok === 'pengaturan') return html`<${SettingsScreen} member=${active} onBack=${() => setShowStok(null)} />`;
  if (showStok === 'dicari') return html`<${UnmetScreen} member=${active} onBack=${() => setShowStok(null)} onMakeProduct=${(n) => { setPrefillNama(n); setShowStok(null); setShowProducts(true); }} />`;
  if (showStok === 'target') return html`<${TargetsScreen} member=${active} onBack=${() => setShowStok(null)} />`;
  if (showStok === 'laporan') return html`<${ReportDetailScreen} member=${active} onBack=${() => setShowStok(null)} />`;
  if (showStok === 'hariini') return html`<${TodayScreen} member=${active} onBack=${() => setShowStok(null)} />`;
  if (showStok === 'labarugi') return html`<${ProfitLossScreen} onBack=${() => setShowStok(null)} />`;
  if (showStok === 'jasatunai') return html`<${CashServiceScreen} member=${active} onBack=${() => setShowStok(null)} />`;
  if (showStok === 'ppob') return html`<${PpobScreen} member=${active} onBack=${() => setShowStok(null)} />`;
  if (showStok === 'titipan') return html`<${ConsignScreen} member=${active} onBack=${() => setShowStok(null)} />`;
  if (showStok === 'masuk') return html`<${PurchaseScreen} member=${active} onBack=${() => setShowStok(null)} />`;
  if (showStok === 'opname') return html`<${OpnameScreen} member=${active} onBack=${() => setShowStok(null)} />`;
  if (showStok === 'stok') return html`<${StockScreen} member=${active} onBack=${() => setShowStok(null)} />`;
  if (showStok === 'kulakan') return html`<${RestockScreen} member=${active} onBack=${() => setShowStok(null)} />`;
  if (showStok === 'utang') return html`<${SupplierDebtScreen} member=${active} onBack=${() => setShowStok(null)} />`;
  if (showStok === 'pesanan') return html`<${SupplierOrdersScreen} member=${active} onBack=${() => setShowStok(null)} />`;
  if (showStok === 'supplier') return html`<${SuppliersScreen} member=${active} onBack=${() => setShowStok(null)} />`;
  if (showStok === 'review') return html`<${PurchaseReviewScreen} member=${active} onBack=${() => setShowStok(null)} />`;
  if (showKasbon) {
    return html`<${KasbonScreen} member=${active} onBack=${() => setShowKasbon(false)} />`;
  }

  if (showCustomers) {
    return html`<${CustomersScreen} member=${active} onBack=${() => setShowCustomers(false)} />`;
  }

  if (showNotif) {
    return html`<${NotifScreen} member=${active} onBack=${() => setShowNotif(false)} />`;
  }

  if (showReview) {
    return html`<${ReviewScreen} member=${active} onBack=${() => setShowReview(false)} />`;
  }

  const changeMyPin = async () => {
    if (!requireOnline()) return;
    const oldPin = prompt('PIN lama Anda:');
    if (!oldPin) return;
    const newPin = prompt('PIN baru (4 digit):');
    if (!newPin) return;
    if (isWeakPin(newPin)) { alert('PIN terlalu mudah ditebak, pilih yang lain.'); return; }
    try { await changePin({ memberId: active.id, newPin, oldPin }); alert('PIN berhasil diganti.'); }
    catch (e) { alert(e.message); }
  };

  return html`<${Home} member=${active} online=${online} offline=${offline} pending=${pending}
    restoreWarning=${restoreWarning} onDismissRestoreWarning=${async () => { await setMeta('restore_warning_at', null); setRestoreWarning(null); }}
    onGantiOrang=${async () => { await gantiOrang(); setActive(null); }} onOpenDevices=${() => setShowDevices(true)}
    onOpenMembers=${() => setShowMembers(true)} 
    onOpenLaci=${() => setShowLaci('menu')} staleDrawer=${staleDrawer} onOpenReview=${() => setShowReview(true)} onOpenNotif=${() => setShowNotif(true)} onOpenCustomers=${() => setShowCustomers(true)} onOpenStok=${setShowStok} onOpenQris=${() => setShowQris(true)} onOpenPrinter=${() => setShowPrinter(true)}
    onChangeMyPin=${changeMyPin} />`;
}

function Root() {
  const paket = usePaket();
  return html`${LATIHAN ? html`<${LatihanBar} />` : null}<${PlanBanner} paket=${paket} /><${Shell}><${App} /></${Shell}>`;
}
// Konsol admin (FR-ADM-03) di /admin: sesi terpisah dari sesi perangkat.
render(location.pathname === '/admin' && !LATIHAN ? html`<${AdminApp} />` : html`<${Root} />`, document.getElementById('app'));
