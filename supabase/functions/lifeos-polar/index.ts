// LifeOS XP · reçoit les événements d'abonnement de Polar (webhook) et note qui est Premium.
// À déployer avec « Verify JWT » DÉSACTIVÉ (Polar n'envoie pas de jeton Supabase) : la signature Polar est vérifiée ici.
// Secret à ajouter dans Supabase → Edge Functions → Secrets : POLAR_WEBHOOK_SECRET (donné par Polar).
import { createClient } from "npm:@supabase/supabase-js@2";

// Vérification « Standard Webhooks » (comme le SDK Polar : la clé HMAC = le secret Polar en UTF-8)
async function verify(body: string, h: Headers, secret: string): Promise<boolean> {
  const id = h.get("webhook-id"), ts = h.get("webhook-timestamp"), sigs = h.get("webhook-signature");
  if (!id || !ts || !sigs || !secret) return false;
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${id}.${ts}.${body}`)));
  const expected = btoa(String.fromCharCode(...mac));
  return sigs.split(" ").some((part) => { const [v, sig] = part.split(","); if (v !== "v1" || !sig || sig.length !== expected.length) return false; let d = 0; for (let i = 0; i < sig.length; i++) d |= sig.charCodeAt(i) ^ expected.charCodeAt(i); return d === 0; });
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("ok");
  const body = await req.text();
  if (!(await verify(body, req.headers, Deno.env.get("POLAR_WEBHOOK_SECRET") ?? ""))) return new Response("signature invalide", { status: 403 });
  let event: any;
  try { event = JSON.parse(body); } catch { return new Response("JSON invalide", { status: 400 }); }
  const type: string = event?.type ?? "";
  if (!type.startsWith("subscription.")) return new Response("ignoré", { status: 202 });
  const d = event.data ?? {};
  const email = String(d.customer?.email ?? d.user?.email ?? d.customer_email ?? "").trim().toLowerCase();
  if (!email) return new Response("pas d'e-mail", { status: 202 });
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const status = type === "subscription.revoked" ? "revoked" : String(d.status ?? "active");
  const { error } = await sb.from("lifeos_subscriptions").upsert({
    email, status, period_end: d.current_period_end ?? d.ends_at ?? null, sub_id: d.id ?? null,
    product: d.product?.name ?? null, updated_at: new Date().toISOString(),
  });
  if (error) return new Response("base : " + error.message, { status: 500 });
  return new Response("ok", { status: 202 });
});
