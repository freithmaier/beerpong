/**
 * Maße des Turnierraums in Metern, aus einem 360°-Foto geschätzt (keine Messung vor Ort,
 * Fehler von ±0,2 m sind normal). X zeigt zur Fensterseite, Z zur Türseite, Y nach oben.
 */

/** Grundriss des Gebäudes: Hauptraum plus kleine Nische (Kühlschrank und Ofen) an der Türseite. */
export const OUTLINE: ReadonlyArray<readonly [number, number]> = [
  [-1.6, -2.0],
  [1.6, -2.0],
  [1.6, 1.5],
  [0, 1.5],
  [0, 2.6],
  [-1.6, 2.6],
];

/** Kniestock (Höhe der Seitenwände) und First (Dachkante in der Mitte). */
export const KNEE = 2.0;
export const RIDGE = 2.8;
export const HALF_WIDTH = 1.6;

/** Tür in der Wand bei Z = 1,5 (von innen gesehen rechts vom Eck). */
export const DOOR = { x0: 0.62, x1: 1.52, height: 2.0 };

/** Zwei Fenster in der Wand bei X = 1,6 (Bereiche in Z und Höhe). */
export const WINDOWS: ReadonlyArray<{ z0: number; z1: number; y0: number; y1: number }> = [
  { z0: -1.495, z1: -0.845, y0: 1.25, y1: 1.8 },
  { z0: 0.2, z1: 0.8, y0: 1.0, y1: 1.8 },
];

/** Zwei lange Holztische. */
export const TABLE = { width: 0.8, length: 2.1, height: 0.75, top: 0.05, leg: 0.07 };
export const TABLES: ReadonlyArray<{ x: number; z: number }> = [
  { x: -0.72, z: -0.6 },
  { x: 0.82, z: -0.55 },
];

/** Dachhöhe über dem Punkt x: Satteldach mit First bei x = 0. */
export function roofHeight(x: number): number {
  return KNEE + (RIDGE - KNEE) * (1 - Math.min(Math.abs(x), HALF_WIDTH) / HALF_WIDTH);
}
