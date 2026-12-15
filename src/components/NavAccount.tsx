"use client";

import Link from "next/link";
import { useAccount } from "@/lib/useAccount";

/** Enllaç «Entra» o «El meu compte» a la portada. No surt si els comptes no estan activats. */
export function NavAccount() {
  const account = useAccount();
  if (!account.enabled || account.loading) return null;
  return (
    <Link href={account.session ? "/compte" : "/entra"} className="hover:underline">
      {account.session ? "El meu compte" : "Entra"}
    </Link>
  );
}
