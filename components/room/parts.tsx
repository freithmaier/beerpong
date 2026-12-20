"use client";

import { RoundedBox } from "@react-three/drei";
import type { ThreeElements } from "@react-three/fiber";
import type { ReactNode } from "react";
import * as THREE from "three";
import { patchRoomAO } from "./room-ao";

/** Farbe um einen Faktor heller oder dunkler, für kleine Unterschiede zwischen Brettern. */
export function shade(color: string, factor: number) {
  return `#${new THREE.Color(color).multiplyScalar(factor).getHexString()}`;
}

/** Von-bis-Bereich auf einer Achse in Metern. */
export type Range = readonly [number, number];

export type Paint = {
  color?: string;
  roughness?: number;
  metalness?: number;
  /** Dunkles, spiegelndes Glas (Fensterscheiben bei Nacht) */
  glass?: boolean;
  /** Leuchtet unabhängig vom Licht, für Lichtleisten */
  glow?: boolean;
  /** Welche Seite der Fläche sichtbar ist (Standard: nur die Vorderseite) */
  faces?: THREE.Side;
  /** Unter 1: halbdurchsichtig */
  opacity?: number;
};

export function PaintMaterial({ color = "#ffffff", roughness = 0.8, metalness = 0, glass, glow, faces, opacity }: Paint) {
  if (glow) return <meshBasicMaterial color={color} toneMapped={false} />;
  if (glass) {
    return <meshStandardMaterial color="#1d2c3d" roughness={0.05} metalness={0.7} transparent opacity={0.82} depthWrite={false} />;
  }
  const clear = opacity !== undefined && opacity < 1;
  return (
    <meshStandardMaterial
      color={color}
      roughness={roughness}
      metalness={metalness}
      side={faces}
      transparent={clear}
      opacity={opacity ?? 1}
      depthWrite={!clear}
      onBeforeCompile={patchRoomAO}
    />
  );
}

type SolidProps = Omit<ThreeElements["mesh"], "geometry" | "material"> & {
  geometry: THREE.BufferGeometry;
  paint: Paint;
  /** Wirft Schatten (Wände, Boden und Decke nicht, sie bekommen nur welche) */
  cast?: boolean;
  children?: ReactNode;
};

/** Ein Mesh aus eigener Geometrie. */
export function Solid({ geometry, paint, cast = true, children, ...props }: SolidProps) {
  return (
    <mesh geometry={geometry} castShadow={cast} receiveShadow {...props}>
      <PaintMaterial {...paint} />
      {children}
    </mesh>
  );
}

type BlockProps = {
  x: Range;
  y: Range;
  z: Range;
  /** Abgerundete Kanten, wirkt weniger „gerechnet“ */
  radius?: number;
  cast?: boolean;
} & Paint;

/** Quader, angegeben als Bereiche je Achse. y ist die Höhe über dem Boden. */
export function Block({ x, y, z, radius = 0, cast = true, ...paint }: BlockProps) {
  const [w, h, d] = [x[1] - x[0], y[1] - y[0], z[1] - z[0]];
  const position: [number, number, number] = [(x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2];
  const shadows = { castShadow: cast && !paint.glass && !paint.glow, receiveShadow: !paint.glow };
  const r = Math.min(radius, Math.min(w, h, d) / 2 - 0.0005);
  if (r > 0.001) {
    return (
      <RoundedBox args={[w, h, d]} radius={r} smoothness={2} position={position} {...shadows}>
        <PaintMaterial {...paint} />
      </RoundedBox>
    );
  }
  return (
    <mesh position={position} {...shadows}>
      <boxGeometry args={[w, h, d]} />
      <PaintMaterial {...paint} />
    </mesh>
  );
}
