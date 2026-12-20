import type { ReactNode } from "react";
import { Cup } from "./beer-art";
import { tile } from "./ui";

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className={`${tile} flex items-center gap-4 p-5`}>
      <Cup tone="blue" className="w-10 shrink-0 -rotate-12 opacity-90" />
      <div>
        <p className="text-xl font-extrabold leading-6">{title}</p>
        {children && <p className="mt-1 text-[17px] leading-6 text-muted">{children}</p>}
      </div>
    </div>
  );
}

/** Platzhalter, solange die Daten laden. Er hat die Höhe der späteren Inhalte. */
export function BlockSkeleton({ rows = 2 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-3" aria-busy="true" aria-label="Lädt">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="skeleton h-[220px] rounded-[26px]" />
      ))}
    </div>
  );
}
