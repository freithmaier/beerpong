import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { Room3D } from "@/components/room-3d";
import type { TableInfo } from "@/components/room/types";
import { TABLE_COUNT, gameLabel } from "@/lib/tournament";
import { loadView } from "@/lib/view";

export const metadata: Metadata = { title: "Plätze" };

export default function Page() {
  return (
    <>
      <PageHeader title="Plätze" />
      <Suspense fallback={<Skeleton />}>
        <Rooms />
      </Suspense>
    </>
  );
}

function Skeleton() {
  return <div className="skeleton -mx-4 -mt-4 -mb-5 min-h-[420px] flex-1" aria-busy="true" aria-label="Lädt" />;
}

/** Welche Teams gerade an welchem Tisch spielen, als Daten für die 3D-Ansicht. */
async function Rooms() {
  const v = await loadView();
  const seat = (id: string | null) => {
    const team = id ? v.teamInfo[id] : undefined;
    return team ? { name: team.name, wins: team.wins, losses: team.losses } : null;
  };
  const tables: TableInfo[] = Array.from({ length: TABLE_COUNT }, (_, i) => {
    const n = i + 1;
    const game = v.games.find((g) => g.status === "live" && g.table === n);
    return {
      n,
      playing: Boolean(game),
      title: game ? gameLabel(game, v.groupNames) : null,
      seats: [seat(game?.team1Id ?? null), seat(game?.team2Id ?? null)],
    };
  });
  return <Room3D tables={tables} />;
}
