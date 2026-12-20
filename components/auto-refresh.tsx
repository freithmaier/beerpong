"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Lädt die öffentlichen Seiten regelmäßig neu, damit Tische und Ergebnisse ohne Antippen
 * aktuell bleiben. Im Adminbereich ist das aus, dort würde es beim Tippen stören.
 */
export function AutoRefresh({ intervalMs = 10_000 }: { intervalMs?: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const isAdminArea = pathname.startsWith("/admin");

  useEffect(() => {
    if (isAdminArea) return;
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, intervalMs);
    return () => clearInterval(id);
  }, [router, isAdminArea, intervalMs]);

  return null;
}
