import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { uploadPath, downloadPath } from "./keys.mjs";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

// Pengganti Worker `media-sign` (R2): URL bertanda tangan berumur pendek ke bucket privat Supabase Storage `media`.
// Deviasi tercatat di doc/Temuan_audit.md (tak ada alat deploy Cloudflare Worker di sesi ini).
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return json({ error: { code: "VALIDATION_FAILED", message: "POST only" } }, 405);
  const userClient = createClient(SUPABASE_URL, ANON, { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } });
  const { data: u } = await userClient.auth.getUser((req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, ""));
  const deviceId = u?.user?.app_metadata?.device_id;
  if (!deviceId) return json({ error: { code: "UNAUTHENTICATED", message: "perangkat tidak dikenal" } }, 401);
  const admin = createClient(SUPABASE_URL, SERVICE_ROLE);
  const { data: dev } = await admin.from("devices").select("toko_id,revoked_at").eq("id", deviceId).maybeSingle();
  if (!dev || dev.revoked_at) return json({ error: { code: "DEVICE_REVOKED", message: "perangkat dicabut" } }, 403);
  let body: any;
  try { body = await req.json(); } catch { return json({ error: { code: "VALIDATION_FAILED", message: "JSON tidak valid" } }, 422); }
  try {
    if (body.action === "upload") {
      const path = uploadPath(dev.toko_id, body.name);
      const { data, error } = await admin.storage.from("media").createSignedUploadUrl(path);
      if (error) throw new Error(error.message);
      return json({ key: path, url: data.signedUrl, token: data.token });
    }
    if (body.action === "download") {
      const path = downloadPath(dev.toko_id, body.key);
      const { data, error } = await admin.storage.from("media").createSignedUrl(path, 60);
      if (error) throw new Error(error.message);
      return json({ url: data.signedUrl });
    }
    return json({ error: { code: "VALIDATION_FAILED", message: "action tidak dikenal" } }, 422);
  } catch (e) {
    return json({ error: { code: "PERMISSION_REQUIRED", message: (e as Error).message } }, 403);
  }
});
