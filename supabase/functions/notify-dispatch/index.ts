import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

// NFR-SEC-10: teks push generik, TANPA nominal. Detail baru terbuka setelah anggota berwenang masuk (notification_list + PIN).
const TEXT: Record<string, string> = {
  selisih_laci: "Ada selisih laci. Buka Kuasir untuk melihat.",
  catatan_tertunda: "Ada catatan yang perlu perhatian. Buka Kuasir.",
  rekonsiliasi_qris: "Ada selisih rekonsiliasi QRIS. Buka Kuasir.",
};

// shortcut: kunci VAPID dibuat sendiri di request pertama & disimpan di platform_secrets (tak pernah lewat repo/chat); rotasi manual = hapus barisnya.
async function vapid(admin: any) {
  const { data } = await admin.from("platform_secrets").select("name,value").in("name", ["vapid_public", "vapid_private"]);
  const m = Object.fromEntries((data ?? []).map((r: any) => [r.name, r.value]));
  if (m.vapid_public && m.vapid_private) return { pub: m.vapid_public as string, priv: m.vapid_private as string };
  const k = webpush.generateVAPIDKeys();
  await admin.from("platform_secrets").upsert([{ name: "vapid_public", value: k.publicKey }, { name: "vapid_private", value: k.privateKey }]);
  return { pub: k.publicKey, priv: k.privateKey };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return json({ error: { code: "VALIDATION_FAILED", message: "POST only" } }, 405);
  const auth = req.headers.get("Authorization") ?? "";
  const userClient = createClient(SUPABASE_URL, ANON, { global: { headers: { Authorization: auth } } });
  const { data: u } = await userClient.auth.getUser(auth.replace(/^Bearer\s+/i, ""));
  const deviceId = u?.user?.app_metadata?.device_id;
  if (!deviceId) return json({ error: { code: "UNAUTHENTICATED", message: "perangkat tidak dikenal" } }, 401);
  const admin = createClient(SUPABASE_URL, SERVICE_ROLE);
  const { data: dev } = await admin.from("devices").select("toko_id,revoked_at").eq("id", deviceId).maybeSingle();
  if (!dev || dev.revoked_at) return json({ error: { code: "DEVICE_REVOKED", message: "perangkat dicabut" } }, 403);

  const keys = await vapid(admin);
  let body: any = {};
  try { body = await req.json(); } catch { /* body kosong = dispatch */ }
  if (body?.action === "vapid") return json({ public_key: keys.pub });

  webpush.setVapidDetails("mailto:admin@kuasir.app", keys.pub, keys.priv);
  const { data: pend } = await admin.from("notifications").select("id,member_id,type").eq("toko_id", dev.toko_id).is("pushed_at", null).limit(50);
  let sent = 0, revoked = 0;
  for (const n of pend ?? []) {
    const { data: subs } = await admin.from("push_subscriptions").select("id,subscription").eq("member_id", n.member_id).is("revoked_at", null);
    for (const s of subs ?? []) {
      try {
        await webpush.sendNotification(s.subscription, JSON.stringify({ title: "Kuasir", body: TEXT[n.type] ?? "Ada pemberitahuan baru.", tag: n.type }));
        sent++;
      } catch (e: any) {
        if (e?.statusCode === 404 || e?.statusCode === 410) { await admin.from("push_subscriptions").update({ revoked_at: new Date().toISOString() }).eq("id", s.id); revoked++; }
      }
    }
    await admin.from("notifications").update({ pushed_at: new Date().toISOString() }).eq("id", n.id);
  }
  return json({ pending: pend?.length ?? 0, sent, revoked });
});
