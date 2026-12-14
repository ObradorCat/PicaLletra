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

async function paddleApi<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(`${apiBase()}${path}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${process.env.PADDLE_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
  });
  const json = (await res.json().catch(() => ({}))) as { data?: T; error?: { detail?: string; code?: string } };
  if (!res.ok || json.data === undefined) {
    throw new PaddleError(json.error?.detail ?? `Paddle ${res.status}`, res.status, json.error?.code);
  }
  return json.data;
}

export class PaddleError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
  ) {
    super(message);
  }
}

/** Codi de descompte de Paddle, només amb el que mostrem al panell. */
export interface Discount {
  id: string;
  status: "active" | "archived";
  code: string | null;
  description: string;
  type: "percentage" | "flat" | "flat_per_seat";
  amount: string;
  currency_code: string | null;
  recur: boolean;
  maximum_recurring_intervals: number | null;
  usage_limit: number | null;
  times_used: number;
  expires_at: string | null;
  enabled_for_checkout: boolean;
  custom_data: Record<string, unknown> | null;
  created_at: string;
}

export interface NewDiscount {
  code: string;
  description: string;
  /** Percentatge (1-100) o euros, segons el tipus. */
  type: "percentage" | "flat";
  amount: number;
  /** Quants cobraments té descompte: 1 = només el primer; null = sempre. */
  months: number | null;
  usageLimit: number | null;
  expiresAt: string | null;
  customData?: Record<string, string>;
}

/** Valida i converteix un descompte nou al format de Paddle. Llança un Error amb el motiu si no és vàlid. */
export function discountPayload(d: NewDiscount): Record<string, unknown> {
  const code = d.code.trim().toUpperCase();
  if (!/^[A-Z0-9]{2,32}$/.test(code)) throw new Error("El codi només pot tenir lletres i números (2-32).");
  if (!d.description.trim()) throw new Error("Falta una descripció.");
  if (d.type === "percentage" && !(d.amount > 0 && d.amount <= 100)) throw new Error("El percentatge ha de ser entre 1 i 100.");
  if (d.type === "flat" && !(d.amount > 0 && d.amount <= 1000)) throw new Error("L'import ha de ser més gran que 0.");
  if (d.months !== null && !(Number.isInteger(d.months) && d.months >= 1 && d.months <= 36)) {
    throw new Error("Els mesos han de ser entre 1 i 36.");
  }
  if (d.usageLimit !== null && !(Number.isInteger(d.usageLimit) && d.usageLimit >= 1)) {
    throw new Error("El límit d'usos ha de ser un número sencer.");
  }
  if (d.expiresAt !== null && !Number.isFinite(Date.parse(d.expiresAt))) throw new Error("La data no és vàlida.");

  // months = 1 → només el primer pagament; > 1 → recurrent aquests cops; null → per sempre.
  const recur = d.months === null || d.months > 1;
  return {
    code,
    description: d.description.trim().slice(0, 500),
    type: d.type,
    amount: d.type === "percentage" ? String(d.amount) : String(Math.round(d.amount * 100)),
    currency_code: d.type === "flat" ? "EUR" : null,
    enabled_for_checkout: true,
    recur,
    maximum_recurring_intervals: recur ? d.months : null,
    usage_limit: d.usageLimit,
    expires_at: d.expiresAt ? new Date(d.expiresAt).toISOString() : null,
    custom_data: d.customData ?? null,
  };
}

export async function listDiscounts(): Promise<Discount[]> {
  return paddleApi<Discount[]>("/discounts?status=active,archived&per_page=200&order_by=created_at[DESC]");
}

export async function createDiscount(d: NewDiscount): Promise<Discount> {
  return paddleApi<Discount>("/discounts", { method: "POST", body: discountPayload(d) });
}

export async function setDiscountStatus(id: string, status: "active" | "archived"): Promise<Discount> {
  if (!/^dsc_[a-z0-9]+$/.test(id)) throw new Error("Id de descompte no vàlid.");
  return paddleApi<Discount>(`/discounts/${id}`, { method: "PATCH", body: { status } });
}

/** Pagament completat (avís transaction.completed), amb el que necessitem per a estadístiques i influencers. */
export interface PaymentEvent {
  id: string;
  userId: string | null;
  subscriptionId: string | null;
  discountId: string | null;
  currency: string;
  totalCents: number;
  netCents: number;
  billedAt: string;
}

export function parseTransactionEvent(event: unknown): PaymentEvent | null {
  if (!event || typeof event !== "object") return null;
  const e = event as {
    event_type?: string;
    occurred_at?: string;
    data?: {
      id?: string;
      subscription_id?: string | null;
      discount_id?: string | null;
      currency_code?: string;
      billed_at?: string | null;
      custom_data?: { user_id?: unknown } | null;
      details?: { totals?: { total?: string; tax?: string } } | null;
    };
  };
  if (e.event_type !== "transaction.completed" || !e.data?.id || !e.data.currency_code) return null;
  const total = Number(e.data.details?.totals?.total ?? NaN);
  const tax = Number(e.data.details?.totals?.tax ?? 0);
  if (!Number.isFinite(total)) return null;
  const userId = e.data.custom_data?.user_id;
  return {
    id: e.data.id,
    userId: typeof userId === "string" && /^[0-9a-f-]{36}$/i.test(userId) ? userId : null,
    subscriptionId: e.data.subscription_id ?? null,
    discountId: e.data.discount_id ?? null,
    currency: e.data.currency_code,
    totalCents: Math.round(total),
    netCents: Math.round(total - (Number.isFinite(tax) ? tax : 0)),
    billedAt: isoOrNow(e.data.billed_at ?? e.occurred_at),
  };
}
