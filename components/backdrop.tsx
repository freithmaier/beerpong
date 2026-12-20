"use client";

import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { Ball, Cup, type CupTone } from "./beer-art";

type Floater =
  | { id: string; kind: "cup"; tone: CupTone; cls: string; rot: number; depth: number; bob: number; dur: number; op: number; blur: number }
  | { id: string; kind: "ball"; tone: "white" | "orange"; cls: string; rot: number; depth: number; bob: number; dur: number; op: number; blur: number };

// Große, stark verwischte Becher und Bälle. Sie sollen nur Farbe und Stimmung geben und nichts
// Einzelnes zum Anschauen bieten. Sie driften sehr langsam und laufen beim Scrollen kaum mit.
const FLOATERS: Floater[] = [
  { id: "c1", kind: "cup", tone: "red", cls: "-left-28 top-[4%] w-[310px]", rot: -24, depth: 0.04, bob: 18, dur: 18, op: 0.34, blur: 26 },
  { id: "c2", kind: "cup", tone: "blue", cls: "-right-32 top-[38%] w-[330px]", rot: 20, depth: 0.07, bob: 22, dur: 22, op: 0.34, blur: 28 },
  { id: "c3", kind: "cup", tone: "yellow", cls: "left-[6%] -bottom-28 w-[270px]", rot: 12, depth: 0.1, bob: 16, dur: 20, op: 0.3, blur: 26 },
  { id: "b1", kind: "ball", tone: "orange", cls: "right-[6%] top-[3%] w-[130px]", rot: 0, depth: 0.05, bob: 20, dur: 16, op: 0.45, blur: 16 },
  { id: "b2", kind: "ball", tone: "orange", cls: "left-[34%] top-[58%] w-[110px]", rot: 0, depth: 0.09, bob: 18, dur: 19, op: 0.32, blur: 16 },
];

function FloatItem({ f, scrollY }: { f: Floater; scrollY: MotionValue<number> }) {
  const y = useTransform(scrollY, [0, 1500], [0, -1500 * f.depth]);
  return (
    <motion.div
      className={`absolute will-change-transform ${f.cls}`}
      style={{ y, opacity: f.op, filter: `blur(${f.blur}px)` }}
    >
      <motion.div
        animate={{ y: [0, -f.bob, 0], rotate: [f.rot, f.rot + 4, f.rot] }}
        transition={{ duration: f.dur, repeat: Infinity, ease: "easeInOut" }}
      >
        {f.kind === "cup" ? (
          <Cup tone={f.tone} className="h-auto w-full" />
        ) : (
          <Ball tone={f.tone} className="h-auto w-full" />
        )}
      </motion.div>
    </motion.div>
  );
}

/**
 * Ruhiger Hintergrund: große, weich verwischte Becher und Bälle in den Farben der App. Er liegt
 * hinter allem und fängt keine Klicks ab.
 */
export function Backdrop() {
  const { scrollY } = useScroll();
  return (
    <div data-backdrop className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      {FLOATERS.map((f) => (
        <FloatItem key={f.id} f={f} scrollY={scrollY} />
      ))}
    </div>
  );
}
