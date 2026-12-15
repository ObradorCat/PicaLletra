"use client";

import Link from "next/link";
import { useState } from "react";
import { googleLoginEnabled, supabase } from "@/lib/supabase";

/**
 * Entrar o registrar-se (és el mateix): escrius el correu i reps un enllaç.
 * Si el botó de Google està activat, també es pot entrar amb Google.
 * `next` és la pàgina on tornar després d'entrar; si no es dona, es llegeix de ?next= de l'adreça.
 */
export function LoginForm({ next, compact = false }: { next?: string; compact?: boolean }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  const sb = supabase();

  if (!sb) {
    return <p className="text-sm text-tinta/70">Els comptes encara no estan activats.</p>;
  }

  const redirectTo = () => {
    const raw = next ?? new URLSearchParams(window.location.search).get("next") ?? "/editor";
    const safe = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/editor";
    return `${window.location.origin}/entra/fet?next=${encodeURIComponent(safe)}`;
  };

  const sendLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setState("sending");
    const { error } = await sb.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: redirectTo() },
    });
    if (error) {
      setState("idle");
      setError(
        error.status === 429
          ? "Has demanat massa enllaços seguits. Espera un minut i torna-ho a provar."
          : "No t'hem pogut enviar l'enllaç. Revisa el correu i torna-ho a provar.",
      );
      return;
    }
    setState("sent");
  };

  const google = async () => {
    setError(null);
    const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: redirectTo() } });
    if (error) setError("No s'ha pogut obrir Google. Prova-ho amb el correu.");
  };

  if (state === "sent") {
    return (
      <div role="status" className="rounded-2xl border-2 border-tinta bg-white p-5">
        <p className="font-display text-lg font-semibold">Mira el correu ✉️</p>
        <p className="mt-1 text-sm text-tinta/80">
          T&apos;hem enviat un enllaç a <strong>{email}</strong>. ObreObre&apos;l en aquest mateix dispositiu i ja hiapos;l des d&apos;aquest dispositiu i ja hi
          seràs. Si no el veus, mira a la carpeta de correu brossa.
        </p>
        <button type="button" onClick={() => setState("idle")} className="mt-3 text-sm font-semibold underline">
          Canvia el correu
        </button>
      </div>
    );
  }

  return (
    <div className={compact ? "space-y-3" : "space-y-4"}>
      {googleLoginEnabled && (
        <>
          <button type="button" onClick={google} className="pl-btn w-full justify-center">
            <GoogleIcon /> Continua amb Google
          </button>
          <p className="flex items-center gap-3 text-xs font-semibold uppercase text-tinta/60">
            <span className="h-0.5 flex-1 bg-tinta/20" /> o amb el correu <span className="h-0.5 flex-1 bg-tinta/20" />
          </p>
        </>
      )}
      <form onSubmit={sendLink} className="space-y-3">
        <label className="block text-sm font-semibold">
          El teu correu
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="tu@exemple.cat"
            className="mt-1 w-full rounded-lg border-2 border-tinta bg-white px-3 py-2 font-normal placeholder:text-tinta/50"
          />
        </label>
        <button type="submit" disabled={state === "sending"} className="pl-btn pl-btn-mel w-full justify-center">
          {state === "sending" ? "Enviant…" : "Envia'm l'enllaç per entrar"}
        </button>
        <p className="text-xs text-tinta/70">
          Sense contrasenyes. Si encara no tens compte, te&apos;l creem. En crear el compte acceptes les{" "}
          <Link href="/condicions" className="underline">
            Condicions d&apos;ús
          </Link>{" "}
          i la{" "}
          <Link href="/privacitat" className="underline">
            Política de privacitat
          </Link>
          , i confirmes que tens 14 anys o més.
        </p>
      </form>
      {error && (
        <p role="alert" className="rounded-xl border-2 border-tinta bg-white px-4 py-3 text-sm font-semibold text-[#A3200A]">
          {error}
        </p>
      )}
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
