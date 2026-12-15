/** Costat llarg màxim de l'exportació: prou per a xarxes i fluid de codificar. */
export const MAX_SIDE = 1920;

/** Mida de sortida: respecta la proporció, limita a `maxSide` i deixa números parells (ho demana H.264). */
export function outputSize(width: number, height: number, maxSide = MAX_SIDE) {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return {
    width: Math.max(2, Math.round((width * scale) / 2) * 2),
    height: Math.max(2, Math.round((height * scale) / 2) * 2),
  };
}
