"use client";

import { Crown, Trophy } from "lucide-react";
import { LayoutGroup, motion } from "motion/react";
import {
  isKnockout,
  placeholderFor,
  type FinalRank,
  type Game,
  type Phase,
  type StandingRow,
} from "@/lib/tournament";
import { Ball, Cup } from "./beer-art";
import { Coaster } from "./coaster";
import { CountUp } from "./motion";
import { TeamName } from "./team-name";
import { asTable, tableStyle, tile } from "./ui";

const heading = "flex items-center justify-between px-2 pb-2 pt-1";

export function GroupTable({
  name,
  rows,
  phase,
}: {
  name: string;
  rows: StandingRow[];
  phase: Phase;
}) {
  const started = phase !== "setup";
  const cols = "grid grid-cols-[26px_minmax(0,1fr)_26px_46px_42px] items-center gap-x-2";
  return (
    <section className={`${tile} p-3`} aria-label={name}>
      <div className={heading}>
        <h2 className="text-[19px] font-extrabold tracking-[-0.01em]">{name}</h2>
        {started && <span className="text-xs font-extrabold text-violet">Top 2 weiter</span>}
      </div>
      {rows.length === 0 ? (
        <p className="px-2 pb-2 text-lg text-muted">Noch keine Teams in dieser Gruppe.</p>
      ) : (
        <div role="table" aria-label={`Tabelle ${name}`} className="tabular">
          <div role="row" className={`${cols} px-2 pb-1 text-[12px] font-bold text-muted`}>
            <span role="columnheader">Pl.</span>
            <span role="columnheader">Team</span>
            <span role="columnheader" className="text-right">Sp</span>
            <span role="columnheader" className="text-right">Becher</span>
            <span role="columnheader" className="text-right">Pkt</span>
          </div>
          <LayoutGroup id={`group-${name}`}>
            {rows.map((r, i) => {
              const qualifies = started && i < 2;
              return (
                <motion.div
                  key={r.team.id}
                  layout="position"
                  transition={{ type: "spring", stiffness: 420, damping: 38 }}
                  role="row"
                  className={`${cols} h-[46px] rounded-xl px-2 ${qualifies ? "bg-lilac" : ""} ${
                    i === 2 && started ? "mt-1.5 border-t-2 border-dashed border-violet/30" : ""
                  }`}
                >
                  <span role="cell" className={`text-[19px] font-extrabold ${qualifies ? "text-violet" : "text-muted"}`}>
                    {r.rank}
                  </span>
                  <span role="cell" className="min-w-0">
                    <TeamName
                      id={r.team.id}
                      className={`block truncate text-[17px] ${qualifies ? "font-extrabold" : "font-semibold"}`}
                    />
                  </span>
                  <span role="cell" className="text-right text-[14px] text-muted">{r.played}</span>
                  <span role="cell" className="text-right text-[14px] text-muted">
                    <CountUp value={r.cupDiff} signed />
                  </span>
                  <span role="cell" className="text-right text-[20px] font-extrabold">
                    <CountUp value={r.points} />
                  </span>
                </motion.div>
              );
            })}
          </LayoutGroup>
        </div>
      )}
    </section>
  );
}

/** Spielergebnis aus Sicht der beiden Seiten, untereinander wie auf einer Anzeigetafel. */
export function ScoreCell({ game }: { game: Game }) {
  const table = asTable(game.table);
  if (game.status === "done") {
    const w1 = game.winnerId === game.team1Id;
    return (
      <div className="tabular text-right text-[21px] leading-[22px]">
        <div className={w1 ? "font-extrabold" : "font-medium text-muted"}>{game.score1}</div>
        <div className={w1 ? "font-medium text-muted" : "font-extrabold"}>{game.score2}</div>
      </div>
    );
  }
  if (game.status === "live" && table) {
    return (
      <div className="flex items-center justify-end gap-1.5 text-base font-bold">
        <Coaster table={table} size="sm" />
        läuft
      </div>
    );
  }
  return <div className="text-right text-base font-semibold text-muted">offen</div>;
}

/** Name eines Teams oder, wenn es noch nicht feststeht, ein grauer Hinweis. */
export function Side({
  game,
  slot,
  all,
  className = "",
}: {
  game: Game;
  slot: 1 | 2;
  all: readonly Game[];
  className?: string;
}) {
  const id = slot === 1 ? game.team1Id : game.team2Id;
  if (id) {
    const loser = game.status === "done" && game.winnerId !== id;
    return <TeamName id={id} className={`${className} ${loser ? "font-medium text-muted" : "font-bold"}`} />;
  }
  return <span className={`${className} font-medium text-muted`}>{placeholderFor(game, slot, all)}</span>;
}

export function KnockoutCard({ games }: { games: readonly Game[] }) {
  const ko = games.filter(isKnockout);
  return (
    <section className={`${tile} p-3`} aria-label="Finalrunde">
      <div className={heading}>
        <h2 className="text-[19px] font-extrabold tracking-[-0.01em]">Finalrunde</h2>
        <Trophy size={18} className="text-violet" aria-hidden="true" />
      </div>
      <ul>
        {ko.map((g) => {
          const table = asTable(g.table);
          return (
            <motion.li
              key={g.id}
              layout="position"
              className={`grid grid-cols-[minmax(0,1fr)_64px] items-center gap-2 rounded-xl px-2 py-2 ${
                g.status === "live" && table ? tableStyle[table].tint : ""
              }`}
            >
              <div className="text-[17px] leading-[22px]">
                <div className="text-[13px] font-bold leading-5 text-muted">
                  {g.title}
                </div>
                <div><Side game={g} slot={1} all={games} className="block" /></div>
                <div><Side game={g} slot={2} all={games} className="block" /></div>
              </div>
              <ScoreCell game={g} />
            </motion.li>
          );
        })}
      </ul>
    </section>
  );
}

/** Einmaliger Regen aus Bällen und Bechern über dem Endstand. */
function Confetti() {
  const pieces = Array.from({ length: 18 }, (_, i) => ({
    left: (i * 37 + 11) % 96,
    dx: ((i * 53) % 70) - 35,
    rot: ((i * 97) % 300) - 150,
    delay: (i % 9) * 0.08,
    kind: i % 3,
  }));
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 h-full overflow-hidden" aria-hidden="true">
      {pieces.map((p, i) => (
        <motion.span
          key={i}
          className="absolute top-0 block w-3.5"
          style={{ left: `${p.left}%` }}
          initial={{ y: -24, opacity: 1, rotate: 0 }}
          animate={{ y: 300, x: p.dx, opacity: [1, 1, 0], rotate: p.rot }}
          transition={{ duration: 2.2, delay: 0.5 + p.delay, ease: "easeOut" }}
        >
          {p.kind === 0 ? <Ball tone="orange" className="w-full" /> : p.kind === 1 ? <Ball tone="white" className="w-full" /> : <Cup tone={i % 2 ? "red" : "blue"} className="w-full" />}
        </motion.span>
      ))}
    </div>
  );
}

const MEDAL = [
  "bg-gold-grad text-[#4a3000]",
  "bg-[linear-gradient(135deg,#f4f6fb,#b9c0d4)] text-[#2b3550]",
  "bg-[linear-gradient(135deg,#f2b680,#c0763a)] text-[#3d1d05]",
];

export function FinalRankingCard({ ranking }: { ranking: FinalRank[] }) {
  return (
    <section className={`${tile} relative overflow-hidden p-3`} aria-label="Endstand">
      <Confetti />
      <div className={heading}>
        <h2 className="text-[19px] font-extrabold tracking-[-0.01em]">Endstand</h2>
        <Crown size={20} className="text-[#d49a00]" aria-hidden="true" />
      </div>
      <ol>
        {ranking.map((r, i) => (
          <motion.li
            key={r.teamId}
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.15 + i * 0.06, type: "spring", stiffness: 320, damping: 28 }}
            className={`flex h-12 items-center gap-3 rounded-xl px-2 ${r.rank <= 3 ? "bg-lilac" : ""}`}
          >
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[17px] font-extrabold ${
                r.rank <= 3 ? MEDAL[r.rank - 1] : "text-muted"
              }`}
            >
              {r.rank}
            </span>
            <TeamName id={r.teamId} className="block truncate text-[18px] font-extrabold" />
          </motion.li>
        ))}
      </ol>
    </section>
  );
}
