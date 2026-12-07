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
// Membuat akun Supabase Auth untuk PERANGKAT (bukan anggota) -- KP-06/BR-LOG-01: peran device,
// app_metadata {role:'device', toko_id, device_id}. Kredensial diserahkan lewat device-invite-poll
// (dipanggil perangkat peminta dengan poll_token), bukan lewat respons ini.
Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return err("VALIDATION_FAILED", "POST only", 405);
  const authHeader = req.headers.get("Authorization") ?? "";
  const caller = createClient(SUPABASE_URL, ANON_KEY, { global: { headers: { Authorization: authHeader } } });
  const { data: userData, error: userErr } = await caller.auth.getUser();
  if (userErr || !userData?.user) return err("UNAUTHENTICATED", "JWT tidak ada/kedaluwarsa", 401);

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE);
  const { data: member } = await admin.from("members").select("id, toko_id, role, permissions, active")
    .eq("auth_user_id", userData.user.id).eq("active", true).maybeSingle();
  if (!member) return err("PERMISSION_REQUIRED", "bukan anggota toko (login password)", 403);
  const canManage = member.role === "pemilik" || !!(member.permissions ?? {})["manage_members_settings"];
  if (!canManage) return err("PERMISSION_REQUIRED", "tidak berizin mengelola anggota/perangkat", 403);

  let body: any;
  try { body = await req.json(); } catch { return err("VALIDATION_FAILED", "JSON tidak valid", 422); }
  const { invite_id, decision } = body ?? {};
  if (!invite_id || !["approve", "reject"].includes(decision)) {
    return err("VALIDATION_FAILED", "invite_id dan decision ('approve'|'reject') wajib", 422);
  }

  const { data: invite } = await admin.from("device_invites").select("id, toko_id, status, requested_device_name")
    .eq("id", invite_id).eq("toko_id", member.toko_id).maybeSingle();
  if (!invite) return err("VALIDATION_FAILED", "undangan tidak ditemukan", 422);
  if (invite.status !== "requested") return err("VALIDATION_FAILED", `undangan berstatus '${invite.status}', bukan 'requested'`, 422);

  if (decision === "reject") {
    await admin.from("device_invites").update({ status: "rejected", approved_by: member.id, approved_at: new Date().toISOString() }).eq("id", invite.id);
    return new Response(JSON.stringify({ ok: true, status: "rejected" }), { headers: { "Content-Type": "application/json" } });
  }

  // decision === 'approve'
  const deviceLogin = `device-${crypto.randomUUID()}@device.kuasir.local`;
  const devicePassword = randomPassword();
  const { data: authUser, error: authErr } = await admin.auth.admin.createUser({
    email: deviceLogin, password: devicePassword, email_confirm: true,
  });
  if (authErr || !authUser?.user) return err("VALIDATION_FAILED", authErr?.message ?? "gagal membuat akun perangkat", 422);

  const { data: deviceRow, error: deviceErr } = await admin.from("devices").insert({
    toko_id: member.toko_id, nama: invite.requested_device_name ?? "Perangkat",
    code: authUser.user.id.slice(0, 8), auth_user_id: authUser.user.id, approved_by: member.id,
  }).select("id").single();
  if (deviceErr) {
    await admin.auth.admin.deleteUser(authUser.user.id);
    return err("VALIDATION_FAILED", deviceErr.message, 422);
  }

  await admin.auth.admin.updateUserById(authUser.user.id, {
    app_metadata: { role: "device", toko_id: member.toko_id, device_id: deviceRow.id },
  });

  await admin.from("device_invites").update({
    status: "approved", device_id: deviceRow.id, device_login: deviceLogin, pending_password: devicePassword,
    approved_by: member.id, approved_at: new Date().toISOString(),
  }).eq("id", invite.id);

  await admin.from("audit_log").insert({
    toko_id: member.toko_id, member_id: member.id, action: "device-invite-approve",
    entity: "devices", entity_id: deviceRow.id, data: { invite_id: invite.id },
  });

  return new Response(JSON.stringify({ ok: true, status: "approved", device_id: deviceRow.id }), { headers: { "Content-Type": "application/json" } });
});
