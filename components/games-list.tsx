"use client";

import { ArrowDown, Trophy } from "lucide-react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useState } from "react";
import { sectionGames, type Game, type GroupNames } from "@/lib/tournament";
import { ScoreCell, Side } from "./standings";
import { asTable, tableStyle, tile } from "./ui";

const FILTERS = [
  { key: "all", label: "Alle" },
  { key: "live", label: "Läuft" },
  { key: "open", label: "Offen" },
  { key: "done", label: "Gespielt" },
] as const;
type Filter = (typeof FILTERS)[number]["key"];

/**
 * Alle Spiele mit Filter. Die Finalrunde steht, sobald sie läuft, als Turnierbaum über den
 * Gruppen. Beim Umschalten gleiten die Zeilen ein und aus.
 * `seeds` gibt je Team seine Platzierung in der Gruppe an (A1 = Erster der Gruppe A).
 */
export function GamesList({ games, groupNames, seeds }: { games: Game[]; groupNames: GroupNames; seeds: Record<string, string> }) {
  const [filter, setFilter] = useState<Filter>("all");
  const count = (k: Filter) => (k === "all" ? games.length : games.filter((g) => g.status === k).length);
  const sections = sectionGames(filter === "all" ? games : games.filter((g) => g.status === filter));

  return (
    <>
      {/* overflow-x-auto schneidet auch nach unten und oben ab: Innenabstand lässt den Schatten der Pillen ausklingen, die negativen Ränder halten das Layout gleich. */}
      <div role="group" aria-label="Spiele filtern" className="-mx-4 -mt-2 -mb-4 flex gap-1.5 overflow-x-auto px-4 pb-8 pt-2">
        <LayoutGroup id="games-filter">
          {FILTERS.map((f) => {
            const on = f.key === filter;
            return (
              <button
                key={f.key}
                type="button"
                aria-pressed={on}
                onClick={() => setFilter(f.key)}
                className={`relative h-11 shrink-0 rounded-full px-3.5 text-[15px] font-extrabold ${on ? "text-white" : "bg-white/90 text-ink shadow-tile"}`}
              >
                {on && (
                  <motion.span
                    layoutId="games-filter-pill"
                    className="absolute inset-0 rounded-full bg-hero shadow-[0_8px_18px_rgb(109_40_217/0.3)]"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  />
                )}
                <span className="relative">
                  {f.label} <span className={on ? "text-white/80" : "text-muted"}>{count(f.key)}</span>
                </span>
              </button>
            );
          })}
        </LayoutGroup>
      </div>

      <div className="flex flex-col gap-3.5">
        {sections.map((section) =>
          section.key === "ko" ? (
            <FinalRound key="ko" games={section.games} all={games} seeds={seeds} connectors={filter === "all"} />
          ) : (
            <section key={section.key} className={`${tile} overflow-hidden p-3`} aria-label={groupNames[section.key]}>
              <h2 className="px-2 pb-1 pt-1 text-[19px] font-extrabold tracking-[-0.01em]">{groupNames[section.key]}</h2>
              <Rows games={section.games} all={games} />
            </section>
          ),
        )}
        {sections.length === 0 && <p className={`${tile} px-4 py-5 text-[17px] text-muted`}>Keine Spiele in dieser Ansicht.</p>}
      </div>
    </>
  );
}

/** Eine Liste von Spielen: Teams untereinander, rechts der Stand. */
function Rows({ games, all, seeds }: { games: Game[]; all: readonly Game[]; seeds?: Record<string, string> }) {
  return (
    <ul>
      <AnimatePresence initial={false} mode="popLayout">
        {games.map((g) => {
          const table = asTable(g.table);
          const live = g.status === "live" && table;
          const final = g.stage === "final";
          const team = (slot: 1 | 2) => {
            const seed = seeds?.[(slot === 1 ? g.team1Id : g.team2Id) ?? ""];
            return (
              <span className="flex items-baseline gap-1.5">
                {seed && <span className="w-6 shrink-0 text-[12px] font-extrabold text-violet">{seed}</span>}
                <Side game={g} slot={slot} all={all} className="block min-w-0 truncate" />
              </span>
            );
          };
          return (
            <motion.li
              key={g.id}
              layout
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ type: "spring", stiffness: 380, damping: 34 }}
              className={`tabular grid grid-cols-[minmax(0,1fr)_64px] items-center gap-x-2 rounded-xl px-2 py-2 ${
                live ? tableStyle[table].tint : final ? "bg-lilac" : ""
              }`}
            >
              <span className="min-w-0 text-[16px] leading-[20px]">
                {g.title && (
                  <span className={`flex items-center gap-1 text-[13px] font-bold leading-5 ${final ? "text-violet" : "text-muted"}`}>
                    {final && <Trophy size={13} aria-hidden="true" />}
                    {g.title}
                  </span>
                )}
                {team(1)}
                {team(2)}
              </span>
              <ScoreCell game={g} />
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ul>
  );
}

/** Hinweis zwischen zwei Runden des Turnierbaums: wohin Sieger und Verlierer weiterkommen. */
function Advance({ items }: { items: string[] }) {
  return (
    <div className="my-1 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 px-2 py-1" aria-hidden="true">
      {items.map((text) => (
        <span key={text} className="flex items-center gap-1 text-[13px] font-extrabold text-violet">
          <ArrowDown size={15} />
          {text}
        </span>
      ))}
    </div>
  );
}

/**
 * Die Finalrunde als Baum von oben nach unten: Halbfinale, daraus Finale (Sieger) und Spiel um
 * Platz 3 (Verlierer), darunter die Platzierungsspiele der übrigen Teams. Mit Filter fehlen die
 * Pfeile, weil dann nicht mehr alle Runden zu sehen sind.
 */
function FinalRound({ games, all, seeds, connectors }: { games: Game[]; all: readonly Game[]; seeds: Record<string, string>; connectors: boolean }) {
  const semis = games.filter((g) => g.stage === "semi");
  const finals = games.filter((g) => g.stage === "final" || g.stage === "third").sort((a, b) => (a.stage === "final" ? -1 : 1) - (b.stage === "final" ? -1 : 1));
  const places = games.filter((g) => g.stage === "place");
  return (
    <section className={`${tile} overflow-hidden p-3`} aria-label="Finalrunde">
      <div className="flex items-center justify-between px-2 pb-1 pt-1">
        <h2 className="text-[19px] font-extrabold tracking-[-0.01em]">Finalrunde</h2>
        <Trophy size={18} className="text-violet" aria-hidden="true" />
      </div>
      {semis.length > 0 && <Rows games={semis} all={all} seeds={seeds} />}
      {connectors && semis.length > 0 && finals.length > 0 && <Advance items={["Sieger ins Finale", "Verlierer zu Platz 3"]} />}
      {finals.length > 0 && <Rows games={finals} all={all} seeds={seeds} />}
      {places.length > 0 && (
        <>
          <h3 className="mt-2 border-t border-hair px-2 pb-1 pt-3 text-[13px] font-extrabold uppercase tracking-wide text-muted">Platzierungsspiele</h3>
          <Rows games={places} all={all} seeds={seeds} />
        </>
      )}
    </section>
  );
}
