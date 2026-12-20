import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";

/** Schickt alle, die nicht angemeldet sind, zur PIN-Eingabe unter /admin. */
export async function requireAdminPage() {
  if (!(await isAdmin())) redirect("/admin");
}

export function BackLink({ href = "/admin", children = "Admin" }: { href?: string; children?: React.ReactNode }) {
  return (
    <Link href={href} className="-ml-1 flex min-h-11 w-fit items-center gap-0.5 text-[15px] font-semibold text-violet underline underline-offset-4">
      <ChevronLeft size={20} aria-hidden="true" />
      {children}
    </Link>
  );
}

/** Schlichter Seitentitel für den Admin-Bereich. */
export function AdminTitle({ children, sub }: { children: React.ReactNode; sub?: string }) {
  return (
    <div className="mb-3">
      <h1 className="text-[22px] font-bold leading-7">{children}</h1>
      {sub && <p className="text-[14px] leading-5 text-muted">{sub}</p>}
    </div>
  );
}

export const PHASE_LABEL = {
  setup: "Aufstellung, das Turnier ist noch nicht gestartet",
  groups: "Gruppenphase läuft",
  playoffs: "Finalrunde läuft",
} as const;
