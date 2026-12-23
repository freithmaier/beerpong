import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminTitle, BackLink, requireAdminPage } from "@/components/admin-bits";
import { TeamLabel } from "@/components/admin-team";
import { aBtn, aBtnPrimary, aCard } from "@/components/admin-ui";
import { BlockSkeleton } from "@/components/states";
import { asTable, tableStyle } from "@/components/ui";
import { GROUP_STAGE_LABEL, placeholderFor, sectionGames } from "@/lib/tournament";
import { loadView } from "@/lib/view";

export const metadata: Metadata = { title: "Spiele verwalten", robots: { index: false } };

export default function Page() {
  return (
    <>
      <BackLink />
      <AdminTitle sub="Alle Spiele mit Ergebnis. Ein Ergebnis lässt sich hier nachträglich ändern.">Spiele und Ergebnisse</AdminTitle>
      <Suspense fallback={<BlockSkeleton rows={1} />}>
        <GamesAdmin />
      </Suspense>
    </>
  );
}

async function GamesAdmin() {
  await requireAdminPage();
  const v = await loadView();
  if (v.games.length === 0) {
    return <p className={`${aCard} text-[15px] leading-6`}>Noch kein Spielplan. Er entsteht mit dem Start der Gruppenphase.</p>;
  }
  const teamById = new Map(v.teams.map((t) => [t.id, t]));
  return (
    <ul className="flex flex-col gap-2">
      {sectionGames(v.games).flatMap((s) => s.games).map((g) => {
        const table = asTable(g.table);
        const t1 = g.team1Id ? teamById.get(g.team1Id) : undefined;
        const t2 = g.team2Id ? teamById.get(g.team2Id) : undefined;
        const href = `/admin/ergebnis/${g.id}`;
        const lose = (id: string | null) => g.status === "done" && g.winnerId !== id;
        return (
          <li key={g.id} className={`${aCard} flex items-center gap-2.5`}>
            <span className="min-w-0 flex-1 text-[16px] leading-5">
              <TeamLabel team={t1} fallback={placeholderFor(g, 1, v.games)} dim={lose(g.team1Id)} />
              <span className="my-0.5 block text-[12px] text-muted">gegen</span>
              <TeamLabel team={t2} fallback={placeholderFor(g, 2, v.games)} dim={lose(g.team2Id)} />
              <span className="mt-0.5 block text-[12px] font-semibold text-muted">{g.title ?? GROUP_STAGE_LABEL}</span>
            </span>
            <span className="flex w-[84px] shrink-0 flex-col items-stretch gap-1.5 text-center">
              {g.status === "done" && (
                <>
                  <span className="tabular text-[18px] font-bold">
                    {g.score1} : {g.score2}
                  </span>
                  <Link href={href} className={`${aBtn} min-h-10 px-2 text-[15px]`}>
                    Ändern
                  </Link>
                </>
              )}
              {g.status === "live" && table && (
                <>
                  <span className={`rounded px-1.5 py-0.5 text-[12px] font-semibold ${tableStyle[table].chip}`}>Tisch {table}</span>
                  <Link href={href} className={`${aBtnPrimary} min-h-10 px-2 text-[15px]`}>
                    Ergebnis
                  </Link>
                </>
              )}
              {g.status === "open" && <span className="text-[14px] font-semibold text-muted">offen</span>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
