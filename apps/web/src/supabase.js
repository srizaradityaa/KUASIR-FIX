import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

export const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: true, autoRefreshToken: true },
});

export function deviceCode() {
  let c = localStorage.getItem("kuasir_device_code");
  if (!c) {
    c = "A" + (1 + Math.floor(Math.random() * 9));
    localStorage.setItem("kuasir_device_code", c);
  }
  return c;
}

export async function signUpOwner({ email, password, tokoNama, nama }) {
  const { data: auth, error: e1 } = await sb.auth.signUp({ email, password });
  if (e1) throw e1;
  if (!auth.session) {
    // Proyek dengan konfirmasi email aktif: sb.auth.signUp tidak memberi sesi.
    // Harus login (akan gagal sampai email dikonfirmasi) sebelum RPC bisa jalan.
    await sb.auth.signInWithPassword({ email, password });
  }
  const { data, error: e2 } = await sb.rpc("bootstrap_toko", { p_toko_nama: tokoNama, p_owner_nama: nama });
  if (e2) throw e2;
  return data?.[0];
}

export async function signIn({ email, password }) {
  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

export async function signOut() {
  await sb.auth.signOut();
}

export async function getSession() {
  const { data } = await sb.auth.getSession();
  return data.session;
}

export async function getMe() {
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) return null;
  const { data, error } = await sb.from("members").select("*, tokos(*)").eq("auth_user_id", auth.user.id).maybeSingle();
  if (error) return null;
  return data;
}

// ---------- Produk ----------
export async function listProducts() {
  const { data, error } = await sb
    .from("products")
    .select("*, product_units(*)")
    .is("archived_at", null)
    .order("nama");
  if (error) throw error;
  return data;
}

export async function upsertProduct(product, units) {
  if (product.id) {
    const { error } = await sb.from("products").update(product).eq("id", product.id);
    if (error) throw error;
    for (const u of units) {
      if (u.id) await sb.from("product_units").update(u).eq("id", u.id);
      else await sb.from("product_units").insert({ ...u, product_id: product.id });
    }
    return product.id;
  }
  const { data, error } = await sb.from("products").insert(product).select().single();
  if (error) throw error;
  for (const u of units) await sb.from("product_units").insert({ ...u, product_id: data.id });
  return data.id;
}

export async function archiveProduct(id) {
  const { error } = await sb.from("products").update({ archived_at: new Date().toISOString() }).eq("id", id);
  if (error) throw error;
}

export async function listCategories() {
  const { data, error } = await sb.from("categories").select("*").order("sort_order");
  if (error) throw error;
  return data;
}

export async function addCategory(nama, parentId) {
  const { data, error } = await sb.from("categories").insert({ nama, parent_id: parentId ?? null }).select().single();
  if (error) throw error;
  return data;
}

export async function duplicateProduct(product, units) {
  const copy = { ...product };
  delete copy.id;
  delete copy.product_units;
  delete copy.created_at;
  delete copy.updated_at;
  copy.nama = copy.nama + " (salinan)";
  copy.kode_singkat = null; // kode singkat harus unik per toko
  copy.stock_qty = 0;
  const newUnits = units.map((u) => {
    const c = { ...u };
    delete c.id;
    delete c.product_id;
    return c;
  });
  return upsertProduct(copy, newUnits);
}

// ---------- Barcode ----------
export async function listBarcodesForProduct(productId) {
  const { data, error } = await sb
    .from("product_barcodes")
    .select("*, product_units!inner(product_id)")
    .eq("product_units.product_id", productId);
  if (error) throw error;
  return data;
}

export async function addBarcode(unitId, barcode, isStoreGenerated = false) {
  const { data, error } = await sb
    .from("product_barcodes")
    .insert({ unit_id: unitId, barcode, is_store_generated: isStoreGenerated })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function removeBarcode(id) {
  const { error } = await sb.from("product_barcodes").delete().eq("id", id);
  if (error) throw error;
}

export async function generateStoreBarcode() {
  const { data, error } = await sb.rpc("next_store_barcode");
  if (error) throw error;
  return data;
}

export async function findByBarcode(code) {
  const { data, error } = await sb
    .from("product_barcodes")
    .select("*, product_units(*, products(*))")
    .eq("barcode", code)
    .maybeSingle();
  if (error) throw error;
  return data;
}

// ---------- Pelanggan ----------
export async function listCustomers() {
  const { data, error } = await sb.from("customers").select("*").is("anonymized_at", null).order("nama");
  if (error) throw error;
  return data;
}

export async function addCustomer(c) {
  const { data, error } = await sb.from("customers").insert(c).select().single();
  if (error) throw error;
  return data;
}

// ---------- Harga khusus pelanggan ----------
export async function listCustomerPrices(customerId) {
  const { data, error } = await sb.from("customer_prices").select("*, products(nama)").eq("customer_id", customerId);
  if (error) throw error;
  return data;
}

export async function setCustomerPrice(customerId, productId, price) {
  const { error } = await sb
    .from("customer_prices")
    .upsert({ customer_id: customerId, product_id: productId, price }, { onConflict: "customer_id,product_id" });
  if (error) throw error;
}

export async function removeCustomerPrice(id) {
  const { error } = await sb.from("customer_prices").delete().eq("id", id);
  if (error) throw error;
}

export async function setCustomerTipe(id, tipe) {
  const { error } = await sb.from("customers").update({ tipe }).eq("id", id);
  if (error) throw error;
}

export async function payKasbon(customerId, amount, sessionId) {
  const { error } = await sb.rpc("pay_kasbon", { p_customer_id: customerId, p_amount: amount, p_session_id: sessionId });
  if (error) throw error;
}

// ---------- Laci ----------
export async function listDrawers() {
  const { data, error } = await sb.from("drawers").select("*").eq("active", true);
  if (error) throw error;
  return data;
}

export async function getOpenSession(drawerId) {
  const { data, error } = await sb.from("drawer_sessions").select("*").eq("drawer_id", drawerId).eq("status", "open").maybeSingle();
  if (error) throw error;
  return data;
}

export async function openSession(drawerId, openedBy, openingCash) {
  const { data, error } = await sb
    .from("drawer_sessions")
    .insert({ drawer_id: drawerId, opened_by: openedBy, opening_cash: openingCash })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function closeSession(sessionId, countedCash, expectedCash, closedBy) {
  const { error } = await sb
    .from("drawer_sessions")
    .update({
      status: "closed",
      counted_cash: countedCash,
      expected_cash: expectedCash,
      selisih: countedCash - expectedCash,
      closed_by: closedBy,
      closed_at: new Date().toISOString(),
    })
    .eq("id", sessionId);
  if (error) throw error;
}

export async function expectedCashForSession(sessionId, openingCash) {
  const { data: sales } = await sb.from("sales").select("cash_received, change_given").eq("session_id", sessionId).eq("status", "completed");
  const { data: cash } = await sb.from("cash_entries").select("amount, direction").eq("session_id", sessionId);
  let total = openingCash;
  for (const s of sales || []) total += (s.cash_received || 0) - (s.change_given || 0);
  for (const c of cash || []) total += c.amount * c.direction;
  return total;
}

// ---------- Penjualan ----------
export async function createSale(args) {
  const { data, error } = await sb.rpc("create_sale", {
    p_session_id: args.sessionId,
    p_customer_id: args.customerId ?? null,
    p_buyer_name: args.buyerName ?? null,
    p_note: args.note ?? null,
    p_items: args.items,
    p_discount_total: args.discountTotal ?? 0,
    p_payments: args.payments,
    p_cash_received: args.cashReceived ?? 0,
    p_change_given: args.changeGiven ?? 0,
    p_device_code: deviceCode(),
    p_acting_member_id: args.actingMemberId ?? null,
  });
  if (error) throw error;
  return data;
}

export async function addCashEntry(entry) {
  const { error } = await sb.from("cash_entries").insert(entry);
  if (error) throw error;
}

// ---------- Laporan ----------
export async function todaySummary(businessDate) {
  const { data: sales, error } = await sb
    .from("sales")
    .select("*, sale_items(*), sale_payments(*)")
    .eq("business_date", businessDate)
    .eq("status", "completed")
    .order("occurred_at", { ascending: false });
  if (error) throw error;
  const omzet = sales.reduce((s, sale) => s + sale.total, 0);
  const laba = sales.reduce(
    (s, sale) => s + sale.sale_items.reduce((ss, it) => ss + (it.line_total - (it.qty_base * it.cost_c100) / 100), 0),
    0
  );
  const metode = {};
  for (const s of sales) for (const p of s.sale_payments) metode[p.method] = (metode[p.method] || 0) + p.amount;
  return { sales, omzet, laba: Math.round(laba), metode, jumlahTransaksi: sales.length };
}

// ---------- Fase 1: anggota, izin, perangkat, log aktivitas ----------
export const ROLE_PRESETS = {
  pemilik: { label: "Pemilik", permissions: { all: true } },
  kerabat: {
    label: "Kerabat",
    permissions: { sell: true, discount: true, price_override: true, see_cost_profit: true, cash_out_operational: true },
  },
  pegawai: { label: "Pegawai", permissions: { sell: true, discount: true, small_discount: true } },
  pembantu: { label: "Pembantu", permissions: { sell: true } },
};

export async function listMembers() {
  const { data, error } = await sb.from("members").select("*").order("created_at");
  if (error) throw error;
  return data;
}

export async function upsertMember(member) {
  if (member.id) {
    const { error } = await sb.from("members").update(member).eq("id", member.id);
    if (error) throw error;
    return member.id;
  }
  // Anggota tanpa login email sendiri (hanya PIN) — lihat catatan penyimpangan di
  // migrasi 0008: semua anggota berbagi sesi Supabase Auth pemilik di device ini,
  // jadi auth_user_id dikosongkan untuk kerabat/pegawai/pembantu.
  const { data, error } = await sb.from("members").insert(member).select().single();
  if (error) throw error;
  return data.id;
}

export async function deactivateMember(id) {
  const { error } = await sb.from("members").update({ active: false }).eq("id", id);
  if (error) throw error;
}

export async function setMemberPin(memberId, pinHash, pinSalt) {
  const { error } = await sb.rpc("set_member_pin", { p_member_id: memberId, p_pin_hash: pinHash, p_pin_salt: pinSalt });
  if (error) throw error;
}

export async function getToko() {
  const { data, error } = await sb.from("tokos").select("*, toko_settings(*)").maybeSingle();
  if (error) throw error;
  return data;
}

// ---------- Perangkat ----------
const DEVICE_ID_KEY = "kuasir_device_id";

export async function ensureDeviceRegistered() {
  let deviceId = localStorage.getItem(DEVICE_ID_KEY);
  if (deviceId) {
    const { data } = await sb.from("devices").select("id, revoked_at").eq("id", deviceId).maybeSingle();
    if (data && !data.revoked_at) {
      await sb.rpc("device_touch", { p_device_id: deviceId, p_app_version: "mvp" });
      return deviceId;
    }
  }
  const { data, error } = await sb.rpc("device_register", { p_nama: "HP/komputer kasir" });
  if (error) throw error;
  localStorage.setItem(DEVICE_ID_KEY, data.id);
  localStorage.setItem("kuasir_device_code", data.code); // samakan dengan penomoran struk (deviceCode())
  return data.id;
}

export async function listDevices() {
  const { data, error } = await sb.from("devices").select("*").is("revoked_at", null).order("created_at");
  if (error) throw error;
  return data;
}

export async function revokeDevice(id) {
  const { error } = await sb.rpc("device_revoke", { p_device_id: id });
  if (error) throw error;
}

export async function createDeviceInvite(requestedName) {
  const { data, error } = await sb.rpc("device_invite_create", { p_requested_device_name: requestedName ?? null });
  if (error) throw error;
  return data;
}

// ---------- Log aktivitas ----------
export async function logActivity(action, entity, entityId, data) {
  const deviceId = localStorage.getItem(DEVICE_ID_KEY) || null;
  const { error } = await sb.rpc("log_activity", {
    p_action: action,
    p_entity: entity,
    p_entity_id: entityId ?? null,
    p_data: data ?? null,
    p_device_id: deviceId,
  });
  if (error) console.warn("log_activity gagal:", error.message);
}

export async function listAuditLog(limit = 100) {
  const { data, error } = await sb
    .from("audit_log")
    .select("*, members(nama)")
    .order("occurred_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data;
}
