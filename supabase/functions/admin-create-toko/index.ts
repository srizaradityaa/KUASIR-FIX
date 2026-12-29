import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

function errorResponse(code: string, message: string, status: number, details?: unknown) {
  return new Response(JSON.stringify({ error: { code, message, details } }), {
    status, headers: { "Content-Type": "application/json" },
  });
}

async function requirePlatformAdmin(req: Request, admin: ReturnType<typeof createClient>) {
  const authHeader = req.headers.get("Authorization") ?? "";
  const callerClient = createClient(SUPABASE_URL, ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: userData, error: userErr } = await callerClient.auth.getUser(authHeader.replace(/^Bearer\s+/i, ""));
  if (userErr || !userData?.user) return { reason: "sesi tidak valid: " + (userErr?.message ?? "tanpa user") };
  const { data: row } = await admin.from("platform_admins").select("user_id").eq("user_id", userData.user.id).maybeSingle();
  if (!row) return { reason: "bukan admin platform" };
  return userData.user.id;
}

// CORS: aplikasi (kuwasir.pages.dev) memanggil dari browser; autentikasi lewat bearer/kode, bukan cookie.
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const cors = (h: (r: Request) => Promise<Response> | Response) => async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  const res = await h(req);
  for (const [k, v] of Object.entries(CORS)) res.headers.set(k, v);
  return res;
};

Deno.serve(cors(async (req: Request) => {
  if (req.method !== "POST") return errorResponse("VALIDATION_FAILED", "POST only", 405);
  const admin = createClient(SUPABASE_URL, SERVICE_ROLE);

  const caller = await requirePlatformAdmin(req, admin);
  if (typeof caller !== "string") return errorResponse("OWNER_ONLY", "Hanya admin platform (" + caller.reason + ")", 403);
  const callerId = caller;

  let body: any;
  try { body = await req.json(); } catch { return errorResponse("VALIDATION_FAILED", "JSON tidak valid", 422); }
  const { toko, pemilik, plan, active_until } = body ?? {};
  if (!toko?.nama || !pemilik?.nama || !pemilik?.login || !pemilik?.password_awal || !pemilik?.pin) {
    return errorResponse("VALIDATION_FAILED", "toko.nama, pemilik.{nama,login,password_awal,pin} wajib", 422);
  }

  const { data: tokoRow, error: tokoErr } = await admin.from("tokos").insert({
    nama: toko.nama, alamat: toko.alamat ?? null, timezone: toko.timezone ?? "Asia/Jakarta",
    plan: plan ?? "gratis", active_until: active_until ?? null,
  }).select("id").single();
  if (tokoErr) return errorResponse("VALIDATION_FAILED", tokoErr.message, 422);
  const tokoId = tokoRow.id;

  await admin.from("toko_settings").insert({ toko_id: tokoId });
  await admin.from("toko_counters").insert({ toko_id: tokoId, change_seq: 0, server_seq: 0 });

  const { data: authUser, error: authErr } = await admin.auth.admin.createUser({
    email: pemilik.login, password: pemilik.password_awal, email_confirm: true,
  });
  if (authErr || !authUser?.user) {
    await admin.from("tokos").delete().eq("id", tokoId);
    // Temuan #11: GoTrue balas code "email_exists" / pesan "already been registered" --
    // tampilkan pesan Indonesia yg persis, bukan pesan generik Supabase auth.
    const dup = (authErr as any)?.code === "email_exists" || /already.*registered|already exists/i.test(authErr?.message ?? "");
    return errorResponse("VALIDATION_FAILED", dup ? "Login sudah terdaftar" : (authErr?.message ?? "gagal membuat akun pemilik"), 422);
  }

  // Gagal setelah akun+toko dibuat -> bersihkan keduanya, jangan tinggalkan toko tanpa pemilik (Temuan #79).
  const rollback = async () => { await admin.auth.admin.deleteUser(authUser.user.id); await admin.from("tokos").delete().eq("id", tokoId); };

  const { data: pinRow, error: pinErr } = await admin.rpc("admin_hash_pin", { pin: pemilik.pin });
  if (pinErr) { await rollback(); return errorResponse("VALIDATION_FAILED", pinErr.message, 422); }

  const { data: memberRow, error: memberErr } = await admin.from("members").insert({
    toko_id: tokoId, nama: pemilik.nama, role: "pemilik", auth_user_id: authUser.user.id,
    pin_hash: pinRow.hash, pin_salt: pinRow.salt, view_mode: "sederhana",
  }).select("id").single();
  if (memberErr) { await rollback(); return errorResponse("VALIDATION_FAILED", memberErr.message, 422); }

  const { data: drawerRow } = await admin.from("drawers").insert({
    toko_id: tokoId, type: "bersama", nama: "Laci Utama",
  }).select("id").single();
  if (drawerRow) await admin.from("members").update({ default_drawer_id: drawerRow.id }).eq("id", memberRow.id);

  await admin.from("price_lists").insert([
    { toko_id: tokoId, nama: "Umum", is_default: true },
    { toko_id: tokoId, nama: "Langganan", is_default: false },
    { toko_id: tokoId, nama: "Reseller", is_default: false },
  ]);

  await admin.from("expense_categories").insert([
    { toko_id: tokoId, nama: "Listrik" }, { toko_id: tokoId, nama: "Sewa" },
    { toko_id: tokoId, nama: "Gaji Pegawai" }, { toko_id: tokoId, nama: "Plastik" },
    { toko_id: tokoId, nama: "Kardus" }, { toko_id: tokoId, nama: "Lainnya" },
  ]);

  await admin.from("audit_log").insert({
    toko_id: tokoId, action: "admin-create-toko", entity: "tokos", entity_id: tokoId,
    data: { by: callerId, pemilik_login: pemilik.login },
  });

  return new Response(JSON.stringify({ toko_id: tokoId, owner_member_id: memberRow.id }), {
    headers: { "Content-Type": "application/json" },
  });
}));
