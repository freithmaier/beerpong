import type { Metadata } from "next";
import { Suspense } from "react";
import { GamesList } from "@/components/games-list";
import { PageHeader } from "@/components/page-header";
import { BlockSkeleton, EmptyState } from "@/components/states";
import { TeamProvider } from "@/components/team-name";
import { GROUP_IDS } from "@/lib/tournament";
import { loadView } from "@/lib/view";

export const metadata: Metadata = { title: "Alle Spiele" };

export default function Page() {
  return (
    <>
      <PageHeader title="Alle Spiele" />
      <Suspense fallback={<BlockSkeleton rows={1} />}>
        <Games />
      </Suspense>
    </>
  );
}

async function Games() {
  const v = await loadView();
  if (v.games.length === 0) {
    return (
      <EmptyState title="Noch kein Spielplan">
        Der Spielplan entsteht, sobald der Admin die Gruppenphase startet.
      </EmptyState>
    );
  }
  // Platzierung in der Gruppe als Kürzel (A1, B2 ...), damit im Turnierbaum klar ist, wer woher kommt.
  const seeds = Object.fromEntries(GROUP_IDS.flatMap((g) => v.standings[g].map((r) => [r.team.id, `${g}${r.rank}`])));
  return (
    <TeamProvider teams={v.teamInfo}>
      <GamesList games={v.games} groupNames={v.groupNames} seeds={seeds} />
    </TeamProvider>
  );
}
