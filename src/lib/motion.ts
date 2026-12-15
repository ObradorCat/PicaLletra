/**
 * Moviment dels subtítols, com a funció pura del temps: el mateix instant sempre dóna el mateix
 * resultat. Així la vista prèvia i el vídeo exportat són idèntics, fotograma a fotograma.
 */

/**
 * Molla que surt del repòs (velocitat zero) i va de 0 a 1.
 * `stiffness` i `damping` per a una massa d'1. Amb poc amortiment, passa una mica d'1 i torna.
 */
export function springFromRest(t: number, stiffness = 420, damping = 24): number {
  if (t <= 0) return 0;
  const w = Math.sqrt(stiffness);
  const zeta = damping / (2 * w);
  if (zeta >= 1) {
    // Sense rebot (amortiment crític).
    return 1 - Math.exp(-w * t) * (1 + w * t);
  }
  const wd = w * Math.sqrt(1 - zeta * zeta);
  const decay = Math.exp(-zeta * w * t);
  return 1 - decay * (Math.cos(wd * t) + ((zeta * w) / wd) * Math.sin(wd * t));
}

/** Fos suau de 0 a 1 en `duration` segons (smoothstep), per a opacitats i colors. */
export function fade(t: number, duration: number): number {
  if (t <= 0) return 0;
  if (t >= duration) return 1;
  const p = t / duration;
  return p * p * (3 - 2 * p);
}
