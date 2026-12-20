// Reine Turnierlogik ohne Datenbank und ohne Next.js. Dadurch gut testbar.

export const TOURNAMENT_NAME = "Kühbach Turnier";
export const TABLE_COUNT = 2;
export const CUPS = 10;

export type GroupId = "A" | "B";
export const GROUP_IDS: GroupId[] = ["A", "B"];
export type Phase = "setup" | "groups" | "playoffs";
export type Stage = "group" | "semi" | "final" | "third" | "place";
export type GameStatus = "open" | "live" | "done";
export type GroupNames = Record<GroupId, string>;

export type Team = {
  id: string;
  name: string;
  player1: string;
  player2: string;
  groupId: GroupId | null;
};

export type Game = {
  id: string;
  number: number;
  stage: Stage;
  groupId: GroupId | null;
  /** Nur bei Platzierungsspielen: um welchen Platz gespielt wird (5, 7, ...) */
  place: number | null;
  /** Kurzform für Tabellen: A, B, HF, F, P3, P5 ... */
  tag: string;
  /** Langer Titel für K.O.-Spiele, bei Gruppenspielen null */
  title: string | null;
  team1Id: string | null;
  team2Id: string | null;
  status: GameStatus;
  table: number | null;
  startedAt: number | null;
  /** Wann das Ergebnis eingetragen wurde, falls bekannt */
  finishedAt?: number | null;
  winnerId: string | null;
  /** Becher des Siegers, die noch standen (0 bis 10) */
  remaining: number | null;
  score1: number | null;
  score2: number | null;
  /** Bei Finale und Spiel um Platz 3: die beiden Halbfinals, aus denen die Teams kommen */
  from: [string, string] | null;
};

export type StandingRow = {
  team: Team;
  played: number;
  wins: number;
  losses: number;
  points: number;
  cupDiff: number;
  cupsFor: number;
  rank: number;
};

export const isKnockout = (g: Game) => g.stage !== "group";

// ---------------------------------------------------------------------------
// Zufall

export type Rng = () => number;

export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Verteilt Teams zufällig auf zwei Gruppen, die Größen unterscheiden sich um höchstens 1. */
export function splitIntoGroups(
  ids: readonly string[],
  rng: Rng = Math.random,
): Record<GroupId, string[]> {
  const mixed = shuffle(ids, rng);
  const n = mixed.length;
  const sizeA = n % 2 === 0 ? n / 2 : rng() < 0.5 ? (n + 1) / 2 : (n - 1) / 2;
  return { A: mixed.slice(0, sizeA), B: mixed.slice(sizeA) };
}

// ---------------------------------------------------------------------------
// Spielplan der Gruppenphase

/** Jeder gegen jeden nach dem Kreisverfahren, Runde für Runde. */
export function roundRobin<T>(items: readonly T[]): [T, T][][] {
  const arr: (T | null)[] = [...items];
  if (arr.length % 2 === 1) arr.push(null);
  const n = arr.length;
  const rounds: [T, T][][] = [];
  for (let r = 0; r < n - 1; r++) {
    const round: [T, T][] = [];
    for (let i = 0; i < n / 2; i++) {
      const a = arr[i];
      const b = arr[n - 1 - i];
      if (a !== null && b !== null) round.push([a, b]);
    }
    rounds.push(round);
    arr.splice(1, 0, arr.pop() as T | null);
  }
  return rounds;
}

type NewGame = Omit<Game, "id" | "number">;

const blankGame: Omit<NewGame, "stage" | "groupId" | "tag"> = {
  place: null,
  title: null,
  team1Id: null,
  team2Id: null,
  status: "open",
  table: null,
  startedAt: null,
  winnerId: null,
  remaining: null,
  score1: null,
  score2: null,
  from: null,
};

/** Alle Gruppenspiele, die Gruppen A und B wechseln sich in der Reihenfolge ab. */
export function buildGroupGames(teams: readonly Team[]): NewGame[] {
  const perGroup = GROUP_IDS.map((groupId) => {
    const ids = teams
      .filter((t) => t.groupId === groupId)
      .sort((a, b) => a.name.localeCompare(b.name, "de"))
      .map((t) => t.id);
    return roundRobin(ids)
      .flat()
      .map(
        ([team1Id, team2Id]): NewGame => ({
          ...blankGame,
          stage: "group",
          groupId,
          tag: groupId,
          team1Id,
          team2Id,
        }),
      );
  });
  const [a, b] = perGroup;
  const out: NewGame[] = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i]) out.push(a[i]);
    if (b[i]) out.push(b[i]);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Tabellen

export function computeStandings(
  teams: readonly Team[],
  games: readonly Game[],
): StandingRow[] {
  const ids = new Set(teams.map((t) => t.id));
  const rows = new Map<string, StandingRow>(
    teams.map((team) => [
      team.id,
      { team, played: 0, wins: 0, losses: 0, points: 0, cupDiff: 0, cupsFor: 0, rank: 0 },
    ]),
  );
  for (const g of games) {
    if (g.stage !== "group" || g.status !== "done") continue;
    if (!g.team1Id || !g.team2Id || !ids.has(g.team1Id) || !ids.has(g.team2Id)) continue;
    if (g.score1 === null || g.score2 === null || !g.winnerId) continue;
    const sides: [string, number, number][] = [
      [g.team1Id, g.score1, g.score2],
      [g.team2Id, g.score2, g.score1],
    ];
    for (const [id, own, other] of sides) {
      const row = rows.get(id);
      if (!row) continue;
      row.played += 1;
      row.cupsFor += own;
      row.cupDiff += own - other;
      if (g.winnerId === id) {
        row.wins += 1;
        row.points += 3;
      } else {
        row.losses += 1;
      }
    }
  }
  const sorted = [...rows.values()].sort(
    (a, b) =>
      b.points - a.points ||
      b.cupDiff - a.cupDiff ||
      b.cupsFor - a.cupsFor ||
      a.team.name.localeCompare(b.team.name, "de"),
  );
  sorted.forEach((row, i) => (row.rank = i + 1));
  return sorted;
}

export function standingsByGroup(
  teams: readonly Team[],
  games: readonly Game[],
): Record<GroupId, StandingRow[]> {
  return {
    A: computeStandings(teams.filter((t) => t.groupId === "A"), games),
    B: computeStandings(teams.filter((t) => t.groupId === "B"), games),
  };
}

// ---------------------------------------------------------------------------
// Finalrunde

/**
 * Halbfinale: A1 gegen B2 und B1 gegen A2. Dazu Platzierungsspiele für alle weiteren
 * Plätze (A3 gegen B3 um Platz 5, A4 gegen B4 um Platz 7 ...), Spiel um Platz 3 und Finale.
 * Finale und Platz 3 bekommen ihre Teams erst, wenn die Halbfinals entschieden sind.
 *
 * `newId` erzeugt die Spiel-IDs, damit Finale und Platz 3 auf die Halbfinals verweisen können.
 */
export function buildPlayoffGames(
  a: readonly StandingRow[],
  b: readonly StandingRow[],
  newId: () => string,
): (NewGame & { id: string })[] {
  if (a.length < 2 || b.length < 2) {
    throw new Error("Jede Gruppe braucht mindestens zwei Teams für die Finalrunde.");
  }
  const mk = (
    stage: Stage,
    tag: string,
    title: string,
    team1Id: string | null,
    team2Id: string | null,
    extra: Partial<NewGame> = {},
  ) => ({ ...blankGame, id: newId(), stage, groupId: null, tag, title, team1Id, team2Id, ...extra });

  const hf1 = mk("semi", "HF", "Halbfinale 1", a[0].team.id, b[1].team.id);
  const hf2 = mk("semi", "HF", "Halbfinale 2", b[0].team.id, a[1].team.id);
  const out = [hf1, hf2];

  const pairs = Math.min(a.length, b.length);
  for (let i = 2; i < pairs; i++) {
    const place = 2 * i + 1;
    out.push(
      mk("place", `P${place}`, `Spiel um Platz ${place}`, a[i].team.id, b[i].team.id, { place }),
    );
  }
  const from: [string, string] = [hf1.id, hf2.id];
  out.push(mk("third", "P3", "Spiel um Platz 3", null, null, { place: 3, from }));
  out.push(mk("final", "F", "Finale", null, null, { place: 1, from }));
  return out;
}

export const loserOf = (g: Game): string | null =>
  g.winnerId && g.team1Id && g.team2Id ? (g.winnerId === g.team1Id ? g.team2Id : g.team1Id) : null;

/**
 * Berechnet, welche Teams Finale und Spiel um Platz 3 haben müssen. Sind die Halbfinals
 * (noch) nicht beide entschieden, sind die Plätze leer.
 */
export function bracketUpdates(
  games: readonly Game[],
): { id: string; team1Id: string | null; team2Id: string | null }[] {
  const byId = new Map(games.map((g) => [g.id, g]));
  const out: { id: string; team1Id: string | null; team2Id: string | null }[] = [];
  for (const g of games) {
    if ((g.stage !== "final" && g.stage !== "third") || !g.from) continue;
    const [s1, s2] = g.from.map((id) => byId.get(id));
    const ready = s1?.status === "done" && s2?.status === "done";
    const pick = (s: Game) => (g.stage === "final" ? s.winnerId : loserOf(s));
    const team1Id = ready && s1 ? pick(s1) : null;
    const team2Id = ready && s2 ? pick(s2) : null;
    if (team1Id !== g.team1Id || team2Id !== g.team2Id) out.push({ id: g.id, team1Id, team2Id });
  }
  return out;
}

/** Text für einen Platz, dessen Team noch nicht feststeht, zum Beispiel „Sieger Halbfinale 1“. */
export function placeholderFor(g: Game, slot: 1 | 2, games: readonly Game[]): string {
  const sourceId = g.from?.[slot - 1];
  const source = games.find((x) => x.id === sourceId);
  if (!source?.title) return "offen";
  const who = g.stage === "final" ? "Sieger" : "Verlierer";
  return `${who} ${source.title}`;
}

/**
 * Kurzer Name für ein Spiel, zum Beispiel für die 3D-Ansicht: der Gruppenname bei Gruppenspielen,
 * sonst „Halbfinale“, „Finale“, „Spiel um Platz 3“. Beim Halbfinale fehlt die Zahl, bei den
 * Platzspielen gehört sie zum Namen.
 */
export function gameLabel(g: Game, groupNames: GroupNames): string {
  if (g.stage === "group") return g.groupId ? groupNames[g.groupId] : "Gruppenspiel";
  if (g.stage === "semi") return "Halbfinale";
  return g.title ?? "Finalrunde";
}

export type GameSection = { key: GroupId | "ko"; games: Game[] };

/**
 * Spiele gegliedert: die Finalrunde zuerst (sobald es sie gibt), dann Gruppe A und Gruppe B.
 * Innerhalb eines Abschnitts bleibt die Reihenfolge des Spielplans. Leere Abschnitte fehlen.
 */
export function sectionGames(games: readonly Game[]): GameSection[] {
  const ordered = [...games].sort((a, b) => a.number - b.number);
  const sections: GameSection[] = [
    { key: "ko" as const, games: ordered.filter(isKnockout) },
    ...GROUP_IDS.map((id) => ({ key: id, games: ordered.filter((g) => g.stage === "group" && g.groupId === id) })),
  ];
  return sections.filter((s) => s.games.length > 0);
}

export type FinalRank = { rank: number; teamId: string };

/** Endstand, sobald alle Spiele der Finalrunde gespielt sind, sonst null. */
export function finalRanking(
  games: readonly Game[],
  groups: Record<GroupId, StandingRow[]>,
): FinalRank[] | null {
  const ko = games.filter(isKnockout).filter((g) => g.stage !== "semi");
  if (ko.length === 0 || ko.some((g) => g.status !== "done")) return null;
  const ranks: FinalRank[] = [];
  const used = new Set<string>();
  const add = (rank: number, teamId: string | null) => {
    if (teamId && !used.has(teamId)) {
      used.add(teamId);
      ranks.push({ rank, teamId });
    }
  };
  for (const g of ko) {
    const place = g.place ?? 1;
    add(place, g.winnerId);
    add(place + 1, loserOf(g));
  }
  // Teams ohne Gegner aus der anderen Gruppe (ungleich große Gruppen) kommen dahinter.
  let next = ranks.length === 0 ? 1 : Math.max(...ranks.map((r) => r.rank)) + 1;
  const pairs = Math.min(groups.A.length, groups.B.length);
  for (const g of GROUP_IDS) {
    for (const row of groups[g].slice(pairs)) add(next++, row.team.id);
  }
  return ranks.sort((x, y) => x.rank - y.rank);
}

// ---------------------------------------------------------------------------
// Ergebnisse

export function scoresFor(
  game: Pick<Game, "team1Id" | "team2Id">,
  winnerId: string,
  remaining: number,
): { score1: number; score2: number } {
  const loserScore = CUPS - remaining;
  return winnerId === game.team1Id
    ? { score1: CUPS, score2: loserScore }
    : { score1: loserScore, score2: CUPS };
}

// ---------------------------------------------------------------------------
// Anzeige: Infos zu einem Team für das Popup

export type Fixture = {
  id: string;
  tag: string;
  title: string | null;
  opponent: string;
  status: GameStatus;
  outcome: "W" | "L" | null;
  score: string | null;
  table: number | null;
};

export type TeamInfo = {
  id: string;
  name: string;
  player1: string;
  player2: string;
  groupName: string | null;
  rank: number | null;
  played: number;
  wins: number;
  losses: number;
  points: number;
  cupDiff: number;
  fixtures: Fixture[];
};

export function buildTeamInfo(
  teams: readonly Team[],
  games: readonly Game[],
  groupNames: GroupNames,
): Record<string, TeamInfo> {
  const standings = standingsByGroup(teams, games);
  const nameOf = new Map(teams.map((t) => [t.id, t.name]));
  const out: Record<string, TeamInfo> = {};
  for (const team of teams) {
    const row = team.groupId
      ? standings[team.groupId].find((r) => r.team.id === team.id)
      : undefined;
    const fixtures: Fixture[] = games
      .filter((g) => g.team1Id === team.id || g.team2Id === team.id)
      .sort((x, y) => x.number - y.number)
      .map((g) => {
        const first = g.team1Id === team.id;
        const oppId = first ? g.team2Id : g.team1Id;
        const own = first ? g.score1 : g.score2;
        const other = first ? g.score2 : g.score1;
        return {
          id: g.id,
          tag: g.tag,
          title: g.title,
          opponent: (oppId && nameOf.get(oppId)) || "offen",
          status: g.status,
          outcome:
            g.status === "done" ? (g.winnerId === team.id ? ("W" as const) : ("L" as const)) : null,
          score: g.status === "done" && own !== null && other !== null ? `${own} : ${other}` : null,
          table: g.table,
        };
      });
    out[team.id] = {
      id: team.id,
      name: team.name,
      player1: team.player1,
      player2: team.player2,
      groupName: team.groupId ? groupNames[team.groupId] : null,
      rank: row?.rank ?? null,
      played: row?.played ?? 0,
      wins: row?.wins ?? 0,
      losses: row?.losses ?? 0,
      points: row?.points ?? 0,
      cupDiff: row?.cupDiff ?? 0,
      fixtures,
    };
  }
  return out;
}
