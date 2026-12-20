import "server-only";
import { randomUUID } from "node:crypto";
import type { Collection } from "mongodb";
import { getDb } from "./mongodb";
import {
  CUPS,
  GROUP_IDS,
  TABLE_COUNT,
  bracketUpdates,
  buildGroupGames,
  buildPlayoffGames,
  scoresFor,
  splitIntoGroups,
  standingsByGroup,
  type Game,
  type GameStatus,
  type GroupId,
  type GroupNames,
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
  groupId: GroupId | null;
  createdAt: Date;
};

type GameDoc = {
  _id: string;
  number: number;
  stage: Stage;
  groupId: GroupId | null;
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
  groupNames: GroupNames;
};

export type Tournament = {
  phase: Phase;
  groupNames: GroupNames;
  teams: Team[];
  games: Game[];
};

const DEFAULT_GROUP_NAMES: GroupNames = { A: "Gruppe A", B: "Gruppe B" };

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
    { $setOnInsert: { phase: "setup", groupNames: DEFAULT_GROUP_NAMES } },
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
  groupId: d.groupId,
});

const toGame = (d: GameDoc): Game => ({
  id: d._id,
  number: d.number,
  stage: d.stage,
  groupId: d.groupId,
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
  const [s, teamDocs, gameDocs] = await Promise.all([
    ensureSettings(settings),
    teams.find().sort({ createdAt: 1 }).toArray(),
    games.find().sort({ number: 1 }).toArray(),
  ]);
  return {
    phase: s.phase,
    groupNames: { ...DEFAULT_GROUP_NAMES, ...s.groupNames },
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
// Teams und Gruppen

export type TeamInput = { name: string; player1: string; player2: string };

export async function createTeam(input: TeamInput) {
  const { teams, settings } = await collections();
  await requirePhase(settings, "setup");
  const doc: TeamDoc = {
    _id: randomUUID(),
    name: text(input.name, "Teamname"),
    player1: text(input.player1, "Spieler 1"),
    player2: text(input.player2, "Spieler 2"),
    groupId: null,
    createdAt: new Date(),
  };
  try {
    await teams.insertOne(doc);
  } catch (error) {
    if (isDuplicateKey(error)) throw new UserError("Diesen Teamnamen gibt es schon.");
    throw error;
  }
}

export async function updateTeam(id: string, input: TeamInput, groupId: GroupId | null | undefined) {
  const { teams, settings } = await collections();
  const s = await ensureSettings(settings);
  const set: Partial<TeamDoc> = {
    name: text(input.name, "Teamname"),
    player1: text(input.player1, "Spieler 1"),
    player2: text(input.player2, "Spieler 2"),
  };
  if (groupId !== undefined) {
    const current = await teams.findOne({ _id: id }, { projection: { groupId: 1 } });
    if (current && current.groupId !== groupId) {
      if (s.phase !== "setup") {
        throw new UserError("Die Gruppe lässt sich nur ändern, solange das Turnier nicht gestartet ist.");
      }
      set.groupId = groupId;
    }
  }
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

export async function renameGroups(names: GroupNames) {
  const { settings } = await collections();
  await ensureSettings(settings);
  await settings.updateOne(
    { _id: "tournament" },
    { $set: { groupNames: { A: text(names.A, "Name der ersten Gruppe", 24), B: text(names.B, "Name der zweiten Gruppe", 24) } } },
  );
}

/** Verteilt alle Teams neu und zufällig auf die beiden Gruppen. */
export async function randomizeGroups() {
  const { teams, settings } = await collections();
  await requirePhase(settings, "setup");
  const all = await teams.find({}, { projection: { _id: 1 } }).toArray();
  if (all.length < 4) throw new UserError("Für zwei Gruppen braucht es mindestens 4 Teams.");
  const split = splitIntoGroups(all.map((t) => t._id));
  await teams.bulkWrite(
    GROUP_IDS.flatMap((groupId) =>
      split[groupId].map((id) => ({
        updateOne: { filter: { _id: id }, update: { $set: { groupId } } },
      })),
    ),
  );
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
    groupId: g.groupId,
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

export async function startGroupPhase() {
  const { teams, games, settings } = await collections();
  await requirePhase(settings, "setup");
  const all = (await teams.find().toArray()).map(toTeam);
  if (all.some((t) => !t.groupId)) {
    throw new UserError("Es sind noch nicht alle Teams einer Gruppe zugeteilt.");
  }
  for (const g of GROUP_IDS) {
    if (all.filter((t) => t.groupId === g).length < 2) {
      throw new UserError("Jede Gruppe braucht mindestens 2 Teams.");
    }
  }
  const claimed = await settings.updateOne(
    { _id: "tournament", phase: "setup" },
    { $set: { phase: "groups" } },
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
  const allGames = (await games.find().sort({ number: 1 }).toArray()).map(toGame);
  if (allGames.some((g) => g.status !== "done")) {
    throw new UserError("Die Finalrunde startet erst, wenn alle Gruppenspiele gespielt sind.");
  }
  const allTeams = (await teams.find().toArray()).map(toTeam);
  const st = standingsByGroup(allTeams, allGames);
  const claimed = await settings.updateOne(
    { _id: "tournament", phase: "groups" },
    { $set: { phase: "playoffs" } },
  );
  if (claimed.modifiedCount === 0) throw new UserError("Die Finalrunde wurde bereits gestartet.");
  try {
    await insertGames(games, buildPlayoffGames(st.A, st.B, randomUUID));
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
    { $set: { phase: "setup", groupNames: DEFAULT_GROUP_NAMES } },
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
