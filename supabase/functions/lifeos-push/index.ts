// LifeOS XP · envoie la notification du soir. Appelée chaque heure par Supabase Cron.
// À déployer avec « Verify JWT » DÉSACTIVÉ : sans paramètre, elle n'envoie que les notifications dues (une fois par jour max) ;
// avec ?test=<endpoint>, elle n'envoie qu'à cet abonnement (bouton « Tester » de l'appli).
// Les clés VAPID sont créées ici au premier lancement et restent dans la base (jamais affichées).
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const MESSAGES = [
  { title: "⚔️ Ton Boss t'attend", body: "Check-in du soir : 2 minutes, +300 XP." },
  { title: "🔥 Garde ta flamme", body: "2 minutes pour faire le point et frapper ton Boss." },
  { title: "🎯 Ta kill list du jour", body: "Coche ce que tu as fait et note ce que tu as gagné." },
];
const TRIAL_J5 = { title: "⏳ Ton essai Premium finit dans 2 jours", body: "Ensuite, tu gardes gratuitement tes niveaux, ta kill list et le check-in. Rien n'est prélevé." };

function localParts(tz: string, now: Date) {
  try {
    const f = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hour12: false });
    const p = Object.fromEntries(f.formatToParts(now).map((x) => [x.type, x.value]));
    return { day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) % 24 };
  } catch {
    return localParts("UTC", now);
  }
}

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, GET, OPTIONS", "Access-Control-Allow-Headers": "content-type, authorization, apikey, x-client-info" };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  let { data: cfg } = await sb.from("lifeos_push_config").select("public_key, private_key").eq("id", 1).maybeSingle();
  if (!cfg?.public_key || !cfg?.private_key) {
    const k = webpush.generateVAPIDKeys();
    await sb.from("lifeos_push_config").upsert({ id: 1, public_key: k.publicKey, private_key: k.privateKey });
    cfg = { public_key: k.publicKey, private_key: k.privateKey };
  }
  webpush.setVapidDetails("mailto:raphaelbalaka9@gmail.com", cfg.public_key, cfg.private_key);

  // ?test=<endpoint> : envoie tout de suite à CET abonnement seulement (pour vérifier)
  const test = new URL(req.url).searchParams.get("test");
  const now = new Date();
  const { data: subs } = await sb.from("lifeos_push").select("*").eq("enabled", true);
  let sent = 0, disabled = 0, skipped = 0;
  for (const s of subs ?? []) {
    const lp = localParts(s.tz, now);
    if (test ? s.endpoint !== test : (lp.hour !== s.hour || s.last_sent === lp.day)) { skipped++; continue; }
    // Jour 5 de l'essai Premium : ce rappel remplace le message du soir (toujours une seule notification par jour).
    const trialDay = s.trial_start ? Math.round((Date.parse(lp.day) - Date.parse(s.trial_start)) / 864e5) + 1 : 0;
    const msg = trialDay === 5 ? TRIAL_J5 : MESSAGES[(now.getUTCDate() + sent) % MESSAGES.length];
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ ...msg, url: "./?ci=1" }), { TTL: 3600 });
      sent++;
      if (!test) await sb.from("lifeos_push").update({ last_sent: lp.day }).eq("endpoint", s.endpoint);
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) { await sb.from("lifeos_push").update({ enabled: false }).eq("endpoint", s.endpoint); disabled++; }
    }
  }
  return Response.json(test ? { ok: true, sent } : { ok: true, ready: true, sent, disabled, skipped, total: (subs ?? []).length }, { headers: CORS });
});
