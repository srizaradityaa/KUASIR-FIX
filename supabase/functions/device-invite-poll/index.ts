import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

function err(code: string, message: string, status: number) {
  return new Response(JSON.stringify({ error: { code, message } }), { status, headers: { "Content-Type": "application/json" } });
}

// Dipanggil (anon, berulang/poll) oleh perangkat peminta sambil menunggu persetujuan pemilik.
// Begitu status 'approved', kredensial diserahkan SATU KALI lalu invite ditandai 'claimed'
// (pending_password dikosongkan) agar tidak bisa dicuri lewat poll_token yang bocor belakangan.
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
  const { request_id, poll_token } = body ?? {};
  if (!request_id || !poll_token) return err("VALIDATION_FAILED", "request_id dan poll_token wajib", 422);

  const { data: invite } = await admin.from("device_invites")
    .select("id, status, device_login, pending_password, expires_at").eq("id", request_id).eq("poll_token", poll_token).maybeSingle();
  if (!invite) return err("VALIDATION_FAILED", "permintaan tidak ditemukan", 422);

  if (invite.status === "requested") {
    return new Response(JSON.stringify({ status: "pending" }), { headers: { "Content-Type": "application/json" } });
  }
  if (invite.status === "rejected") {
    return new Response(JSON.stringify({ status: "rejected" }), { headers: { "Content-Type": "application/json" } });
  }
  if (invite.status === "claimed") {
    return new Response(JSON.stringify({ status: "claimed" }), { headers: { "Content-Type": "application/json" } });
  }
  if (invite.status === "approved") {
    const login = invite.device_login;
    const password = invite.pending_password;
    await admin.from("device_invites").update({ status: "claimed", pending_password: null }).eq("id", invite.id);
    return new Response(JSON.stringify({ status: "approved", login, password }), { headers: { "Content-Type": "application/json" } });
  }
  return new Response(JSON.stringify({ status: invite.status }), { headers: { "Content-Type": "application/json" } });
}));
