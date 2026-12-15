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

function adminClient(): SupabaseClient {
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

/** Pla i límit de segons de l'usuari, llegits del seu perfil. */
async function planOf(userId: string): Promise<{ plan: Plan; limitSeconds: number }> {
  const { data, error } = await adminClient()
    .from("profiles")
    .select("plan, minutes_limit")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  const plan: Plan = data?.plan === "premium" ? "premium" : "free";
  const custom = data?.minutes_limit;
  return { plan, limitSeconds: typeof custom === "number" ? custom * 60 : limitSecondsFor(plan) };
}

export async function getUsage(userId: string): Promise<Usage> {
  const db = adminClient();
  const [{ plan, limitSeconds }, month] = await Promise.all([planOf(userId), db.rpc("current_usage_month")]);
  if (month.error) throw month.error;
  const { data, error } = await db
    .from("usage_months")
    .select("seconds_used")
    .eq("user_id", userId)
    .eq("month", month.data)
    .maybeSingle();
  if (error) throw error;
  return { plan, usedSeconds: Number(data?.seconds_used ?? 0), limitSeconds };
}

/**
 * Reserva segons abans de transcriure. Retorna l'ús nou o null si no hi cap.
 * La comprovació i la suma es fan alhora a la base de dades, així dues peticions
 * simultànies no poden passar-se del límit.
 */
export async function reserveSeconds(userId: string, seconds: number): Promise<Usage | null> {
  const { plan, limitSeconds } = await planOf(userId);
  const { data, error } = await adminClient().rpc("reserve_seconds", {
    p_user: userId,
    p_seconds: Math.round(seconds * 100) / 100,
    p_limit_seconds: limitSeconds,
  });
  if (error) throw error;
  if (data === null) return null;
  return { plan, usedSeconds: Number(data), limitSeconds };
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
