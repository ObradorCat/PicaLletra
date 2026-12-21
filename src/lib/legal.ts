/**
 * Dades del titular de Picalletra que surten a les pàgines legals.
 *
 * ⚠️ Les que valen `null` estan PENDENTS: mentre siguin `null`, la web mostra
 * un requadre groc «Pendent» al seu lloc. Omple-les aquí i prou.
 */
export const LEGAL = {
  /** Nom i cognoms del titular (persona física) o raó social si es crea una empresa. */
  titular: null as string | null,
  /** NIF / DNI del titular. */
  nif: null as string | null,
  /** Adreça postal (la llei demana una adreça on poder-te notificar). */
  adreca: null as string | null,
  /** Correu de contacte per a temes legals i de privacitat. */
  correu: null as string | null,
  /** Domini principal de la web. */
  web: "picalletra.vercel.app",
  /** Data de l'última actualització dels textos. */
  actualitzat: "14 de desembre de 2026",
};

export const LEGAL_PAGES = [
  { href: "/avis-legal", label: "Avís legal" },
  { href: "/privacitat", label: "Privacitat" },
  { href: "/condicions", label: "Condicions d'ús" },
  { href: "/cookies", label: "Cookies" },
] as const;
