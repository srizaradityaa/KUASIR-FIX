// MS-2.4 / FR-KSR-01 AC2: pencarian toleran salah ketik ("indomei" -> "Indomie"),
// kode singkat cocok persis. Fungsi murni, dipakai di layar kasir.

function norm(s) {
  return (s || '').toLowerCase().trim();
}

/** Jarak Levenshtein standar (substitusi/sisip/hapus = 1 langkah). */
export function levenshtein(a, b) {
  const m = a.length, n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const row = new Array(n + 1);
  for (let j = 0; j <= n; j++) row[j] = j;
  for (let i = 1; i <= m; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= n; j++) {
      const tmp = row[j];
      row[j] = a[i - 1] === b[j - 1] ? prev : 1 + Math.min(prev, row[j], row[j - 1]);
      prev = tmp;
    }
  }
  return row[n];
}

/** true bila `query` cocok dgn `nama` (substring, atau tiap kata dlm jarak edit toleran). */
export function fuzzyMatchName(nama, query) {
  const n = norm(nama);
  const q = norm(query);
  if (!q) return false;
  if (n.includes(q)) return true;
  const threshold = q.length <= 4 ? 1 : 2;
  return n.split(/\s+/).some((word) => Math.abs(word.length - q.length) <= threshold && levenshtein(word, q) <= threshold);
}

/**
 * FR-PRD-01 AC2: produk dgn nama cocok (toleran) atau kode_singkat cocok persis (tak toleran --
 * kode pendek sengaja dibuat unik, salah satu huruf beda = barang lain).
 * `products`: [{nama, kode_singkat, ...}]. query harus >= 2 huruf (ditegakkan caller/UI).
 */
export function searchProducts(products, query) {
  const q = norm(query);
  if (q.length < 2) return [];
  const exact = products.filter((p) => norm(p.kode_singkat) === q);
  const byName = products.filter((p) => !exact.includes(p) && fuzzyMatchName(p.nama, q));
  return [...exact, ...byName];
}
