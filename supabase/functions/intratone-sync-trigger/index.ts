// Lance le cron Render « intratone-sync » à la demande d'un admin.
// Secret à définir dans Supabase (Edge Functions, Secrets) : RENDER_API_KEY
import { createClient } from "npm:@supabase/supabase-js@2";

const CRON_ID = "crn-d5sf09c9c44c73eudojg";
// Chaque lancement fait émettre la centrale sur sa ligne mobile : Intratone a menacé de la couper
const MIN_INTERVAL_MS = 10 * 60 * 1000;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return reply({ error: "Méthode non autorisée" }, 405);

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: auth } = await db.auth.getUser(token);
  if (!auth?.user) return reply({ error: "Connexion requise" }, 401);

  const { data: admin, error: roleError } = await db
    .from("user_roles")
    .select("user_id")
    .eq("user_id", auth.user.id)
    .eq("role", "admin")
    .eq("is_disabled", false)
    .limit(1);
  if (roleError) return reply({ error: "Vérification du rôle impossible" }, 500);
  if (!admin.length) return reply({ error: "Réservé aux administrateurs" }, 403);

  const renderKey = Deno.env.get("RENDER_API_KEY");
  if (!renderKey) return reply({ ok: false, reason: "config" });

  const { data: before, error: readError } = await db
    .from("intratone_sync").select("last_requested_at, last_requested_by").eq("id", 1).single();
  if (readError) return reply({ error: "Lecture du dernier lancement impossible" }, 500);

  // Mise à jour conditionnelle : deux clics simultanés ne lancent qu'une synchro
  const now = new Date();
  const { data: claimed, error: claimError } = await db
    .from("intratone_sync")
    .update({ last_requested_at: now.toISOString(), last_requested_by: auth.user.id })
    .eq("id", 1)
    .lte("last_requested_at", new Date(now.getTime() - MIN_INTERVAL_MS).toISOString())
    .select("id");
  if (claimError) return reply({ error: "Enregistrement du lancement impossible" }, 500);
  if (!claimed.length) {
    const last = new Date(before.last_requested_at).getTime();
    return reply({ ok: false, reason: "delay", nextAt: new Date(last + MIN_INTERVAL_MS).toISOString() });
  }

  let status = 0;
  try {
    const res = await fetch(`https://api.render.com/v1/cron-jobs/${CRON_ID}/runs`, {
      method: "POST",
      headers: { Authorization: `Bearer ${renderKey}`, Accept: "application/json" },
      signal: AbortSignal.timeout(15000),
    });
    status = res.status;
    if (res.ok) return reply({ ok: true, nextAt: new Date(now.getTime() + MIN_INTERVAL_MS).toISOString() });
    console.error(`Render HTTP ${status}: ${(await res.text()).slice(0, 300)}`);
  } catch (e) {
    // Réponse perdue : le lancement a pu partir, le délai reste donc appliqué
    console.error(`Render injoignable: ${(e as Error).message}`);
    return reply({ ok: false, reason: "render", status });
  }

  // Refus explicite de Render : rien n'est parti, on rend le créneau
  await db.from("intratone_sync").update(before).eq("id", 1);
  return reply({ ok: false, reason: "render", status });
});
