"use server";

import { refresh } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import type { ActionState } from "@/lib/action-state";
import {
  adminConfigured,
  checkPin,
  createAdminSession,
  destroyAdminSession,
  isAdmin,
} from "@/lib/auth";
import * as store from "@/lib/store";
import { UserError } from "@/lib/store";
import type { GroupId } from "@/lib/tournament";

const str = (fd: FormData, key: string) => String(fd.get(key) ?? "");

function parseGroup(value: FormDataEntryValue | null): GroupId | null | undefined {
  if (value === null) return undefined; // Feld wurde nicht mitgeschickt (gesperrt)
  if (value === "") return null;
  if (value === "A" || value === "B") return value;
  throw new UserError("Ungültige Gruppe.");
}

/**
 * Jede Admin-Aktion prüft zuerst die Anmeldung, denn Server Actions lassen sich auch ohne
 * die Oberfläche per POST aufrufen. Erwartbare Fehler kommen als Text zurück.
 */
async function run(fn: () => Promise<string | void>): Promise<ActionState> {
  try {
    if (!(await isAdmin())) return { error: "Nicht angemeldet. Bitte unter /admin neu anmelden." };
    const message = await fn();
    refresh();
    return message ? { message } : {};
  } catch (error) {
    unstable_rethrow(error); // lässt redirect() durch
    if (error instanceof UserError) return { error: error.message };
    console.error(error);
    return { error: "Das hat nicht geklappt. Bitte noch einmal versuchen." };
  }
}

// --- Anmeldung -------------------------------------------------------------

export async function loginAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!adminConfigured()) {
    return { error: "Admin ist nicht eingerichtet. ADMIN_PIN und ADMIN_SESSION_SECRET fehlen in der .env." };
  }
  if (!checkPin(str(fd, "pin"))) {
    await new Promise((resolve) => setTimeout(resolve, 800));
    return { error: "Falsche PIN." };
  }
  await createAdminSession();
  redirect("/admin");
}

export async function logoutAction() {
  await destroyAdminSession();
  redirect("/");
}

// --- Teams und Gruppen -----------------------------------------------------

export async function createTeamAction(_prev: ActionState, fd: FormData) {
  return run(async () => {
    await store.createTeam({
      name: str(fd, "name"),
      player1: str(fd, "player1"),
      player2: str(fd, "player2"),
    });
    return "Team angelegt.";
  });
}

export async function updateTeamAction(_prev: ActionState, fd: FormData) {
  return run(async () => {
    await store.updateTeam(
      str(fd, "id"),
      { name: str(fd, "name"), player1: str(fd, "player1"), player2: str(fd, "player2") },
      parseGroup(fd.get("groupId")),
    );
    return "Gespeichert.";
  });
}

export async function deleteTeamAction(_prev: ActionState, fd: FormData) {
  return run(async () => {
    await store.deleteTeam(str(fd, "id"));
    return "Team gelöscht.";
  });
}

export async function renameGroupsAction(_prev: ActionState, fd: FormData) {
  return run(async () => {
    await store.renameGroups({ A: str(fd, "nameA"), B: str(fd, "nameB") });
    return "Gruppennamen gespeichert.";
  });
}

export async function randomizeGroupsAction(_prev: ActionState) {
  return run(async () => {
    await store.randomizeGroups();
    return "Teams zufällig verteilt.";
  });
}

// --- Phasen und Zurücksetzen -----------------------------------------------

export async function startGroupPhaseAction(_prev: ActionState) {
  return run(async () => {
    await store.startGroupPhase();
    return "Gruppenphase gestartet.";
  });
}

export async function startPlayoffsAction(_prev: ActionState) {
  return run(async () => {
    await store.startPlayoffs();
    return "Finalrunde gestartet.";
  });
}

export async function cancelPlayoffsAction(_prev: ActionState) {
  return run(async () => {
    await store.cancelPlayoffs();
    return "Finalrunde zurückgenommen.";
  });
}

export async function resetResultsAction(_prev: ActionState) {
  return run(async () => {
    await store.resetResults();
    return "Spielplan und Ergebnisse gelöscht. Teams und Gruppen sind noch da.";
  });
}

export async function resetAllAction(_prev: ActionState) {
  return run(async () => {
    await store.resetAll();
    return "Alles zurückgesetzt.";
  });
}

// --- Spiele ----------------------------------------------------------------

export async function assignGameAction(_prev: ActionState, fd: FormData) {
  return run(async () => {
    await store.assignGame(str(fd, "gameId"), Number(str(fd, "table")));
  });
}

export async function releaseGameAction(_prev: ActionState, fd: FormData) {
  return run(async () => {
    await store.releaseGame(str(fd, "gameId"));
  });
}

export async function saveResultAction(_prev: ActionState, fd: FormData) {
  return run(async () => {
    const remaining = str(fd, "remaining");
    await store.saveResult(
      str(fd, "gameId"),
      str(fd, "winnerId"),
      remaining === "" ? Number.NaN : Number(remaining),
    );
    redirect("/admin");
  });
}

export async function reopenGameAction(_prev: ActionState, fd: FormData) {
  return run(async () => {
    await store.reopenGame(str(fd, "gameId"));
    redirect("/admin/spiele");
  });
}
