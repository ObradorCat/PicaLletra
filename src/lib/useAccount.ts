"use client";

import { useCallback, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import type { Usage } from "./plans";
import { supabase } from "./supabase";

export interface Account {
  /** false si la web encara no té comptes configurats. */
  enabled: boolean;
  /** true mentre comprovem si hi ha sessió. */
  loading: boolean;
  session: Session | null;
  email: string | null;
  usage: Usage | null;
  refreshUsage: () => Promise<void>;
  setUsage: (u: Usage) => void;
  signOut: () => Promise<void>;
}

/** Sessió i minuts de la persona. Si entra des d'una altra pestanya, s'actualitza sol. */
export function useAccount(): Account {
  const sb = supabase();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(Boolean(sb));
  const [usage, setUsage] = useState<Usage | null>(null);

  useEffect(() => {
    if (!sb) return;
    sb.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data } = sb.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, [sb]);

  const token = session?.access_token;
  const refreshUsage = useCallback(async () => {
    if (!token) return setUsage(null);
    const res = await fetch("/api/usage", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
    const data = await res.json().catch(() => ({}));
    setUsage(res.ok && data.usage ? (data.usage as Usage) : null);
  }, [token]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carreguem dades del servidor
    void refreshUsage();
  }, [refreshUsage]);

  const signOut = useCallback(async () => {
    await sb?.auth.signOut();
    setUsage(null);
  }, [sb]);

  return {
    enabled: Boolean(sb),
    loading,
    session,
    email: session?.user.email ?? null,
    usage,
    refreshUsage,
    setUsage,
    signOut,
  };
}
