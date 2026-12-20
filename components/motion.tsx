"use client";

import {
  animate,
  motion,
  MotionConfig,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type Variants,
} from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";

/** Schaltet alle Animationen ab, wenn das Gerät „Bewegung reduzieren“ eingestellt hat. */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.04 } },
};

const item: Variants = {
  hidden: { opacity: 0, y: 22, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 320, damping: 26 } },
};

/** Hält mehrere `Rise`-Kinder und lässt sie nacheinander einfliegen. */
export function Stagger({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div className={className} variants={container} initial="hidden" animate="show">
      {children}
    </motion.div>
  );
}

/** Ein Element, das in einer `Stagger`-Gruppe aufsteigt und einblendet. */
export function Rise({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div className={className} variants={item}>
      {children}
    </motion.div>
  );
}

/** Zahl, die beim Erscheinen und bei jeder Änderung hochzählt. */
export function CountUp({
  value,
  className,
  signed = false,
  duration = 0.9,
}: {
  value: number;
  className?: string;
  signed?: boolean;
  duration?: number;
}) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(value);
  const format = (n: number) => {
    const r = Math.round(n);
    if (signed && r > 0) return `+${r}`;
    if (r < 0) return `−${Math.abs(r)}`;
    return String(r);
  };
  const text = useTransform(mv, format);
  const first = useRef(true);

  useEffect(() => {
    if (reduce) {
      mv.set(value);
      return;
    }
    if (first.current) {
      first.current = false;
      mv.jump(0);
    }
    const controls = animate(mv, value, { duration, ease: [0.22, 1, 0.36, 1] });
    return () => controls.stop();
  }, [value, reduce, mv, duration]);

  return (
    <motion.span className={className} aria-label={format(value)}>
      {text}
    </motion.span>
  );
}

/** Balken, der von links wächst. */
export function Meter({
  value,
  max,
  className,
  barClassName = "bg-hero",
}: {
  value: number;
  max: number;
  className?: string;
  barClassName?: string;
}) {
  const frac = max > 0 ? Math.min(1, value / max) : 0;
  return (
    <div className={`overflow-hidden rounded-full bg-black/10 ${className ?? "h-2.5"}`} role="presentation">
      <motion.div
        className={`h-full origin-left rounded-full ${barClassName}`}
        initial={{ scaleX: 0 }}
        animate={{ scaleX: frac }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
      />
    </div>
  );
}
