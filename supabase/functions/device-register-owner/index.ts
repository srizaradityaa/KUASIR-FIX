import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

function err(code: string, message: string, status: number) {
  return new Response(JSON.stringify({ error: { code, message } }), { status, headers: { "Content-Type": "application/json" } });
}
function randomPassword() {
  return crypto.randomUUID() + crypto.randomUUID();
}

// BR-LOG-10 "pulihkan ke perangkat baru": pemilik login dgn PASSWORD (akun Auth yg sudah
// ada) di perangkat baru lalu mendaftarkannya sendiri -- tanpa kode undangan/approval,
// karena yang mendaftarkan adalah pemilik itu sendiri. Setelah ini klien harus sign-out
// dari sesi password lalu sign-in dgn login/password perangkat yg dikembalikan (KP-06:
// operasi sehari-hari selalu sbg device, bukan sbg pemilik).
// CORS: aplikasi (kuwasir.pages.dev) memanggil dari browser; autentikasi lewat bearer/kode, bukan cookie.
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const cors = (h: (r: Request) => Promise<Response> | Response) => async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  const res = await h(req);
  for (const [k, v] of Object.entries(CORS)) res.headers.set(k, v);
  return res;
};

Deno.serve(cors(async (req: Request) => {
  if (req.method !== "POST") return err("VALIDATION_FAILED", "POST only", 405);
  const authHeader = req.headers.get("Authorization") ?? "";
  const caller = createClient(SUPABASE_URL, ANON_KEY, { global: { headers: { Authorization: authHeader } } });
  const { data: userData, error: userErr } = await caller.auth.getUser(authHeader.replace(/^Bearer\s+/i, ""));
  if (userErr || !userData?.user) return err("UNAUTHENTICATED", "JWT tidak ada/kedaluwarsa", 401);

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE);
  const { data: member } = await admin.from("members").select("id, toko_id, role, active")
    .eq("auth_user_id", userData.user.id).eq("active", true).maybeSingle();
  if (!member || member.role !== "pemilik") return err("OWNER_ONLY", "hanya pemilik yang bisa memulihkan perangkat", 403);

  let body: any;
  try { body = await req.json(); } catch { body = {}; }
  const deviceName = body?.device_name ?? "Perangkat";

  const deviceLogin = `device-${crypto.randomUUID()}@device.kuasir.local`;
  const devicePassword = randomPassword();
  const { data: authUser, error: authErr } = await admin.auth.admin.createUser({
    email: deviceLogin, password: devicePassword, email_confirm: true,
  });
  if (authErr || !authUser?.user) return err("VALIDATION_FAILED", authErr?.message ?? "gagal membuat akun perangkat", 422);

  // Temuan #6 (BR-LOG-14): kode sekuensial "A1, A2, ..." unik seumur toko, bukan hex random.
  const { data: codeData, error: codeErr } = await admin.rpc("next_device_code", { p_toko_id: member.toko_id });
  if (codeErr) return err("VALIDATION_FAILED", codeErr.message, 422);
  const { data: deviceRow, error: deviceErr } = await admin.from("devices").insert({
    toko_id: member.toko_id, nama: deviceName, code: codeData,
    auth_user_id: authUser.user.id, approved_by: member.id,
  }).select("id").single();
  if (deviceErr) {
    await admin.auth.admin.deleteUser(authUser.user.id);
    return err("VALIDATION_FAILED", deviceErr.message, 422);
  }

  await admin.auth.admin.updateUserById(authUser.user.id, {
    app_metadata: { role: "device", toko_id: member.toko_id, device_id: deviceRow.id },
  });
  await admin.from("audit_log").insert({
    toko_id: member.toko_id, member_id: member.id, action: "device-register-owner",
    entity: "devices", entity_id: deviceRow.id, data: {},
  });

  return new Response(JSON.stringify({ device_id: deviceRow.id, login: deviceLogin, password: devicePassword }), {
    headers: { "Content-Type": "application/json" },
  });
}));
