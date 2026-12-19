import { html } from 'htm/preact';
import { useState } from 'preact/hooks';
import { supabase } from './supabase.js';
import { getMeta } from './db.js';
import { toWorkbookXml } from '../../../packages/shared/xlsxml.mjs';

const rpc = (fn, args) => Promise.resolve(supabase.rpc(fn, args)).then(({ data, error }) => { if (error) throw new Error(/STEPUP/.test(error.message) ? 'PIN salah.' : error.message); return data; });

/** FR-DAT-01: ekspor semua data (PIN, server) dan permintaan hapus akun (konfirmasi ulang). Pemilik, online. */
export function DataScreen({ member, onBack }) {
  const [msg, setMsg] = useState('');
  const ekspor = async () => {
    const pin = prompt(`PIN ${member.nama} untuk mengekspor semua data:`); if (!pin) return;
    try {
      setMsg('Mengambil data…');
      const d = await rpc('data_export', { actor_member_id: member.id, pin });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([toWorkbookXml(d)], { type: 'application/vnd.ms-excel' }));
      a.download = `cadangan_kuasir_${new Date().toISOString().slice(0, 10)}.xls`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      setMsg(`Selesai: ${Object.keys(d).length} lembar (produk, pelanggan, transaksi, kasbon, stok, buku kas, dll).`);
    } catch (e) { setMsg(navigator.onLine ? e.message : 'Perlu koneksi internet.'); }
  };
  const hapus = async () => {
    const toko = (await getMeta('toko_settings'))?.toko_nama ?? '';
    if (!confirm('Permintaan hapus akun dikirim ke admin. Data pembukuan baru dihapus setelah masa simpan yang diwajibkan hukum. Lanjutkan?')) return;
    if (prompt(`Ketik nama toko "${toko}" untuk konfirmasi:`)?.trim() !== toko) return setMsg('Nama toko tidak cocok. Dibatalkan.');
    const pin = prompt(`PIN ${member.nama}:`); if (!pin) return;
    try { await rpc('account_delete_request', { actor_member_id: member.id, pin }); setMsg('Permintaan hapus akun tercatat. Admin akan menghubungi Anda.'); } catch (e) { setMsg(e.message); }
  };
  const batal = async () => { const pin = prompt(`PIN ${member.nama}:`); if (!pin) return; try { await rpc('account_delete_request', { actor_member_id: member.id, pin, p_cancel: true }); setMsg('Permintaan hapus akun dibatalkan.'); } catch (e) { setMsg(e.message); } };
  return html`<main style="padding:16px;max-width:520px;margin:0 auto"><button onClick=${onBack} style="min-height:auto;border:none">← Kembali</button><h2>Data toko</h2>
    <p>Cadangan otomatis harian dijalankan di server. Anda juga bisa mengunduh semua data sendiri.</p>
    <button class="primary" onClick=${ekspor}>Ekspor semua data (Excel)</button>
    <h3>Hapus akun</h3><button onClick=${hapus}>Minta hapus akun</button> <button onClick=${batal}>Batalkan permintaan</button>
    ${msg ? html`<p role="status"><b>${msg}</b></p>` : null}</main>`;
}
