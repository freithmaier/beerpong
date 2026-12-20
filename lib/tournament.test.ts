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
  placeholderFor,
  roundRobin,
  scoresFor,
  sectionGames,
  splitIntoGroups,
  standingsByGroup,
  type Game,
  type GroupId,
  type Team,
} from "./tournament.ts";

const team = (id: string, groupId: GroupId | null): Team => ({
  id,
  name: `Team ${id}`,
  player1: `${id}1`,
  player2: `${id}2`,
  groupId,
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
  test("Gruppenname, Halbfinale ohne Zahl, Platzspiele mit Platz", () => {
    const names = { A: "Nord", B: "Süd" };
    const [group] = withIds(buildGroupGames([team("a1", "A"), team("a2", "A")]));
    assert.equal(gameLabel(group, names), "Nord");
    const base = { ...group, groupId: null };
    assert.equal(gameLabel({ ...base, stage: "semi", title: "Halbfinale 2" }, names), "Halbfinale");
    assert.equal(gameLabel({ ...base, stage: "place", title: "Spiel um Platz 5" }, names), "Spiel um Platz 5");
    assert.equal(gameLabel({ ...base, stage: "final", title: "Finale" }, names), "Finale");
  });
});

describe("sectionGames", () => {
  test("Gruppe A und Gruppe B getrennt, jeweils in Spielplanreihenfolge", () => {
    const teams = [team("a1", "A"), team("a2", "A"), team("a3", "A"), team("b1", "B"), team("b2", "B"), team("b3", "B")];
    // Der Spielplan wechselt zwischen den Gruppen ab, die Anzeige soll sie trennen.
    const games = withIds(buildGroupGames(teams));
    const sections = sectionGames(games);
    assert.deepEqual(
      sections.map((s) => s.key),
      ["A", "B"],
    );
    for (const s of sections) {
      assert.ok(s.games.every((g) => g.groupId === s.key));
      assert.deepEqual(
        s.games.map((g) => g.number),
        [...s.games.map((g) => g.number)].sort((x, y) => x - y),
      );
    }
    assert.equal(sections.flatMap((s) => s.games).length, games.length);
  });

  test("Finalrunde steht als eigener Abschnitt vor den Gruppen, leere Abschnitte fehlen", () => {
    const [first, second] = withIds(buildGroupGames([team("a1", "A"), team("a2", "A"), team("a3", "A")]));
    const semi: Game = { ...second, stage: "semi", groupId: null, tag: "HF", title: "Halbfinale 1" };
    const sections = sectionGames([semi, first]);
    assert.deepEqual(
      sections.map((s) => s.key),
      ["ko", "A"],
    );
    assert.deepEqual(sectionGames([]), []);
  });
});

describe("splitIntoGroups", () => {
  test("alle Teams genau einmal, Größen höchstens 1 auseinander", () => {
    for (const n of [0, 1, 2, 5, 8, 9]) {
      const ids = Array.from({ length: n }, (_, i) => `t${i}`);
      const { A, B } = splitIntoGroups(ids);
      assert.equal(A.length + B.length, n);
      assert.ok(Math.abs(A.length - B.length) <= 1);
      assert.deepEqual([...A, ...B].sort(), [...ids].sort());
    }
  });

  test("mit festem Zufall reproduzierbar", () => {
    const rng = () => 0.3;
    const ids = ["a", "b", "c", "d"];
    assert.deepEqual(splitIntoGroups(ids, rng), splitIntoGroups(ids, rng));
  });
});

describe("Gruppenphase", () => {
  const teams = [
    team("a1", "A"),
    team("a2", "A"),
    team("a3", "A"),
    team("a4", "A"),
    team("b1", "B"),
    team("b2", "B"),
    team("b3", "B"),
    team("b4", "B"),
  ];

  test("12 Spiele bei zwei Gruppen mit je 4 Teams, A und B wechseln sich ab", () => {
    const games = buildGroupGames(teams);
    assert.equal(games.length, 12);
    assert.deepEqual(
      games.slice(0, 4).map((g) => g.groupId),
      ["A", "B", "A", "B"],
    );
    assert.ok(games.every((g) => g.status === "open" && g.tag === g.groupId));
  });

  test("Tabelle: 3 Punkte pro Sieg, danach Becherdifferenz", () => {
    const [x, y, z] = [team("x", "A"), team("y", "A"), team("z", "A")];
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
    const games = withIds(buildGroupGames([team("x", "A"), team("y", "A")]));
    const live: Game = { ...games[0], status: "live", table: 1 };
    const rows = computeStandings([team("x", "A"), team("y", "A")], [live]);
    assert.ok(rows.every((r) => r.played === 0 && r.points === 0));
  });
});

describe("Finalrunde", () => {
  const teams = [
    ...["a1", "a2", "a3", "a4"].map((id) => team(id, "A")),
    ...["b1", "b2", "b3", "b4"].map((id) => team(id, "B")),
  ];

  /** Gruppen, in denen die Nummer im Namen der Platzierung entspricht. */
  function standingsInOrder() {
    const games = withIds(buildGroupGames(teams)).map((g) => {
      // der niedrigere Index gewinnt immer
      const winner = [g.team1Id!, g.team2Id!].sort()[0];
      return finish(g, winner, 3);
    });
    return { games, standings: standingsByGroup(teams, games) };
  }

  test("Halbfinale über Kreuz, Platzierungsspiele, Finale ohne Teams", () => {
    const { standings } = standingsInOrder();
    assert.deepEqual(standings.A.map((r) => r.team.id), ["a1", "a2", "a3", "a4"]);
    const ko = buildPlayoffGames(standings.A, standings.B, newId);
    assert.deepEqual(
      ko.map((g) => g.tag),
      ["HF", "HF", "P5", "P7", "P3", "F"],
    );
    assert.deepEqual([ko[0].team1Id, ko[0].team2Id], ["a1", "b2"]);
    assert.deepEqual([ko[1].team1Id, ko[1].team2Id], ["b1", "a2"]);
    assert.deepEqual([ko[2].team1Id, ko[2].team2Id], ["a3", "b3"]);
    assert.deepEqual([ko[3].team1Id, ko[3].team2Id], ["a4", "b4"]);
    const final = ko.find((g) => g.stage === "final")!;
    assert.equal(final.team1Id, null);
    assert.deepEqual(final.from, [ko[0].id, ko[1].id]);
  });

  test("Finale und Platz 3 füllen sich erst, wenn beide Halbfinals fertig sind", () => {
    const { standings } = standingsInOrder();
    const ko = withIds(buildPlayoffGames(standings.A, standings.B, newId));
    // IDs so umbiegen, dass die from-Verweise stimmen
    const [hf1, hf2] = ko;
    const fixed = ko.map((g) => (g.from ? { ...g, from: [hf1.id, hf2.id] as [string, string] } : g));
    assert.deepEqual(bracketUpdates(fixed), []);

    const one = fixed.map((g) => (g.id === hf1.id ? finish(g, "a1", 2) : g));
    assert.deepEqual(bracketUpdates(one), []);

    const both = one.map((g) => (g.id === hf2.id ? finish(g, "a2", 4) : g));
    const updates = bracketUpdates(both);
    const final = both.find((g) => g.stage === "final")!;
    const third = both.find((g) => g.stage === "third")!;
    assert.deepEqual(
      updates.find((u) => u.id === final.id),
      { id: final.id, team1Id: "a1", team2Id: "a2" },
    );
    assert.deepEqual(
      updates.find((u) => u.id === third.id),
      { id: third.id, team1Id: "b2", team2Id: "b1" },
    );
    assert.equal(placeholderFor(final, 1, fixed), "Sieger Halbfinale 1");
    assert.equal(placeholderFor(third, 2, fixed), "Verlierer Halbfinale 2");
  });

  test("Endstand erst nach dem letzten Spiel", () => {
    const { standings } = standingsInOrder();
    let ko = withIds(buildPlayoffGames(standings.A, standings.B, newId));
    const [hf1, hf2] = ko;
    ko = ko.map((g) => (g.from ? { ...g, from: [hf1.id, hf2.id] as [string, string] } : g));
    ko = ko.map((g) => (g.id === hf1.id ? finish(g, "a1", 2) : g));
    ko = ko.map((g) => (g.id === hf2.id ? finish(g, "a2", 4) : g));
    for (const u of bracketUpdates(ko)) {
      ko = ko.map((g) => (g.id === u.id ? { ...g, team1Id: u.team1Id, team2Id: u.team2Id } : g));
    }
    assert.equal(finalRanking(ko, standings), null);
    ko = ko.map((g) => {
      if (g.stage === "final") return finish(g, "a2", 1);
      if (g.stage === "third") return finish(g, "b1", 5);
      if (g.stage === "place" && g.place === 5) return finish(g, "b3", 2);
      if (g.stage === "place" && g.place === 7) return finish(g, "a4", 2);
      return g;
    });
    const ranking = finalRanking(ko, standings)!;
    assert.deepEqual(
      ranking.map((r) => [r.rank, r.teamId]),
      [
        [1, "a2"],
        [2, "a1"],
        [3, "b1"],
        [4, "b2"],
        [5, "b3"],
        [6, "a3"],
        [7, "a4"],
        [8, "b4"],
      ],
    );
  });

  test("zu kleine Gruppe wird abgelehnt", () => {
    const { standings } = standingsInOrder();
    assert.throws(() => buildPlayoffGames(standings.A.slice(0, 1), standings.B, newId));
  });

  test("ungleich große Gruppen: Team ohne Gegner kommt nach den Paaren", () => {
    const uneven = [...teams, team("a5", "A")];
    const games = withIds(buildGroupGames(uneven)).map((g) =>
      finish(g, [g.team1Id!, g.team2Id!].sort()[0], 3),
    );
    const st = standingsByGroup(uneven, games);
    let ko = withIds(buildPlayoffGames(st.A, st.B, newId));
    const [hf1, hf2] = ko;
    ko = ko.map((g) => (g.from ? { ...g, from: [hf1.id, hf2.id] as [string, string] } : g));
    ko = ko.map((g) => {
      const winner = g.team1Id ?? "x";
      return g.stage === "semi" ? finish(g, winner, 1) : g;
    });
    for (const u of bracketUpdates(ko)) {
      ko = ko.map((g) => (g.id === u.id ? { ...g, team1Id: u.team1Id, team2Id: u.team2Id } : g));
    }
    ko = ko.map((g) => (g.status === "done" ? g : finish(g, g.team1Id!, 1)));
    const ranking = finalRanking(ko, st)!;
    assert.equal(ranking.length, uneven.length);
    assert.equal(ranking.at(-1)!.teamId, "a5");
  });
});

describe("Team-Info", () => {
  test("Spielplan pro Team mit Ergebnis aus Sicht des Teams", () => {
    const teams = [team("x", "A"), team("y", "A")];
    const games = withIds(buildGroupGames(teams));
    const done = [finish(games[0], "y", 4)]; // y gewinnt 10:6
    const info = buildTeamInfo(teams, done, { A: "Gruppe A", B: "Gruppe B" });
    assert.equal(info.x.fixtures[0].score, "6 : 10");
    assert.equal(info.x.fixtures[0].outcome, "L");
    assert.equal(info.y.fixtures[0].score, "10 : 6");
    assert.equal(info.y.rank, 1);
    assert.equal(info.y.groupName, "Gruppe A");
  });
});
