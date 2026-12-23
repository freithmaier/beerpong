import "server-only";
import { randomUUID } from "node:crypto";
import type { Collection } from "mongodb";
import { getDb } from "./mongodb";
import {
  CUPS,
  QUALIFIERS,
  TABLE_COUNT,
  bracketUpdates,
  buildGroupGames,
  buildPlayoffGames,
  computeStandings,
  missingGroupGames,
  scoresFor,
  type Game,
  type GameStatus,
  type Phase,
  type Stage,
  type Team,
} from "./tournament";

/** Fehler, deren Text dem Admin direkt angezeigt werden darf. */
export class UserError extends Error {}

type TeamDoc = {
  _id: string;
  name: string;
  player1: string;
  player2: string;
  createdAt: Date;
};

type GameDoc = {
  _id: string;
  number: number;
  stage: Stage;
  place: number | null;
  tag: string;
  title: string | null;
  team1Id: string | null;
  team2Id: string | null;
  status: GameStatus;
  table: number | null;
  startedAt: Date | null;
  finishedAt: Date | null;
  winnerId: string | null;
  remaining: number | null;
  score1: number | null;
  score2: number | null;
  from: [string, string] | null;
};

type SettingsDoc = {
  _id: "tournament";
  phase: Phase;
  /** Der Spielplan ist vollständig „jeder gegen jeden“. Fehlt bei Turnieren aus der Zeit mit zwei Gruppen. */
  singleGroup?: boolean;
};

export type Tournament = {
  phase: Phase;
  teams: Team[];
  games: Game[];
};

// ---------------------------------------------------------------------------
// Zugriff

async function collections() {
  const db = await getDb();
  return {
    teams: db.collection<TeamDoc>("teams"),
    games: db.collection<GameDoc>("games"),
    settings: db.collection<SettingsDoc>("settings"),
  };
}

async function ensureSettings(settings: Collection<SettingsDoc>): Promise<SettingsDoc> {
  const doc = await settings.findOneAndUpdate(
    { _id: "tournament" },
    { $setOnInsert: { phase: "setup" } },
    { upsert: true, returnDocument: "after" },
  );
  if (!doc) throw new Error("Einstellungen konnten nicht geladen werden");
  return doc;
}

const toTeam = (d: TeamDoc): Team => ({
  id: d._id,
  name: d.name,
  player1: d.player1,
  player2: d.player2,
});

const toGame = (d: GameDoc): Game => ({
  id: d._id,
  number: d.number,
  stage: d.stage,
  place: d.place,
  tag: d.tag,
  title: d.title,
  team1Id: d.team1Id,
  team2Id: d.team2Id,
  status: d.status,
  table: d.table,
  startedAt: d.startedAt ? d.startedAt.getTime() : null,
  finishedAt: d.finishedAt ? d.finishedAt.getTime() : null,
  winnerId: d.winnerId,
  remaining: d.remaining,
  score1: d.score1,
  score2: d.score2,
  from: d.from,
});

export async function loadTournament(): Promise<Tournament> {
  const { teams, games, settings } = await collections();
  await completeGroupGames(teams, games, settings);
  const [s, teamDocs, gameDocs] = await Promise.all([
    ensureSettings(settings),
    teams.find().sort({ createdAt: 1 }).toArray(),
    games.find().sort({ number: 1 }).toArray(),
  ]);
  return {
    phase: s.phase,
    teams: teamDocs.map(toTeam),
    games: gameDocs.map(toGame),
  };
}

// ---------------------------------------------------------------------------
// Eingaben prüfen

function text(value: string, label: string, max = 40): string {
  const v = value.trim().replace(/\s+/g, " ");
  if (!v) throw new UserError(`${label} fehlt.`);
  if (v.length > max) throw new UserError(`${label} ist zu lang (höchstens ${max} Zeichen).`);
  return v;
}

function isDuplicateKey(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: number }).code === 11000;
}

async function requirePhase(settings: Collection<SettingsDoc>, ...allowed: Phase[]): Promise<Phase> {
  const s = await ensureSettings(settings);
  if (!allowed.includes(s.phase)) {
    const hints: Record<Phase, string> = {
      setup: "Das geht nur, solange das Turnier noch nicht gestartet ist.",
      groups: "Das geht nur während der Gruppenphase.",
      playoffs: "Das geht nur während der Finalrunde.",
    };
    throw new UserError(hints[allowed[0]]);
  }
  return s.phase;
}

// ---------------------------------------------------------------------------
// Teams

export type TeamInput = { name: string; player1: string; player2: string };

export async function createTeam(input: TeamInput) {
  const { teams, settings } = await collections();
  await requirePhase(settings, "setup");
  const doc: TeamDoc = {
    _id: randomUUID(),
    name: text(input.name, "Teamname"),
    player1: text(input.player1, "Spieler 1"),
    player2: text(input.player2, "Spieler 2"),
    createdAt: new Date(),
  };
  try {
    await teams.insertOne(doc);
  } catch (error) {
    if (isDuplicateKey(error)) throw new UserError("Diesen Teamnamen gibt es schon.");
    throw error;
  }
}

export async function updateTeam(id: string, input: TeamInput) {
  const { teams } = await collections();
  const set: Partial<TeamDoc> = {
    name: text(input.name, "Teamname"),
    player1: text(input.player1, "Spieler 1"),
    player2: text(input.player2, "Spieler 2"),
  };
  try {
    const res = await teams.updateOne({ _id: id }, { $set: set });
    if (res.matchedCount === 0) throw new UserError("Team nicht gefunden.");
  } catch (error) {
    if (isDuplicateKey(error)) throw new UserError("Diesen Teamnamen gibt es schon.");
    throw error;
  }
}

export async function deleteTeam(id: string) {
  const { teams, settings } = await collections();
  await requirePhase(settings, "setup");
  await teams.deleteOne({ _id: id });
}

// ---------------------------------------------------------------------------
// Phasen

async function insertGames(games: Collection<GameDoc>, drafts: (Omit<Game, "number" | "id"> & { id?: string })[]) {
  const last = await games.find().sort({ number: -1 }).limit(1).next();
  let number = last?.number ?? 0;
  const docs: GameDoc[] = drafts.map((g) => ({
    _id: g.id ?? randomUUID(),
    number: ++number,
    stage: g.stage,
    place: g.place,
    tag: g.tag,
    title: g.title,
    team1Id: g.team1Id,
    team2Id: g.team2Id,
    status: g.status,
    table: g.table,
    startedAt: null,
    finishedAt: null,
    winnerId: g.winnerId,
    remaining: g.remaining,
    score1: g.score1,
    score2: g.score2,
    from: g.from,
  }));
  if (docs.length) await games.insertMany(docs);
}

/**
 * Ein Turnier, das noch mit zwei Gruppen gestartet wurde, bekommt die fehlenden Spiele zwischen den
 * Gruppen dazu. Gespielte Ergebnisse bleiben. Laufen zwei Anfragen gleichzeitig hinein, scheitert
 * eine am eindeutigen Index, und die nächste Anfrage ergänzt, was dann noch fehlt.
 */
async function completeGroupGames(
  teams: Collection<TeamDoc>,
  games: Collection<GameDoc>,
  settings: Collection<SettingsDoc>,
) {
  const s = await ensureSettings(settings);
  if (s.phase !== "groups" || s.singleGroup) return;
  const [teamDocs, gameDocs] = await Promise.all([teams.find().toArray(), games.find().toArray()]);
  try {
    await insertGames(games, missingGroupGames(teamDocs.map(toTeam), gameDocs.map(toGame)));
  } catch (error) {
    if (isDuplicateKey(error)) return;
    throw error;
  }
  await settings.updateOne({ _id: "tournament", phase: "groups" }, { $set: { singleGroup: true } });
}

export async function startGroupPhase() {
  const { teams, games, settings } = await collections();
  await requirePhase(settings, "setup");
  const all = (await teams.find().toArray()).map(toTeam);
  if (all.length < QUALIFIERS) throw new UserError(`Es braucht mindestens ${QUALIFIERS} Teams.`);
  const claimed = await settings.updateOne(
    { _id: "tournament", phase: "setup" },
    { $set: { phase: "groups", singleGroup: true } },
  );
  if (claimed.modifiedCount === 0) throw new UserError("Das Turnier wurde bereits gestartet.");
  try {
    await games.deleteMany({});
    await insertGames(games, buildGroupGames(all));
  } catch (error) {
    await settings.updateOne({ _id: "tournament" }, { $set: { phase: "setup" } });
    throw error;
  }
}

export async function startPlayoffs() {
  const { teams, games, settings } = await collections();
  await requirePhase(settings, "groups");
  await completeGroupGames(teams, games, settings);
  const allGames = (await games.find().sort({ number: 1 }).toArray()).map(toGame);
  if (allGames.some((g) => g.status !== "done")) {
    throw new UserError("Die Finalrunde startet erst, wenn alle Gruppenspiele gespielt sind.");
  }
  const allTeams = (await teams.find().toArray()).map(toTeam);
  const standings = computeStandings(allTeams, allGames);
  const claimed = await settings.updateOne(
    { _id: "tournament", phase: "groups" },
    { $set: { phase: "playoffs" } },
  );
  if (claimed.modifiedCount === 0) throw new UserError("Die Finalrunde wurde bereits gestartet.");
  try {
    await insertGames(games, buildPlayoffGames(standings, randomUUID));
  } catch (error) {
    await settings.updateOne({ _id: "tournament" }, { $set: { phase: "groups" } });
    throw error;
  }
}

export async function cancelPlayoffs() {
  const { games, settings } = await collections();
  await requirePhase(settings, "playoffs");
  await games.deleteMany({ stage: { $ne: "group" } });
  await settings.updateOne({ _id: "tournament" }, { $set: { phase: "groups" } });
}

export async function resetResults() {
  const { games, settings } = await collections();
  await ensureSettings(settings);
  await games.deleteMany({});
  await settings.updateOne({ _id: "tournament" }, { $set: { phase: "setup" } });
}

export async function resetAll() {
  const { games, teams, settings } = await collections();
  await Promise.all([games.deleteMany({}), teams.deleteMany({})]);
  await settings.updateOne(
    { _id: "tournament" },
    { $set: { phase: "setup" } },
    { upsert: true },
  );
}

// ---------------------------------------------------------------------------
// Spiele

export async function assignGame(gameId: string, table: number) {
  const { games } = await collections();
  if (!Number.isInteger(table) || table < 1 || table > TABLE_COUNT) {
    throw new UserError("Diesen Tisch gibt es nicht.");
  }
  const game = await games.findOne({ _id: gameId });
  if (!game) throw new UserError("Spiel nicht gefunden.");
  if (game.status !== "open") throw new UserError("Das Spiel läuft schon oder ist beendet.");
  if (!game.team1Id || !game.team2Id) throw new UserError("Die Teams für dieses Spiel stehen noch nicht fest.");
  try {
    const res = await games.updateOne(
      { _id: gameId, status: "open" },
      { $set: { status: "live", table, startedAt: new Date() } },
    );
    if (res.modifiedCount === 0) throw new UserError("Das Spiel läuft schon oder ist beendet.");
  } catch (error) {
    if (isDuplicateKey(error)) throw new UserError(`Tisch ${table} ist gerade belegt.`);
    throw error;
  }
}

export async function releaseGame(gameId: string) {
  const { games } = await collections();
  const res = await games.updateOne(
    { _id: gameId, status: "live" },
    { $set: { status: "open", table: null, startedAt: null } },
  );
  if (res.modifiedCount === 0) throw new UserError("Dieses Spiel läuft nicht.");
}

async function syncBracket(games: Collection<GameDoc>) {
  const all = (await games.find().toArray()).map(toGame);
  for (const u of bracketUpdates(all)) {
    await games.updateOne({ _id: u.id }, { $set: { team1Id: u.team1Id, team2Id: u.team2Id } });
  }
}

/** Ergebnisse dürfen nur geändert werden, solange nichts darauf aufbaut. */
async function assertEditable(games: Collection<GameDoc>, settings: Collection<SettingsDoc>, game: GameDoc) {
  if (game.stage === "group") {
    const s = await ensureSettings(settings);
    if (s.phase === "playoffs") {
      throw new UserError("Gruppenspiele sind gesperrt, weil die Finalrunde läuft. Nimm die Finalrunde zuerst zurück.");
    }
  }
  if (game.stage === "semi") {
    const dependents = await games.countDocuments({
      stage: { $in: ["final", "third"] },
      status: { $in: ["live", "done"] },
    });
    if (dependents > 0) {
      throw new UserError("Finale oder Spiel um Platz 3 laufen schon. Das Halbfinale lässt sich nicht mehr ändern.");
    }
  }
}

export async function saveResult(gameId: string, winnerId: string, remaining: number) {
  const { games, settings } = await collections();
  const game = await games.findOne({ _id: gameId });
  if (!game) throw new UserError("Spiel nicht gefunden.");
  if (game.status === "open") throw new UserError("Das Spiel ist noch keinem Tisch zugewiesen.");
  if (!game.team1Id || !game.team2Id) throw new UserError("Die Teams stehen noch nicht fest.");
  if (winnerId !== game.team1Id && winnerId !== game.team2Id) throw new UserError("Bitte einen Sieger wählen.");
  if (!Number.isInteger(remaining) || remaining < 0 || remaining > CUPS) {
    throw new UserError(`Die Becherzahl muss zwischen 0 und ${CUPS} liegen.`);
  }
  if (game.status === "done") await assertEditable(games, settings, game);
  const scores = scoresFor(game, winnerId, remaining);
  await games.updateOne(
    { _id: gameId },
    {
      $set: {
        status: "done",
        table: null,
        winnerId,
        remaining,
        ...scores,
        finishedAt: new Date(),
      },
    },
  );
  if (game.stage === "semi") await syncBracket(games);
}

export async function reopenGame(gameId: string) {
  const { games, settings } = await collections();
  const game = await games.findOne({ _id: gameId });
  if (!game || game.status !== "done") throw new UserError("Dieses Spiel ist nicht beendet.");
  await assertEditable(games, settings, game);
  await games.updateOne(
    { _id: gameId },
    {
      $set: {
        status: "open",
        table: null,
        startedAt: null,
        finishedAt: null,
        winnerId: null,
        remaining: null,
        score1: null,
        score2: null,
      },
    },
  );
  if (game.stage === "semi") await syncBracket(games);
}
