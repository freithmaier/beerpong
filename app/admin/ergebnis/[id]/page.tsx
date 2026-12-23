import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { reopenGameAction, saveResultAction } from "@/app/actions";
import { ActionForm, ConfirmButton } from "@/components/action-form";
import { BackLink, requireAdminPage } from "@/components/admin-bits";
import { aBtn, aBtnDanger, aBtnDangerSolid } from "@/components/admin-ui";
import { ResultForm } from "@/components/result-form";
import { BlockSkeleton } from "@/components/states";
import { asTable, tableStyle } from "@/components/ui";
import { GROUP_STAGE_LABEL } from "@/lib/tournament";
import { loadView } from "@/lib/view";

export const metadata: Metadata = { title: "Ergebnis eintragen", robots: { index: false } };

export default function Page({ params }: PageProps<"/admin/ergebnis/[id]">) {
  return (
    <Suspense fallback={<BlockSkeleton rows={1} />}>
      <ResultPage params={params} />
    </Suspense>
  );
}

async function ResultPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireAdminPage();
  const v = await loadView();
  const game = v.games.find((g) => g.id === id);
  if (!game) notFound();
  const t1 = v.teams.find((t) => t.id === game.team1Id);
  const t2 = v.teams.find((t) => t.id === game.team2Id);
  // Ein Spiel ohne Tisch hat nichts einzutragen, außer es ist schon beendet und wird korrigiert.
  if (game.status === "open" || !t1 || !t2) redirect("/admin");

  const table = asTable(game.table);
  const where = game.title ?? GROUP_STAGE_LABEL;
  const back = game.status === "done" ? "/admin/spiele" : "/admin";

  return (
    <div className="flex flex-1 flex-col">
      <BackLink href={back}>Zurück</BackLink>
      <div className={`mb-3 overflow-hidden rounded-lg border-2 bg-white ${table === 2 ? "border-t2" : table === 1 ? "border-t1" : "border-ink"}`}>
        <div className={`flex items-center justify-between px-3 py-1.5 text-[15px] font-bold ${table ? tableStyle[table].chip : "bg-ink text-white"}`}>
          <span>{table ? `Tisch ${table}` : "Kein Tisch"}</span>
          <span className="font-semibold">{where}</span>
        </div>
        <div className="p-3">
          <h1 className="text-[20px] font-bold leading-6">{game.status === "done" ? "Ergebnis ändern" : "Ergebnis eintragen"}</h1>
        </div>
      </div>

      <div className="flex flex-1 flex-col">
        <ResultForm
          action={saveResultAction}
          gameId={game.id}
          team1={{ id: t1.id, name: t1.name, players: `${t1.player1} · ${t1.player2}` }}
          team2={{ id: t2.id, name: t2.name, players: `${t2.player1} · ${t2.player2}` }}
          initialWinnerId={game.winnerId}
          initialRemaining={game.remaining}
        />
        {game.status === "done" && (
          <ActionForm action={reopenGameAction} className="mt-2">
            <input type="hidden" name="gameId" value={game.id} />
            <ConfirmButton
              label="Ergebnis löschen"
              title="Ergebnis löschen?"
              description="Das Spiel wird wieder offen, es zählt nicht mehr für die Tabelle."
              confirmLabel="Löschen"
              className={`${aBtnDanger} w-full`}
              confirmClassName={aBtnDangerSolid}
            />
          </ActionForm>
        )}
        <Link href={back} className={`${aBtn} mt-2 w-full`}>
          Abbrechen
        </Link>
      </div>
    </div>
  );
}
