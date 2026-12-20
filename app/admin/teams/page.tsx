import type { Metadata } from "next";
import { Suspense } from "react";
import {
  createTeamAction,
  deleteTeamAction,
  randomizeGroupsAction,
  renameGroupsAction,
  updateTeamAction,
} from "@/app/actions";
import { ActionForm, ConfirmButton, SubmitButton } from "@/components/action-form";
import { AdminTitle, BackLink, requireAdminPage } from "@/components/admin-bits";
import { aBtn, aBtnDanger, aBtnDangerSolid, aBtnPrimary, aCard, aField, aH2, aLabel } from "@/components/admin-ui";
import { BlockSkeleton } from "@/components/states";
import { GROUP_IDS, type GroupNames, type Team } from "@/lib/tournament";
import { loadView } from "@/lib/view";

export const metadata: Metadata = { title: "Teams und Gruppen", robots: { index: false } };

export default function Page() {
  return (
    <>
      <BackLink />
      <AdminTitle>Teams und Gruppen</AdminTitle>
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
  const assigned = v.teams.filter((t) => t.groupId).length;
  const sections: { key: string; title: string; teams: Team[] }[] = [
    ...GROUP_IDS.map((g) => ({
      key: g,
      title: v.groupNames[g],
      teams: v.teams.filter((t) => t.groupId === g),
    })),
    { key: "none", title: "Ohne Gruppe", teams: v.teams.filter((t) => !t.groupId) },
  ];

  return (
    <div className="flex flex-col gap-4">
      {!setup && (
        <p className={`${aCard} text-[15px] leading-6`}>
          Das Turnier läuft. Gruppen und Teamliste sind gesperrt, Namen lassen sich noch korrigieren. Zum Ändern der
          Gruppen setze das Turnier unter „Turnier und Zurücksetzen“ zurück.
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

      {setup && (
        <section>
          <h2 className={`${aH2} mb-1`}>Zufällig verteilen</h2>
          <p className="mb-2 text-[14px] leading-5 text-muted">
            Verteilt alle {v.teams.length} Teams neu und zufällig auf die beiden Gruppen. Danach kannst du einzelne
            Teams noch verschieben.
          </p>
          <ActionForm action={randomizeGroupsAction}>
            {assigned > 0 ? (
              <ConfirmButton
                label="Zufällig auf Gruppen verteilen"
                title="Gruppen neu auslosen?"
                description="Bereits zugeteilte Teams werden neu gemischt, deine manuellen Zuteilungen gehen verloren."
                confirmLabel="Neu auslosen"
                className={`${aBtn} w-full`}
                confirmClassName={aBtnPrimary}
                disabled={v.teams.length < 4}
              />
            ) : (
              <SubmitButton className={`${aBtn} w-full`} disabled={v.teams.length < 4}>
                Zufällig auf Gruppen verteilen
              </SubmitButton>
            )}
          </ActionForm>
          {v.teams.length < 4 && <p className="mt-2 text-[14px] text-muted">Dafür braucht es mindestens 4 Teams.</p>}
        </section>
      )}

      <section id="gruppen" className="scroll-mt-20">
        <h2 className={`${aH2} mb-2`}>Gruppennamen</h2>
        <ActionForm action={renameGroupsAction} className={`${aCard} grid gap-3`}>
          <div className="grid grid-cols-2 gap-2">
            {GROUP_IDS.map((g) => (
              <div key={g}>
                <label htmlFor={`g-${g}`} className={aLabel}>Gruppe {g}</label>
                <input id={`g-${g}`} name={`name${g}`} defaultValue={v.groupNames[g]} required maxLength={24} className={aField} />
              </div>
            ))}
          </div>
          <SubmitButton className={`${aBtn} w-full`}>Namen speichern</SubmitButton>
        </ActionForm>
      </section>

      {v.teams.length === 0 ? (
        <p className={`${aCard} text-[15px]`}>Noch keine Teams. Lege oben das erste Team an.</p>
      ) : (
        sections
          .filter((s) => s.teams.length > 0 || s.key !== "none")
          .map((s) => (
            <section key={s.key}>
              <h2 className={`${aH2} mb-2`}>
                {s.title} <span className="font-semibold text-muted">({s.teams.length})</span>
              </h2>
              <div className="flex flex-col gap-3">
                {s.teams.length === 0 && <p className="text-[15px] text-muted">Noch keine Teams.</p>}
                {s.teams.map((t) => (
                  <TeamCard key={[t.id, t.name, t.player1, t.player2, t.groupId].join("|")} team={t} setup={setup} names={v.groupNames} />
                ))}
              </div>
            </section>
          ))
      )}
    </div>
  );
}

function TeamCard({ team, setup, names }: { team: Team; setup: boolean; names: GroupNames }) {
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
        <div>
          <label htmlFor={`group-${id}`} className={aLabel}>Gruppe</label>
          <select id={`group-${id}`} name="groupId" defaultValue={team.groupId ?? ""} disabled={!setup} className={aField}>
            <option value="">Keine</option>
            {GROUP_IDS.map((g) => (
              <option key={g} value={g}>{names[g]}</option>
            ))}
          </select>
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
