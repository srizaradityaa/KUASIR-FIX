// MS-5.1 (FR-BYR-01/02, BR-KMB-01..07): hitung pembayaran tunai + kembalian receh. Satu sumber
// kebenaran utk layar bayar dan saveSale, supaya invarian Model data 14.1 no.1-3 selalu terjaga.
import { roundUpTo } from './money.mjs';

export const QUICK_CASH = [2000, 5000, 10000, 20000, 50000, 100000];

/** Satu saran dinamis (kelipatan 10rb di atas total) bila belum ada di tombol tetap; selain itu null. */
export function suggestCash(total) {
  const s = roundUpTo(total, 10000);
  return s > total && !QUICK_CASH.includes(s) ? s : null;
}

/** Receh kembalian = sisa di bawah kelipatan pembulatan (BR-KMB-01); 0 bila pembulatan mati. */
export function changeReceh(total, received, { enabled = true, step = 1000 } = {}) {
  const change = received - total;
  return enabled && step > 0 && change > 0 ? change % step : 0;
}

/**
 * mode: 'pas' | 'bulat' | 'barang' | 'saldo'. Kembalikan {total, adjustments, adjustments_total,
 * cash_received, change_given, payments} atau lempar Error('VALIDATION_FAILED: ...').
 * `total` = total keranjang sebelum penyesuaian. `swapPrice` = harga barang pengganti (mode barang).
 */
export function settle({ total, received, mode = 'pas', enabled = true, step = 1000, account = 'pendapatan_lain', swapPrice = 0, hasCustomer = false, smallMax = 1000 }) {
  if (mode === 'potong') { // MS-5.11 (BR-KMB-05, FR-BYR-03): kekurangan kecil diikhlaskan, bukan kasbon
    const gap = total - received;
    if (gap <= 0) throw new Error('VALIDATION_FAILED: tidak ada kekurangan');
    if (gap > smallMax) throw new Error(`VALIDATION_FAILED: kekurangan Rp${gap} melebihi batas potongan kecil Rp${smallMax}; gunakan diskon`);
    return { total: received, adjustments: [{ type: 'potongan_kecil', amount: gap, account: null, reason: 'diikhlaskan' }], adjustments_total: -gap,
      cash_received: received, change_given: 0, payments: [{ method: 'tunai', amount: received, stage: 'biasa' }] };
  }
  if (received < total) throw new Error(`VALIDATION_FAILED: Uang kurang Rp${total - received}`);
  const receh = changeReceh(total, received, { enabled, step });
  let t = total, change = received - total;
  const adjustments = [];
  if (mode !== 'pas' && receh === 0) throw new Error('VALIDATION_FAILED: tidak ada receh');
  if (mode === 'bulat') {
    adjustments.push({ type: 'pembulatan_kembalian', amount: receh, account, reason: 'pembulatan kembalian' });
    t += receh; change -= receh;
  } else if (mode === 'saldo') {
    if (!hasCustomer) throw new Error('VALIDATION_FAILED: pilih pelanggan dulu');
    adjustments.push({ type: 'ke_saldo', amount: receh, account: null, reason: 'kembalian disimpan ke saldo' });
    change -= receh;
  } else if (mode === 'barang') {
    if (!(swapPrice > 0)) throw new Error('VALIDATION_FAILED: barang pengganti belum dipilih');
    t += swapPrice; change = received - t;
    if (change < 0) throw new Error('VALIDATION_FAILED: uang kurang utk barang pengganti');
  } else if (mode !== 'pas') throw new Error('VALIDATION_FAILED: mode tidak dikenal');
  const toSaldo = adjustments.filter((a) => a.type === 'ke_saldo').reduce((s, a) => s + a.amount, 0);
  const adjustments_total = adjustments.filter((a) => a.type === 'pembulatan_kembalian').reduce((s, a) => s + a.amount, 0);
  return {
    total: t, adjustments, adjustments_total, cash_received: received, change_given: change,
    payments: [{ method: 'tunai', amount: t + toSaldo, stage: 'biasa' }], // = received - change
  };
}

/**
 * MS-5.4 (FR-BYR-06, BR-TRX-13/19): bayar campuran. `total` = belanja; `kasbon` dicatat utang; `saldoUse` dipotong
 * dari saldo pelanggan; `kasbonPay` = kasbon lama yang dibayar tunai di layar yang sama (menambah tunai yg harus
 * diterima, TIDAK menambah total belanja). Sisanya tunai lewat settle(). Σ payments = total' + ke_saldo.
 */
export function composePay({ total, received, kasbon = 0, saldoUse = 0, kasbonPay = 0, mode = 'pas', swapPrice = 0, ...opt }) {
  if (kasbon < 0 || saldoUse < 0 || kasbonPay < 0) throw new Error('VALIDATION_FAILED: jumlah negatif');
  if (kasbon + saldoUse > total) throw new Error('VALIDATION_FAILED: kasbon + saldo melebihi total');
  const st = settle({ total: total - kasbon - saldoUse + kasbonPay, received, mode, swapPrice, ...opt });
  const payments = [];
  const cashShop = st.payments[0].amount - kasbonPay; // tunai utk belanja (sudah termasuk ke_saldo)
  if (cashShop > 0) payments.push({ method: 'tunai', amount: cashShop, stage: 'biasa' });
  if (kasbon > 0) payments.push({ method: 'kasbon', amount: kasbon, stage: 'biasa' });
  if (saldoUse > 0) payments.push({ method: 'saldo', amount: saldoUse, stage: 'biasa' });
  return { ...st, total: st.total - kasbonPay + kasbon + saldoUse, payments, kasbon, saldoUse, kasbonPay };
}

/** MS-5.6 (FR-BYR-04/05, BR-TRX-04): bayar non-tunai (qris|transfer) utk sisa setelah kasbon/saldo. Tidak menyentuh uang laci. */
export function composeNonCash({ total, method, kasbon = 0, saldoUse = 0, confirmedBy, reference = null }) {
  if (!['qris', 'transfer'].includes(method)) throw new Error('VALIDATION_FAILED: metode tidak dikenal');
  if (!confirmedBy) throw new Error('VALIDATION_FAILED: penerima konfirmasi wajib');
  const amount = total - kasbon - saldoUse;
  if (amount < 0) throw new Error('VALIDATION_FAILED: kasbon + saldo melebihi total');
  const payments = [];
  if (amount > 0) payments.push({ method, amount, stage: 'biasa', confirmed_by: confirmedBy, reference: reference || null });
  if (kasbon > 0) payments.push({ method: 'kasbon', amount: kasbon, stage: 'biasa' });
  if (saldoUse > 0) payments.push({ method: 'saldo', amount: saldoUse, stage: 'biasa' });
  return { total, adjustments: [], adjustments_total: 0, cash_received: 0, change_given: 0, payments, kasbon, saldoUse, kasbonPay: 0 };
}

/** MS-5.10 (BR-TOK-08): pajak sudah termasuk harga = total x tarif / (100% + tarif), dibulatkan; total tak berubah. rateBp = basis poin (1100 = 11%). */
export function taxIncluded(total, rateBp) {
  return rateBp > 0 ? Math.round((total * rateBp) / (10000 + rateBp)) : 0;
}
