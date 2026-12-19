// MS-5.9 (FR-STR-01/02, BR-STR-01..05): cetak struk. BLE (Web Bluetooth, Chrome Android) atau cetak browser; WA lewat wa.me.
// shortcut: UI BLE belum teruji di printer sungguhan (tak ada perangkat di sesi pengembangan); jalur browser = cadangan resmi (BR-STR-01).
import { db, LATIHAN, getMeta, setMeta } from './db.js';
import { receiptLines, escpos } from '../../../packages/shared/receipt.mjs';
import { waLink } from '../../../packages/shared/phone.mjs';

export const getTpl = async () => ({ lebar: 58, tampil_kasir: true, tampil_pelanggan: true, penutup: 'Terima kasih', ...(await getMeta('receipt_template')) });
export const saveTpl = (t) => setMeta('receipt_template', t);

export async function receiptFor(saleId, member) {
  const sale = await db.sales.get(saleId);
  const items = await db.sale_items.where('sale_id').equals(saleId).toArray();
  for (const it of items) if (!it.free_name && it.product_id) it.nama = (await db.master_products.get(it.product_id))?.nama;
  const payments = await db.sale_payments.where('sale_id').equals(saleId).toArray();
  const cust = sale.customer_id ? await db.master_customers.get(sale.customer_id) : null;
  const tpl = await getTpl();
  const toko = (await getMeta('toko_settings'))?.toko_nama;
  const lines = receiptLines({ tpl: { ...tpl, toko: tpl.toko || toko }, sale, items, payments, adjustments: sale.adjustments ?? [],
    kasir: member?.nama ?? '', pelanggan: cust?.nama ?? sale.buyer_name ?? '', saldo: cust ? { kasbon: cust.kasbon_balance, saldo: cust.saldo_balance } : null,
    width: tpl.lebar === 80 ? 48 : 32 });
  return { lines, phone: cust?.phone_e164 ?? null };
}

const SVC = [0x18f0, '000018f0-0000-1000-8000-00805f9b34fb', 'e7810a71-73ae-499d-8c15-faa9aef0c3f2', '49535343-fe7d-4ae5-8fa9-9fafd205e455'];
export async function printBle(lines) {
  if (!navigator.bluetooth) throw new Error('Peramban ini tak mendukung Bluetooth. Pakai "Cetak lewat browser".');
  try {
    const dev = await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: SVC });
    const server = await dev.gatt.connect();
    let ch = null;
    for (const s of await server.getPrimaryServices()) {
      for (const c of await s.getCharacteristics()) if (c.properties.writeWithoutResponse || c.properties.write) { ch = c; break; }
      if (ch) break;
    }
    if (!ch) throw new Error('tak ada karakteristik tulis');
    const bytes = escpos(lines);
    for (let i = 0; i < bytes.length; i += 100) {
      const part = bytes.slice(i, i + 100);
      await (ch.properties.writeWithoutResponse ? ch.writeValueWithoutResponse(part) : ch.writeValue(part));
    }
    dev.gatt.disconnect();
    if (LATIHAN) setMeta('latihan_printed', true);
  } catch (e) {
    throw new Error(`Printer ini kemungkinan Bluetooth klasik atau tak terjangkau (${e.message}). Coba "Cetak lewat browser".`);
  }
}

export function printBrowser(lines) {
  const w = window.open('', '_blank');
  if (!w) throw new Error('Pop-up diblokir.');
  w.document.write(`<pre style="font:14px monospace;width:${lines[0] ? '' : ''}max-content">${lines.join('\n').replace(/</g, '&lt;')}</pre>`);
  w.document.close(); w.print();
  if (LATIHAN) setMeta('latihan_printed', true); // FR-TUT-01 AC3
}

export const receiptWaLink = (phone, lines) => (phone ? waLink(phone, lines.join('\n')) : `https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`);
