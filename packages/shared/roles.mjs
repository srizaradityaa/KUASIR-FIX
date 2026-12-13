// BR-ROL-02/06 (Aturan_bisnis_dan_glosarium §3.2): 25 kunci izin + 4 preset peran.
// Kunci bertanda (P) hanya boleh dimiliki Pemilik (BR-ROL-02) -- ditegakkan JUGA di server
// (member_upsert, migrasi 0027), daftar di bawah hanya acuan UI.
// Temuan #7: Model_data.md §4.1 tandai `see_activity_log` sbg (P), Aturan_bisnis §3.2 tidak --
// bacaan longgar (TIDAK owner-only) yg dipakai konsisten di sini & migrasi 0028/0032/0040
// (lihat komentar di 0028_members_activity_list.sql). Keputusan produk final blm ada; kalau
// pemilik mau ketat (P), tambah 'see_activity_log' ke array ini DAN sinkronkan ke semua RPC
// yg cek `see_activity_log` (activity_log_list, list_sync_rejections, device_list).
export const OWNER_ONLY_KEYS = ['owner_entries', 'writeoff_kasbon', 'manage_members_settings'];

export const PERMISSION_KEYS = [
  'sell', 'cash_service', 'kasbon_over_limit', 'price_override', 'discount', 'small_discount',
  'void_return', 'manage_products', 'register_barcode', 'purchase', 'approve_purchase_count',
  'adjust_stock', 'stock_count', 'cash_out_daily', 'cash_out_operational', 'cash_in_transfer',
  'owner_entries', 'writeoff_kasbon', 'see_cost_profit', 'see_reports_export', 'see_selisih',
  'see_own_recap', 'manage_consignment_ppob', 'manage_members_settings', 'see_activity_log',
];

const ALL_TRUE = Object.fromEntries(PERMISSION_KEYS.map((k) => [k, true]));
const NONE = Object.fromEntries(PERMISSION_KEYS.map((k) => [k, false]));

export const ROLE_PRESETS = {
  pemilik: { ...ALL_TRUE },
  kerabat: {
    ...NONE, sell: true, cash_service: true, kasbon_over_limit: true, price_override: true,
    discount: true, small_discount: true, void_return: true, manage_products: true,
    register_barcode: true, purchase: true, approve_purchase_count: true, adjust_stock: true,
    stock_count: true, cash_out_daily: true, cash_out_operational: true, cash_in_transfer: true,
    see_cost_profit: true, see_reports_export: true, see_selisih: true, see_own_recap: true,
    manage_consignment_ppob: true,
  },
  pegawai: {
    ...NONE, sell: true, cash_service: true, small_discount: true, purchase: true,
    stock_count: true, cash_out_daily: true, see_own_recap: true,
  },
  pembantu: { ...NONE, sell: true, see_own_recap: false },
};

export function defaultDrawerModeFor(role) {
  return role === 'pegawai' ? 'pribadi' : 'bersama';
}
