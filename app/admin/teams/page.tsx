import type { Metadata } from "next";
import { Suspense } from "react";
import {
  createTeamAction,
  deleteTeamAction,
  updateTeamAction,
} from "@/app/actions";
import { ActionForm, ConfirmButton, SubmitButton } from "@/components/action-form";
import { AdminTitle, BackLink, requireAdminPage } from "@/components/admin-bits";
import { aBtn, aBtnDanger, aBtnDangerSolid, aBtnPrimary, aCard, aField, aH2, aLabel } from "@/components/admin-ui";
import { BlockSkeleton } from "@/components/states";
import type { Team } from "@/lib/tournament";
import { loadView } from "@/lib/view";

export const metadata: Metadata = { title: "Teams", robots: { index: false } };

export default function Page() {
  return (
    <>
      <BackLink />
      <AdminTitle>Teams</AdminTitle>
      <Suspense fallback={<BlockSkeleton />}>
        <TeamsAdmin />
      </Suspense>
    </>
  );
}

async function TeamsAdmin() {
  await requireAdminPage();
  const v = await loadView();
  const setup = v.phase === "setup";

  return (
    <div className="flex flex-col gap-4">
      {!setup && (
        <p className={`${aCard} text-[15px] leading-6`}>
          Das Turnier läuft. Die Teamliste ist gesperrt, Namen lassen sich noch korrigieren. Zum Ändern der
          Teamliste setze das Turnier unter „Turnier und Zurücksetzen“ zurück.
        </p>
      )}

      {setup && (
        <section>
          <h2 className={`${aH2} mb-2`}>Team anlegen</h2>
          <ActionForm action={createTeamAction} resetOnSuccess className={`${aCard} grid gap-3`}>
            <div>
              <label htmlFor="new-name" className={aLabel}>Teamname</label>
              <input id="new-name" name="name" required maxLength={40} autoComplete="off" className={aField} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="new-p1" className={aLabel}>Spieler 1</label>
                <input id="new-p1" name="player1" required maxLength={40} autoComplete="off" className={aField} />
              </div>
              <div>
                <label htmlFor="new-p2" className={aLabel}>Spieler 2</label>
                <input id="new-p2" name="player2" required maxLength={40} autoComplete="off" className={aField} />
              </div>
            </div>
            <SubmitButton className={`${aBtnPrimary} w-full`}>Team anlegen</SubmitButton>
          </ActionForm>
        </section>
      )}

      {v.teams.length === 0 ? (
        <p className={`${aCard} text-[15px]`}>Noch keine Teams. Lege oben das erste Team an.</p>
      ) : (
        <section>
          <h2 className={`${aH2} mb-2`}>
            Alle Teams <span className="font-semibold text-muted">({v.teams.length})</span>
          </h2>
          <div className="flex flex-col gap-3">
            {v.teams.map((t) => (
              <TeamCard key={[t.id, t.name, t.player1, t.player2].join("|")} team={t} setup={setup} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function TeamCard({ team, setup }: { team: Team; setup: boolean }) {
  const id = team.id;
  return (
    <div className={aCard}>
      <ActionForm action={updateTeamAction} className="grid gap-3">
        <input type="hidden" name="id" value={id} />
        <div>
          <label htmlFor={`name-${id}`} className={aLabel}>Teamname</label>
          <input id={`name-${id}`} name="name" defaultValue={team.name} required maxLength={40} className={aField} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor={`p1-${id}`} className={aLabel}>Spieler 1</label>
            <input id={`p1-${id}`} name="player1" defaultValue={team.player1} required maxLength={40} className={aField} />
          </div>
          <div>
            <label htmlFor={`p2-${id}`} className={aLabel}>Spieler 2</label>
            <input id={`p2-${id}`} name="player2" defaultValue={team.player2} required maxLength={40} className={aField} />
          </div>
        </div>
        <SubmitButton className={`${aBtn} w-full`}>Speichern</SubmitButton>
      </ActionForm>
      {setup && (
        <ActionForm action={deleteTeamAction} className="mt-2">
          <input type="hidden" name="id" value={id} />
          <ConfirmButton
            label="Team löschen"
            title={`${team.name} löschen?`}
            description="Das Team wird aus der Liste entfernt."
            confirmLabel="Löschen"
            className={`${aBtnDanger} w-full`}
            confirmClassName={aBtnDangerSolid}
          />
        </ActionForm>
      )}
    </div>
  );
}
