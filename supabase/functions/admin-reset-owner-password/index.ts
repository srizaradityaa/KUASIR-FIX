import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

function errorResponse(code: string, message: string, status: number) {
  return new Response(JSON.stringify({ error: { code, message } }), {
    status, headers: { "Content-Type": "application/json" },
  });
}

async function requirePlatformAdmin(req: Request, admin: ReturnType<typeof createClient>) {
  const authHeader = req.headers.get("Authorization") ?? "";
  const callerClient = createClient(SUPABASE_URL, ANON_KEY, { global: { headers: { Authorization: authHeader } } });
  const { data: userData, error: userErr } = await callerClient.auth.getUser(authHeader.replace(/^Bearer\s+/i, ""));
  if (userErr || !userData?.user) return { reason: "sesi tidak valid: " + (userErr?.message ?? "tanpa user") };
  const { data: row } = await admin.from("platform_admins").select("user_id").eq("user_id", userData.user.id).maybeSingle();
  if (!row) return { reason: "bukan admin platform" };
  return userData.user.id;
}

// BR-LOG-13: verifikasi identitas pemilik dilakukan MANUAL di luar aplikasi oleh admin sebelum memanggil ini.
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
  const { toko_id, new_password } = body ?? {};
  if (!toko_id || !new_password) return errorResponse("VALIDATION_FAILED", "toko_id dan new_password wajib", 422);

  const { data: owner, error: ownerErr } = await admin.from("members")
    .select("id, auth_user_id").eq("toko_id", toko_id).eq("role", "pemilik").not("auth_user_id", "is", null)
    .order("created_at", { ascending: true }).limit(1).maybeSingle();
  if (ownerErr || !owner?.auth_user_id) return errorResponse("VALIDATION_FAILED", "pemilik tidak ditemukan", 422);

  const { error: updErr } = await admin.auth.admin.updateUserById(owner.auth_user_id, { password: new_password });
  if (updErr) return errorResponse("VALIDATION_FAILED", updErr.message, 422);

  await admin.from("audit_log").insert({
    toko_id, member_id: owner.id, action: "admin-reset-owner-password", entity: "members", entity_id: owner.id,
    data: { by: callerId },
  });

  return new Response(JSON.stringify({ ok: true }), { headers: { "Content-Type": "application/json" } });
}));
