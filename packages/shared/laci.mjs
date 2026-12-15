// MS-4.1 (FR-LAC-02, Model_data §14): uang seharusnya sesi, dihitung lokal dgn rumus yg sama
// dgn server. Satu fungsi murni agar bisa diuji tanpa IndexedDB.
// shortcut: hanya modal + tunai bersih penjualan (cash_received - change_given). Arus lain §14
// (cash_entries, kasbon/deposit tunai, jasa tunai, retur) ditambah di milestone pemiliknya (4.2, 5.x, 7.x).

/** Sesi efektif (§5.2): sesi `merged` mengikuti `merged_into`. */
export function effectiveSessionId(session) {
  return session.status === 'merged' && session.merged_into ? session.merged_into : session.id;
}

/** `sessions`: semua baris drawer_sessions yg dikenal; `sales`: semua baris sales yg dikenal. */
export function sessionCash(sessionId, sessions, sales) {
  const base = sessions.find((s) => s.id === sessionId);
  const opening = base?.opening_cash ?? 0; // opening_cash sesi `merged` tak dijumlahkan (BR-LAC-11)
  const ids = new Set([sessionId]);
  for (const s of sessions) if (s.status === 'merged' && s.merged_into === sessionId) ids.add(s.id);
  let cash = 0;
  for (const sale of sales) {
    if (!ids.has(sale.session_id)) continue;
    if (sale.status && sale.status !== 'completed') continue; // batal tak menambah uang
    cash += (sale.cash_received ?? 0) - (sale.change_given ?? 0);
  }
  return { opening, cash, expected: opening + cash };
}

function sessionIds(sessionId, sessions) {
  const ids = new Set([sessionId]);
  for (const s of sessions) if (s.status === 'merged' && s.merged_into === sessionId) ids.add(s.id);
  return ids;
}

/** FR-LAC-04 AC2: jumlah transaksi & penjualan sesi (utk layar "Laci ditutup" tutup buta). */
export function sessionTotals(sessionId, sessions, sales) {
  const ids = sessionIds(sessionId, sessions);
  let count = 0; let total = 0;
  for (const s of sales) {
    if (!ids.has(s.session_id) || (s.status && s.status !== 'completed')) continue;
    count += 1; total += s.total ?? 0;
  }
  return { count, total };
}

/** Hari buku (BR-TOK-07, bawaan mulai 04.00): tanggal 'YYYY-MM-DD' dari waktu lokal dikurangi jam mulai. */
export function bookDay(date, startHour = 4) {
  const d = new Date(new Date(date).getTime() - startHour * 3600 * 1000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** FR-LAC-04 AC5 / BR-LAC-12: laci bersama masih terbuka dari hari buku sebelumnya. */
export function drawerStale(session, now = new Date(), startHour = 4) {
  return !!session && bookDay(session.occurred_at, startHour) !== bookDay(now, startHour);
}
