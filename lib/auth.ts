import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { io } from "next/cache";
import { cookies } from "next/headers";

const COOKIE = "kt_admin";
const MAX_AGE_SECONDS = 60 * 60 * 12;

function secret(): string {
  const value = process.env.ADMIN_SESSION_SECRET;
  if (!value || value.length < 16) {
    throw new Error("ADMIN_SESSION_SECRET fehlt oder ist zu kurz (mindestens 16 Zeichen) in der .env");
  }
  return value;
}

const sign = (expires: number) =>
  createHmac("sha256", secret()).update(`admin.${expires}`).digest("hex");

const digest = (value: string) => createHash("sha256").update(value).digest();

/** Prüft die eingegebene PIN gegen ADMIN_PIN, ohne durch Zeitunterschiede etwas zu verraten. */
export function checkPin(input: string): boolean {
  const pin = process.env.ADMIN_PIN;
  if (!pin) return false;
  return timingSafeEqual(digest(input), digest(pin));
}

export function adminConfigured(): boolean {
  return Boolean(process.env.ADMIN_PIN && process.env.ADMIN_SESSION_SECRET);
}

/** Liest den Cookie, darf nur zur Anfragezeit laufen (innerhalb von Suspense oder in Actions). */
export async function isAdmin(): Promise<boolean> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return false;
  await io(); // die Uhrzeit wird erst zur Anfragezeit gelesen, nie beim Vorrendern
  const [expiresRaw, signature] = token.split(".");
  const expires = Number(expiresRaw);
  if (!Number.isFinite(expires) || !signature || expires < Date.now()) return false;
  const expected = Buffer.from(sign(expires));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export async function createAdminSession() {
  await io();
  const expires = Date.now() + MAX_AGE_SECONDS * 1000;
  (await cookies()).set(COOKIE, `${expires}.${sign(expires)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function destroyAdminSession() {
  (await cookies()).delete(COOKIE);
}
