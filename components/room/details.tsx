"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { KNEE, RIDGE, WINDOWS } from "@/lib/room-dimensions";
import { Block, PaintMaterial, type Paint, type Range, shade } from "./parts";

/**
 * Einrichtung des Raums: Ofen mit Rohr, Fenster, Wandbilder, Lautsprecher, Holzbalken,
 * Kühlschrank und Regal mit Flaschen. Aus groben Formen gebaut, aber mit Kanten, Fugen und
 * Beschlägen, damit es nicht wie Klötze aussieht. Positionen aus dem 360°-Foto geschätzt.
 */

const X_MIN = -1.6;
const X_MAX = 1.6;
const Z_MIN = -2.0;
const Z_DOOR = 1.5;

type Side = "-x" | "+x" | "-z" | "+z";

const C = {
  wood: "#c9904a",
  beam: "#74502c",
  frame: "#5f3f22",
  metal: "#2c2e34",
  metalLight: "#4d505a",
  steel: "#a3a9b4",
  speaker: "#22242a",
  fridge: "#f3f4f6",
  white: "#f6f4ee",
};

/**
 * Quader, der flach an einer Wand sitzt. `along` ist Z (Seitenwände) oder X (Stirnwände).
 * `from` hebt die Rückseite leicht von der Wand ab, damit sich Flächen nicht überlagern und flackern.
 */
function WallBlock({
  side,
  along,
  y,
  depth,
  from = 0,
  ...rest
}: { side: Side; along: Range; y: Range; depth: number; from?: number; radius?: number; cast?: boolean } & Paint) {
  const x: Range =
    side === "-x" ? [X_MIN + from, X_MIN + depth] : side === "+x" ? [X_MAX - depth, X_MAX - from] : along;
  const z: Range =
    side === "-z" ? [Z_MIN + from, Z_MIN + depth] : side === "+z" ? [Z_DOOR - depth, Z_DOOR - from] : along;
  return <Block x={x} y={y} z={z} {...rest} />;
}

/** Ofen an der −X-Wand mit Blech dahinter und Ofenrohr, das oben in die Wand geht. */
function Stove() {
  const metal = { color: C.metal, metalness: 0.55, roughness: 0.5 };
  return (
    <>
      <WallBlock side="-x" along={[0.78, 1.5]} y={[0.18, 1.3]} depth={0.015} color="#7d828d" metalness={0.7} roughness={0.4} />
      {/* Füße, Korpus, Platte */}
      {[0.97, 1.33].flatMap((z) =>
        [-1.5, -1.18].map((x) => <Block key={`${x}${z}`} {...metal} x={[x - 0.025, x + 0.025]} y={[0, 0.1]} z={[z - 0.025, z + 0.025]} />),
      )}
      <Block {...metal} radius={0.012} x={[-1.58, -1.1]} y={[0.1, 0.88]} z={[0.9, 1.4]} />
      <Block color={C.metalLight} metalness={0.55} roughness={0.45} radius={0.01} x={[-1.6, -1.07]} y={[0.88, 0.93]} z={[0.87, 1.43]} />
      {/* Ofentür mit dunkler Scheibe und Griff */}
      <Block color="#3a3d45" metalness={0.5} roughness={0.5} radius={0.008} x={[-1.1, -1.085]} y={[0.28, 0.72]} z={[0.98, 1.32]} />
      <Block color="#15161a" roughness={0.2} metalness={0.3} x={[-1.085, -1.08]} y={[0.4, 0.62]} z={[1.04, 1.26]} />
      <Block color={C.steel} metalness={0.8} roughness={0.3} radius={0.005} x={[-1.095, -1.07]} y={[0.5, 0.52]} z={[1.27, 1.34]} />
      {/* Rohr mit Muffen und Rosette */}
      <mesh position={[-1.46, 0.93 + 1.02 / 2, 1.15]} castShadow receiveShadow>
        <cylinderGeometry args={[0.055, 0.055, 1.02, 18]} />
        <PaintMaterial color={C.steel} metalness={0.65} roughness={0.35} />
      </mesh>
      {[1.1, 1.75].map((y) => (
        <mesh key={y} position={[-1.46, y, 1.15]} castShadow>
          <cylinderGeometry args={[0.065, 0.065, 0.035, 18]} />
          <PaintMaterial color={C.steel} metalness={0.7} roughness={0.3} />
        </mesh>
      ))}
      <mesh position={[-1.53, 1.95, 1.15]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.055, 0.055, 0.14, 18]} />
        <PaintMaterial color={C.steel} metalness={0.65} roughness={0.35} />
      </mesh>
      <mesh position={[-1.595, 1.95, 1.15]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.1, 0.1, 0.012, 24]} />
        <PaintMaterial color="#8f95a0" metalness={0.6} roughness={0.4} />
      </mesh>
    </>
  );
}

/** Zwei Fenster in der +X-Wand: Rahmen, Kreuzsprosse, dunkle Scheibe und Fensterbrett. */
function Windows() {
  return (
    <>
      {WINDOWS.map(({ z0, z1, y0, y1 }) => {
        const bar = 0.05;
        const mid = (z0 + z1) / 2;
        const frame = { color: C.frame, roughness: 0.55, radius: 0.006 } as const;
        return (
          <group key={z0}>
            <WallBlock side="+x" along={[z0, z1]} y={[y0, y1]} depth={0.03} from={0.01} glass />
            <WallBlock side="+x" along={[z0 - 0.03, z0 + bar]} y={[y0 - 0.03, y1 + 0.03]} depth={0.065} {...frame} />
            <WallBlock side="+x" along={[z1 - bar, z1 + 0.03]} y={[y0 - 0.03, y1 + 0.03]} depth={0.065} {...frame} />
            <WallBlock side="+x" along={[z0, z1]} y={[y0 - 0.03, y0 + bar]} depth={0.065} {...frame} />
            <WallBlock side="+x" along={[z0, z1]} y={[y1 - bar, y1 + 0.03]} depth={0.065} {...frame} />
            <WallBlock side="+x" along={[mid - 0.015, mid + 0.015]} y={[y0, y1]} depth={0.05} {...frame} />
            <WallBlock side="+x" along={[z0 - 0.08, z1 + 0.08]} y={[y0 - 0.075, y0 - 0.03]} depth={0.14} color={C.wood} roughness={0.55} radius={0.008} />
          </group>
        );
      })}
    </>
  );
}

const PHOTOS: Array<[string, string]> = [
  ["#a9c7de", "#8fae78"],
  ["#e2c79a", "#8a6a48"],
  ["#9db4d1", "#3f5a7a"],
  ["#e3b8b8", "#b78a6a"],
];

/** Gerahmtes Foto: Rahmen, weißer Rand und ein Bild aus zwei Farbflächen (Himmel und Boden). */
function Picture({ side, along, yCenter, w, h, photo }: { side: Side; along: number; yCenter: number; w: number; h: number; photo: number }) {
  const [sky, ground] = PHOTOS[photo % PHOTOS.length];
  const ay: Range = [yCenter - h / 2, yCenter + h / 2];
  const inset = Math.min(w, h) * 0.14;
  const iy: Range = [ay[0] + inset, ay[1] - inset];
  const split = iy[0] + (iy[1] - iy[0]) * 0.45;
  const ia: Range = [along - w / 2 + inset, along + w / 2 - inset];
  return (
    <>
      <WallBlock side={side} along={[along - w / 2 - 0.025, along + w / 2 + 0.025]} y={[ay[0] - 0.025, ay[1] + 0.025]} depth={0.03} color={C.frame} roughness={0.5} radius={0.004} />
      <WallBlock side={side} along={[along - w / 2, along + w / 2]} y={ay} depth={0.034} from={0.004} color={C.white} roughness={0.9} cast={false} />
      <WallBlock side={side} along={ia} y={[split, iy[1]]} depth={0.037} from={0.006} color={sky} roughness={0.8} cast={false} />
      <WallBlock side={side} along={ia} y={[iy[0], split]} depth={0.037} from={0.006} color={ground} roughness={0.9} cast={false} />
    </>
  );
}

/** Gerahmte Bilder, Kalender und Plakat. */
function Pictures() {
  return (
    <>
      {[-1.4, -0.95, -0.5, -0.05].map((z, i) => (
        <Picture key={z} side="-x" along={z} yCenter={1.6} w={0.36} h={0.42} photo={i} />
      ))}
      <Picture side="-z" along={-0.7} yCenter={2.0} w={0.5} h={0.5} photo={1} />
      {[0.2, 0.55, 0.9].map((x, i) => (
        <Picture key={x} side="-z" along={x} yCenter={1.75} w={0.3} h={0.4} photo={i + 2} />
      ))}
      {/* Kalender: Blatt, orangener Kopf, Zahlenraster als feine Linien */}
      <WallBlock side="+x" along={[-0.66, -0.04]} y={[1.35, 1.85]} depth={0.02} from={0.002} color="#f2ece0" roughness={0.9} cast={false} />
      <WallBlock side="+x" along={[-0.66, -0.04]} y={[1.7, 1.85]} depth={0.025} from={0.005} color="#e0873a" roughness={0.8} cast={false} />
      {[1.3, 1.45, 1.6].map((y) => (
        <WallBlock key={y} side="+x" along={[-0.63, -0.07]} y={[y, y + 0.004]} depth={0.024} from={0.005} color="#b9b3a6" roughness={0.9} cast={false} />
      ))}
      {/* Türwand: Plakat neben der Tür mit großem Ball darauf */}
      <WallBlock side="+z" along={[0.08, 0.5]} y={[1.3, 1.95]} depth={0.02} from={0.002} color="#a9d3e6" roughness={0.85} cast={false} />
      <mesh position={[0.29, 1.5, Z_DOOR - 0.024]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.11, 0.11, 0.008, 24]} />
        <PaintMaterial color="#d9edf6" roughness={0.6} />
      </mesh>
    </>
  );
}

/** Lautsprecher an der −Z-Wand mit Basskonus und Hochtöner, dazu Lichtleisten unter den Dachschrägen. */
function SoundAndLight() {
  return (
    <>
      {[-1.25, 1.25].map((x) => (
        <group key={x}>
          <WallBlock side="-z" along={[x - 0.12, x + 0.12]} y={[1.58, 1.97]} depth={0.2} color={C.speaker} roughness={0.55} radius={0.012} />
          <mesh position={[x, 1.74, Z_MIN + 0.205]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.075, 0.07, 0.014, 24]} />
            <PaintMaterial color="#383b43" metalness={0.3} roughness={0.5} />
          </mesh>
          <mesh position={[x, 1.74, Z_MIN + 0.213]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 0.012, 16]} />
            <PaintMaterial color="#1a1b20" roughness={0.4} />
          </mesh>
          <mesh position={[x, 1.89, Z_MIN + 0.205]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.026, 0.026, 0.012, 16]} />
            <PaintMaterial color="#383b43" metalness={0.4} roughness={0.4} />
          </mesh>
        </group>
      ))}
      <Block glow x={[X_MAX - 0.07, X_MAX - 0.03]} y={[1.86, 1.9]} z={[Z_MIN + 0.05, Z_DOOR - 0.05]} />
      <Block glow x={[X_MIN + 0.03, X_MIN + 0.07]} y={[1.86, 1.9]} z={[Z_MIN + 0.05, 2.55]} />
    </>
  );
}

function Rafter({ z, from, to }: { z: number; from: [number, number]; to: [number, number] }) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  return (
    <mesh
      position={[(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 - 0.05, z]}
      rotation={[0, 0, Math.atan2(to[1] - from[1], to[0] - from[0])]}
      castShadow
      receiveShadow
    >
      <boxGeometry args={[length, 0.07, 0.07]} />
      <PaintMaterial color={C.beam} roughness={0.65} />
    </mesh>
  );
}

/** Dachbalken: First, Fußpfetten, Giebelsparren und der Pfosten an der Nische. */
function Timber() {
  const beam = { color: C.beam, roughness: 0.65, radius: 0.008 } as const;
  return (
    <>
      <Block {...beam} x={[-0.055, 0.055]} y={[RIDGE - 0.16, RIDGE]} z={[Z_MIN, 2.6]} />
      <Block {...beam} x={[X_MAX - 0.09, X_MAX]} y={[KNEE - 0.09, KNEE]} z={[Z_MIN, Z_DOOR]} />
      <Block {...beam} x={[X_MIN, X_MIN + 0.09]} y={[KNEE - 0.09, KNEE]} z={[Z_MIN, 2.6]} />
      {/* Pfosten in der Ecke, wo die Türwand in die Nische übergeht */}
      <Block {...beam} x={[-0.11, 0]} y={[0, RIDGE - 0.1]} z={[Z_DOOR, Z_DOOR + 0.11]} />
      <Rafter z={Z_MIN + 0.04} from={[-1.6, KNEE]} to={[0, RIDGE]} />
      <Rafter z={Z_MIN + 0.04} from={[0, RIDGE]} to={[1.6, KNEE]} />
      <Rafter z={Z_DOOR - 0.04} from={[0, RIDGE]} to={[1.6, KNEE]} />
      <Rafter z={2.6 - 0.04} from={[-1.6, KNEE]} to={[0, RIDGE]} />
    </>
  );
}

const BOTTLES = ["#3f7d4f", "#cfdde0", "#7a4a20", "#3f7d4f", "#cfdde0", "#2f5c8a"];

/** Kühlschrank mit Griffen und Fuge, Regal mit Flaschen darüber. */
function Alcove() {
  const bottle = useMemo(() => {
    const profile = [
      [0, 0],
      [0.03, 0],
      [0.032, 0.008],
      [0.032, 0.17],
      [0.013, 0.215],
      [0.011, 0.27],
      [0.014, 0.276],
      [0, 0.276],
    ].map(([r, y]) => new THREE.Vector2(r, y));
    return new THREE.LatheGeometry(profile, 12);
  }, []);

  return (
    <>
      <Block color={C.fridge} roughness={0.3} metalness={0.15} radius={0.02} x={[-1.22, -0.68]} y={[0.03, 1.4]} z={[2.0, 2.6]} />
      <Block color="#d3d6dc" x={[-1.2, -0.7]} y={[0, 0.03]} z={[2.02, 2.58]} />
      <Block color="#b7bbc3" cast={false} x={[-1.22, -0.68]} y={[0.915, 0.925]} z={[1.995, 2.0]} />
      <Block color={C.steel} metalness={0.8} roughness={0.3} radius={0.007} x={[-0.74, -0.72]} y={[0.98, 1.3]} z={[1.97, 2.0]} />
      <Block color={C.steel} metalness={0.8} roughness={0.3} radius={0.007} x={[-0.74, -0.72]} y={[0.5, 0.85]} z={[1.97, 2.0]} />
      {/* Regal */}
      {[1.6, 1.95].map((y) => (
        <Block key={y} color={C.wood} roughness={0.55} radius={0.006} x={[-1.58, -0.82]} y={[y, y + 0.04]} z={[2.33, 2.6]} />
      ))}
      {[-1.58, -0.86].map((x) => (
        <Block key={x} color={C.wood} roughness={0.55} radius={0.006} x={[x, x + 0.04]} y={[1.6, 1.99]} z={[2.33, 2.6]} />
      ))}
      {BOTTLES.map((color, i) => (
        <mesh key={i} geometry={bottle} position={[-1.5 + i * 0.12, 1.64, 2.46]} castShadow receiveShadow>
          <PaintMaterial color={shade(color, 1)} roughness={0.15} metalness={0.1} />
        </mesh>
      ))}
    </>
  );
}

export function Details() {
  return (
    <>
      <Stove />
      <Windows />
      <Pictures />
      <SoundAndLight />
      <Timber />
      <Alcove />
    </>
  );
}
