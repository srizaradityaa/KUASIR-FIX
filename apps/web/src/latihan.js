// MS-9.6 (FR-TUT-01, BR-TUT-02..05): mode latihan = basis data lokal terpisah + tanpa server.
import { db, LATIHAN, getMeta, setMeta } from './db.js';
import { seedDemoMembersIfEmpty } from './seed.js';
import { upsertProduct } from './products.js';

export const startLatihan = () => { localStorage.setItem('kuasir_mode', 'latihan'); location.href = '/'; };
/** AC5: hapus seluruh data latihan sekali ketuk, kembali ke data nyata. */
export async function stopLatihan({ hapus = true } = {}) {
  localStorage.removeItem('kuasir_mode');
  if (hapus) await db.delete(); // db = 'kuasir_latihan' saat mode latihan
  location.href = '/';
}

export async function seedLatihanIfEmpty() {
  if (!LATIHAN || (await getMeta('latihan_seeded'))) return;
  await setMeta('toko_id', 'latihan'); await setMeta('dev_skip_pairing', true);
  await setMeta('toko_settings', { toko_nama: 'Toko Latihan', selisih_threshold: 5000, receh_low_threshold: 2000 });
  await seedDemoMembersIfEmpty();
  await db.master_drawers.put({ id: 'latihan-laci', type: 'bersama', nama: 'Laci latihan', active: true });
  const owner = (await db.members.toArray()).find((m) => m.role === 'pemilik');
  for (const [nama, price] of [['Beras 5 kg', 65000], ['Indomie goreng', 3500], ['Gula 1 kg', 17500]]) await upsertProduct(owner, { nama, price, base_unit: 'pcs', barcodes: [] });
  await setMeta('latihan_products', await db.master_products.count());
  await setMeta('latihan_seeded', true);
}

/** AC3: tantangan berurutan, dinilai dari isi basis data latihan. */
export async function challenges() {
  const pays = await db.sale_payments.toArray();
  const done = [
    (await db.master_products.count()) > ((await getMeta('latihan_products')) ?? 3),
    (await db.sales.count()) > 0,
    pays.some((p) => p.method === 'tunai'),
    pays.some((p) => p.method === 'kasbon'),
    !!(await getMeta('latihan_printed')),
  ];
  return ['Tambah produk baru', 'Jual satu barang', 'Terima uang tunai', 'Catat kasbon', 'Cetak struk'].map((label, i) => ({ label, done: done[i] }));
}
