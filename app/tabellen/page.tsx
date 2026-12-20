import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { Rise, Stagger } from "@/components/motion";
import { BlockSkeleton, EmptyState } from "@/components/states";
import { FinalRankingCard, GroupTable, KnockoutCard } from "@/components/standings";
import { TeamName, TeamProvider } from "@/components/team-name";
import { tile } from "@/components/ui";
import { GROUP_IDS, finalRanking, isKnockout } from "@/lib/tournament";
import { loadView } from "@/lib/view";

export const metadata: Metadata = { title: "Tabellen" };

export default function Page() {
  return (
    <>
      <PageHeader title="Tabellen" />
      <Suspense fallback={<BlockSkeleton />}>
        <Standings />
      </Suspense>
    </>
  );
}

async function Standings() {
  const v = await loadView();
  if (v.teams.length === 0) {
    return (
      <EmptyState title="Noch keine Teams">
        Sobald die Teams angelegt und den Gruppen zugeteilt sind, erscheinen hier die Tabellen.
      </EmptyState>
    );
  }
  const ranking = finalRanking(v.games, v.standings);
  const unassigned = v.teams.filter((t) => !t.groupId);

  return (
    <TeamProvider teams={v.teamInfo}>
      <Stagger className="flex flex-col gap-3.5">
        {ranking && (
          <Rise>
            <FinalRankingCard ranking={ranking} />
          </Rise>
        )}
        {v.games.some(isKnockout) && (
          <Rise>
            <KnockoutCard games={v.games} />
          </Rise>
        )}
        {GROUP_IDS.map((g) => (
          <Rise key={g}>
            <GroupTable name={v.groupNames[g]} rows={v.standings[g]} phase={v.phase} />
          </Rise>
        ))}
        {unassigned.length > 0 && (
          <Rise>
            <section className={`${tile} p-3.5`} aria-label="Noch ohne Gruppe">
              <h2 className="text-[19px] font-extrabold tracking-[-0.01em]">Noch ohne Gruppe</h2>
              <ul className="mt-1 text-lg font-semibold leading-7">
                {unassigned.map((t) => (
                  <li key={t.id}>
                    <TeamName id={t.id} />
                  </li>
                ))}
              </ul>
            </section>
          </Rise>
        )}
      </Stagger>
    </TeamProvider>
  );
}
