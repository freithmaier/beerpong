"use client";

import { Check, Minus, Plus } from "lucide-react";
import { useState } from "react";
import type { ActionState } from "@/lib/action-state";
import { CUPS } from "@/lib/tournament";
import { ActionForm, SubmitButton } from "./action-form";
import { aBtnPrimary, aField } from "./admin-ui";

type Side = { id: string; name: string; players: string };

/** Sieger wählen und angeben, wie viele Becher er noch hatte. Das Ergebnis steht sofort darunter. */
export function ResultForm({
  action,
  gameId,
  team1,
  team2,
  initialWinnerId,
  initialRemaining,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  gameId: string;
  team1: Side;
  team2: Side;
  initialWinnerId: string | null;
  initialRemaining: number | null;
}) {
  const [winnerId, setWinnerId] = useState<string | null>(initialWinnerId);
  const [remaining, setRemaining] = useState<number>(initialRemaining ?? 3);
  const winner = [team1, team2].find((t) => t.id === winnerId);
  const set = (n: number) => setRemaining(Math.min(CUPS, Math.max(0, Math.round(n))));
  const stepBtn =
    "flex h-12 w-12 items-center justify-center rounded-lg border border-ink bg-white text-ink disabled:opacity-30";

  return (
    <ActionForm action={action} className="flex flex-1 flex-col">
      <input type="hidden" name="gameId" value={gameId} />

      <fieldset className="m-0 border-0 p-0">
        <legend className="mb-1.5 text-[16px] font-bold leading-6">1. Sieger wählen</legend>
        <div className="flex flex-col gap-2">
          {[team1, team2].map((t) => {
            const on = t.id === winnerId;
            return (
              <label
                key={t.id}
                className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border-2 px-3 py-2 ${
                  on ? "border-violet bg-[#f1eaff]" : "border-[#c3c8d6] bg-white"
                }`}
              >
                <input
                  type="radio"
                  name="winnerId"
                  value={t.id}
                  checked={on}
                  onChange={() => setWinnerId(t.id)}
                  required
                  className="h-5 w-5 shrink-0 accent-violet"
                />
                <span className="min-w-0 flex-1 break-words">
                  <span className={`block text-[17px] leading-5 ${on ? "font-bold" : "font-semibold"}`}>{t.name}</span>
                  <span className="block text-[13px] leading-4 text-muted">{t.players}</span>
                </span>
                {on && <Check size={20} strokeWidth={3} className="shrink-0 text-violet" aria-hidden="true" />}
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-4">
        <label htmlFor="remaining" className="mb-1.5 block text-[16px] font-bold leading-6">
          2. Becher des Siegers, die noch standen
        </label>
        <div className="flex gap-2">
          <button type="button" className={stepBtn} aria-label="Einen weniger" onClick={() => set(remaining - 1)} disabled={remaining <= 0}>
            <Minus size={22} strokeWidth={2.5} aria-hidden="true" />
          </button>
          <input
            id="remaining"
            name="remaining"
            type="number"
            inputMode="numeric"
            min={0}
            max={CUPS}
            required
            value={remaining}
            onChange={(e) => set(e.target.value === "" ? 0 : Number(e.target.value))}
            className={`${aField} h-12 w-24 text-center text-[24px] font-bold`}
          />
          <button type="button" className={stepBtn} aria-label="Einen mehr" onClick={() => set(remaining + 1)} disabled={remaining >= CUPS}>
            <Plus size={22} strokeWidth={2.5} aria-hidden="true" />
          </button>
        </div>
        <p className="mt-1 text-[13px] leading-4 text-muted">Wert von 0 bis {CUPS}.</p>
      </div>

      <div className="tabular mt-4 rounded-lg border border-ink bg-white p-3" aria-live="polite">
        <p className="text-[12px] font-bold uppercase tracking-wide text-muted">Ergebnis</p>
        {winner ? (
          <div className="mt-1 flex items-center gap-4">
            <div className="text-[32px] font-bold leading-9">
              {CUPS} : {CUPS - remaining}
            </div>
            <div className="min-w-0 flex-1 text-[15px] font-bold leading-5">
              <span className="break-words">{winner.name}</span> gewinnt
              <br />
              <span className="font-semibold text-muted">Becherunterschied +{remaining}</span>
            </div>
          </div>
        ) : (
          <p className="mt-1 text-[15px] font-semibold text-muted">Wähle zuerst den Sieger, dann erscheint das Ergebnis.</p>
        )}
      </div>

      <div className="mt-auto pt-4">
        <SubmitButton className={`${aBtnPrimary} w-full`}>
          <Check size={18} strokeWidth={3} aria-hidden="true" />
          Ergebnis speichern und Tisch freigeben
        </SubmitButton>
      </div>
    </ActionForm>
  );
}
