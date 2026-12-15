/**
 * Molles de Picalletra per a Motion (les mateixes que les corbes CSS de globals.css).
 * follow: segueix el dit/ratolí sense rebot. settle: arriba amb un petit rebot.
 * soft: panells i entrades grans. pop: una icona o una opció que salta.
 */
export const springs = {
  follow: { type: "spring", stiffness: 900, damping: 50, mass: 1 },
  settle: { type: "spring", stiffness: 280, damping: 22, mass: 1 },
  soft: { type: "spring", stiffness: 260, damping: 24, mass: 1 },
  pop: { type: "spring", stiffness: 520, damping: 16, mass: 1 },
} as const;
