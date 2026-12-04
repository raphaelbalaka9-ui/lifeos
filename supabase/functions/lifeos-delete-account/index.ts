// LifeOS XP · « Supprimer mon compte » (Paramètres). Exigé par Apple (règle 5.1.1(v)).
// Supprime le compte Supabase de la personne connectée ET toutes ses données :
//   - par cascade (clé étrangère « on delete cascade » vers auth.users) : lifeos_sync, lifeos_profiles, lifeos_friends (dans les 2 sens),
//     lifeos_blocks, lifeos_apple_subs, lifeos_push (lignes liées au compte) ; les signalements faits par la personne deviennent anonymes ;
//   - à la main ici : lifeos_subscriptions (Polar, rangé par e-mail) et la notification de cet appareil (si elle n'était pas liée au compte).
// La clé service_role n'existe QUE côté serveur (variable fournie par Supabase) : jamais dans l'app.
// À déployer avec « Verify JWT » ACTIVÉ (seule une personne connectée peut appeler) : on revérifie la session ici quand même.
// Attention : supprimer le compte n'arrête PAS un abonnement Apple ou Polar (l'app le dit avant de confirmer).
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "content-type, authorization, apikey, x-client-info" };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return new Response("méthode refusée", { status: 405, headers: CORS });
  const auth = req.headers.get("authorization") ?? "";
  if (!auth.startsWith("Bearer ")) return new Response("non connecté", { status: 401, headers: CORS });

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data, error } = await sb.auth.getUser(auth.slice(7));
  const user = data?.user;
  if (error || !user) return new Response("session invalide", { status: 401, headers: CORS });

  let body: { push_endpoint?: string | null } = {};
  try { body = await req.json(); } catch { /* corps vide */ }

  const steps: Record<string, string> = {};
  const run = async (name: string, p: PromiseLike<{ error: { message: string } | null }>) => { const r = await p; steps[name] = r.error ? "erreur : " + r.error.message : "ok"; };

  // 1. Données qui ne sont pas liées au compte par une clé étrangère
  if (user.email) await run("abonnement Polar", sb.from("lifeos_subscriptions").delete().eq("email", user.email.toLowerCase()));
  const ep = typeof body.push_endpoint === "string" ? body.push_endpoint : "";
  if (ep) await run("notification de l'appareil", sb.from("lifeos_push").delete().in("endpoint", [ep, ep.toLowerCase()]));
  // 2. Le compte lui-même : la base efface le reste en cascade
  const del = await sb.auth.admin.deleteUser(user.id);
  if (del.error) return Response.json({ ok: false, error: del.error.message, steps }, { status: 500, headers: CORS });
  return Response.json({ ok: true, steps }, { headers: CORS });
});
