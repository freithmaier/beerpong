"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { DOOR, HALF_WIDTH, KNEE, OUTLINE, RIDGE, WINDOWS, roofHeight } from "@/lib/room-dimensions";
import { Block, PaintMaterial, Solid, shade } from "./parts";

const COLORS = {
  floor: "#d8c4a0",
  floorGap: "#8f7c5c",
  wall: "#f2f0ea",
  baseboard: "#e2ddd2",
  ceiling: "#cfa56f",
  ceilingGap: "#6f5130",
  door: "#8d5f33",
  frame: "#5f3f22",
  metal: "#2a2c33",
};

/** Gleichmäßig verteilte, aber feste Zufallszahl pro Zahl, damit die Bretter immer gleich aussehen. */
const rnd = (i: number) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

type Hole = { u0: number; u1: number; v0: number; v1: number };

type WallSpec = {
  a: readonly [number, number];
  b: readonly [number, number];
  /** Türöffnung am unteren Rand, als Bereich entlang der Wand und Höhe */
  notch?: { from: number; to: number; height: number };
  /** Ausschnitte für Fenster, mitten in der Wand */
  holes?: Hole[];
  length: number;
};

/** Eine Wand pro Kante des Grundrisses. Kante 1 hat die Fenster, Kante 2 die Tür. */
const WALLS: WallSpec[] = OUTLINE.map((from, i) => {
  const to = OUTLINE[(i + 1) % OUTLINE.length];
  return {
    a: from,
    b: to,
    length: Math.hypot(to[0] - from[0], to[1] - from[1]),
    notch: i === 2 ? { from: from[0] - DOOR.x1, to: from[0] - DOOR.x0, height: DOOR.height } : undefined,
    holes: i === 1 ? WINDOWS.map((w) => ({ u0: w.z0 - from[1], u1: w.z1 - from[1], v0: w.y0, v1: w.y1 })) : undefined,
  };
});

/**
 * Eine Wand von A nach B. Die Fläche zeigt in den Raum, von außen ist sie unsichtbar.
 * Die Oberkante folgt dem Dach.
 */
function Wall({ a, b, notch, holes }: WallSpec) {
  const geometry = useMemo(() => {
    const [ax, az] = a;
    const [bx, bz] = b;
    const length = Math.hypot(bx - ax, bz - az);
    // Stützstellen: Enden und, falls die Wand den First quert, der Knick.
    const ts = [0, 1];
    if ((ax < 0 && bx > 0) || (ax > 0 && bx < 0)) ts.splice(1, 0, -ax / (bx - ax));

    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    if (notch) {
      shape.lineTo(notch.from, 0);
      shape.lineTo(notch.from, notch.height);
      shape.lineTo(notch.to, notch.height);
      shape.lineTo(notch.to, 0);
    }
    shape.lineTo(length, 0);
    for (let i = ts.length - 1; i >= 0; i--) shape.lineTo(ts[i] * length, roofHeight(ax + (bx - ax) * ts[i]));
    shape.closePath();
    for (const { u0, u1, v0, v1 } of holes ?? []) {
      const hole = new THREE.Path();
      hole.moveTo(u0, v0);
      hole.lineTo(u0, v1);
      hole.lineTo(u1, v1);
      hole.lineTo(u1, v0);
      hole.closePath();
      shape.holes.push(hole);
    }
    return new THREE.ShapeGeometry(shape);
  }, [a, b, notch, holes]);

  return (
    <Solid
      geometry={geometry}
      cast={false}
      paint={{ color: COLORS.wall, roughness: 0.95 }}
      position={[a[0], 0, a[1]]}
      rotation={[0, Math.atan2(-(b[1] - a[1]), b[0] - a[0]), 0]}
    />
  );
}

/** Fußleiste entlang einer Wand, an der Türwand erst hinter der Zarge. */
function Baseboard({ a, b, length, notch }: WallSpec) {
  const from = notch ? notch.to + 0.06 : 0;
  const size = length - from;
  return (
    <group position={[a[0], 0, a[1]]} rotation={[0, Math.atan2(-(b[1] - a[1]), b[0] - a[0]), 0]}>
      <mesh position={[from + size / 2, 0.045, 0.01]} receiveShadow castShadow>
        <boxGeometry args={[size, 0.09, 0.02]} />
        <PaintMaterial color={COLORS.baseboard} roughness={0.7} />
      </mesh>
    </group>
  );
}

/** Dielenboden aus einzelnen Brettern (0,4 m breit, entlang Z), mit dunklen Fugen dazwischen. */
function Floor() {
  const [xMin, xMax] = [OUTLINE[0][0], OUTLINE[1][0]];
  const [zMin, zDoor, zBack] = [OUTLINE[0][1], OUTLINE[2][1], OUTLINE[4][1]];
  const width = 0.4;
  const count = Math.round((xMax - xMin) / width);
  return (
    <>
      <Block color={COLORS.floorGap} cast={false} x={[xMin, xMax]} y={[-0.05, -0.006]} z={[zMin, zDoor]} />
      <Block color={COLORS.floorGap} cast={false} x={[xMin, 0]} y={[-0.05, -0.006]} z={[zDoor, zBack]} />
      {Array.from({ length: count }, (_, i) => {
        const x0 = xMin + i * width;
        const inAlcove = x0 + width <= 0.001;
        return (
          <Block
            key={i}
            cast={false}
            color={shade(COLORS.floor, 0.93 + rnd(i) * 0.14)}
            roughness={0.85}
            x={[x0 + 0.003, x0 + width - 0.003]}
            y={[-0.012, 0]}
            z={[zMin, inAlcove ? zBack : zDoor]}
          />
        );
      })}
    </>
  );
}

function slopeQuad(p0: number[], p1: number[], p2: number[], p3: number[]) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([...p0, ...p1, ...p2, ...p3], 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.computeVertexNormals();
  return geometry;
}

type Slope = { side: 1 | -1; z0: number; z1: number };

/** Eine Dachschräge, innen mit Holzbrettern verkleidet. Dunkle Fläche darüber lässt Fugen sichtbar. */
function CeilingSlope({ side, z0, z1 }: Slope) {
  const { underlay, planks } = useMemo(() => {
    const knee = side * HALF_WIDTH;
    const underlay = slopeQuad([0, RIDGE, z0], [knee, KNEE, z0], [knee, KNEE, z1], [0, RIDGE, z1]);
    const dx = knee;
    const dy = KNEE - RIDGE;
    const length = Math.hypot(dx, dy);
    const dir = new THREE.Vector2(dx / length, dy / length);
    // Senkrechte zur Schräge, die in den Raum (nach unten) zeigt.
    const normal = new THREE.Vector2(dir.y, -dir.x);
    if (normal.y > 0) normal.negate();
    const count = Math.round(length / 0.14);
    const width = length / count;
    const thickness = 0.016;
    const angle = Math.atan2(dir.y, dir.x);
    const planks = Array.from({ length: count }, (_, i) => {
      const t = (i + 0.5) * width;
      const offset = thickness / 2 + 0.003;
      return {
        position: [dir.x * t + normal.x * offset, RIDGE + dir.y * t + normal.y * offset, (z0 + z1) / 2] as [number, number, number],
        color: shade(COLORS.ceiling, 0.88 + rnd(i + side * 17) * 0.2),
        size: [width - 0.006, thickness, z1 - z0] as [number, number, number],
        angle,
      };
    });
    return { underlay, planks };
  }, [side, z0, z1]);

  return (
    <>
      <Solid geometry={underlay} cast={false} paint={{ color: COLORS.ceilingGap, roughness: 0.9, faces: THREE.DoubleSide }} />
      {planks.map((p, i) => (
        <mesh key={i} position={p.position} rotation={[0, 0, p.angle]} receiveShadow>
          <boxGeometry args={p.size} />
          <PaintMaterial color={p.color} roughness={0.7} />
        </mesh>
      ))}
    </>
  );
}

/** Holzdecke unter dem Satteldach. Über der Nische gibt es nur die −X-Seite. */
function Ceiling() {
  const [zMin, zDoor, zBack] = [OUTLINE[0][1], OUTLINE[2][1], OUTLINE[4][1]];
  return (
    <>
      <CeilingSlope side={1} z0={zMin} z1={zDoor} />
      <CeilingSlope side={-1} z0={zMin} z1={zBack} />
    </>
  );
}

/** Türblatt mit Fischgrät aus schrägen Brettern, Zarge und Klinke. */
function Door() {
  const wallZ = OUTLINE[2][1];
  const width = DOOR.x1 - DOOR.x0;
  const centerX = (DOOR.x0 + DOOR.x1) / 2;
  const post = 0.07;
  const depth = 0.12;
  const rows = 7;
  const rowHeight = (DOOR.height - 0.1) / rows;
  const slantAngle = THREE.MathUtils.degToRad(38);
  const slatLength = width / 2 / Math.cos(slantAngle) - 0.01;
  const slatZ = wallZ - 0.027;

  return (
    <>
      <Block color={COLORS.door} roughness={0.65} x={[DOOR.x0, DOOR.x1]} y={[0, DOOR.height]} z={[wallZ - 0.025, wallZ + 0.025]} />
      {Array.from({ length: rows }, (_, row) => {
        const y = 0.05 + rowHeight * (row + 0.5);
        return [-1, 1].map((side) => (
          <mesh
            key={`${row}${side}`}
            position={[centerX + side * (width / 4), y, slatZ + side * 0.002]}
            rotation={[0, 0, -side * slantAngle]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[slatLength, rowHeight * 0.82, 0.012]} />
            <PaintMaterial color={shade("#a97440", 0.92 + rnd(row * 2 + (side + 1)) * 0.16)} roughness={0.6} />
          </mesh>
        ));
      })}
      {/* Zarge */}
      <Block radius={0.008} color={COLORS.frame} roughness={0.6} x={[DOOR.x0 - post, DOOR.x0]} y={[0, DOOR.height + post]} z={[wallZ - depth / 2, wallZ + depth / 2]} />
      <Block radius={0.008} color={COLORS.frame} roughness={0.6} x={[DOOR.x1, DOOR.x1 + post]} y={[0, DOOR.height + post]} z={[wallZ - depth / 2, wallZ + depth / 2]} />
      <Block radius={0.008} color={COLORS.frame} roughness={0.6} x={[DOOR.x0 - post, DOOR.x1 + post]} y={[DOOR.height, DOOR.height + post]} z={[wallZ - depth / 2, wallZ + depth / 2]} />
      {/* Klinke mit Schild */}
      <Block radius={0.006} color={COLORS.metal} metalness={0.6} roughness={0.35} x={[DOOR.x1 - 0.1, DOOR.x1 - 0.06]} y={[0.92, 1.08]} z={[wallZ - 0.05, wallZ - 0.027]} />
      <Block radius={0.007} color={COLORS.metal} metalness={0.6} roughness={0.35} x={[DOOR.x1 - 0.22, DOOR.x1 - 0.07]} y={[0.985, 1.015]} z={[wallZ - 0.075, wallZ - 0.05]} />
    </>
  );
}

export function Building() {
  return (
    <>
      <Floor />
      {WALLS.map((wall, i) => (
        <Wall key={i} {...wall} />
      ))}
      {WALLS.map((wall, i) => (
        <Baseboard key={i} {...wall} />
      ))}
      <Ceiling />
      <Door />
    </>
  );
}
