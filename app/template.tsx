"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";

/** Jeder Seitenwechsel blendet die neue Seite kurz ein. */
export default function Template({ children }: { children: ReactNode }) {
  return (
    <motion.div
      className="flex flex-1 flex-col"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}
