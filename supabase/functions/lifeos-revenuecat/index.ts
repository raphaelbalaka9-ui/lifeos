// LifeOS XP · abonnements Apple (achats intégrés) via RevenueCat → table lifeos_apple_subs.
// Deux façons d'arriver ici :
//   1. Webhook RevenueCat (à chaque achat, renouvellement, annulation, expiration…).
//      RevenueCat → Project settings → Integrations → Webhooks : URL = https://huipwdtnpdntwulqzjhc.supabase.co/functions/v1/lifeos-revenuecat
//      et « Authorization header » = la valeur du secret REVENUECAT_WEBHOOK_AUTH ci-dessous.
//   2. L'app, juste après un achat ou une restauration (body { sync: true }, avec la session de l'utilisateur connecté).
// Dans les deux cas, on ne croit pas ce qu'on reçoit : on redemande l'état officiel à RevenueCat (API REST, clé secrète).
// À déployer avec « Verify JWT » DÉSACTIVÉ (RevenueCat n'envoie pas de jeton Supabase) : la vérification est faite ici.
// Secrets à ajouter dans Supabase → Edge Functions → Secrets (JAMAIS dans le code ni dans Git) :
//   REVENUECAT_WEBHOOK_AUTH = une longue phrase secrète inventée (la même que dans RevenueCat)
//   REVENUECAT_SECRET_KEY   = clé secrète RevenueCat (commence par « sk_ »), Project settings → API keys
import { createClient } from "npm:@supabase/supabase-js@2";

const ENTITLEMENT = "premium";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "content-type, authorization, apikey, x-client-info" };

function same(a: string, b: string) { if (!a || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }

// Lit l'abonné chez RevenueCat et écrit son état dans lifeos_apple_subs. L'identifiant RevenueCat = identifiant Supabase du compte.
async function syncUser(sb: ReturnType<typeof createClient>, userId: string) {
  if (!UUID.test(userId)) return "ignoré (pas un compte LifeOS XP)";
  const res = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(userId)}`, {
    headers: { Authorization: `Bearer ${Deno.env.get("REVENUECAT_SECRET_KEY") ?? ""}`, "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("RevenueCat " + res.status);
  const sub = (await res.json())?.subscriber ?? {};
  const ent = sub.entitlements?.[ENTITLEMENT];
  if (!ent) { await sb.from("lifeos_apple_subs").delete().eq("user_id", userId); return "aucun abonnement"; }
  const product = String(ent.product_identifier ?? "");
  const s = sub.subscriptions?.[product] ?? {};
  const end = ent.expires_date ? new Date(ent.expires_date) : null;
  const live = !end || end.getTime() > Date.now();
  const status = !live ? "expired"
    : s.billing_issues_detected_at ? "billing_issue"
    : s.unsubscribe_detected_at ? "canceled"            // annulé, mais actif jusqu'à la fin de la période
    : s.period_type === "trial" ? "trialing" : "active";
  const { error } = await sb.from("lifeos_apple_subs").upsert({
    user_id: userId, status, period_end: end ? end.toISOString() : null, product, environment: s.is_sandbox ? "SANDBOX" : "PRODUCTION", updated_at: new Date().toISOString(),
  });
  if (error) throw new Error("base : " + error.message);
  return status;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return new Response("ok", { headers: CORS });
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const auth = req.headers.get("authorization") ?? "";
  let body: any = {};
  try { body = await req.json(); } catch { /* corps vide */ }

  try {
    // 1. Webhook RevenueCat
    const hook = Deno.env.get("REVENUECAT_WEBHOOK_AUTH") ?? "";
    if (body?.event && hook && (same(auth, hook) || same(auth, "Bearer " + hook))) {
      const e = body.event;
      const ids = new Set<string>([e.app_user_id, e.original_app_user_id, ...(e.aliases ?? []), ...(e.transferred_to ?? []), ...(e.transferred_from ?? [])].filter((x) => typeof x === "string"));
      const out: Record<string, string> = {};
      for (const id of ids) if (UUID.test(id)) out[id] = await syncUser(sb, id);
      return Response.json({ ok: true, type: e.type, users: out }, { headers: CORS });
    }
    // 2. L'app après un achat : on vérifie la session Supabase, et on ne synchronise QUE ce compte-là.
    if (body?.sync && auth.startsWith("Bearer ")) {
      const { data } = await sb.auth.getUser(auth.slice(7));
      if (!data?.user) return new Response("session invalide", { status: 401, headers: CORS });
      const status = await syncUser(sb, data.user.id);
      return Response.json({ ok: true, status }, { headers: CORS });
    }
    return new Response("non autorisé", { status: 401, headers: CORS });
  } catch (err) {
    // 500 → RevenueCat réessaiera plus tard tout seul
    return new Response(String((err as Error).message ?? err), { status: 500, headers: CORS });
  }
});
