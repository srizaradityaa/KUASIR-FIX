import { html } from 'htm/preact';
import { ribbonText } from '../../../packages/shared/plan.mjs';
import { refreshPaket } from './plan.js';

/** FR-ADM-02 AC2: pita di semua layar selama masa tenggang. */
export function PlanBanner({ paket }) {
  const text = paket?.daysLeft != null ? ribbonText(paket.daysLeft) : paket?.expiredOffline ? 'Masa aktif habis. Sambungkan internet untuk memeriksa status toko.' : null;
  return text ? html`<div role="alert" style="background:#b91c1c;color:#fff;padding:6px 12px;font-weight:800;position:sticky;top:0;z-index:70">${text}</div>` : null;
}

/** FR-ADM-02 AC3: toko terkunci. Pemilik tetap login dan melihat cara perpanjang; data tidak dihapus (BR-TOK-05). */
export function LockedScreen({ member, paket, onGantiOrang }) {
  const owner = member.role === 'pemilik';
  return html`<main style="padding:24px;max-width:560px;margin:0 auto;text-align:center">
    <h2>Toko terkunci</h2>
    <p style="font-size:1.2em">Masa aktif ${paket?.nama ?? 'toko'} sudah habis, jualan tidak tersedia. Data Anda aman dan tidak dihapus.</p>
    ${owner ? html`<h3>Cara perpanjang</h3>
      <p style="font-size:1.1em">Hubungi admin Kuasir, sebutkan nama toko <b>${paket?.nama ?? ''}</b>, lalu bayar paket. Setelah diperpanjang, layar ini hilang sendiri dalam beberapa saat.</p>`
      : html`<p style="font-size:1.1em">Minta pemilik toko menghubungi admin Kuasir untuk memperpanjang.</p>`}
    <button class="primary" style="font-size:1.2em" onClick=${() => refreshPaket(true)}>Periksa lagi</button>
    <button style="font-size:1.2em" onClick=${onGantiOrang}>Ganti orang</button></main>`;
}
