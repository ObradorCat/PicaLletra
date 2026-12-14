import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { Plan } from "@/lib/plans";

/**
 * Paddle al servidor.
 *   PADDLE_API_KEY          clau de l'API de Paddle (secreta)
 *   PADDLE_WEBHOOK_SECRET   secret del «notification destination» (per comprovar la signatura)
 *   NEXT_PUBLIC_PADDLE_ENV  sandbox o production
 */

/** Màxim de diferència acceptada entre l'hora de l'avís i ara (per evitar reenviaments vells). */
const MAX_SKEW_SECONDS = 5 * 60;

/**
 * Comprova la capçalera Paddle-Signature («ts=...;h1=...»): HMAC-SHA256 de «ts:cos» amb el secret.
 * El cos ha de ser exactament el text rebut, sense tornar-lo a convertir a JSON.
 */
export function verifyPaddleSignature(
  rawBody: string,
  header: string | null,
  secret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): boolean {
  if (!header || !secret) return false;
  const parts = new Map<string, string[]>();
  for (const piece of header.split(";")) {
    const [k, v] = piece.split("=", 2).map((s) => s?.trim());
    if (!k || !v) continue;
    parts.set(k, [...(parts.get(k) ?? []), v]);
  }
  const ts = parts.get("ts")?.[0];
  const signatures = parts.get("h1") ?? [];
  if (!ts || !/^\d+$/.test(ts) || signatures.length === 0) return false;
  if (Math.abs(nowSeconds - Number(ts)) > MAX_SKEW_SECONDS) return false;

  const expected = createHmac("sha256", secret).update(`${ts}:${rawBody}`).digest();
  return signatures.some((sig) => {
    if (!/^[0-9a-f]+$/i.test(sig)) return false;
    const got = Buffer.from(sig, "hex");
    return got.length === expected.length && timingSafeEqual(got, expected);
  });
}

/** Estat de la subscripció a Paddle → pla a Picalletra. */
export function planForStatus(status: string | null | undefined): Plan {
  // past_due: Paddle encara està intentant cobrar; mantenim el Premium mentre ho prova.
  return status === "active" || status === "trialing" || status === "past_due" ? "premium" : "free";
}

export interface SubscriptionUpdate {
  userId: string | null;
  customerId: string;
  subscriptionId: string;
  status: string;
  plan: Plan;
  currentPeriodEnd: string | null;
  occurredAt: string;
}

/** Treu el que ens cal d'un avís «subscription.*» de Paddle. Retorna null si no és d'aquest tipus. */
export function parseSubscriptionEvent(event: unknown): SubscriptionUpdate | null {
  if (!event || typeof event !== "object") return null;
  const e = event as {
    event_type?: string;
    occurred_at?: string;
    data?: {
      id?: string;
      status?: string;
      customer_id?: string;
      custom_data?: { user_id?: unknown } | null;
      current_billing_period?: { ends_at?: string } | null;
    };
  };
  if (!e.event_type?.startsWith("subscription.") || !e.data?.id || !e.data.customer_id || !e.data.status) {
    return null;
  }
  const userId = e.data.custom_data?.user_id;
  return {
    userId: typeof userId === "string" && /^[0-9a-f-]{36}$/i.test(userId) ? userId : null,
    customerId: e.data.customer_id,
    subscriptionId: e.data.id,
    status: e.data.status,
    plan: planForStatus(e.data.status),
    currentPeriodEnd: e.data.current_billing_period?.ends_at ?? null,
    occurredAt: isoOrNow(e.occurred_at),
  };
}

function isoOrNow(value: string | undefined): string {
  const t = value ? Date.parse(value) : NaN;
  return new Date(Number.isFinite(t) ? t : Date.now()).toISOString();
}

function apiBase(): string {
  return process.env.NEXT_PUBLIC_PADDLE_ENV === "production"
    ? "https://api.paddle.com"
    : "https://sandbox-api.paddle.com";
}

export function paddleServerEnabled(): boolean {
  return Boolean(process.env.PADDLE_API_KEY && process.env.PADDLE_WEBHOOK_SECRET);
}

/** Enllaç d'un sol ús al portal de Paddle (canviar targeta, factures, cancel·lar). */
export async function portalUrl(customerId: string, subscriptionId: string | null): Promise<string> {
  const res = await fetch(`${apiBase()}/customers/${encodeURIComponent(customerId)}/portal-sessions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.PADDLE_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(subscriptionId ? { subscription_ids: [subscriptionId] } : {}),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Paddle portal: ${res.status} ${await res.text()}`);
  const json = (await res.json()) as { data?: { urls?: { general?: { overview?: string } } } };
  const url = json.data?.urls?.general?.overview;
  if (!url) throw new Error("Paddle no ha tornat l'enllaç del portal.");
  return url;
}
