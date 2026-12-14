/** Minuts de transcripció al mes per pla. Es poden canviar amb variables d'entorn al servidor. */
export const FREE_MINUTES_DEFAULT = 30;
export const PREMIUM_MINUTES_DEFAULT = 600;

export type Plan = "free" | "premium";

export interface Usage {
  plan: Plan;
  /** Segons transcrits aquest mes. */
  usedSeconds: number;
  /** Segons que permet el pla cada mes. */
  limitSeconds: number;
  /** true si un administrador ha blocat el compte. */
  blocked?: boolean;
}

/** Arrodoneix cap amunt a minuts sencers, com es mostra a la pantalla. */
export function minutes(seconds: number): number {
  return Math.ceil(Math.max(0, seconds) / 60);
}

export function remainingSeconds(u: Usage): number {
  return Math.max(0, u.limitSeconds - u.usedSeconds);
}
