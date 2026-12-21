import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

function err(code: string, message: string, status: number) {
  return new Response(JSON.stringify({ error: { code, message } }), { status, headers: { "Content-Type": "application/json" } });
}

// BR-LOG-12 / FR-LOG-01 AC5: batasi percobaan kode -- 5 per perangkat (fingerprint)
// dan 20 per toko dalam 15 menit; yang lebih dulu tercapai menunda percobaan berikutnya.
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
  const admin = createClient(SUPABASE_URL, SERVICE_ROLE);
  let body: any;
  try { body = await req.json(); } catch { return err("VALIDATION_FAILED", "JSON tidak valid", 422); }
  const { code, token, device_name, platform } = body ?? {};
  if (!code && !token) return err("VALIDATION_FAILED", "code atau token wajib", 422);

  // Temuan #9: cf-connecting-ip diisi edge Cloudflare sendiri (tak bisa dipalsukan client),
  // x-forwarded-for bisa disuntik client -- prioritaskan yg tak bisa dipalsukan.
  const fingerprint = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for") ?? "unknown";
  const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const { count: deviceCount } = await admin.from("invite_attempts").select("id", { count: "exact", head: true })
    .eq("device_fingerprint", fingerprint).gte("at", since);
  if ((deviceCount ?? 0) >= 5) return err("RATE_LIMITED", "Terlalu banyak percobaan, coba lagi nanti", 429);

  let q = admin.from("device_invites").select("id, toko_id, status, expires_at").eq("status", "open");
  q = code ? q.eq("code", code) : q.eq("token", token);
  const { data: invite } = await q.maybeSingle();

  // Cek batas per toko SEBELUM mencatat percobaan ini, agar percobaan ke-21 juga ditunda.
  if (invite?.toko_id) {
    const { count: tokoCount } = await admin.from("invite_attempts").select("id", { count: "exact", head: true })
      .eq("toko_id", invite.toko_id).gte("at", since);
    if ((tokoCount ?? 0) >= 20) return err("RATE_LIMITED", "Terlalu banyak percobaan untuk toko ini, coba lagi nanti", 429);
  }

  await admin.from("invite_attempts").insert({ toko_id: invite?.toko_id ?? null, device_fingerprint: fingerprint });

  if (!invite) return err("VALIDATION_FAILED", "kode tidak ditemukan", 422);
  if (new Date(invite.expires_at).getTime() < Date.now()) return err("INVITE_EXPIRED", "kode kedaluwarsa", 410);

  const pollToken = crypto.randomUUID();
  await admin.from("device_invites").update({
    status: "requested", requested_device_name: device_name ?? platform ?? "Perangkat", poll_token: pollToken,
  }).eq("id", invite.id);

  return new Response(JSON.stringify({ request_id: invite.id, poll_token: pollToken }), { headers: { "Content-Type": "application/json" } });
}));
