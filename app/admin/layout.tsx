import type { ReactNode } from "react";

/** Der Admin-Bereich ist bewusst schlicht. Die Markierung schaltet den ruhigen Hintergrund ein. */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return <div className="admin-root flex flex-1 flex-col">{children}</div>;
}
