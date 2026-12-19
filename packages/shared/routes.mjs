// UI-UX §3a / FR-KSR-09: tabel path layar + penjaga rute. Murni (tanpa DOM) agar bisa diuji di CI.
const any = (...k) => ({ any: k });
export const ROUTES = {
  '/masuk': { key: 'masuk', public: true },
  '/': { key: 'beranda' },
  '/buka-laci': { key: 'laci' },
  '/kasir': { key: 'kasir', perm: 'sell', drawer: true },
  '/kasir/keranjang': { key: 'kasir', perm: 'sell', drawer: true, cart: true, to: '/kasir' }, // shortcut: keranjang layar penuh = layar Kasir (belum terpisah)
  '/kasir/bayar': { key: 'bayar', perm: 'sell', drawer: true, cart: true },
  '/kasir/bayar/receh': { key: 'bayar', perm: 'sell', drawer: true, cart: true, to: '/kasir/bayar' },
  '/kasir/tahan': { key: 'kasir', perm: 'sell', drawer: true, to: '/kasir' },
  '/produk': { key: 'produk', perm: 'manage_products' },
  '/kasbon': { key: 'kasbon', perm: 'sell' },
  '/pelanggan': { key: 'pelanggan', perm: 'sell' },
  '/riwayat': { key: 'riwayat', ...any('see_own_recap', 'see_reports_export', 'void_return', 'sell') },
  '/laporan': { key: 'hariini', ...any('see_reports_export', 'see_own_recap') },
  '/laporan/rinci': { key: 'laporan', perm: 'see_reports_export', online: true },
  '/laporan/target': { key: 'target', owner: true, online: true },
  '/pengaturan/toko': { key: 'pengaturan', perm: 'manage_members_settings', online: true },
  '/pengaturan/data': { key: 'data', owner: true, online: true },
  '/bantuan': { key: 'bantuan' },
  '/cek-harga': { key: 'cekharga', perm: 'sell' },
  '/barang-dicari': { key: 'dicari', perm: 'manage_products', online: true },
  '/laporan/laba-rugi': { key: 'labarugi', perm: 'see_reports_export' },
  '/barang-masuk': { key: 'masuk', perm: 'purchase' },
  '/barang-masuk/supplier': { key: 'supplier', perm: 'purchase' },
  '/barang-masuk/persetujuan': { key: 'review', perm: 'approve_purchase_count' },
  '/barang-masuk/pesanan': { key: 'pesanan', perm: 'purchase' },
  '/barang-masuk/utang': { key: 'utang', perm: 'purchase' },
  '/kulakan': { key: 'kulakan', perm: 'purchase' },
  '/stok': { key: 'stok', perm: 'stock_count' },
  '/stok/opname': { key: 'opname', perm: 'stock_count' },
  '/kas': { key: 'kas', ...any('cash_out_daily', 'cash_out_operational', 'cash_in_transfer', 'owner_entries') },
  '/titipan': { key: 'titipan', perm: 'manage_consignment_ppob' },
  '/ppob': { key: 'ppob', perm: 'manage_consignment_ppob' },
  '/jasa': { key: 'jasatunai', perm: 'cash_service' },
  '/serah-terima': { key: 'laci', drawer: true },
  '/tutup-laci': { key: 'laci', drawer: true },
  '/pos-pemilik': { key: 'pribadi', owner: true, online: true },
  '/perlu-perhatian': { key: 'review', owner: true, online: true },
  '/pengaturan': { key: 'pengaturan', perm: 'manage_members_settings' },
  '/pengaturan/anggota': { key: 'anggota', perm: 'manage_members_settings' },
  '/pengaturan/perangkat': { key: 'perangkat', perm: 'manage_members_settings' },
  '/latihan': { key: 'beranda' },
};
export const ROUTE_PATH = { // kebalikan untuk nama layar -> path (dipakai useBackLayer)
  kasirBayar: '/kasir/bayar', kasir: '/kasir', laci: '/buka-laci', serahTerima: '/serah-terima', tutupLaci: '/tutup-laci',
};

const has = (m, k) => m.role === 'pemilik' || !!m.permissions?.[k];
const norm = (p) => { const s = String(p).split(/[?#]/)[0].replace(/\/+$/, ''); return s === '' ? '/' : s; };
/** Path lalu pendahulunya: '/kasir/bayar' -> ['/kasir', '/kasir/bayar'] (isi tumpukan Kembali). */
export const ancestors = (p) => { const parts = norm(p).split('/').filter(Boolean); return parts.map((_, i) => '/' + parts.slice(0, i + 1).join('/')).filter((x) => ROUTES[x]); };

/** ctx: { member|null, hasSession, online, cartCount }. Hasil: show | redirect | deny | offline (AC4/AC5, aturan path 2-4). */
export function resolveRoute(pathname, ctx) {
  const path = norm(pathname);
  const r = ROUTES[path] ?? ROUTES['/' + path.split('/').filter(Boolean)[0]];
  if (!r || (!ROUTES[path] && path !== '/')) return { action: 'redirect', to: ctx.member ? '/' : '/masuk' };
  if (!ctx.member) return r.public ? { action: 'show', path, route: r } : { action: 'redirect', to: '/masuk' };
  if (r.public) return { action: 'redirect', to: '/' };
  if (r.owner ? ctx.member.role !== 'pemilik' : r.perm ? !has(ctx.member, r.perm) : r.any ? !r.any.some((k) => has(ctx.member, k)) : false) return { action: 'deny', path };
  if (r.online && !ctx.online) return { action: 'offline', path };
  if (r.drawer && !ctx.hasSession) return { action: 'redirect', to: '/buka-laci' };
  if (r.cart && !ctx.cartCount) return { action: 'redirect', to: '/kasir' };
  if (r.to) return { action: 'redirect', to: r.to };
  return { action: 'show', path, route: r };
}
