"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

/** Respecta «menys moviment» del sistema: Motion deixa els canvis d'opacitat i treu els desplaçaments. */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
