// MS-5.7 (FR-KAS-04, BR-KAS-11, BR-WA-01): pesan tagih WhatsApp dan kartu piutang (teks; PDF = cetak dari browser).
import { waLink } from './phone.mjs';

const rp = (n) => `Rp${Number(n).toLocaleString('id-ID')}`;
const tgl = (iso) => new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

/** debts: [{occurred_at, amount, sisa, due_date, isi}] — hanya yang sisa > 0 ikut dirinci. */
export function kartuPiutangText({ toko, nama, debts, payments = [] }) {
  const open = debts.filter((d) => d.sisa > 0);
  const total = open.reduce((a, d) => a + d.sisa, 0);
  const lines = [`KARTU PIUTANG — ${toko}`, `Pelanggan: ${nama}`, ''];
  for (const d of open) lines.push(`${tgl(d.occurred_at)}: ${rp(d.amount)}, sisa ${rp(d.sisa)}${d.due_date ? `, jatuh tempo ${tgl(d.due_date)}` : ''}${d.isi ? ` (${d.isi})` : ''}`);
  if (payments.length) { lines.push('', 'Pembayaran:'); for (const p of payments.filter((x) => x.type === 'bayar')) lines.push(`${tgl(p.occurred_at)}: ${rp(p.amount)}`); }
  lines.push('', `TOTAL SISA: ${rp(total)}`);
  return lines.join('\n');
}

export function tagihMessage({ toko, nama, debts }) {
  const open = debts.filter((d) => d.sisa > 0);
  const total = open.reduce((a, d) => a + d.sisa, 0);
  const rinci = open.map((d) => `- ${tgl(d.occurred_at)}: ${rp(d.sisa)}`).join('\n');
  return `Selamat hari, ${nama}. Pengingat dari ${toko}: sisa kasbon Anda ${rp(total)}.\n${rinci}\nTerima kasih.`;
}

/** BR-WA-02/AC2 FR-WA-01: tanpa nomor -> tautan tanpa tujuan (pengguna memilih kontak sendiri). */
export const tagihLink = (phone, msg) => (phone ? waLink(phone, msg) : `https://wa.me/?text=${encodeURIComponent(msg)}`);
