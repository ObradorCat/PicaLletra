"use client";

import Link from "next/link";
import { LoginForm } from "@/components/LoginForm";
import { PremiumBox } from "@/components/PremiumBox";
import { UsageMeter } from "@/components/UsageMeter";
import { useAccount } from "@/lib/useAccount";
import { useIsAdmin } from "@/lib/useIsAdmin";

export function AccountPanel() {
  const account = useAccount();
  const isAdmin = useIsAdmin(account.session?.access_token);

  if (account.loading) return <p className="text-tinta/70">Carregant…</p>;
  if (!account.session) return <LoginForm next="/compte" />;

  return (
    <div className="space-y-5">
      <p className="text-tinta/80">
        Has entrat com a <strong className="break-all">{account.email}</strong>.
      </p>
      {account.usage?.blocked && (
        <p className="rounded-2xl border-2 border-tinta bg-bitxo/20 p-3 text-sm font-semibold">
          Aquest compte està blocat i ara no pot transcriure. Escriu-nos si creus que és un error.
        </p>
      )}
      <div className="rounded-2xl border-2 border-tinta bg-white p-4">
        <p className="mb-2 text-sm font-semibold">
          Pla {account.usage?.plan === "premium" ? "Premium" : "gratis"}
        </p>
        {account.usage ? <UsageMeter usage={account.usage} /> : <p className="text-sm text-tinta/70">Carregant minuts…</p>}
        <p className="mt-2 text-xs text-tinta/70">Els minuts es renoven el dia 1 de cada mes.</p>
      </div>
      <PremiumBox account={account} />
      <div className="flex flex-wrap gap-2">
        <Link href="/editor" className="pl-btn pl-btn-mel">
          Ves a l&apos;editor
        </Link>
        {isAdmin && (
          <Link href="/admin" className="pl-btn">
            Panell d&apos;admin
          </Link>
        )}
        <button type="button" onClick={account.signOut} className="pl-btn">
          Surt
        </button>
      </div>
    </div>
  );
}
