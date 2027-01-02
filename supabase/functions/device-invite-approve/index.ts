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

// FR-LOG-01 AC3: pemilik/kerabat (manage_members_settings) menyetujui permintaan 'requested'.
// PERBAIKAN: caller diautentikasi lewat JWT PERANGKATnya sendiri (devices.auth_user_id),
// lalu membuktikan diri dgn actor_member_id+pin (langkah PIN server, pola sama dgn
// member_upsert/device_revoke) -- BUKAN lewat login password (itu cuma utk BR-LOG-10).
// Membuat akun Supabase Auth untuk PERANGKAT BARU yg diundang (role=device, KP-06/BR-LOG-01).
// Kredensial diserahkan lewat device-invite-poll (poll_token), bukan lewat respons ini.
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
  const { invite_id, decision, actor_member_id, pin } = body ?? {};
  if (!invite_id || !["approve", "reject"].includes(decision) || !actor_member_id || !pin) {
    return err("VALIDATION_FAILED", "invite_id, decision, actor_member_id, pin wajib", 422);
  }

  const { data: actor } = await admin.from("members").select("id, role, permissions, active")
    .eq("id", actor_member_id).eq("toko_id", device.toko_id).maybeSingle();
  if (!actor || !actor.active) return err("VALIDATION_FAILED", "anggota tidak ditemukan", 422);
  // MS-1.6/TS-SEC-08: verify_member_pin_stepup mengunci server 5 menit setelah 5x salah.
  const { data: pinOk, error: pinErr } = await admin.rpc("verify_member_pin_stepup", { pin, member_id: actor.id });
  if (pinErr) return err("STEPUP_LOCKED", pinErr.message, 403);
  if (!pinOk) return err("STEPUP_REQUIRED", "PIN salah", 403);
  const canManage = actor.role === "pemilik" || !!(actor.permissions ?? {})["manage_members_settings"];
  if (!canManage) return err("PERMISSION_REQUIRED", "tidak berizin mengelola anggota/perangkat", 403);

  const { data: invite } = await admin.from("device_invites").select("id, toko_id, status, requested_device_name")
    .eq("id", invite_id).eq("toko_id", device.toko_id).maybeSingle();
  if (!invite) return err("VALIDATION_FAILED", "undangan tidak ditemukan", 422);
  if (invite.status !== "requested") return err("VALIDATION_FAILED", `undangan berstatus '${invite.status}', bukan 'requested'`, 422);

  if (decision === "reject") {
    await admin.from("device_invites").update({ status: "rejected", approved_by: actor.id, approved_at: new Date().toISOString() }).eq("id", invite.id);
    return new Response(JSON.stringify({ ok: true, status: "rejected" }), { headers: { "Content-Type": "application/json" } });
  }

  const deviceLogin = `device-${crypto.randomUUID()}@device.kuasir.local`;
  const devicePassword = randomPassword();
  const { data: authUser, error: authErr } = await admin.auth.admin.createUser({
    email: deviceLogin, password: devicePassword, email_confirm: true,
  });
  if (authErr || !authUser?.user) return err("VALIDATION_FAILED", authErr?.message ?? "gagal membuat akun perangkat", 422);

  // Temuan #6 (BR-LOG-14): kode sekuensial "A1, A2, ..." unik seumur toko, bukan hex random.
  const { data: codeData, error: codeErr } = await admin.rpc("next_device_code", { p_toko_id: device.toko_id });
  if (codeErr) return err("VALIDATION_FAILED", codeErr.message, 422);
  const { data: deviceRow, error: deviceErr } = await admin.from("devices").insert({
    toko_id: device.toko_id, nama: invite.requested_device_name ?? "Perangkat",
    code: codeData, auth_user_id: authUser.user.id, approved_by: actor.id,
  }).select("id").single();
  if (deviceErr) {
    await admin.auth.admin.deleteUser(authUser.user.id);
    return err("VALIDATION_FAILED", deviceErr.message, 422);
  }

  // F-09: galat jangan diabaikan, dan hanya satu persetujuan yang boleh menang atas undangan yang sama.
  const undo = async () => { await admin.from("devices").delete().eq("id", deviceRow.id); await admin.auth.admin.deleteUser(authUser.user.id); };
  const { error: metaErr } = await admin.auth.admin.updateUserById(authUser.user.id, {
    app_metadata: { role: "device", toko_id: device.toko_id, device_id: deviceRow.id },
  });
  if (metaErr) { await undo(); return err("VALIDATION_FAILED", metaErr.message, 422); }

  const { data: won } = await admin.from("device_invites").update({
    status: "approved", device_id: deviceRow.id, device_login: deviceLogin, pending_password: devicePassword,
    approved_by: actor.id, approved_at: new Date().toISOString(),
  }).eq("id", invite.id).eq("status", "requested").select("id");
  if (!won?.length) { await undo(); return err("VALIDATION_FAILED", "undangan sudah diproses", 409); }

  await admin.from("audit_log").insert({
    toko_id: device.toko_id, member_id: actor.id, action: "device-invite-approve",
    entity: "devices", entity_id: deviceRow.id, data: { invite_id: invite.id },
  });

  return new Response(JSON.stringify({ ok: true, status: "approved", device_id: deviceRow.id }), { headers: { "Content-Type": "application/json" } });
}));
