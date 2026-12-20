import type { Metadata } from "next";
import { ArrowRight, Beer, Check, ChevronRight, ListChecks, LogOut, Plus, RotateCcw, Shuffle, TriangleAlert, Trophy, Users } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import {
  assignGameAction,
  loginAction,
  logoutAction,
  randomizeGroupsAction,
  releaseGameAction,
  startGroupPhaseAction,
  startPlayoffsAction,
} from "@/app/actions";
import { ActionForm, ConfirmButton, SubmitButton } from "@/components/action-form";
import { AdminTitle, PHASE_LABEL } from "@/components/admin-bits";
import { TeamLabel } from "@/components/admin-team";
import { aBtn, aBtnPrimary, aCard, aField, aH2, aLabel } from "@/components/admin-ui";
import { BlockSkeleton } from "@/components/states";
import { tableStyle, type TableNumber } from "@/components/ui";
import { isAdmin } from "@/lib/auth";
import { GROUP_IDS, TABLE_COUNT, finalRanking, isKnockout, placeholderFor, type Game, type Team } from "@/lib/tournament";
import { loadView, type View } from "@/lib/view";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <>
      <AdminTitle>Admin</AdminTitle>
      <Suspense fallback={<BlockSkeleton rows={1} />}>
        <AdminHome />
      </Suspense>
    </>
  );
}

async function AdminHome() {
  if (!(await isAdmin())) return <Login />;
  return <Dashboard />;
}

function Login() {
  return (
    <ActionForm action={loginAction} className={aCard}>
      <label htmlFor="pin" className={aLabel}>
        PIN
      </label>
      <input id="pin" name="pin" type="password" autoComplete="current-password" required className={aField} />
      <SubmitButton className={`${aBtnPrimary} mt-3 w-full`}>Anmelden</SubmitButton>
    </ActionForm>
  );
}

const STEPS = ["Teams", "Gruppen", "Gruppenphase", "Finalrunde"];

async function Dashboard() {
  const v = await loadView();
  const teamById = new Map<string, Team>(v.teams.map((t) => [t.id, t]));
  const teamOf = (id: string | null) => (id ? teamById.get(id) : undefined);
  const placeholder = (g: Game, slot: 1 | 2) => placeholderFor(g, slot, v.games);
  const tables = Array.from({ length: TABLE_COUNT }, (_, i) => (i + 1) as TableNumber);
  const liveAt = (n: number) => v.games.find((g) => g.status === "live" && g.table === n);
  const playingTable = new Map<string, number>();
  for (const g of v.games.filter((x) => x.status === "live")) {
    if (g.table && g.team1Id) playingTable.set(g.team1Id, g.table);
    if (g.table && g.team2Id) playingTable.set(g.team2Id, g.table);
  }
  const ready = v.games.filter((g) => g.status === "open" && g.team1Id && g.team2Id);
  const waiting = v.games.filter((g) => g.status === "open" && (!g.team1Id || !g.team2Id));

  const groupGames = v.games.filter((g) => g.stage === "group");
  const doneGroup = groupGames.filter((g) => g.status === "done").length;
  const koGames = v.games.filter(isKnockout);
  const doneKo = koGames.filter((g) => g.status === "done").length;
  const counts = GROUP_IDS.map((g) => v.teams.filter((t) => t.groupId === g).length);
  const unassigned = v.teams.filter((t) => !t.groupId).length;
  const finished = finalRanking(v.games, v.standings) !== null;

  const teamsReady = v.teams.length >= 4;
  const groupsReady = teamsReady && unassigned === 0 && counts.every((c) => c >= 2);
  // Welcher der vier Schritte gerade dran ist (0 bis 3, 4 = alles erledigt)
  const current =
    v.phase === "setup"
      ? !teamsReady
        ? 0
        : !groupsReady
          ? 1
          : 2
      : v.phase === "groups"
        ? doneGroup < groupGames.length
          ? 2
          : 3
        : finished
          ? 4
          : 3;

  return (
    <div className="flex flex-col gap-4">
      <p className="-mt-2 text-[14px] text-muted">{PHASE_LABEL[v.phase]}</p>

      <section aria-label="Nächster Schritt" className="rounded-lg border-2 border-violet bg-white p-3">
        <p className="text-[12px] font-bold uppercase tracking-wide text-violet">
          {current < 4 ? `Nächster Schritt (${current + 1} von 4)` : "Turnier beendet"}
        </p>
        <NextStep
          v={v}
          doneGroup={doneGroup}
          totalGroup={groupGames.length}
          doneKo={doneKo}
          totalKo={koGames.length}
          unassigned={unassigned}
          counts={counts}
          finished={finished}
          teamsReady={teamsReady}
          groupsReady={groupsReady}
        />
        <ol className="mt-3 grid grid-cols-[1fr_1fr_1.35fr_1.2fr] gap-1 border-t border-[#e1e4ec] pt-2 text-center text-[12px] font-semibold" aria-label="Schritte">
          {STEPS.map((s, i) => (
            <li key={s} aria-current={i === current ? "step" : undefined} className={i === current ? "text-violet" : "text-[#4a4d6a]"}>
              <span
                className={`mx-auto mb-0.5 flex h-6 w-6 items-center justify-center rounded-full text-[13px] ${
                  i < current ? "bg-[#15803d] text-white" : i === current ? "bg-violet text-white" : "border border-[#7d8399] text-[#4a4d6a]"
                }`}
              >
                {i < current ? <Check size={14} strokeWidth={3} aria-hidden="true" /> : i + 1}
              </span>
              {s}
            </li>
          ))}
        </ol>
      </section>

      {v.phase !== "setup" && (
        <>
          <section aria-label="Tische" className="flex flex-col gap-2">
            {tables.map((n) => {
              const game = liveAt(n);
              return game ? (
                <LiveTable
                  key={n}
                  n={n}
                  game={game}
                  where={game.groupId ? v.groupNames[game.groupId] : game.title}
                  a={<TeamLabel team={teamOf(game.team1Id)} fallback={placeholder(game, 1)} className="text-[17px] leading-5" />}
                  b={<TeamLabel team={teamOf(game.team2Id)} fallback={placeholder(game, 2)} className="text-[17px] leading-5" />}
                />
              ) : (
                <FreeTable key={n} n={n} />
              );
            })}
          </section>

          <section aria-labelledby="open-games">
            <h2 id="open-games" className={aH2}>
              Offene Spiele
            </h2>
            <p className="mb-2 text-[14px] leading-5 text-muted">Tippe bei einem Spiel auf die Tischnummer, um es dort zu starten.</p>
            {ready.length === 0 ? (
              <p className={`${aCard} text-[15px] leading-6`}>
                {waiting.length > 0
                  ? "Gerade ist kein Spiel startklar. Die nächsten folgen, sobald die vorherigen gespielt sind."
                  : "Alle Spiele sind gespielt."}
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {ready.map((g) => (
                  <li key={g.id} className={aCard}>
                    <ActionForm action={assignGameAction}>
                      <input type="hidden" name="gameId" value={g.id} />
                      <div className="flex items-center gap-2.5">
                        <span className="min-w-0 flex-1 text-[16px] leading-5">
                          <TeamLabel team={teamOf(g.team1Id)} fallback={placeholder(g, 1)} />
                          <span className="my-0.5 block text-[12px] text-muted">gegen</span>
                          <TeamLabel team={teamOf(g.team2Id)} fallback={placeholder(g, 2)} />
                          <span className="mt-0.5 block text-[12px] font-semibold text-muted">
                            {g.groupId ? v.groupNames[g.groupId] : g.title}
                          </span>
                        </span>
                        <span className="flex shrink-0 gap-1.5">
                          {tables.map((n) => {
                            const busy = Boolean(liveAt(n));
                            return (
                              <SubmitButton
                                key={n}
                                name="table"
                                value={String(n)}
                                disabled={busy}
                                label={busy ? `Tisch ${n} ist belegt` : `${teamOf(g.team1Id)?.name ?? placeholder(g, 1)} gegen ${teamOf(g.team2Id)?.name ?? placeholder(g, 2)} auf Tisch ${n} starten`}
                                className={`flex h-12 w-12 flex-col items-center justify-center rounded-lg leading-none ${tableStyle[n].chip}`}
                              >
                                <span className="text-[10px] font-semibold">Tisch</span>
                                <span className="text-[20px] font-bold">{n}</span>
                              </SubmitButton>
                            );
                          })}
                        </span>
                      </div>
                      {[g.team1Id, g.team2Id].map((id) =>
                        id && playingTable.has(id) ? (
                          <p key={id} className="mt-1.5 flex items-start gap-1 text-[13px] font-semibold leading-4 text-danger">
                            <TriangleAlert size={14} className="mt-px shrink-0" aria-hidden="true" />
                            {teamById.get(id)?.name} spielt gerade an Tisch {playingTable.get(id)}.
                          </p>
                        ) : null,
                      )}
                    </ActionForm>
                  </li>
                ))}
              </ul>
            )}
            {waiting.length > 0 && (
              <div className="mt-3">
                <h3 className="text-[14px] font-semibold">Noch nicht startklar</h3>
                <ul className="mt-1 divide-y divide-[#e1e4ec] rounded-lg border border-[#c3c8d6] bg-white">
                  {waiting.map((g) => (
                    <li key={g.id} className="flex gap-2.5 px-3 py-2 text-[14px] leading-5 text-muted">
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-ink">{g.title}</span>
                        <span className="block break-words">
                          {teamOf(g.team1Id)?.name ?? placeholder(g, 1)} gegen {teamOf(g.team2Id)?.name ?? placeholder(g, 2)}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </>
      )}

      <TeamsOverview v={v} playingTable={playingTable} />

      <nav aria-label="Verwaltung" className="flex flex-col gap-1.5">
        <h2 className={aH2}>Verwalten</h2>
        {[
          { href: "/admin/teams", icon: Users, title: "Teams und Gruppen", hint: `${v.teams.length} Teams anlegen, ändern, zuteilen` },
          { href: "/admin/spiele", icon: ListChecks, title: "Spiele und Ergebnisse", hint: "Alle Spiele, Ergebnisse ändern" },
          { href: "/admin/turnier", icon: RotateCcw, title: "Turnier und Zurücksetzen", hint: "Phase im Detail, neu beginnen" },
        ].map(({ href, icon: Icon, title, hint }) => (
          <Link key={href} href={href} className="flex min-h-12 items-center gap-2.5 rounded-lg border border-ink bg-white px-3 py-1.5">
            <Icon size={20} aria-hidden="true" />
            <span className="flex-1">
              <span className="block text-[16px] font-semibold leading-5">{title}</span>
              <span className="block text-[13px] leading-4 text-muted">{hint}</span>
            </span>
            <ChevronRight size={18} aria-hidden="true" />
          </Link>
        ))}
      </nav>

      <form action={logoutAction}>
        <button type="submit" className={`${aBtn} w-full`}>
          <LogOut size={18} aria-hidden="true" />
          Abmelden
        </button>
      </form>
    </div>
  );
}

/** Der Inhalt des Kastens „Nächster Schritt“: immer genau das, was jetzt zu tun ist. */
function NextStep({
  v,
  doneGroup,
  totalGroup,
  doneKo,
  totalKo,
  unassigned,
  counts,
  finished,
  teamsReady,
  groupsReady,
}: {
  v: View;
  doneGroup: number;
  totalGroup: number;
  doneKo: number;
  totalKo: number;
  unassigned: number;
  counts: number[];
  finished: boolean;
  teamsReady: boolean;
  groupsReady: boolean;
}) {
  const title = "text-[20px] font-bold leading-6";
  const text = "mt-1 text-[15px] leading-6";
  const assigned = v.teams.length - unassigned;

  if (v.phase === "setup") {
    if (!teamsReady) {
      return (
        <>
          <h2 className={title}>{v.teams.length === 0 ? "Teams anlegen" : "Weitere Teams anlegen"}</h2>
          <p className={text}>
            {v.teams.length === 0
              ? "Trage jedes Team mit Teamname und zwei Spielern ein."
              : `Bisher ${v.teams.length} Teams. Für zwei Gruppen braucht es mindestens 4.`}
          </p>
          <Link href="/admin/teams" className={`${aBtnPrimary} mt-3 w-full`}>
            <Plus size={18} aria-hidden="true" />
            Teams anlegen
          </Link>
        </>
      );
    }
    if (!groupsReady) {
      return (
        <>
          <h2 className={title}>Teams auf Gruppen verteilen</h2>
          <p className={text}>
            {unassigned > 0
              ? `${unassigned} von ${v.teams.length} Teams haben noch keine Gruppe.`
              : "Jede Gruppe braucht mindestens 2 Teams."}
          </p>
          <ActionForm key="random" action={randomizeGroupsAction} className="mt-3">
            {assigned > 0 ? (
              <ConfirmButton
                label={
                  <>
                    <Shuffle size={18} aria-hidden="true" />
                    Zufällig verteilen
                  </>
                }
                title="Gruppen neu auslosen?"
                description="Bereits zugeteilte Teams werden neu gemischt, deine manuellen Zuteilungen gehen verloren."
                confirmLabel="Neu auslosen"
                className={`${aBtnPrimary} w-full`}
                confirmClassName={aBtnPrimary}
              />
            ) : (
              <SubmitButton className={`${aBtnPrimary} w-full`}>
                <Shuffle size={18} aria-hidden="true" />
                Zufällig verteilen
              </SubmitButton>
            )}
          </ActionForm>
          <Link href="/admin/teams" className={`${aBtn} mt-2 w-full`}>
            Selbst zuteilen
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </>
      );
    }
    return (
      <>
        <h2 className={title}>Gruppenphase starten</h2>
        <p className={text}>
          Alles bereit: {v.teams.length} Teams, {GROUP_IDS.map((g, i) => `${counts[i]} in ${v.groupNames[g]}`).join(" und ")}. Der Spielplan
          wird erstellt, danach sind die Gruppen gesperrt.
        </p>
        <ActionForm key="start" action={startGroupPhaseAction} className="mt-3">
          <ConfirmButton
            label={
              <>
                <Beer size={18} aria-hidden="true" />
                Gruppenphase starten
              </>
            }
            title="Gruppenphase starten?"
            description="Der Spielplan wird erstellt. Teams und Gruppen lassen sich danach nicht mehr ändern."
            confirmLabel="Starten"
            className={`${aBtnPrimary} min-h-12 w-full text-[17px]`}
            confirmClassName={aBtnPrimary}
          />
        </ActionForm>
      </>
    );
  }

  if (v.phase === "groups") {
    const left = totalGroup - doneGroup;
    return (
      <>
        <h2 className={title}>{left === 0 ? "Finalrunde starten" : "Gruppenspiele laufen"}</h2>
        <p className={text}>
          {left === 0
            ? "Alle Gruppenspiele sind gespielt. Jetzt geht es ins Halbfinale."
            : `${doneGroup} von ${totalGroup} gespielt. Starte unten die offenen Spiele an den Tischen.`}
        </p>
        <Bar value={doneGroup} max={totalGroup} />
        <ActionForm key="playoffs" action={startPlayoffsAction} className="mt-3">
          <ConfirmButton
            label={
              <>
                <Trophy size={18} aria-hidden="true" />
                Finalrunde starten
              </>
            }
            title="Finalrunde starten?"
            description="Die Gruppentabellen werden eingefroren und die K.O.-Spiele erstellt."
            confirmLabel="Starten"
            className={`${aBtnPrimary} w-full`}
            confirmClassName={aBtnPrimary}
            disabled={left > 0}
          />
          {left > 0 && <p className="mt-1.5 text-[13px] leading-4 text-muted">Erst möglich, wenn alle Gruppenspiele gespielt sind. Es fehlen noch {left}.</p>}
        </ActionForm>
      </>
    );
  }

  return (
    <>
      <h2 className={title}>{finished ? "Turnier beendet" : "Finalrunde läuft"}</h2>
      <p className={text}>{finished ? "Der Endstand steht bei den Tabellen." : `${doneKo} von ${totalKo} Finalspielen gespielt.`}</p>
      <Bar value={doneKo} max={totalKo} />
      {finished && (
        <Link href="/tabellen" className={`${aBtnPrimary} mt-3 w-full`}>
          <Trophy size={18} aria-hidden="true" />
          Endstand ansehen
        </Link>
      )}
    </>
  );
}

/** Einfacher Fortschrittsbalken ohne Animation. */
function Bar({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? Math.round((Math.min(value, max) / max) * 100) : 0;
  return (
    <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[#e1e4ec]" role="presentation">
      <div className="h-full bg-violet" style={{ width: `${pct}%` }} />
    </div>
  );
}

function LiveTable({
  n,
  game,
  a,
  b,
  where,
}: {
  n: TableNumber;
  game: Game;
  a: React.ReactNode;
  b: React.ReactNode;
  where: string | null;
}) {
  return (
    <section aria-label={`Tisch ${n}`} className={`overflow-hidden rounded-lg border-2 bg-white ${n === 1 ? "border-t1" : "border-t2"}`}>
      <div className={`flex items-center justify-between px-3 py-1.5 ${tableStyle[n].chip}`}>
        <span className="text-[16px] font-bold">Tisch {n}</span>
        <span className="text-[14px] font-semibold">
          Läuft{where ? ` · ${where}` : ""}
        </span>
      </div>
      <div className="p-3">
        {a}
        <span className="my-0.5 block text-[12px] text-muted">gegen</span>
        {b}
        <ActionForm action={releaseGameAction} className="mt-3" showMessage={false}>
          <input type="hidden" name="gameId" value={game.id} />
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <Link href={`/admin/ergebnis/${game.id}`} className={aBtnPrimary}>
              Ergebnis eintragen
            </Link>
            <SubmitButton className={aBtn}>Freigeben</SubmitButton>
          </div>
        </ActionForm>
      </div>
    </section>
  );
}

function FreeTable({ n }: { n: TableNumber }) {
  return (
    <section aria-label={`Tisch ${n}`} className={`overflow-hidden rounded-lg border-2 bg-white ${n === 1 ? "border-t1" : "border-t2"}`}>
      <div className={`flex items-center justify-between px-3 py-1.5 ${tableStyle[n].chip}`}>
        <span className="text-[16px] font-bold">Tisch {n}</span>
        <span className="text-[14px] font-semibold">Frei</span>
      </div>
      <p className="px-3 py-2 text-[14px] leading-5 text-muted">Hier läuft gerade nichts. Starte unten ein Spiel auf Tisch {n}.</p>
    </section>
  );
}

/** Alle Teams mit Namen und Spielern, nach Gruppen getrennt. Zeigt auch, wer gerade spielt. */
function TeamsOverview({ v, playingTable }: { v: View; playingTable: Map<string, number> }) {
  if (v.teams.length === 0) return null;
  const started = v.phase !== "setup";
  const rowsFor = (g: (typeof GROUP_IDS)[number]) =>
    started
      ? v.standings[g].map((r) => ({ team: r.team, played: r.played, points: r.points }))
      : v.teams.filter((t) => t.groupId === g).map((team) => ({ team, played: 0, points: 0 }));
  const none = v.teams.filter((t) => !t.groupId);
  return (
    <section aria-labelledby="teams-overview">
      <h2 id="teams-overview" className={`${aH2} mb-1.5`}>
        Alle Teams
      </h2>
      <div className="flex flex-col gap-2">
        {GROUP_IDS.map((g) => (
          <div key={g} className="overflow-hidden rounded-lg border border-[#c3c8d6] bg-white">
            <h3 className="bg-ink px-3 py-1.5 text-[15px] font-semibold text-white">{v.groupNames[g]}</h3>
            {rowsFor(g).length === 0 ? (
              <p className="px-3 py-2 text-[14px] text-muted">Noch keine Teams in dieser Gruppe.</p>
            ) : (
              <table className="tabular w-full border-collapse text-[15px]">
                {started && (
                  <thead>
                    <tr className="text-left text-[12px] font-semibold text-muted">
                      <th scope="col" className="px-3 pb-0.5 pt-1.5 font-semibold">Team</th>
                      <th scope="col" className="px-1.5 pb-0.5 pt-1.5 text-right font-semibold">Sp.</th>
                      <th scope="col" className="px-1.5 pb-0.5 pt-1.5 text-right font-semibold">Pkt.</th>
                      <th scope="col" className="px-2 pb-0.5 pt-1.5 font-semibold">Tisch</th>
                    </tr>
                  </thead>
                )}
                <tbody>
                  {rowsFor(g).map((r) => {
                    const t = playingTable.get(r.team.id);
                    return (
                      <tr key={r.team.id} className="border-t border-[#e1e4ec] align-top">
                        <th scope="row" className="px-3 py-1.5 text-left font-normal">
                          <TeamLabel team={r.team} />
                        </th>
                        {started && <td className="px-1.5 py-1.5 text-right">{r.played}</td>}
                        {started && <td className="px-1.5 py-1.5 text-right font-bold">{r.points}</td>}
                        {started && (
                          <td className="px-2 py-1.5">
                            {t === 1 || t === 2 ? (
                              <span className={`inline-block whitespace-nowrap rounded px-1.5 py-0.5 text-[12px] font-semibold ${tableStyle[t].chip}`}>
                                Tisch {t}
                              </span>
                            ) : (
                              <span className="text-muted">–</span>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        ))}
        {none.length > 0 && (
          <div className={aCard}>
            <h3 className="text-[15px] font-semibold">Noch ohne Gruppe</h3>
            <ul className="mt-1 text-[15px] leading-5">
              {none.map((t) => (
                <li key={t.id} className="py-0.5">
                  <TeamLabel team={t} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
