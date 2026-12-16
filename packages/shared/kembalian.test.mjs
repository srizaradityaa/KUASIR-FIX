import test from 'node:test';
import assert from 'node:assert/strict';
import { settle, suggestCash, changeReceh } from './kembalian.mjs';

const net = (r) => r.cash_received - r.change_given;
const inv = (r) => assert.equal(net(r), r.payments[0].amount); // Model data 14.1 no.1

test('TS-KSR-02 bayar 50rb utk 24.500 -> kembali 25.500', () => {
  const r = settle({ total: 24500, received: 50000, enabled: false }); assert.equal(r.change_given, 25500); inv(r);
});
test('AC1 pilihan receh muncul: 30rb utk 24.500 receh 500', () => assert.equal(changeReceh(24500, 30000), 500));
test('kelipatan 500 -> tak ada receh', () => assert.equal(changeReceh(24500, 30000, { step: 500 }), 0));
test('TS-KSR-04 dibulatkan: kembali 5000, pembulatan 500, uang seharusnya +25000', () => {
  const r = settle({ total: 24500, received: 30000, mode: 'bulat' });
  assert.equal(r.change_given, 5000); assert.equal(r.adjustments[0].amount, 500); assert.equal(r.total, 25000);
  assert.equal(r.adjustments_total, 500); assert.equal(net(r), 25000); inv(r);
});
test('TS-KSR-03 barang pengganti 500 -> total 25000, kembali 5000', () => {
  const r = settle({ total: 24500, received: 30000, mode: 'barang', swapPrice: 500 });
  assert.equal(r.total, 25000); assert.equal(r.change_given, 5000); inv(r);
});
test('AC4 barang 1000 utk sisa 500 -> kembali 4500', () => {
  const r = settle({ total: 24500, received: 30000, mode: 'barang', swapPrice: 1000 });
  assert.equal(r.change_given, 4500); assert.equal(r.total, 25500); inv(r);
});
test('TS-KMB-01 simpan ke saldo: 25000 utk 24.500 -> saldo +500, uang seharusnya +25000', () => {
  const r = settle({ total: 24500, received: 25000, mode: 'saldo', hasCustomer: true });
  assert.equal(r.adjustments[0].amount, 500); assert.equal(r.total, 24500); assert.equal(net(r), 25000); inv(r);
  assert.equal(r.payments[0].amount, r.total + 500); // 14.1 no.2
});
test('AC6 saldo, kembali 5000', () => assert.equal(settle({ total: 24500, received: 30000, mode: 'saldo', hasCustomer: true }).change_given, 5000));
test('uang kurang ditolak (AC3)', () => assert.throws(() => settle({ total: 24500, received: 20000 }), /Uang kurang Rp4500/));
test('saldo tanpa pelanggan ditolak', () => assert.throws(() => settle({ total: 24500, received: 30000, mode: 'saldo' }), /pelanggan/));
test('uang pas: 3 ketukan, tanpa kembalian', () => { const r = settle({ total: 24500, received: 24500 }); assert.equal(r.change_given, 0); inv(r); });
test('saran dinamis 24.500 -> 30000; 50000 sudah tombol tetap', () => { assert.equal(suggestCash(24500), 30000); assert.equal(suggestCash(45000), null); });

import { composePay } from './kembalian.mjs';
const sum = (r) => r.payments.reduce((s, p) => s + p.amount, 0);
const toSaldo = (r) => r.adjustments.filter((a) => a.type === 'ke_saldo').reduce((s, a) => s + a.amount, 0);
test('AC2 campuran 20rb tunai + 33rb kasbon = 53rb', () => {
  const r = composePay({ total: 53000, received: 20000, kasbon: 33000, enabled: false });
  assert.equal(sum(r), 53000); assert.equal(r.total, 53000); assert.equal(net(r), 20000);
});
test('TS-KAS-07/AC6 belanja 24.500 + kasbon lama 10rb, uang 50rb -> bayar 34.500, kembali 15.500', () => {
  const r = composePay({ total: 24500, received: 50000, kasbonPay: 10000, enabled: false });
  assert.equal(r.change_given, 15500); assert.equal(net(r), 34500); // bukan 44.500
  assert.equal(r.total, 24500); assert.equal(sum(r), r.total + toSaldo(r) );
  assert.equal(r.payments[0].amount + r.kasbonPay, net(r)); // invarian 14.1 no.1
});
test('AC3 pakai saldo 10rb dari belanja 24.500', () => {
  const r = composePay({ total: 24500, received: 14500, saldoUse: 10000, enabled: false });
  assert.equal(sum(r), 24500); assert.equal(r.payments.find((p) => p.method === 'saldo').amount, 10000);
});
test('kasbon penuh tanpa uang', () => {
  const r = composePay({ total: 24500, received: 0, kasbon: 24500 });
  assert.equal(net(r), 0); assert.equal(sum(r), 24500);
});
test('kasbon + saldo > total ditolak', () => assert.throws(() => composePay({ total: 1000, received: 0, kasbon: 800, saldoUse: 300 }), /melebihi/));
test('pembulatan + kasbon lama: total belanja naik receh, kasbon lama tak ikut total', () => {
  const r = composePay({ total: 24500, received: 40000, kasbonPay: 5000, mode: 'bulat' });
  assert.equal(r.total, 25000); assert.equal(net(r), 30000); assert.equal(sum(r), r.total);
});

import { composeNonCash } from './kembalian.mjs';
test('TS-KSR-09 QRIS: uang laci tidak berubah, pembayaran = total, ada pengonfirmasi', () => {
  const r = composeNonCash({ total: 24500, method: 'qris', confirmedBy: 'm1', reference: 'R1' });
  assert.equal(net(r), 0); assert.equal(sum(r), 24500); assert.equal(r.payments[0].confirmed_by, 'm1');
});
test('transfer + kasbon sebagian', () => {
  const r = composeNonCash({ total: 30000, method: 'transfer', kasbon: 10000, confirmedBy: 'm1' });
  assert.deepEqual(r.payments.map((p) => [p.method, p.amount]), [['transfer', 20000], ['kasbon', 10000]]);
});
test('non-tunai tanpa pengonfirmasi ditolak', () => assert.throws(() => composeNonCash({ total: 1000, method: 'qris' }), /penerima/));

import { taxIncluded } from './kembalian.mjs';
test('TS-TAX-01 pajak 11% dari total 111.000 = 11.000 (tak menambah total)', () => { assert.equal(taxIncluded(111000, 1100), 11000); assert.equal(taxIncluded(11100, 1100), 1100); assert.equal(taxIncluded(5000, 0), 0); });
test('AC1 potong Rp500: total 24.500 uang 24.000 -> total 24.000, potongan 500 "diikhlaskan"', () => {
  const r = settle({ total: 24500, received: 24000, mode: 'potong' });
  assert.equal(r.total, 24000); assert.equal(r.adjustments[0].amount, 500); assert.equal(r.adjustments[0].reason, 'diikhlaskan'); assert.equal(r.adjustments_total, -500); assert.equal(net(r), 24000); inv(r);
});
test('TS-KMB-03/AC2 potongan 1.500 > batas 1.000 ditolak', () => assert.throws(() => settle({ total: 25500, received: 24000, mode: 'potong' }), /gunakan diskon/));
test('potongan lewat composePay: nota & pembayaran konsisten', () => {
  const r = composePay({ total: 24500, received: 24000, mode: 'potong' });
  assert.equal(r.total, 24000); assert.equal(sum(r), r.total); assert.equal(r.adjustments_total, -500);
});
