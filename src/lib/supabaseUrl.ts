/** Accepta l'adreça tal com es copia de Supabase, encara que porti /rest/v1/ al final. */
export function supabaseBaseUrl(raw: string | undefined): string | undefined {
  return raw?.trim().replace(/\/(rest|auth)\/v1\/?$/, "").replace(/\/+$/, "") || undefined;
}
