import { Suspense } from "react";
import { isAdmin } from "@/lib/auth";
import { BottomNav } from "./bottom-nav";
import { NavLinks } from "./nav-links";

/**
 * Den Admin-Tab sehen nur angemeldete Admins. Dafür wird das Cookie gelesen, das geschieht
 * erst zur Anfragezeit. Bis dahin steht die Leiste ohne Admin-Tab in der Seite.
 */
export function NavSlot() {
  return (
    <Suspense fallback={<NavLinks admin={false} active={null} />}>
      <AdminAwareNav />
    </Suspense>
  );
}

async function AdminAwareNav() {
  return <BottomNav admin={await isAdmin()} />;
}
