import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

function err(code: string, message: string, status: number) {
  return new Response(JSON.stringify({ error: { code, message } }), { status, headers: { "Content-Type": "application/json" } });
}
function randomCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

// PERBAIKAN: sebelumnya fungsi ini mengharuskan caller login PASSWORD (members.auth_user_id
// = jwt.sub), padahal sehari-hari pemilik/kerabat beroperasi lewat JWT PERANGKATnya sendiri
// (KP-06) dan membuktikan diri dgn langkah PIN server (pola yang sama dgn member_upsert/
// device_revoke), bukan password. Password login HANYA untuk BR-LOG-10 "pulihkan ke
// perangkat baru" (device-register-owner), bukan jalur sehari-hari ini.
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
  const { data: device } = await admin.from("devices").select("id, toko_id, revoked_at")
    .eq("auth_user_id", userData.user.id).maybeSingle();
  if (!device || device.revoked_at) return err("DEVICE_REVOKED", "perangkat tidak dikenal/dicabut", 403);

  let body: any;
  try { body = await req.json(); } catch { return err("VALIDATION_FAILED", "JSON tidak valid", 422); }
  const { actor_member_id, pin } = body ?? {};
  if (!actor_member_id || !pin) return err("VALIDATION_FAILED", "actor_member_id dan pin wajib", 422);

  const { data: actor } = await admin.from("members").select("id, role, permissions, active")
    .eq("id", actor_member_id).eq("toko_id", device.toko_id).maybeSingle();
  if (!actor || !actor.active) return err("VALIDATION_FAILED", "anggota tidak ditemukan", 422);
  // MS-1.6/TS-SEC-08: verify_member_pin_stepup mengunci server 5 menit setelah 5x salah.
  const { data: pinOk, error: pinErr } = await admin.rpc("verify_member_pin_stepup", { pin, member_id: actor.id });
  if (pinErr) return err("STEPUP_LOCKED", pinErr.message, 403);
  if (!pinOk) return err("STEPUP_REQUIRED", "PIN salah", 403);
  const canManage = actor.role === "pemilik" || !!(actor.permissions ?? {})["manage_members_settings"];
  if (!canManage) return err("PERMISSION_REQUIRED", "tidak berizin mengundang perangkat", 403);

  let code = "";
  for (let i = 0; i < 10; i++) {
    code = randomCode();
    // F-08: cek bentrok lintas toko, karena device-invite-request mencari kode tanpa toko.
    const { data: clash } = await admin.from("device_invites").select("id").eq("code", code).in("status", ["open", "requested"]).limit(1).maybeSingle();
    if (!clash) break;
  }
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
  const { data: invite, error } = await admin.from("device_invites").insert({
    toko_id: device.toko_id, code, expires_at: expiresAt, status: "open", created_by: actor.id,
  }).select("id, token").single();
  if (error) return err("VALIDATION_FAILED", error.message, 422);

  const url = `${Deno.env.get("APP_URL") ?? "https://kuwasir.pages.dev"}/gabung/${invite.token}`;
  const waUrl = `https://wa.me/?text=${encodeURIComponent(`Gabung ke Kuasir dengan kode ${code} atau tautan ${url} (berlaku 15 menit)`)}`;
  return new Response(JSON.stringify({
    invite_id: invite.id, code, url, qr_payload: url, wa_url: waUrl, expires_at: expiresAt,
  }), { headers: { "Content-Type": "application/json" } });
}));
