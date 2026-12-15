"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { springs } from "./springs";

/** El mòbil de la portada arriba girant i s'assenta al seu lloc amb una molla. */
export function HeroPhone({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ y: 28, rotate: 8 }}
      animate={{ y: 0, rotate: 2 }}
      transition={springs.settle}
    >
      {children}
    </motion.div>
  );
}
