import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { loadTournament } from "./store";
import { buildTeamInfo, standingsByGroup } from "./tournament";

/**
 * Lädt den aktuellen Stand für eine Seite. `connection()` sorgt dafür, dass das erst bei einer
 * echten Anfrage passiert und nicht schon beim Bauen der Seite. Der Aufruf gehört in eine
 * Komponente innerhalb von Suspense. `cache` verhindert, dass Seite, Kopfzeile und Co. in
 * derselben Anfrage mehrmals die Datenbank fragen.
 */
export const loadView = cache(async () => {
  await connection();
  const tournament = await loadTournament();
  return {
    ...tournament,
    standings: standingsByGroup(tournament.teams, tournament.games),
    teamInfo: buildTeamInfo(tournament.teams, tournament.games, tournament.groupNames),
    now: Date.now(),
  };
});

export type View = Awaited<ReturnType<typeof loadView>>;
