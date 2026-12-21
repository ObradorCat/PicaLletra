"use client";

import { useEffect, useRef, useState } from "react";
import type { Paddle } from "@paddle/paddle-js";
import { billingConfig, PREMIUM_PRICES, type BillingPeriod } from "@/lib/billing";
import type { Account } from "@/lib/useAccount";

/**
 * Caixa del Premium a «El meu compte». No surt res si el Premium no està encès.
 * Gratis: botons per pagar amb Paddle. Premium: enllaç per gestionar la subscripció.
 */
export function PremiumBox({ account }: { account: Account }) {
  const config = billingConfig();
  const [paddle, setPaddle] = useState<Paddle | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const waiting = useRef<number | null>(null);
  const { refreshUsage } = account;

  const isPremium = account.usage?.plan === "premium";

  useEffect(() => {
    if (!config || isPremium) return;
    let cancelled = false;
    import("@paddle/paddle-js").then(({ initializePaddle }) =>
      initializePaddle({
        environment: config.environment,
        token: config.clientToken,
        eventCallback: (e) => {
          if (e.name !== "checkout.completed") return;
          setMessage("Pagament fet! Activant el Premium…");
          // El Premium s'activa quan arriba l'avís de Paddle al servidor: anem mirant uns segons.
          let tries = 0;
          waiting.current = window.setInterval(() => {
            tries += 1;
            void refreshUsage();
            if (tries >= 10 && waiting.current) window.clearInterval(waiting.current);
          }, 2000);
        },
      }).then((p) => {
        if (!cancelled && p) setPaddle(p);
      }),
    );
    return () => {
      cancelled = true;
      if (waiting.current) window.clearInterval(waiting.current);
    };
    // config és estable (ve de variables d'entorn)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPremium, refreshUsage]);

  useEffect(() => {
    if (isPremium && waiting.current) {
      window.clearInterval(waiting.current);
      waiting.current = null;
      setMessage("Ja ets Premium. Gràcies per fer-ho possible!");
    }
  }, [isPremium]);

  if (!config || !account.session || !account.usage) return null;

  function buy(period: BillingPeriod) {
    if (!paddle || !config || !account.session) return;
    paddle.Checkout.open({
      items: [{ priceId: config.priceIds[period], quantity: 1 }],
      customer: account.email ? { email: account.email } : undefined,
      customData: { user_id: account.session.user.id },
      // Si ha vingut d'un influencer, el seu descompte ja surt aplicat.
      ...(account.discountId ? { discountId: account.discountId } : {}),
      settings: { displayMode: "overlay", theme: "light" },
    });
  }

  async function openPortal() {
    if (!account.session) return;
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/billing/portal", {
        method: "POST",
        headers: { Authorization: `Bearer ${account.session.access_token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.url) window.location.href = data.url;
      else setMessage(data.error ?? "No s'ha pogut obrir. Torna-ho a provar.");
    } finally {
      setBusy(false);
    }
  }

  if (isPremium) {
    return (
      <div className="rounded-2xl border-2 border-tinta bg-white p-4">
        <p className="text-sm font-semibold">Ets Premium</p>
        <p className="mt-1 text-sm text-tinta/80">10 hores al mes, estils i fonts extra.</p>
        <button type="button" onClick={openPortal} disabled={busy} className="pl-btn mt-3">
          {busy ? "Obrint…" : "Gestiona la subscripció"}
        </button>
        <p className="mt-2 text-xs text-tinta/70">Canvia la targeta, mira les factures o cancel·la.</p>
        {message && <p className="mt-2 text-sm">{message}</p>}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border-2 border-tinta bg-mel/30 p-4">
      <p className="text-sm font-semibold">Fes-te Premium</p>
      <ul className="mt-1 list-disc pl-5 text-sm text-tinta/80">
        <li>10 hores de vídeo al mes (ara en tens 30 minuts)</li>
        <li>Estils i fonts extra</li>
        <li>Sense marca d&apos;aigua, com sempre</li>
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        {(["monthly", "yearly"] as const).map((period) => (
          <button
            key={period}
            type="button"
            onClick={() => buy(period)}
            disabled={!paddle}
            className={`pl-btn ${period === "yearly" ? "pl-btn-mel" : ""}`}
          >
            {PREMIUM_PRICES[period].label}
            <span className="ml-1 text-xs font-normal">· {PREMIUM_PRICES[period].note}</span>
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-tinta/70">
        El pagament el gestiona Paddle, que és qui et fa la factura. IVA inclòs.
      </p>
      {message && <p className="mt-2 text-sm font-semibold">{message}</p>}
    </div>
  );
}
