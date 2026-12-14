"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { springs } from "./springs";

/** Fa aparèixer un bloc pujant una mica quan entra a la pantalla (només la primera vegada). */
export function Reveal({
  children,
  delay = 0,
  className,
  as = "div",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "li";
}) {
  const Tag = as === "li" ? motion.li : motion.div;
  return (
    <Tag
      className={className}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ y: { ...springs.soft, delay }, opacity: { duration: 0.3, ease: "easeOut", delay } }}
    >
      {children}
    </Tag>
  );
}
