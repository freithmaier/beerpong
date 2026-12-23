import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { Rise, Stagger } from "@/components/motion";
import { BlockSkeleton, EmptyState } from "@/components/states";
import { FinalRankingCard, GroupTable } from "@/components/standings";
import { TeamProvider } from "@/components/team-name";
import { finalRanking } from "@/lib/tournament";
import { loadView } from "@/lib/view";

export const metadata: Metadata = { title: "Tabelle" };

export default function Page() {
  return (
    <>
      <PageHeader title="Tabelle" />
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
        Sobald die Teams angelegt sind, erscheint hier die Tabelle.
      </EmptyState>
    );
  }
  const ranking = finalRanking(v.games, v.standings);

  return (
    <TeamProvider teams={v.teamInfo}>
      <Stagger className="flex flex-col gap-3.5">
        {ranking && (
          <Rise>
            <FinalRankingCard ranking={ranking} />
          </Rise>
        )}
        <Rise>
          <GroupTable name="Tabelle" rows={v.standings} phase={v.phase} />
        </Rise>
      </Stagger>
    </TeamProvider>
  );
}
