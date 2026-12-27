import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";

export const EASE = [0.16, 1, 0.3, 1] as const;
export const ACCENTS = ["#dcff1e", "#ff4438", "#ffb020", "#57c7ff"];

export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduceMotion ? false : { opacity: 0, y: 54, scale: 0.965, filter: "blur(8px)" }}
      whileInView={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-70px" }}
      transition={{ duration: 1.05, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

export function SectionHeading({
  children,
  className = "mb-12",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <Reveal>
      <h2 className={`${className} rd-section-title`}>{children}</h2>
    </Reveal>
  );
}
