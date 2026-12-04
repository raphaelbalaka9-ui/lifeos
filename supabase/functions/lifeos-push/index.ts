// LifeOS XP · envoie la notification du soir, sur le web (Web Push) ET sur iPhone (APNs). Appelée chaque heure par Supabase Cron.
// À déployer avec « Verify JWT » DÉSACTIVÉ : sans paramètre, elle n'envoie que les notifications dues (une fois par jour max) ;
// avec ?test=<endpoint>, elle n'envoie qu'à cet abonnement (bouton « Tester » de l'appli).
// Web : les clés VAPID sont créées ici au premier lancement et restent dans la base (jamais affichées).
// iPhone : secrets à ajouter dans Supabase → Edge Functions → Secrets (JAMAIS dans le code ni dans Git) :
//   APNS_KEY_P8    = contenu complet du fichier AuthKey_XXXXXXXXXX.p8 (avec les lignes BEGIN/END PRIVATE KEY)
//   APNS_KEY_ID    = les 10 caractères de la clé (Key ID)
//   APNS_TEAM_ID   = l'identifiant d'équipe Apple (Team ID, 10 caractères)
//   APNS_BUNDLE_ID = com.lifeosxp.app
//   APNS_ENV       = production   (TestFlight et l'App Store = production ; « sandbox » seulement pour une app lancée depuis Xcode)
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const MESSAGES = [
  { title: "⚔️ Ton Boss t'attend", body: "Check-in du soir : 2 minutes, +300 XP." },
  { title: "🔥 Garde ta flamme", body: "2 minutes pour faire le point et frapper ton Boss." },
  { title: "🎯 Ta kill list du jour", body: "Coche ce que tu as fait et note ce que tu as gagné." },
];
// Essai web (sans carte) : rien n'est prélevé. Essai Apple : l'abonnement démarre tout seul, il faut le dire clairement.
const TRIAL_J5_WEB = { title: "⏳ Ton essai Premium finit dans 2 jours", body: "Ensuite, tu gardes gratuitement tes niveaux, ta kill list et le check-in. Rien n'est prélevé." };
const TRIAL_J5_IOS = { title: "⏳ Ton essai Premium finit dans 2 jours", body: "Sans action de ta part, l'abonnement démarre. Pour l'arrêter : Réglages → ton nom → Abonnements." };

function localParts(tz: string, now: Date) {
  try {
    const f = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hour12: false });
    const p = Object.fromEntries(f.formatToParts(now).map((x) => [x.type, x.value]));
    return { day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) % 24 };
  } catch {
    return localParts("UTC", now);
  }
}

// ---------- APNs (notifications Apple) ----------
const b64url = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
let apnsJwt: { token: string; at: number } | null = null;
async function apnsToken(): Promise<string | null> {
  const p8 = Deno.env.get("APNS_KEY_P8"), kid = Deno.env.get("APNS_KEY_ID"), team = Deno.env.get("APNS_TEAM_ID");
  if (!p8 || !kid || !team) return null;
  // Apple accepte le même jeton pendant 1 h ; on le renouvelle toutes les 40 min.
  if (apnsJwt && Date.now() - apnsJwt.at < 40 * 60e3) return apnsJwt.token;
  const der = Uint8Array.from(atob(p8.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "")), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const enc = new TextEncoder();
  const head = b64url(enc.encode(JSON.stringify({ alg: "ES256", kid })));
  const body = b64url(enc.encode(JSON.stringify({ iss: team, iat: Math.floor(Date.now() / 1000) })));
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(`${head}.${body}`));
  apnsJwt = { token: `${head}.${body}.${b64url(sig)}`, at: Date.now() };
  return apnsJwt.token;
}
// Renvoie le code HTTP d'Apple (200 = envoyé ; 410, ou 400 BadDeviceToken = jeton mort).
async function sendApns(deviceToken: string, msg: { title: string; body: string }): Promise<{ status: number; reason?: string }> {
  const token = await apnsToken();
  if (!token) return { status: 0, reason: "secrets APNs manquants" };
  const host = (Deno.env.get("APNS_ENV") || "production") === "sandbox" ? "api.sandbox.push.apple.com" : "api.push.apple.com";
  const res = await fetch(`https://${host}/3/device/${deviceToken}`, {
    method: "POST",
    headers: {
      authorization: `bearer ${token}`,
      "apns-topic": Deno.env.get("APNS_BUNDLE_ID") || "com.lifeosxp.app",
      "apns-push-type": "alert",
      "apns-priority": "10",
      "apns-expiration": String(Math.floor(Date.now() / 1000) + 3600),
      "content-type": "application/json",
    },
    body: JSON.stringify({ aps: { alert: { title: msg.title, body: msg.body }, sound: "default", "thread-id": "lifeos-checkin" }, url: "./?ci=1" }),
  });
  let reason: string | undefined;
  if (res.status !== 200) { try { reason = (await res.json()).reason; } catch { /* réponse vide */ } } else { await res.body?.cancel(); }
  return { status: res.status, reason };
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
  let test = new URL(req.url).searchParams.get("test");
  if (test && test.startsWith("apns:")) test = test.toLowerCase();
  const now = new Date();
  const { data: subs } = await sb.from("lifeos_push").select("*").eq("enabled", true);
  let sent = 0, disabled = 0, skipped = 0, failed = 0;
  for (const s of subs ?? []) {
    const lp = localParts(s.tz, now);
    if (test ? s.endpoint !== test : (lp.hour !== s.hour || s.last_sent === lp.day)) { skipped++; continue; }
    const ios = s.platform === "ios" || String(s.endpoint).startsWith("apns:");
    // Jour 5 de l'essai Premium : ce rappel remplace le message du soir (toujours une seule notification par jour).
    const trialDay = s.trial_start ? Math.round((Date.parse(lp.day) - Date.parse(s.trial_start)) / 864e5) + 1 : 0;
    const msg = trialDay === 5 ? (ios ? TRIAL_J5_IOS : TRIAL_J5_WEB) : MESSAGES[(now.getUTCDate() + sent) % MESSAGES.length];
    let dead = false, ok = false;
    try {
      if (ios) {
        const r = await sendApns(String(s.endpoint).slice(5), msg);
        ok = r.status === 200;
        dead = r.status === 410 || (r.status === 400 && (r.reason === "BadDeviceToken" || r.reason === "DeviceTokenNotForTopic"));
      } else {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ ...msg, url: "./?ci=1" }), { TTL: 3600 });
        ok = true;
      }
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      dead = code === 404 || code === 410;
    }
    if (ok) {
      sent++;
      if (!test) await sb.from("lifeos_push").update({ last_sent: lp.day }).eq("endpoint", s.endpoint);
    } else if (dead) {
      await sb.from("lifeos_push").update({ enabled: false }).eq("endpoint", s.endpoint);
      disabled++;
    } else failed++;
  }
  return Response.json(test ? { ok: true, sent } : { ok: true, ready: true, sent, disabled, failed, skipped, total: (subs ?? []).length }, { headers: CORS });
});
