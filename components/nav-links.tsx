"use client";

import { LayoutGrid, List, ShieldCheck, Trophy, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";

const items: { href: string; label: string; Icon: LucideIcon }[] = [
  { href: "/", label: "Plätze", Icon: LayoutGrid },
  { href: "/tabellen", label: "Tabellen", Icon: Trophy },
  { href: "/spiele", label: "Spiele", Icon: List },
];

const adminItem = { href: "/admin", label: "Admin", Icon: ShieldCheck };

/**
 * Die Leiste unten. `active` ist der Pfad der aktuellen Seite, oder null, solange er unbekannt ist.
 * Die farbige Pille wandert mit einer Federung zum neuen Tab.
 */
export function NavLinks({ admin, active }: { admin: boolean; active: string | null }) {
  const all = admin ? [...items, adminItem] : items;
  const isActive = (href: string) =>
    active !== null && (href === "/" ? active === "/" : active === href || active.startsWith(`${href}/`));
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 mx-auto flex h-[76px] max-w-[480px] items-stretch border-t border-line bg-white/90 px-2.5 pb-2.5 pt-2 backdrop-blur-md"
      aria-label="Hauptmenü"
    >
      {all.map(({ href, label, Icon }) => {
        const on = isActive(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={on ? "page" : undefined}
            className={`flex flex-1 flex-col items-center justify-center gap-1 text-[12px] font-bold ${
              on ? "text-ink" : "text-muted"
            }`}
          >
            <motion.span
              className="relative flex h-[30px] w-12 items-center justify-center"
              whileTap={{ scale: 0.88 }}
              animate={on ? { y: [0, -4, 0] } : { y: 0 }}
              transition={{ duration: 0.4 }}
            >
              {on && (
                <motion.span
                  layoutId="nav-pill"
                  className="absolute inset-0 rounded-full bg-hero shadow-[0_6px_14px_rgb(109_40_217/0.35)]"
                  transition={{ type: "spring", stiffness: 480, damping: 34 }}
                />
              )}
              <Icon size={21} className={`relative ${on ? "text-white" : ""}`} aria-hidden="true" />
            </motion.span>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
