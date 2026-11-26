"use client";

import { MotionConfig } from "motion/react";

/** Respeita prefers-reduced-motion em todo o site: movimentos viram transições instantâneas, sem divergência de hidratação. */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
