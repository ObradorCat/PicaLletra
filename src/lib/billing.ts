/**
 * Premium amb Paddle: configuració que pot llegir el navegador.
 * Tot queda amagat fins que NEXT_PUBLIC_PREMIUM_ENABLED=1 i hi ha les claus de Paddle.
 *
 *   NEXT_PUBLIC_PREMIUM_ENABLED        1 per ensenyar el Premium (interruptor)
 *   NEXT_PUBLIC_PADDLE_ENV             sandbox (proves) o production
 *   NEXT_PUBLIC_PADDLE_CLIENT_TOKEN    «client-side token» de Paddle (és públic)
 *   NEXT_PUBLIC_PADDLE_PRICE_MONTHLY   id del preu mensual (pri_...)
 *   NEXT_PUBLIC_PADDLE_PRICE_YEARLY    id del preu anual (pri_...)
 */

export type BillingPeriod = "monthly" | "yearly";

/** Preus decidits (amb IVA). Només per ensenyar-los: el preu de veritat és el de Paddle. */
export const PREMIUM_PRICES: Record<BillingPeriod, { label: string; note: string }> = {
  monthly: { label: "4,99 € al mes", note: "Cancel·les quan vulguis" },
  yearly: { label: "49 € l'any", note: "2 mesos de regal" },
};

export interface BillingConfig {
  environment: "sandbox" | "production";
  clientToken: string;
  priceIds: Record<BillingPeriod, string>;
}

/** Retorna la configuració de Paddle si el Premium està encès i complet; si no, null. */
export function billingConfig(): BillingConfig | null {
  // Cal escriure cada variable sencera perquè Next.js les posi al codi del navegador.
  const enabled = process.env.NEXT_PUBLIC_PREMIUM_ENABLED === "1";
  const clientToken = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN ?? "";
  const monthly = process.env.NEXT_PUBLIC_PADDLE_PRICE_MONTHLY ?? "";
  const yearly = process.env.NEXT_PUBLIC_PADDLE_PRICE_YEARLY ?? "";
  if (!enabled || !clientToken || !monthly || !yearly) return null;
  return {
    environment: process.env.NEXT_PUBLIC_PADDLE_ENV === "production" ? "production" : "sandbox",
    clientToken,
    priceIds: { monthly, yearly },
  };
}
