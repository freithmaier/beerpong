import type { Metadata } from "next";
import { Suspense } from "react";
import {
  cancelPlayoffsAction,
  resetAllAction,
  resetResultsAction,
  startGroupPhaseAction,
  startPlayoffsAction,
} from "@/app/actions";
import { ActionForm, ConfirmButton } from "@/components/action-form";
import { AdminTitle, BackLink, PHASE_LABEL, requireAdminPage } from "@/components/admin-bits";
import { aBtn, aBtnDanger, aBtnDangerSolid, aBtnPrimary, aCard, aH2 } from "@/components/admin-ui";
import { BlockSkeleton } from "@/components/states";
import { QUALIFIERS } from "@/lib/tournament";
import { loadView } from "@/lib/view";

export const metadata: Metadata = { title: "Turnier und Zurücksetzen", robots: { index: false } };

export default function Page() {
  return (
    <>
      <BackLink />
      <AdminTitle sub="Ablauf im Detail und Zurücksetzen">Turnier</AdminTitle>
      <Suspense fallback={<BlockSkeleton />}>
        <TournamentAdmin />
      </Suspense>
    </>
  );
}

async function TournamentAdmin() {
  await requireAdminPage();
  const v = await loadView();
  const groupGames = v.games.filter((g) => g.stage === "group");
  const doneGroupGames = groupGames.filter((g) => g.status === "done").length;
  const missing = QUALIFIERS - v.teams.length;
  const startProblem =
    missing > 0 ? `Es braucht mindestens ${QUALIFIERS} Teams. Es ${missing === 1 ? "fehlt noch 1" : `fehlen noch ${missing}`}.` : null;
  const playoffProblem =
    doneGroupGames < groupGames.length
      ? `Erst wenn alle Gruppenspiele gespielt sind. Es fehlen noch ${groupGames.length - doneGroupGames}.`
      : null;

  return (
    <div className="flex flex-col gap-4">
      <section className={`${aCard}`}>
        <p className="text-[17px] font-bold leading-6">{PHASE_LABEL[v.phase]}</p>
        <p className="mt-1 text-[15px] leading-6 text-muted">
          {v.teams.length} Teams.
          {v.phase !== "setup" && ` ${doneGroupGames} von ${groupGames.length} Gruppenspielen gespielt.`}
        </p>
      </section>

      <section className={`${aCard}`}>
        <h2 className={`${aH2} mb-2`}>Ablauf</h2>
        {v.phase === "setup" && (
          <ActionForm action={startGroupPhaseAction}>
            <p className="mb-2 text-[15px] leading-6">
              Erstellt den Spielplan, alle Teams spielen in einer Gruppe jeder gegen jeden. Danach ist die Teamliste
              gesperrt.
            </p>
            <ConfirmButton
              label="Gruppenphase starten"
              title="Gruppenphase starten?"
              description="Der Spielplan wird erstellt. Die Teamliste lässt sich danach nicht mehr ändern."
              confirmLabel="Starten"
              className={`${aBtnPrimary} w-full`}
              confirmClassName={aBtnPrimary}
              disabled={startProblem !== null}
            />
            {startProblem && <p className="mt-2 text-[14px] font-semibold text-muted">{startProblem}</p>}
          </ActionForm>
        )}
        {v.phase === "groups" && (
          <ActionForm action={startPlayoffsAction}>
            <p className="mb-2 text-[15px] leading-6">
              Die besten vier spielen das Halbfinale: 1. gegen 4. und 2. gegen 3. Danach folgen Finale und Spiel
              um Platz 3.
            </p>
            <ConfirmButton
              label="Finalrunde starten"
              title="Finalrunde starten?"
              description="Die Tabelle wird eingefroren und die K.O.-Spiele erstellt."
              confirmLabel="Starten"
              className={`${aBtnPrimary} w-full`}
              confirmClassName={aBtnPrimary}
              disabled={playoffProblem !== null}
            />
            {playoffProblem && <p className="mt-2 text-[14px] font-semibold text-muted">{playoffProblem}</p>}
          </ActionForm>
        )}
        {v.phase === "playoffs" && (
          <ActionForm action={cancelPlayoffsAction}>
            <p className="mb-2 text-[15px] leading-6">
              Falls etwas schiefgelaufen ist: Die Finalrunde wird gelöscht, die Gruppenphase bleibt erhalten.
            </p>
            <ConfirmButton
              label="Finalrunde zurücknehmen"
              title="Finalrunde zurücknehmen?"
              description="Alle Spiele der Finalrunde samt Ergebnissen werden gelöscht."
              confirmLabel="Zurücknehmen"
              className={`${aBtn} w-full`}
              confirmClassName={aBtnDangerSolid}
            />
          </ActionForm>
        )}
      </section>

      <section className={`${aCard}`}>
        <h2 className={`${aH2} mb-2`}>Zurücksetzen</h2>
        <div className="flex flex-col gap-4">
          <ActionForm action={resetResultsAction}>
            <p className="mb-2 text-[15px] leading-6">
              Löscht Spielplan und alle Ergebnisse. Die Teams bleiben, das Turnier steht wieder auf Aufstellung.
            </p>
            <ConfirmButton
              label="Ergebnisse zurücksetzen"
              title="Ergebnisse zurücksetzen?"
              description="Spielplan, Tische und alle Ergebnisse werden gelöscht. Die Teams bleiben erhalten."
              confirmLabel="Zurücksetzen"
              className={`${aBtnDanger} w-full`}
              confirmClassName={aBtnDangerSolid}
            />
          </ActionForm>
          <ActionForm action={resetAllAction}>
            <p className="mb-2 text-[15px] leading-6">
              Löscht alles, auch alle Teams. Danach beginnt das Turnier bei null.
            </p>
            <ConfirmButton
              label="Alles löschen und neu beginnen"
              title="Wirklich alles löschen?"
              description="Teams, Spielplan und Ergebnisse werden unwiderruflich gelöscht."
              confirmLabel="Alles löschen"
              className={`${aBtnDangerSolid} w-full`}
              confirmClassName={aBtnDangerSolid}
            />
          </ActionForm>
        </div>
      </section>
    </div>
  );
}
