"use client";

import { usePathname } from "next/navigation";
import { NavLinks } from "./nav-links";

/** Kennt den aktuellen Pfad und markiert damit den aktiven Tab. */
export function BottomNav({ admin }: { admin: boolean }) {
  const pathname = usePathname();
  return <NavLinks admin={admin} active={pathname} />;
}
