"use client";

import { useCallback } from "react";

/** Crida una ruta /api/admin/* amb el token de la sessió. Llança un Error amb el missatge del servidor. */
export function useAdminApi(token: string) {
  return useCallback(
    async <T,>(path: string, body?: unknown): Promise<T> => {
      const res = await fetch(`/api/admin/${path}`, {
        method: body === undefined ? "GET" : "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? `Error ${res.status}`);
      return data as T;
    },
    [token],
  );
}

export type AdminApi = ReturnType<typeof useAdminApi>;

export function eur(cents: number, currency = "EUR"): string {
  return new Intl.NumberFormat("ca-ES", { style: "currency", currency }).format(cents / 100);
}

export function date(value: string | null | undefined): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("ca-ES", { day: "numeric", month: "short", year: "numeric" });
}

export function mins(seconds: number | string): string {
  return `${Math.ceil(Number(seconds) / 60).toLocaleString("ca-ES")} min`;
}
