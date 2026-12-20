"use client";

import { Environment, Lightformer } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { RIDGE } from "@/lib/room-dimensions";

/** Aufhängepunkte der Glühbirnen entlang des Firstbalkens (x, z). */
const LAMPS: Array<[number, number]> = [
  [0, -1.25],
  [0, 0.05],
  [0, 1.05],
];
const LAMP_Y = RIDGE - 0.5;
const WARM = "#ffd9a3";

/** Glühbirne an einem Kabel, sichtbar im Bild und zugleich die Lichtquelle mit Schatten. */
function Lamp({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, LAMP_Y, z]}>
      {/* distance setzt auch die Reichweite des Schattenwurfs: three richtet die Schatten-Kamera danach aus. */}
      <pointLight color={WARM} intensity={13} distance={9} decay={2} castShadow shadow-mapSize={[512, 512]} shadow-bias={-0.002} shadow-normalBias={0.03} shadow-radius={4} />
      <mesh>
        <sphereGeometry args={[0.045, 16, 12]} />
        <meshBasicMaterial color="#fff1d0" toneMapped={false} />
      </mesh>
      {/* Fassung und Kabel */}
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.022, 0.026, 0.05, 10]} />
        <meshStandardMaterial color="#26262a" roughness={0.5} metalness={0.5} />
      </mesh>
      <mesh position={[0, 0.06 + 0.025 + (0.45 - 0.085) / 2, 0]}>
        <cylinderGeometry args={[0.004, 0.004, 0.45 - 0.085, 6]} />
        <meshStandardMaterial color="#141416" roughness={0.9} />
      </mesh>
    </group>
  );
}

/**
 * Berechnet die Schatten genau einmal. Die Szene steht still, nur die Kamera dreht sich, und
 * die Schatten dreier Punktlichter pro Bild wären auf dem Handy unnötig teuer. Nach einem
 * Verlust des GL-Kontexts (Tab im Hintergrund) werden sie neu gebacken.
 */
export function ShadowBake({ version }: { version: unknown }) {
  const get = useThree((s) => s.get);
  useEffect(() => {
    // Der Renderer kommt erst hier aus dem Speicher, er gehört dem Canvas und wird bewusst verändert.
    const { gl, invalidate } = get();
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    invalidate();
    const rebake = () => {
      gl.shadowMap.needsUpdate = true;
      invalidate();
    };
    const canvas = gl.domElement;
    canvas.addEventListener("webglcontextrestored", rebake);
    return () => canvas.removeEventListener("webglcontextrestored", rebake);
  }, [get, version]);
  return null;
}

/** Weiches Raumlicht: Himmel-/Bodenlicht als Grundhelligkeit, warme Lampen mit Schatten und eine kleine Umgebung für Glanz. */
export function Lighting() {
  return (
    <>
      <hemisphereLight args={["#fff1dc", "#8f785a", 0.5]} />
      {LAMPS.map(([x, z]) => (
        <Lamp key={z} x={x} z={z} />
      ))}
      {/* Kein Bild aus dem Netz: Die Umgebung besteht aus ein paar Lichtflächen und wird einmal berechnet. */}
      <Environment resolution={64} frames={1} environmentIntensity={0.2}>
        <Lightformer form="rect" intensity={2.2} color={WARM} position={[0, 4, 0]} rotation-x={Math.PI / 2} scale={[8, 8, 1]} />
        <Lightformer form="rect" intensity={1.4} color="#c6d8ff" position={[5, 1.5, 0]} rotation-y={-Math.PI / 2} scale={[6, 2.5, 1]} />
        <Lightformer form="rect" intensity={0.9} color="#ffe9cc" position={[-5, 1.5, 0]} rotation-y={Math.PI / 2} scale={[6, 2.5, 1]} />
        <Lightformer form="rect" intensity={0.6} color="#d8c3a0" position={[0, -3, 0]} rotation-x={-Math.PI / 2} scale={[8, 8, 1]} />
      </Environment>
    </>
  );
}
