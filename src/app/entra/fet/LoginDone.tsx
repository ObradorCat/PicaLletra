"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

/** Aquí torna l'enllaç del correu (o Google). Supabase llegeix la sessió de l'adreça i tornem on érem. */
export function LoginDone() {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const sb = supabase();
    const params = new URLSearchParams(window.location.search);
    const raw = params.get("next") ?? "/editor";
    const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/editor";
    const hash = new URLSearchParams(window.location.hash.slice(1));
    if (!sb || params.get("error") || hash.get("error")) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- error que ve de l'adreça
      setFailed(true);
      return;
    }
    const go = () => window.location.replace(next);
    const { data } = sb.auth.onAuthStateChange((_e, session) => session && go());
    sb.auth.getSession().then(({ data: d }) => (d.session ? go() : null));
    const timer = setTimeout(() => setFailed(true), 8000);
    return () => {
      clearTimeout(timer);
      data.subscription.unsubscribe();
    };
  }, []);

  if (failed) {
    return (
      <div role="alert">
        <p className="text-tinta/80">
          Aquest enllaç ja no funciona: pot ser que hagi caducat o que ja l&apos;hagis fet servir. Demana&apos;n un
          de nou.
        </p>
        <Link href="/entra" className="pl-btn pl-btn-mel mt-4">
          Torna a entrar
        </Link>
      </div>
    );
  }
  return <p role="status" className="text-tinta/80">Un moment, t&apos;estem fent entrar…</p>;
}
