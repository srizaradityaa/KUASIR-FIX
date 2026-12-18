// MS-7.4 (FR-KSK-01, BR-KAS-K01..06): bentuk catatan buku kas. Server (cash_entry_check) memvalidasi ulang.
export const CASH_KINDS = {
  kas_keluar_harian: { label: 'Kas keluar harian', dir: -1, perm: 'cash_out_daily' },
  bayar_supplier: { label: 'Bayar supplier/sales', dir: -1, perm: 'cash_out_daily' },
  operasional: { label: 'Pengeluaran operasional', dir: -1, perm: 'cash_out_operational' },
  tambah_uang: { label: 'Tambah uang', dir: 1, perm: 'cash_in_transfer', approval: true },
  pindah: { label: 'Pindah ke laci lain', dir: -1, perm: 'cash_in_transfer' },
  ambil_pemilik: { label: 'Ambil untuk pemilik', dir: -1, perm: 'owner_entries', approval: true },
};
export const hasPerm = (m, key) => !!m && (m.role === 'pemilik' || !!m.permissions?.[key]);
/** Tombol tampil bila anggota berizin; "approval": Pegawai tetap melihatnya tapi butuh PIN penyetuju (BR-KAS-K04). */
export const visibleKinds = (m) => Object.entries(CASH_KINDS)
  .filter(([k, v]) => hasPerm(m, v.perm) || k === 'tambah_uang')
  .map(([k]) => k);
export const needsApproval = (m, kind) => !!CASH_KINDS[kind]?.approval && !hasPerm(m, CASH_KINDS[kind].perm);

export function cashEntries({ kind, amount, sessionId, targetSessionId = null, memberId, approverId = null, expenseCategoryId = null, description = '', now, newId }) {
  if (!(amount > 0)) throw new Error('VALIDATION_FAILED: nominal harus > 0');
  const base = { session_id: sessionId, amount, description, member_id: memberId, approver_id: approverId, occurred_at: now };
  if (kind === 'pindah') {
    if (!targetSessionId || targetSessionId === sessionId) throw new Error('VALIDATION_FAILED: laci tujuan belum dibuka');
    const transfer_id = newId();
    return [{ ...base, id: newId(), direction: -1, category: 'pindah_keluar', transfer_id },
            { ...base, id: newId(), session_id: targetSessionId, direction: 1, category: 'pindah_masuk', transfer_id }];
  }
  const k = CASH_KINDS[kind];
  if (!k) throw new Error('VALIDATION_FAILED: jenis kas tidak dikenal');
  if (kind === 'operasional' && !expenseCategoryId) throw new Error('VALIDATION_FAILED: pilih kategori');
  return [{ ...base, id: newId(), direction: k.dir, category: kind, expense_category_id: expenseCategoryId }];
}
