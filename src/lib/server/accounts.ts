import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseBaseUrl } from "@/lib/supabaseUrl";
import { FREE_MINUTES_DEFAULT, PREMIUM_MINUTES_DEFAULT, type Plan, type Usage } from "@/lib/plans";

/**
 * Comptes i minuts al servidor.
 * Variables d'entorn:
 *   NEXT_PUBLIC_SUPABASE_URL        adreça del projecte de Supabase
 *   SUPABASE_SECRET_KEY             clau secreta (service_role). Mai al navegador.
 *   FREE_MONTHLY_MINUTES            minuts gratis al mes (per defecte 30)
 *   PREMIUM_MONTHLY_MINUTES         minuts Premium al mes (per defecte 600)
 * Si no hi ha Supabase configurat, els comptes queden desactivats i no hi ha límit.
 */

let admin: SupabaseClient | null | undefined;

export function accountsEnabled(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SECRET_KEY);
}

/** Client amb la clau secreta (salta les regles RLS). Només per al servidor. */
export function adminClient(): SupabaseClient {
  if (admin === undefined) {
    admin = accountsEnabled()
      ? createClient(supabaseBaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL)!, process.env.SUPABASE_SECRET_KEY!, {
          auth: { persistSession: false, autoRefreshToken: false },
        })
      : null;
  }
  if (!admin) throw new Error("Supabase no està configurat.");
  return admin;
}

function envMinutes(name: string, fallback: number): number {
  const n = Number(process.env[name]);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export function limitSecondsFor(plan: Plan): number {
  return (
    60 *
    (plan === "premium"
      ? envMinutes("PREMIUM_MONTHLY_MINUTES", PREMIUM_MINUTES_DEFAULT)
      : envMinutes("FREE_MONTHLY_MINUTES", FREE_MINUTES_DEFAULT))
  );
}

/** Retorna l'id de l'usuari a partir de la capçalera Authorization: Bearer <token>, o null. */
export async function userFromRequest(request: Request): Promise<string | null> {
  const header = request.headers.get("authorization") ?? "";
  const token = header.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return null;
  const { data, error } = await adminClient().auth.getUser(token);
  if (error || !data.user) return null;
  return data.user.id;
}

/** Premium si paga a Paddle o si té Premium regalat (premium_until) encara vigent. */
export function effectivePlan(
  profile: { plan?: string | null; premium_until?: string | null } | null,
  now = Date.now(),
): Plan {
  if (profile?.plan === "premium") return "premium";
  const until = profile?.premium_until ? Date.parse(profile.premium_until) : NaN;
  return Number.isFinite(until) && until > now ? "premium" : "free";
}

/** Pla, límit de segons i si està blocat, llegits del perfil de l'usuari. */
export async function planOf(userId: string): Promise<{ plan: Plan; limitSeconds: number; blocked: boolean }> {
  const { data, error } = await adminClient()
    .from("profiles")
    .select("plan, minutes_limit, premium_until, blocked")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  const plan = effectivePlan(data);
  const custom = data?.minutes_limit;
  return {
    plan,
    limitSeconds: typeof custom === "number" ? custom * 60 : limitSecondsFor(plan),
    blocked: Boolean(data?.blocked),
  };
}

export async function getUsage(userId: string): Promise<Usage> {
  const db = adminClient();
  const [{ plan, limitSeconds, blocked }, month] = await Promise.all([planOf(userId), db.rpc("current_usage_month")]);
  if (month.error) throw month.error;
  const { data, error } = await db
    .from("usage_months")
    .select("seconds_used")
    .eq("user_id", userId)
    .eq("month", month.data)
    .maybeSingle();
  if (error) throw error;
  return { plan, usedSeconds: Number(data?.seconds_used ?? 0), limitSeconds, ...(blocked ? { blocked } : {}) };
}

/**
 * Reserva segons abans de transcriure. Retorna l'ús nou o null si no hi cap.
 * La comprovació i la suma es fan alhora a la base de dades, així dues peticions
 * simultànies no poden passar-se del límit.
 */
export async function reserveSeconds(userId: string, seconds: number): Promise<Usage | "blocked" | null> {
  const { plan, limitSeconds, blocked } = await planOf(userId);
  if (blocked) return "blocked";
  const { data, error } = await adminClient().rpc("reserve_seconds", {
    p_user: userId,
    p_seconds: Math.round(seconds * 100) / 100,
    p_limit_seconds: limitSeconds,
  });
  if (error) throw error;
  if (data === null) return null;
  return { plan, usedSeconds: Number(data), limitSeconds };
}

/** Apunta cada tros transcrit (per a les estadístiques del panell). Si falla, no para res. */
export async function logTranscription(entry: {
  userId: string | null;
  jobId: string | null;
  seconds: number;
  ok: boolean;
}): Promise<void> {
  const { error } = await adminClient()
    .from("transcriptions")
    .insert({ user_id: entry.userId, job_id: entry.jobId, seconds: Math.round(entry.seconds * 100) / 100, ok: entry.ok });
  if (error) console.error("No s'ha pogut apuntar la transcripció", error);
}

/** Torna els segons si la transcripció ha fallat. */
export async function refundSeconds(userId: string, seconds: number): Promise<void> {
  const { error } = await adminClient().rpc("reserve_seconds", {
    p_user: userId,
    p_seconds: -Math.round(seconds * 100) / 100,
    p_limit_seconds: 0,
  });
  if (error) console.error("No s'han pogut retornar els segons", error);
}

/** Dades de pagament de la persona (per obrir el portal de Paddle). */
export async function billingOf(
  userId: string,
): Promise<{ customerId: string | null; subscriptionId: string | null; status: string | null; periodEnd: string | null }> {
  const { data, error } = await adminClient()
    .from("profiles")
    .select("paddle_customer_id, paddle_subscription_id, subscription_status, current_period_end")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  return {
    customerId: data?.paddle_customer_id ?? null,
    subscriptionId: data?.paddle_subscription_id ?? null,
    status: data?.subscription_status ?? null,
    periodEnd: data?.current_period_end ?? null,
  };
}

/**
 * Desa l'estat d'una subscripció de Paddle al perfil i canvia el pla.
 * Troba la persona pel user_id que enviem al pagament o, si no hi és, per la subscripció.
 * Si arriba un avís més vell que l'últim desat, no fa res (Paddle no garanteix l'ordre).
 * Retorna false si no s'ha trobat cap perfil.
 */
export async function applySubscription(u: {
  userId: string | null;
  customerId: string;
  subscriptionId: string;
  status: string;
  plan: Plan;
  currentPeriodEnd: string | null;
  occurredAt: string;
}): Promise<boolean> {
  const db = adminClient();
  let query = db
    .from("profiles")
    .update({
      plan: u.plan,
      paddle_customer_id: u.customerId,
      paddle_subscription_id: u.subscriptionId,
      subscription_status: u.status,
      current_period_end: u.currentPeriodEnd,
      paddle_updated_at: u.occurredAt,
    })
    .or(`paddle_updated_at.is.null,paddle_updated_at.lte."${u.occurredAt}"`);
  query = u.userId ? query.eq("id", u.userId) : query.eq("paddle_subscription_id", u.subscriptionId);
  const { data, error } = await query.select("id");
  if (error) throw error;
  if (data.length > 0) return true;

  // Cap fila canviada: o no existeix, o l'avís era vell. Mirem quin cas és.
  const lookup = db.from("profiles").select("id");
  const { data: found, error: e2 } = await (u.userId
    ? lookup.eq("id", u.userId)
    : lookup.eq("paddle_subscription_id", u.subscriptionId)
  ).maybeSingle();
  if (e2) throw e2;
  return Boolean(found);
}
