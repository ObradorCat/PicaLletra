/**
 * Adreça pública de la web. Quan tinguem domini propi (picalletra.cat), posa
 * NEXT_PUBLIC_SITE_URL a Vercel i tots els enllaços per compartir hi apuntaran.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://picalletra.vercel.app").replace(/\/$/, "");
