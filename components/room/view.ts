import * as THREE from "three";

/** Kamera-Standort: im Raum, ein Stück vor der Nische mit dem Kühlschrank, in Augenhöhe. Weit genug von der Türwand weg, damit man die Tür beim Umdrehen von vorn sieht und nicht nur schräg an der Wand entlang. */
export const HOME = new THREE.Vector3(-0.7, 1.6, 1.05);
/** Dorthin schaut die Kamera in der Grundstellung: zwischen die beiden Tische. */
export const LOOK_AT = new THREE.Vector3(0.05, 0.6, -0.6);

const forward = LOOK_AT.clone().sub(HOME).normalize();
/** Grundstellung der Kamera als Drehung um Y (Gieren) und X (Nicken), Reihenfolge YXZ. */
export const BASE_YAW = Math.atan2(-forward.x, -forward.z);
export const BASE_PITCH = Math.asin(forward.y);

/**
 * Extremes Weitwinkel: In der Breite etwa 115°, damit beide Tische, die Wände und die Tür
 * gleichzeitig im Bild sind. Im Hochformat wäre der vertikale Winkel dafür absurd groß, deshalb
 * ist er nach oben begrenzt.
 */
export function fovFor(aspect: number): number {
  const horizontal = THREE.MathUtils.degToRad(115);
  const vertical = 2 * Math.atan(Math.tan(horizontal / 2) / aspect);
  return THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(vertical), 60, 125);
}
