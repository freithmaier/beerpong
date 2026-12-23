import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  bracketUpdates,
  buildGroupGames,
  buildPlayoffGames,
  buildTeamInfo,
  computeStandings,
  finalRanking,
  gameLabel,
  missingGroupGames,
  placeholderFor,
  roundRobin,
  scoresFor,
  sectionGames,
  type Game,
  type Team,
} from "./tournament.ts";

const team = (id: string): Team => ({
  id,
  name: `Team ${id}`,
  player1: `${id}1`,
  player2: `${id}2`,
});

let counter = 0;
const newId = () => `id${++counter}`;

function finish(game: Game, winnerId: string, remaining: number): Game {
  return { ...game, status: "done", winnerId, remaining, ...scoresFor(game, winnerId, remaining) };
}

/** Macht aus Spielvorlagen vollständige Spiele mit IDs und Nummern. */
function withIds(games: Omit<Game, "id" | "number">[]): Game[] {
  return games.map((g, i) => ({ ...g, id: `g${i + 1}`, number: i + 1 }));
}

describe("roundRobin", () => {
  test("jeder gegen jeden, jedes Paar genau einmal", () => {
    for (const n of [2, 3, 4, 5, 6]) {
      const ids = Array.from({ length: n }, (_, i) => i);
      const pairs = roundRobin(ids).flat();
      assert.equal(pairs.length, (n * (n - 1)) / 2);
      const keys = new Set(pairs.map(([a, b]) => [a, b].sort().join("-")));
      assert.equal(keys.size, pairs.length);
    }
  });

  test("in einer Runde spielt niemand doppelt", () => {
    for (const round of roundRobin([1, 2, 3, 4, 5, 6])) {
      const players = round.flat();
      assert.equal(new Set(players).size, players.length);
    }
  });
});

describe("gameLabel", () => {
  test("Gruppenphase, Halbfinale ohne Zahl, Platzspiele mit Platz", () => {
    const [group] = withIds(buildGroupGames([team("a"), team("b")]));
    assert.equal(gameLabel(group), "Gruppenphase");
    assert.equal(gameLabel({ ...group, stage: "semi", title: "Halbfinale 2" }), "Halbfinale");
    assert.equal(gameLabel({ ...group, stage: "third", title: "Spiel um Platz 3" }), "Spiel um Platz 3");
    assert.equal(gameLabel({ ...group, stage: "final", title: "Finale" }), "Finale");
  });
});

describe("sectionGames", () => {
  test("Finalrunde vor der Gruppenphase, in Spielplanreihenfolge, leere Abschnitte fehlen", () => {
    const [g1, g2, g3] = withIds(buildGroupGames([team("a"), team("b"), team("c")]));
    const semi: Game = { ...g3, stage: "semi", tag: "HF", title: "Halbfinale 1" };
    const sections = sectionGames([semi, g2, g1]);
    assert.deepEqual(
      sections.map((s) => [s.key, s.games.map((g) => g.number)]),
      [
        ["ko", [3]],
        ["group", [1, 2]],
      ],
    );
    assert.deepEqual(sectionGames([]), []);
  });
});

describe("Gruppenphase", () => {
  test("alle Teams in einer Gruppe, jedes Paar genau einmal", () => {
    for (const n of [4, 5, 8, 9]) {
      const games = buildGroupGames(Array.from({ length: n }, (_, i) => team(`t${i}`)));
      assert.equal(games.length, (n * (n - 1)) / 2);
      assert.equal(new Set(games.map((g) => [g.team1Id, g.team2Id].sort().join())).size, games.length);
      assert.ok(games.every((g) => g.status === "open" && g.stage === "group"));
    }
  });

  test("altes Turnier mit zwei Gruppen: nur die Spiele zwischen den Gruppen kommen dazu", () => {
    const a = ["a1", "a2", "a3"].map(team);
    const b = ["b1", "b2", "b3"].map(team);
    const old = withIds([...buildGroupGames(a), ...buildGroupGames(b)]).map((g) => finish(g, g.team2Id!, 3));
    const missing = missingGroupGames([...a, ...b], old);
    assert.equal(missing.length, 9);
    assert.ok(missing.every((g) => g.team1Id![0] !== g.team2Id![0]));
    const added = missing.map((g, i) => ({ ...g, number: old.length + i + 1 }));
    assert.deepEqual(missingGroupGames([...a, ...b], [...old, ...added]), []);
  });

  test("Tabelle: 3 Punkte pro Sieg, danach Becherdifferenz", () => {
    const [x, y, z] = [team("x"), team("y"), team("z")];
    const games = withIds(buildGroupGames([x, y, z]));
    const find = (p: string, q: string) =>
      games.find((g) => [g.team1Id, g.team2Id].sort().join() === [p, q].sort().join())!;
    const done = [
      finish(find("x", "y"), "x", 5), // x +5
      finish(find("x", "z"), "z", 1), // z +1, x -1
      finish(find("y", "z"), "y", 8), // y +8, z -8
    ];
    const rows = computeStandings([x, y, z], done);
    // x: 3 Punkte (+4), y: 3 Punkte (-5+8=+3), z: 3 Punkte (+1-8=-7)
    assert.deepEqual(
      rows.map((r) => [r.team.id, r.points, r.cupDiff]),
      [
        ["x", 3, 4],
        ["y", 3, 3],
        ["z", 3, -7],
      ],
    );
    assert.deepEqual(
      rows.map((r) => r.rank),
      [1, 2, 3],
    );
  });

  test("laufende und offene Spiele zählen nicht", () => {
    const games = withIds(buildGroupGames([team("x"), team("y")]));
    const live: Game = { ...games[0], status: "live", table: 1 };
    const rows = computeStandings([team("x"), team("y")], [live]);
    assert.ok(rows.every((r) => r.played === 0 && r.points === 0));
  });
});

describe("Finalrunde", () => {
  const teams = ["t1", "t2", "t3", "t4", "t5", "t6"].map(team);
  // Der niedrigere Index gewinnt immer, die Nummer im Namen ist also die Platzierung.
  const groupGames = withIds(buildGroupGames(teams)).map((g) => finish(g, [g.team1Id!, g.team2Id!].sort()[0], 3));
  const standings = computeStandings(teams, groupGames);

  const playoffs = (): Game[] => buildPlayoffGames(standings, newId).map((g, i) => ({ ...g, number: 100 + i }));
  const win = (games: Game[], id: string, winner: string) => games.map((g) => (g.id === id ? finish(g, winner, 2) : g));
  const sync = (games: Game[]) => {
    const updates = new Map(bracketUpdates(games).map((u) => [u.id, u]));
    return games.map((g) => ({ ...g, ...updates.get(g.id) }));
  };

  test("beste vier im Halbfinale, 1. gegen 4. und 2. gegen 3., Finale noch ohne Teams", () => {
    const ko = playoffs();
    assert.deepEqual(
      ko.map((g) => [g.tag, g.team1Id, g.team2Id]),
      [
        ["HF", "t1", "t4"],
        ["HF", "t2", "t3"],
        ["P3", null, null],
        ["F", null, null],
      ],
    );
    assert.deepEqual(ko[3].from, [ko[0].id, ko[1].id]);
  });

  test("Finale und Platz 3 füllen sich, wenn beide Halbfinals fertig sind, danach steht der Endstand", () => {
    let ko = playoffs();
    const [hf1, hf2, third, final] = ko;
    assert.equal(placeholderFor(final, 1, ko), "Sieger Halbfinale 1");
    assert.equal(placeholderFor(third, 2, ko), "Verlierer Halbfinale 2");
    ko = win(ko, hf1.id, "t4");
    assert.deepEqual(bracketUpdates(ko), []);
    ko = sync(win(ko, hf2.id, "t2"));
    assert.deepEqual([ko[3].team1Id, ko[3].team2Id], ["t4", "t2"]);
    assert.deepEqual([ko[2].team1Id, ko[2].team2Id], ["t1", "t3"]);
    ko = win(ko, final.id, "t2");
    assert.equal(finalRanking([...groupGames, ...ko], standings), null);
    ko = win(ko, third.id, "t3");
    assert.deepEqual(
      finalRanking([...groupGames, ...ko], standings)!.map((r) => [r.rank, r.teamId]),
      [
        [1, "t2"],
        [2, "t4"],
        [3, "t3"],
        [4, "t1"],
        [5, "t5"],
        [6, "t6"],
      ],
    );
  });

  test("alte Finalrunde mit Platzierungsspiel: das Ergebnis zählt weiter für den Endstand", () => {
    let ko = playoffs();
    const [hf1, hf2, third, final] = ko;
    const place: Game = { ...final, id: "p5", number: 200, stage: "place", tag: "P5", place: 5, from: null, team1Id: "t5", team2Id: "t6" };
    ko = sync(win(win(ko, hf1.id, "t1"), hf2.id, "t2"));
    ko = win(win(ko, third.id, "t3"), final.id, "t1");
    const ranking = finalRanking([...ko, finish(place, "t6", 1)], standings)!;
    assert.deepEqual(ranking.map((r) => r.teamId), ["t1", "t2", "t3", "t4", "t6", "t5"]);
  });

  test("weniger als vier Teams werden abgelehnt", () => {
    assert.throws(() => buildPlayoffGames(standings.slice(0, 3), newId));
  });
});

describe("Team-Info", () => {
  test("Spielplan pro Team mit Ergebnis aus Sicht des Teams", () => {
    const teams = [team("x"), team("y")];
    const games = withIds(buildGroupGames(teams));
    const done = [finish(games[0], "y", 4)]; // y gewinnt 10:6
    const info = buildTeamInfo(teams, done);
    assert.equal(info.x.fixtures[0].score, "6 : 10");
    assert.equal(info.x.fixtures[0].outcome, "L");
    assert.equal(info.y.fixtures[0].score, "10 : 6");
    assert.equal(info.y.rank, 1);
    assert.equal(buildTeamInfo(teams, games).y.rank, null);
  });
});
