"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { TeamInfo } from "@/lib/tournament";
import { Coaster } from "./coaster";
import { btn, asTable } from "./ui";

type Ctx = { teams: Record<string, TeamInfo>; open: (id: string) => void };
const TeamContext = createContext<Ctx | null>(null);

/**
 * Überall wird nur der Teamname gezeigt. Ein Tipp auf den Namen öffnet dieses Fenster mit den
 * beiden Spielern und dem Spielplan des Teams.
 */
export function TeamProvider({
  teams,
  children,
}: {
  teams: Record<string, TeamInfo>;
  children: ReactNode;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const ref = useRef<HTMLDialogElement>(null);
  const team = openId ? teams[openId] : undefined;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (team && !dialog.open) dialog.showModal();
    if (!team && dialog.open) dialog.close();
  }, [team]);

  return (
    <TeamContext value={{ teams, open: setOpenId }}>
      {children}
      <dialog
        ref={ref}
        onClose={() => setOpenId(null)}
        onClick={(e) => {
          if (e.target === ref.current) ref.current?.close();
        }}
        aria-label={team ? `Team ${team.name}` : "Team"}
        className="m-auto max-h-[85dvh] w-[min(92vw,440px)] overflow-y-auto rounded-[26px] border-0 bg-white p-0 text-ink shadow-pop"
      >
        {team && <TeamCard team={team} onClose={() => ref.current?.close()} />}
      </dialog>
    </TeamContext>
  );
}

function TeamCard({ team, onClose }: { team: TeamInfo; onClose: () => void }) {
  return (
    <div className="p-5">
      <h2 className="text-[30px] font-extrabold leading-8 tracking-[-0.02em]">{team.name}</h2>
      <p className="mt-1 text-lg text-muted">
        {team.groupName ? `${team.groupName}${team.rank ? `, Platz ${team.rank}` : ""}` : "Noch keiner Gruppe zugeteilt"}
      </p>

      <h3 className="mt-5 text-lg font-bold">Spieler</h3>
      <ul className="mt-1 text-xl font-semibold leading-7">
        <li>{team.player1}</li>
        <li>{team.player2}</li>
      </ul>

      {team.played > 0 && (
        <dl className="tabular mt-5 grid grid-cols-4 gap-2 rounded-2xl bg-wash p-3 text-center">
          {[
            ["Spiele", team.played],
            ["Siege", team.wins],
            ["Punkte", team.points],
            ["Becher", team.cupDiff > 0 ? `+${team.cupDiff}` : String(team.cupDiff).replace("-", "−")],
          ].map(([name, value]) => (
            <div key={name}>
              <dt className="text-sm font-semibold text-muted">{name}</dt>
              <dd className="text-2xl font-extrabold leading-7">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      {team.fixtures.length > 0 && (
        <>
          <h3 className="mt-5 text-lg font-bold">Spiele</h3>
          <ul className="tabular mt-1 divide-y divide-hair">
            {team.fixtures.map((f) => {
              const table = asTable(f.table);
              return (
                <li key={f.id} className="flex items-center gap-3 py-2 text-lg leading-6">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">gegen {f.opponent}</span>
                    {f.title && <span className="block text-sm text-muted">{f.title}</span>}
                  </span>
                  <span className="shrink-0 text-right">
                    {f.status === "done" && (
                      <span className={f.outcome === "W" ? "font-extrabold" : "font-medium text-muted"}>
                        {f.score}
                      </span>
                    )}
                    {f.status === "live" && table && (
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        <Coaster table={table} size="sm" />
                        läuft
                      </span>
                    )}
                    {f.status === "open" && <span className="text-muted">offen</span>}
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <button type="button" className={`${btn} mt-5 w-full`} onClick={onClose}>
        Schließen
      </button>
    </div>
  );
}

/** Teamname, auf den man tippen kann. Ohne Daten bleibt es ein normaler Text. */
export function TeamName({
  id,
  fallback,
  className = "",
}: {
  id: string | null;
  fallback?: string;
  className?: string;
}) {
  const ctx = useContext(TeamContext);
  const team = id && ctx ? ctx.teams[id] : undefined;
  if (!team || !ctx) return <span className={className}>{fallback ?? "offen"}</span>;
  return (
    <button
      type="button"
      onClick={() => ctx.open(team.id)}
      className={`max-w-full cursor-pointer text-left underline decoration-transparent decoration-2 underline-offset-4 hover:decoration-current focus-visible:decoration-current ${className}`}
      aria-haspopup="dialog"
    >
      {team.name}
    </button>
  );
}
