import { html } from 'htm/preact';
import { useState, useEffect } from 'preact/hooks';
import { LATIHAN, getMeta, setMeta } from './db.js';
import { startLatihan, stopLatihan, challenges } from './latihan.js';

// BR-TUT-04: tutorial per modul (teks; shortcut: belum ada gambar/video panduan).
const TUTORIAL = [
  ['Jualan di kasir', ['Ketuk "Jual", pilih barang atau scan barcode.', 'Ubah jumlah dengan + / −. Diskon dan ubah harga ada di menu ⋯ pada barang.', 'Ketuk "Selesai", pilih uang pas / nominal / QRIS / transfer, lalu cetak struk.']],
  ['Kasbon dan saldo', ['Di layar bayar, pilih pelanggan lalu "Dikasbonkan".', 'Menu "Kasbon & saldo" menampilkan siapa yang berutang; ketuk nama untuk menerima bayar atau menagih lewat WhatsApp.']],
  ['Barang masuk', ['Ketuk "Barang masuk", pilih supplier, foto nota, isi jumlah dan harga beli.', 'Harga beli berubah jauh akan diminta persetujuan pemilik.']],
  ['Stok dan opname', ['Menu "Stok" menampilkan sisa barang. "Opname" untuk menghitung ulang stok fisik.']],
  ['Laci dan uang tunai', ['Buka laci dengan modal awal. Tutup laci di akhir shift dan hitung uangnya.', 'Selisih besar akan diberitahukan ke pemilik.']],
  ['Produk dan harga', ['Menu "Produk": tambah, impor CSV, ubah harga massal, cetak label rak.']],
  ['Laporan', ['"Hari ini" untuk ringkasan, "Laporan" untuk rincian dan ekspor, "Target" untuk target harian.']],
  ['Kalau offline', ['Jualan tetap jalan tanpa internet. Data terkirim otomatis saat sinyal kembali; lihat bilah ONLINE/OFFLINE di atas.']],
];

/** FR-TUT-01 AC4/AC5. Bantuan = tutorial per modul + masuk/keluar latihan. */
export function HelpScreen({ onBack }) {
  const [open, setOpen] = useState(null);
  return html`<main style="padding:16px;max-width:560px;margin:0 auto"><button onClick=${onBack} style="border:none">← Kembali</button><h2>Bantuan</h2>
    ${LATIHAN ? html`<button class="primary" onClick=${() => confirm('Hapus semua data latihan dan kembali ke data toko?') && stopLatihan()}>Hapus data latihan & keluar</button>`
      : html`<button class="primary" onClick=${startLatihan}>Mulai latihan</button><p><small>Data latihan terpisah: tidak masuk laporan, tidak mengubah stok, tidak dikirim ke server.</small></p>`}
    ${TUTORIAL.map(([t, steps], i) => html`<div key=${t} style="border-bottom:1px solid var(--line);padding:8px 0"><button style="width:100%;text-align:left" onClick=${() => setOpen(open === i ? null : i)}><b>${t}</b></button>
      ${open === i ? html`<ol>${steps.map((s) => html`<li>${s}</li>`)}</ol>` : null}</div>`)}</main>`;
}

/** Pita LATIHAN + daftar tantangan (AC2/AC3). */
export function LatihanBar() {
  const [list, setList] = useState([]);
  useEffect(() => { const f = () => challenges().then(setList); f(); const t = setInterval(f, 3000); return () => clearInterval(t); }, []);
  return html`<div class="latihan-bar" style="background:var(--warn);color:var(--ink);padding:4px 12px;font-weight:800;font-size:0.8em;line-height:1.3;position:sticky;top:0;z-index:60">
    LATIHAN — data tidak nyata <span class="latihan-list">· ${list.map((c) => `${c.done ? '✔' : '○'} ${c.label}`).join('  ')}</span>
    <button style="margin-left:8px;min-height:36px;padding:2px 10px;font-size:1em" onClick=${() => confirm('Hapus semua data latihan dan kembali ke data toko?') && stopLatihan()}>Hapus & keluar</button></div>`;
}

const STEPS = [
  ['button.primary.main', 'Ini tombol besar untuk jualan. Ketuk untuk mulai.'],
  ['[data-tour="bantuan"]', 'Di sini ada Bantuan dan latihan tanpa risiko.'],
];
/** FR-TUT-01 AC1: tur pertama dengan sorotan; "Lewati" selalu terlihat. */
export function Tour() {
  const [i, setI] = useState(0); const [show, setShow] = useState(false);
  useEffect(() => { if (!LATIHAN) getMeta('tour_done').then((d) => setShow(!d)); }, []);
  useEffect(() => {
    if (!show) return;
    const el = document.querySelector(STEPS[i][0]); if (!el) return;
    el.style.outline = '4px solid #f59e0b'; el.style.outlineOffset = '3px';
    return () => { el.style.outline = ''; el.style.outlineOffset = ''; };
  }, [show, i]);
  if (!show) return null;
  const tutup = async () => { await setMeta('tour_done', true); setShow(false); };
  return html`<div role="dialog" style="position:fixed;left:0;right:0;bottom:0;background:var(--bg);border-top:4px solid #f59e0b;padding:16px;z-index:80">
    <p style="font-size:1.2em"><b>${i + 1}/${STEPS.length}</b> ${STEPS[i][1]}</p>
    <button class="primary" onClick=${() => (i + 1 < STEPS.length ? setI(i + 1) : tutup())}>${i + 1 < STEPS.length ? 'Lanjut' : 'Selesai'}</button>
    <button onClick=${tutup}>Lewati</button></div>`;
}
