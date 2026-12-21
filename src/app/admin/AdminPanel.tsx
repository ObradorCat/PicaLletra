"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LoginForm } from "@/components/LoginForm";
import { Logo } from "@/components/Logo";
import { useAccount } from "@/lib/useAccount";
import { useAdminApi } from "./api";
import { Discounts } from "./Discounts";
import { Influencers } from "./Influencers";
import { Overview } from "./Overview";
import { Users } from "./Users";

const TABS = [
  { id: "resum", label: "Resum" },
  { id: "usuaris", label: "Usuaris" },
  { id: "descomptes", label: "Codis de descompte" },
  { id: "influencers", label: "Influencers" },
] as const;
type Tab = (typeof TABS)[number]["id"];

export function AdminPanel() {
  const account = useAccount();
  const [tab, setTab] = useState<Tab>("resum");

  let content: React.ReactNode;
  if (!account.enabled) content = <Notice>Els comptes encara no estan configurats (falta Supabase).</Notice>;
  else if (account.loading) content = <Notice>Carregant…</Notice>;
  else if (!account.session)
    content = (
      <div className="pl-card mx-auto max-w-md p-6">
        <LoginForm next="/admin" />
      </div>
    );
  else
    content = (
      <Gate token={account.session.access_token}>
        <nav className="mb-5 flex flex-wrap gap-2" aria-label="Seccions del panell">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`pl-chip ${tab === t.id ? "bg-mel" : "bg-paper"}`}
              aria-pressed={tab === t.id}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>
        <Section tab={tab} token={account.session.access_token} />
      </Gate>
    );

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between gap-3 border-b-[3px] border-tinta px-4 py-3 lg:px-6">
        <Logo />
        <div className="flex items-center gap-3 text-sm font-semibold">
          <span className="rounded-full border-2 border-tinta bg-mel px-3 py-1">Admin</span>
          <Link href="/compte" className="hover:underline">
            El meu compte
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 lg:px-6">{content}</main>
    </div>
  );
}

function Section({ tab, token }: { tab: Tab; token: string }) {
  const api = useAdminApi(token);
  if (tab === "usuaris") return <Users api={api} />;
  if (tab === "descomptes") return <Discounts api={api} />;
  if (tab === "influencers") return <Influencers api={api} />;
  return <Overview api={api} />;
}

/** Comprova al servidor que aquesta sessió és d'un administrador abans d'ensenyar res. */
function Gate({ token, children }: { token: string; children: React.ReactNode }) {
  const [state, setState] = useState<"loading" | "ok" | "no">("loading");
  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/me", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" })
      .then((r) => r.json())
      .then((d) => !cancelled && setState(d.admin === true ? "ok" : "no"))
      .catch(() => !cancelled && setState("no"));
    return () => {
      cancelled = true;
    };
  }, [token]);
  if (state === "loading") return <Notice>Comprovant l&apos;accés…</Notice>;
  if (state === "no") return <Notice>Aquest compte no té accés al panell.</Notice>;
  return <>{children}</>;
}

function Notice({ children }: { children: React.ReactNode }) {
  return <div className="pl-card mx-auto max-w-md p-6 text-center font-semibold">{children}</div>;
}
