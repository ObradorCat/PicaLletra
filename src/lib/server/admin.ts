import "server-only";
import { accountsEnabled, adminClient } from "@/lib/server/accounts";
import type { PaymentEvent } from "@/lib/server/paddle";

/**
 * Panell d'administració al servidor.
 *   ADMIN_EMAILS   correus que poden entrar al panell, separats per comes. Mai NEXT_PUBLIC_.
 * Cada petició a /api/admin/* comprova el token de la sessió aquí: no n'hi ha prou amb amagar la pàgina.
 */

export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email: string | null | undefined, confirmed: boolean): boolean {
  if (!email || !confirmed) return false;
  return adminEmails().includes(email.trim().toLowerCase());
}

/** Retorna l'id de l'administrador o una Response d'error per tornar directament. */
export async function requireAdmin(request: Request): Promise<{ adminId: string } | Response> {
  if (!accountsEnabled() || adminEmails().length === 0) {
    return Response.json({ error: "El panell no està configurat." }, { status: 404 });
  }
  const token = (request.headers.get("authorization") ?? "").match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return Response.json({ error: "login" }, { status: 401 });
  const { data, error } = await adminClient().auth.getUser(token);
  if (error || !data.user) return Response.json({ error: "login" }, { status: 401 });
  const confirmed = Boolean(data.user.email_confirmed_at);
  if (!isAdminEmail(data.user.email, confirmed)) {
    return Response.json({ error: "No tens accés al panell." }, { status: 403 });
  }
  return { adminId: data.user.id };
}

/** Llegeix el cos JSON d'una petició; retorna {} si no ho és. */
export async function jsonBody(request: Request): Promise<Record<string, unknown>> {
  const body = await request.json().catch(() => null);
  return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : {};
}

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Codi d'influencer: minúscules i números (es fa servir també, en majúscules, com a codi de Paddle). */
export const AFFILIATE_CODE_RE = /^[a-z0-9]{2,32}$/;

export function normalizeAffiliateCode(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const code = value.trim().toLowerCase();
  return AFFILIATE_CODE_RE.test(code) ? code : null;
}

/** Dies durant els quals un compte nou encara pot quedar lligat a un influencer. */
export const REFERRAL_WINDOW_DAYS = 30;

/**
 * Lliga un compte a l'influencer del codi, si el compte és nou, no té ja influencer,
 * l'influencer està actiu i no és el mateix compte. Retorna true si l'ha lligat.
 */
export async function attachReferral(userId: string, code: string, now = Date.now()): Promise<boolean> {
  const db = adminClient();
  const [{ data: affiliate }, { data: profile }] = await Promise.all([
    db.from("affiliates").select("id, user_id, active").eq("code", code).maybeSingle(),
    db.from("profiles").select("referred_by, created_at").eq("id", userId).maybeSingle(),
  ]);
  if (!affiliate?.active || !profile || profile.referred_by) return false;
  if (affiliate.user_id === userId) return false;
  if (now - Date.parse(profile.created_at) > REFERRAL_WINDOW_DAYS * 86_400_000) return false;
  const { data, error } = await db
    .from("profiles")
    .update({ referred_by: affiliate.id, referred_at: new Date(now).toISOString() })
    .eq("id", userId)
    .is("referred_by", null)
    .select("id");
  if (error) throw error;
  return data.length > 0;
}

/** Codi de descompte de Paddle que toca a aquesta persona pel seu influencer (si encara no ha pagat mai). */
export async function referralDiscountFor(userId: string): Promise<string | null> {
  const db = adminClient();
  const { data: profile } = await db
    .from("profiles")
    .select("referred_by, paddle_subscription_id")
    .eq("id", userId)
    .maybeSingle();
  if (!profile?.referred_by || profile.paddle_subscription_id) return null;
  const { data: affiliate } = await db
    .from("affiliates")
    .select("paddle_discount_id, active")
    .eq("id", profile.referred_by)
    .maybeSingle();
  return affiliate?.active && affiliate.paddle_discount_id ? affiliate.paddle_discount_id : null;
}

/**
 * Desa un pagament de Paddle i, si és el primer d'una persona portada per un influencer,
 * suma mesos de Premium gratis al compte de l'influencer. Es pot cridar dos cops amb el
 * mateix avís sense que es dupliqui res.
 */
export async function recordPayment(p: PaymentEvent): Promise<void> {
  const db = adminClient();

  // Qui ha pagat: pel user_id del pagament o per la subscripció.
  let userId = p.userId;
  if (!userId && p.subscriptionId) {
    const { data } = await db.from("profiles").select("id").eq("paddle_subscription_id", p.subscriptionId).maybeSingle();
    userId = data?.id ?? null;
  }

  // Influencer: el del compte o, si no en té, el del codi de descompte que ha fet servir.
  let affiliateId: string | null = null;
  if (userId) {
    const { data } = await db.from("profiles").select("referred_by").eq("id", userId).maybeSingle();
    affiliateId = data?.referred_by ?? null;
  }
  if (!affiliateId && p.discountId) {
    const { data } = await db.from("affiliates").select("id").eq("paddle_discount_id", p.discountId).maybeSingle();
    affiliateId = data?.id ?? null;
    if (affiliateId && userId) {
      await db
        .from("profiles")
        .update({ referred_by: affiliateId, referred_at: p.billedAt })
        .eq("id", userId)
        .is("referred_by", null);
    }
  }

  let firstPayment = false;
  if (p.subscriptionId) {
    const { count } = await db
      .from("payments")
      .select("id", { count: "exact", head: true })
      .eq("subscription_id", p.subscriptionId)
      .neq("id", p.id);
    firstPayment = (count ?? 0) === 0;
  }

  const { data: inserted, error } = await db
    .from("payments")
    .upsert(
      {
        id: p.id,
        user_id: userId,
        subscription_id: p.subscriptionId,
        discount_id: p.discountId,
        affiliate_id: affiliateId,
        currency: p.currency,
        total_cents: p.totalCents,
        net_cents: p.netCents,
        first_payment: firstPayment,
        billed_at: p.billedAt,
      },
      { onConflict: "id", ignoreDuplicates: true },
    )
    .select("id");
  if (error) throw error;
  if (!inserted?.length || !firstPayment || !affiliateId) return; // ja el teníem, o no hi ha premi

  const { data: affiliate } = await db
    .from("affiliates")
    .select("user_id, reward_months, active")
    .eq("id", affiliateId)
    .maybeSingle();
  if (!affiliate?.active || !affiliate.user_id || affiliate.user_id === userId || affiliate.reward_months <= 0) return;
  const { error: e2 } = await db.rpc("add_premium_months", {
    p_user: affiliate.user_id,
    p_months: affiliate.reward_months,
  });
  if (e2) console.error("No s'han pogut sumar els mesos a l'influencer", e2);
}
