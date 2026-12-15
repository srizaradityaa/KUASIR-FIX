import test from 'node:test';
import assert from 'node:assert/strict';
import { receiptLines, escpos } from './receipt.mjs';
const sale = { receipt_no: 'A1-000123', occurred_at: '2026-12-15T10:00:00Z', total: 25000, discount_total: 0, tax_amount: 0, cash_received: 30000, change_given: 5000 };
const items = [{ nama: 'Indomie goreng spesial rasa ayam bawang', qty: 2, unit_price: 3500, line_total: 7000 }];
test('AC2 struk memuat barang, pembulatan, metode, uang diterima, kembalian, saldo', () => {
  const t = receiptLines({ tpl: { toko: 'Toko Makmur' }, sale, items, payments: [{ method: 'tunai', amount: 25000 }], adjustments: [{ type: 'pembulatan_kembalian', amount: 500 }], kasir: 'Sri', pelanggan: 'Bu Siti', saldo: { kasbon: 10000 } }, 32).join('\n');
  for (const s of ['Toko Makmur', 'Pembulatan', 'TOTAL', 'Tunai', 'Uang diterima', 'Kembalian', 'Sisa kasbon', 'Kasir: Sri', 'Pelanggan: Bu Siti']) assert.match(t, new RegExp(s));
});
test('tak ada baris lebih lebar dari kolom (58mm=32, 80mm=48)', () => {
  for (const w of [32, 48]) for (const l of receiptLines({ sale, items, payments: [{ method: 'tunai', amount: 25000 }], width: w })) assert.ok(l.length <= w, `${w}: "${l}"`);
});
test('template: sembunyikan kasir & pelanggan', () => {
  const t = receiptLines({ tpl: { tampil_kasir: false, tampil_pelanggan: false }, sale, items, kasir: 'Sri', pelanggan: 'Bu Siti' }).join('\n');
  assert.doesNotMatch(t, /Kasir|Pelanggan/);
});
test('ESC/POS diawali init dan diakhiri potong', () => {
  const b = escpos(['A']); assert.deepEqual([...b.slice(0, 2)], [0x1b, 0x40]); assert.deepEqual([...b.slice(-3)], [0x1d, 0x56, 0x01]);
});
