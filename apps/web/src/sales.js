// MS-2.6 (FR-KSR-08, BR-TRX-14..17, BR-OFF-02/03): simpan transaksi -- atomik, tambah-saja,
// harga snapshot. Pembayaran lengkap (tunai/QRIS/transfer/kasbon/campuran, kembalian) ada di
// Fase 5 (FR-BYR); di sini transaksi diselesaikan dgn UANG PAS saja (syarat lulus MS-2.6).
import { db, enqueueOutbox, getMeta, setMeta, detectClockJump } from './db.js';
import { queueServiceSales } from './ppob.js';
import { uuid7 } from '../../../packages/shared/uuid7.mjs';
import { saleLineTotal, saleTotals } from '../../../packages/shared/money.mjs';
import { composePay, composeNonCash, taxIncluded } from '../../../packages/shared/kembalian.mjs';
import { supabase } from './supabase.js';
import { returnTotal } from '../../../packages/shared/retur.mjs';

export async function getTokoId() {
  let id = await getMeta('toko_id');
  if (id) return id;
  const { data } = await supabase.auth.getSession();
  id = data?.session?.user?.app_metadata?.toko_id ?? null;
  if (id) await setMeta('toko_id', id);
  return id;
}
export async function getDeviceId() {
  const { data } = await supabase.auth.getSession();
  return data?.session?.user?.app_metadata?.device_id ?? null;
}

/**
 * BR-LOG-14/BR-TRX-15 (F-01/F-02): kode perangkat ("A1") + urutan struk tertinggi dibaca dari server (RPC device_self) sekali per perangkat.
 * Tanpa itu nomor struk memakai 2 huruf id (bisa kembar antar perangkat -> penjualan ditolak unik) dan urutan mulai lagi dari 1 setelah instal ulang.
 * shortcut: bila belum pernah online, pakai 2 huruf id sementara (tidak disimpan) dan diperbaiki saat pertama online.
 */
export async function syncDeviceSelf() {
  const deviceId = await getDeviceId();
  if (!deviceId || (await getMeta('device_self_ok')) === deviceId) return;
  const { data, error } = await supabase.rpc('device_self');
  if (error || !data?.code) return;
  await setMeta('device_code', data.code);
  await setMeta('receipt_seq', Math.max((await getMeta('receipt_seq')) ?? 0, Number(data.receipt_seq_high) || 0));
  await setMeta('device_self_ok', deviceId);
}
async function getDeviceCode() {
  const deviceId = await getDeviceId();
  if (deviceId && (await getMeta('device_self_ok')) !== deviceId) {
    try { await Promise.race([syncDeviceSelf(), new Promise((_, no) => setTimeout(no, 1500))]); } catch { /* offline: pakai sementara */ }
  }
  const code = await getMeta('device_code');
  if (code && (!deviceId || (await getMeta('device_self_ok')) === deviceId)) return code;
  return deviceId ? deviceId.replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() : 'XX';
}

/** BR-TRX-15: urutan struk per perangkat, dijamin bertambah lokal walau offline. */
async function nextReceiptNo() {
  const code = await getDeviceCode();
  const seq = ((await getMeta('receipt_seq')) ?? 0) + 1;
  await setMeta('receipt_seq', seq);
  return `${code}-${String(seq).padStart(6, '0')}`;
}

const SOURCE_CODE = { Eceran: 'eceran', Grosir: 'grosir', Promo: 'promo', Khusus: 'khusus', Manual: 'manual', Bebas: 'manual' };

/**
 * FR-KSR-08 AC1: simpan sale + sale_items + sale_payments + mutasi stok dlm satu transaksi Dexie
 * atomik, lalu antrekan semuanya (BR-OFF-02/03: kejadian tambah-saja, ID dari perangkat).
 * `cart`: baris dari CashierScreen (lihat main.js) -- qty, unit_price, discount_c, price_source, dst.
 * Mengembalikan {id, receipt_no, total}.
 */
export async function saveSale(member, { cart, buyerName = '', note = '', cartDiscount = 0, sessionId = null, pay = null }) {
  if (cart.length === 0) throw new Error('VALIDATION_FAILED: keranjang kosong');
  if (cart.some((r) => r.refill_mode === 'deposit') && !pay?.customerId) throw new Error('VALIDATION_FAILED: pilih pelanggan untuk Pinjam + deposit'); // BR-ISI-02
  const toko_id = await getTokoId();
  const device_id = await getDeviceId();
  // Temuan #27: client_clock_jumped dari jangkar monoton (bukan bandingkan 2 offset beku --
  // gagal deteksi saat offline->ubah jam->jual->sync krn tak ada kontak server di antaranya).
  const { jumped: client_clock_jumped, correctedAt, rawNow } = await detectClockJump();
  const now = correctedAt.toISOString();
  const deviceRawNow = rawNow.toISOString();

  // MS-5.1: pay = {received, mode, swapRow}; tanpa pay = uang pas (mode latihan/jalur lama).
  if (pay?.mode === 'barang' && pay.swapRow) cart = [...cart, { ...pay.swapRow, is_receh_swap: true }];
  const cfg = (await getMeta('toko_settings')) ?? {};

  return db.transaction('rw', db.sales, db.sale_items, db.sale_payments, db.master_products, db.master_customers, db.master_product_units, db.meta, db.outbox, async () => {
    const receipt_no = await nextReceiptNo();
    const saleId = uuid7();

    const items = [];
    for (const row of cart) {
      const line_total = saleLineTotal(row);
      let qty_base = row.qty;
      if (!row.is_free && row.unit_id) {
        const unit = await db.master_product_units.get(row.unit_id);
        qty_base = row.qty * (unit?.factor ?? 1);
      }
      items.push({
        id: uuid7(), sale_id: saleId, product_id: row.product_id, unit_id: row.unit_id,
        free_name: row.is_free ? row.nama : null, qty: row.qty, qty_base,
        unit_price: row.unit_price, price_source: SOURCE_CODE[row.price_source] ?? 'manual',
        discount: row.discount_c || 0, line_total, note: row.note || null,
        is_receh_swap: !!row.is_receh_swap, refill_mode: row.refill_mode ?? null, container_product_id: row.container_product_id ?? null,
        ppob_ref: row.ppob_ref ?? null, ppob_amount: row.ppob_amount ?? null, ppob_admin_fee: row.ppob_admin_fee ?? null,
        approver_id: row.approver_id || null, // Temuan #15: jejak audit override harga/diskon (BR-TRX-10)
      });
      // Mutasi stok lokal (turunan, dikoreksi server saat sinkron) -- item bebas tak kurangi stok (BR-TRX-09).
      if (!row.is_free && row.product_id && !pay?.asOrder) { // BR-TRX-08: pesanan belum mengurangi stok
        const product = await db.master_products.get(row.product_id);
        if (product && !['jasa', 'layanan'].includes(product.kind)) {
          product.stock_qty = (product.stock_qty ?? 0) - qty_base;
          product.needs_check = product.stock_qty < 0;
          await db.master_products.put(product);
        }
      }
    }

    const { subtotal, discount_total, total: cartTotal } = saleTotals(items, cartDiscount); // BR-TOK-08 pajak: belum ada toggle Pengaturan, tax_amount=0 (shortcut)
    const swapPrice = pay?.mode === 'barang' ? saleLineTotal(cart[cart.length - 1]) : 0;
    // Barang pengganti sudah ada di cartTotal; settle() menambahnya lagi, jadi kurangkan dulu.
    const dp = pay?.order?.dp ?? 0;
    const nonCash = pay?.method && pay.method !== 'tunai' && !pay?.asOrder;
    const st = nonCash ? composeNonCash({ total: cartTotal - dp, method: pay.method, kasbon: pay.kasbon ?? 0, saldoUse: pay.saldoUse ?? 0, confirmedBy: member.id, reference: pay.reference })
      : pay?.asOrder ? {
      total: cartTotal, adjustments: [], adjustments_total: 0, cash_received: pay.dp, change_given: 0,
      payments: [{ method: 'tunai', amount: pay.dp, stage: 'dp' }], kasbon: 0, saldoUse: 0, kasbonPay: 0,
    } : composePay({
      total: cartTotal - swapPrice - dp, received: pay?.received ?? cartTotal, mode: pay?.mode ?? 'pas', swapPrice,
      kasbon: pay?.kasbon ?? 0, saldoUse: pay?.saldoUse ?? 0, kasbonPay: pay?.kasbonPay ?? 0,
      smallMax: cfg.small_discount_max ?? 1000, enabled: cfg.change_rounding_enabled ?? true, step: cfg.change_rounding_step ?? 1000,
      account: cfg.change_rounding_account ?? 'pendapatan_lain', hasCustomer: !!pay?.customerId,
    });
    const total = pay?.asOrder ? st.total : st.total + dp; // pelunasan: DP ikut membentuk total nota
    if (pay?.asOrder && !(pay.dp > 0 && pay.dp <= cartTotal)) throw new Error('VALIDATION_FAILED: DP harus > 0 dan tidak melebihi total');

    const sale = {
      id: saleId, toko_id, session_id: sessionId, device_id, member_id: member.id, receipt_no, customer_id: pay?.customerId ?? null,
      buyer_name: pay?.customerName || buyerName || null, note: note || null, kind: pay?.asOrder ? 'pesanan' : 'jual', order_id: pay?.order?.id ?? null, order_status: pay?.asOrder ? 'terbuka' : null,
      subtotal, discount_total, adjustments_total: st.adjustments_total, tax_amount: cfg.tax_enabled ? taxIncluded(total, cfg.tax_rate_bp ?? 1100) : 0, total, // BR-TOK-08: informasi saja, tak mengubah total/omzet
      cash_received: st.cash_received, change_given: st.change_given, kasbon_paid_cash: st.kasbonPay,
      occurred_at: now, device_time: deviceRawNow, client_clock_jumped,
    };
    const paymentRows = [...(dp > 0 ? [{ method: 'dp', amount: dp, stage: 'pelunasan' }] : []), ...st.payments.map((p) => (pay?.order ? { ...p, stage: 'pelunasan' } : p))]
      .map((p) => ({ id: uuid7(), sale_id: saleId, ...p }));
    const adjustments = st.adjustments.map((a) => ({ id: uuid7(), sale_id: saleId, ...a }));

    await db.sales.put(sale);
    for (const it of items) await db.sale_items.put(it);
    for (const p of paymentRows) await db.sale_payments.put(p);
    if (pay?.order) await db.sales.update(pay.order.id, { order_status: 'selesai' }); // salinan lokal; server menurunkan sendiri
    // shortcut: adjustments disimpan di sale (bukan store sendiri) sampai ada kebutuhan baca terpisah; sync.js sudah mengirim sale.adjustments.
    sale.adjustments = adjustments; await db.sales.put(sale);
    const toSaldo = adjustments.filter((a) => a.type === 'ke_saldo').reduce((x, a) => x + a.amount, 0);
    if (toSaldo && pay?.customerId) await db.master_customers.where('id').equals(pay.customerId).modify((c) => { c.saldo_balance = (c.saldo_balance ?? 0) + toSaldo; }); // optimistis; server menghitung ulang

    // MS-3.1: sync_push (0014/0032) mengharap SATU kejadian 'sale' berisi items/payments
    // bersarang (bukan 3 baris terpisah) -- bentuk ini harus sama persis dgn yg dibaca server.
    await enqueueOutbox({ kind: 'event', entity: 'sale', data: { ...sale, items, payments: paymentRows, adjustments, kasbon_paid_cash: st.kasbonPay } });
    if (!pay?.asOrder) await queueServiceSales(member, items); // FR-PPB-01: saldo penyedia berkurang (server hitung dari harga beli)
    // MS-5.4: utang / pakai saldo / bayar kasbon lama = kejadian buku pelanggan ber-sale_id (diproses server per kejadian).
    if (pay?.customerId) {
      const led = [];
      const mk = (account, type, amount, extra = {}) => led.push({ id: uuid7(), customer_id: pay.customerId, account, type, amount, sale_id: saleId, session_id: sessionId, member_id: member.id, occurred_at: now, ...extra });
      if (st.kasbon > 0) mk('kasbon', 'utang', st.kasbon, { due_date: pay.dueDate ?? null, method: 'kasbon', approver_id: pay.approverId ?? null });
      if (st.saldoUse > 0) mk('saldo', 'pakai', st.saldoUse, { method: 'saldo' });
      if (st.kasbonPay > 0) mk('kasbon', 'bayar', st.kasbonPay, { method: 'tunai' });
      for (const ev of led) await enqueueOutbox({ kind: 'event', entity: 'customer_ledger', data: ev });
      const net = st.kasbon - st.kasbonPay;
      await db.master_customers.where('id').equals(pay.customerId).modify((c) => { c.kasbon_balance = (c.kasbon_balance ?? 0) + net; c.saldo_balance = (c.saldo_balance ?? 0) - st.saldoUse; });
    }

    return { id: saleId, receipt_no, total, change_given: st.change_given };
  });
}

/** MS-5.5 (FR-KSR-04 AC5): batalkan pesanan; DP kembali tunai dari laci aktif atau ke saldo pelanggan. Stok tak berubah. */
export async function cancelOrder(member, order, { refundTo = 'tunai', sessionId = null } = {}) {
  if (order.kind !== 'pesanan' || order.order_status !== 'terbuka') throw new Error('VALIDATION_FAILED: pesanan tidak terbuka');
  if (refundTo === 'saldo' && !order.customer_id) throw new Error('VALIDATION_FAILED: pesanan tanpa pelanggan tak bisa ke saldo');
  await db.sales.update(order.id, { order_status: 'batal' });
  await enqueueOutbox({ kind: 'event', entity: 'order_cancel', data: { id: uuid7(), order_id: order.id, refund_to: refundTo, session_id: sessionId, member_id: member.id, occurred_at: new Date().toISOString() } });
}

/** FR-KSR-04: pesanan terbuka lokal (60 hari). */
export async function listOpenOrders() {
  return (await db.sales.toArray()).filter((s) => s.kind === 'pesanan' && s.order_status === 'terbuka').sort((a, b) => a.occurred_at.localeCompare(b.occurred_at));
}

/** BR-TRX-12: isi belanja terakhir pelanggan (barang + qty + satuan) dari data lokal. */
export async function lastBasket(customerId) {
  const last = (await db.sales.toArray()).filter((s) => s.customer_id === customerId && s.kind === 'jual' && s.status !== 'voided')
    .sort((a, b) => b.occurred_at.localeCompare(a.occurred_at))[0];
  return last ? db.sale_items.where('sale_id').equals(last.id).toArray() : [];
}

/** MS-7.5 (FR-VOD-01, BR-VOD-01): batalkan seluruh transaksi; server membuat catatan pembalik. Tampilan lokal optimistis. */
export async function voidSale(member, sale, { reason, approverId = null, sessionId }) {
  if (sale.kind !== 'jual' || sale.status === 'voided' || sale.has_return) throw new Error('VALIDATION_FAILED: transaksi tidak bisa dibatalkan'); // server menolak void setelah retur (BR-VOD)
  if (!reason?.trim()) throw new Error('VALIDATION_FAILED: alasan wajib');
  if (!sessionId) throw new Error('VALIDATION_FAILED: laci belum dibuka');
  const [items, pays] = await Promise.all([db.sale_items.where('sale_id').equals(sale.id).toArray(), db.sale_payments.where('sale_id').equals(sale.id).toArray()]);
  const sum = (m) => pays.filter((p) => p.method === m).reduce((a, p) => a + p.amount, 0);
  await db.transaction('rw', db.sales, db.master_products, db.master_customers, db.outbox, async () => {
    for (const it of items) {
      const p = it.product_id ? await db.master_products.get(it.product_id) : null;
      if (p && !['jasa', 'layanan'].includes(p.kind)) await db.master_products.update(p.id, { stock_qty: (p.stock_qty ?? 0) + it.qty_base });
    }
    if (sale.customer_id) await db.master_customers.where('id').equals(sale.customer_id).modify((c) => { c.kasbon_balance = (c.kasbon_balance ?? 0) - sum('kasbon'); c.saldo_balance = (c.saldo_balance ?? 0) + sum('saldo'); });
    await db.sales.update(sale.id, { status: 'voided', voided_by: member.id, void_approver: approverId, void_reason: reason.trim() });
    await enqueueOutbox({ kind: 'event', entity: 'void', data: { id: uuid7(), sale_id: sale.id, session_id: sessionId, member_id: member.id, approver_id: approverId, reason: reason.trim(), occurred_at: new Date().toISOString() } });
  });
}

/** MS-7.6 (FR-RTR-01): retur sebagian. sel = {sale_item_id: {qty, condition}}. Server menghitung nilai & pembagian refund; lokal optimistis. */
export async function returnSale(member, sale, items, sel, { reason, approverId = null, refundTo = 'tunai', sessionId }) {
  if (sale.kind !== 'jual' || sale.status === 'voided') throw new Error('VALIDATION_FAILED: transaksi tidak bisa diretur');
  if (!reason?.trim()) throw new Error('VALIDATION_FAILED: alasan wajib');
  if (!sessionId) throw new Error('VALIDATION_FAILED: laci belum dibuka');
  if (refundTo === 'saldo' && !sale.customer_id) throw new Error('VALIDATION_FAILED: retur ke saldo butuh pelanggan');
  const picked = items.filter((it) => sel[it.id]?.qty > 0);
  returnTotal(picked.map((it) => ({ ...it })), sale, Object.fromEntries(picked.map((it) => [it.id, sel[it.id].qty]))); // lempar bila > sisa
  if (!picked.length) throw new Error('VALIDATION_FAILED: pilih barang');
  await db.transaction('rw', db.sales, db.sale_items, db.master_products, db.outbox, async () => {
    for (const it of picked) {
      const { qty, condition = 'rak' } = sel[it.id];
      await db.sale_items.update(it.id, { returned_qty: (it.returned_qty ?? 0) + qty });
      const p = it.product_id ? await db.master_products.get(it.product_id) : null;
      if (p && condition === 'rak' && !['jasa', 'layanan'].includes(p.kind)) await db.master_products.update(p.id, { stock_qty: (p.stock_qty ?? 0) + Math.round(it.qty_base * qty / it.qty) });
    }
    await db.sales.update(sale.id, { has_return: true });
    await enqueueOutbox({ kind: 'event', entity: 'sale_return', data: { id: uuid7(), sale_id: sale.id, session_id: sessionId, member_id: member.id, approver_id: approverId, reason: reason.trim(), refund_to: refundTo, items: picked.map((it) => ({ sale_item_id: it.id, qty: sel[it.id].qty, condition: sel[it.id].condition ?? 'rak' })), occurred_at: new Date().toISOString() } });
  });
}
