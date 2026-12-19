import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { verifySignature } from "./hmac.mjs";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const json = (obj: unknown, status = 200) => new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json" } });

// FR-ADM-02 / TS-ADM-05: idempoten pada gateway_ref (subscription_apply). Rahasia ada di platform_secrets
// (dibuat di database, terbaca admin lewat konsol). shortcut: format body generik; adaptor gateway nyata
// (Midtrans/Xendit) menerjemahkan notifikasinya ke format ini, ditambahkan saat gateway dipilih.
Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: { code: "VALIDATION_FAILED", message: "POST only" } }, 405);
  const raw = await req.text();
  const admin = createClient(SUPABASE_URL, SERVICE_ROLE);
  const { data: sec } = await admin.from("platform_secrets").select("value").eq("name", "webhook_secret").maybeSingle();
  if (!sec?.value || !(await verifySignature(sec.value, raw, req.headers.get("x-signature")))) {
    return json({ error: { code: "UNAUTHENTICATED", message: "Tanda tangan tidak valid" } }, 401);
  }
  let b: any;
  try { b = JSON.parse(raw); } catch { return json({ error: { code: "VALIDATION_FAILED", message: "JSON tidak valid" } }, 422); }
  const { data, error } = await admin.rpc("subscription_apply", { p_toko: b.toko_id, p_ref: b.ref, p_period_end: b.period_end, p_amount: b.amount });
  if (error) return json({ error: { code: "VALIDATION_FAILED", message: error.message } }, 422);
  return json({ ok: true, ...data });
});
