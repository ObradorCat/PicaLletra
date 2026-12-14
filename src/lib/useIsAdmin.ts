"use client";

import { useEffect, useState } from "react";

/** true si el servidor diu que aquesta sessió és d'un administrador. Només per ensenyar enllaços. */
export function useIsAdmin(token: string | undefined): boolean {
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    fetch("/api/admin/me", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled) setAdmin(d.admin === true);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [token]);
  return Boolean(token) && admin;
}
