"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { TABLE, TABLES } from "@/lib/room-dimensions";
import { Banner, Label } from "./label";
import { Block, PaintMaterial } from "./parts";
import type { TableInfo } from "./types";

const COLORS = {
  top: "#e2ad62",
  seam: "#b98238",
  frame: "#b27a35",
  team1: "#e0334a",
  team2: "#3b5bff",
  ghost: "#aab0c4",
  beer: "#e0a02c",
};

/** Ein langer Holztisch: Platte mit abgerundeten Kanten und Fugen, Zargen und vier Beine. */
function Table({ x, z }: { x: number; z: number }) {
  const halfW = TABLE.width / 2;
  const halfL = TABLE.length / 2;
  const inset = 0.08 + TABLE.leg / 2;
  const legX = halfW - inset;
  const legZ = halfL - inset;
  const apronY: [number, number] = [TABLE.height - TABLE.top - 0.08, TABLE.height - TABLE.top];
  return (
    <>
      <Block
        color={COLORS.top}
        roughness={0.55}
        radius={0.012}
        x={[x - halfW, x + halfW]}
        y={[TABLE.height - TABLE.top, TABLE.height]}
        z={[z - halfL, z + halfL]}
      />
      {/* Fugen zwischen den Brettern */}
      {[-0.135, 0.135].map((dx) => (
        <Block key={dx} color={COLORS.seam} cast={false} x={[x + dx - 0.002, x + dx + 0.002]} y={[TABLE.height, TABLE.height + 0.0012]} z={[z - halfL + 0.01, z + halfL - 0.01]} />
      ))}
      {/* Zargen längs und eine Strebe in der Mitte */}
      {[-1, 1].map((side) => (
        <Block key={side} color={COLORS.frame} roughness={0.6} x={[x + side * legX - 0.015, x + side * legX + 0.015]} y={apronY} z={[z - legZ, z + legZ]} />
      ))}
      <Block color={COLORS.frame} roughness={0.6} x={[x - legX, x + legX]} y={apronY} z={[z - 0.015, z + 0.015]} />
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <Block
            key={`${sx}${sz}`}
            color={COLORS.frame}
            roughness={0.6}
            radius={0.006}
            x={[x + sx * legX - TABLE.leg / 2, x + sx * legX + TABLE.leg / 2]}
            y={[0, TABLE.height - TABLE.top]}
            z={[z + sz * legZ - TABLE.leg / 2, z + sz * legZ + TABLE.leg / 2]}
          />
        )),
      )}
    </>
  );
}

const CUP = { top: 0.0455, bottom: 0.03, height: 0.115, wall: 0.003, pitch: 0.094, row: 0.082, rows: 4 };

/** Zehn Becher im Dreieck (4, 3, 2, 1). `dir` zeigt von der Tischkante zur Tischmitte. */
function Cups({ x, edgeZ, dir, color, ghost }: { x: number; edgeZ: number; dir: 1 | -1; color: string; ghost: boolean }) {
  // Becher mit dünner Wand und Rand statt eines vollen Zylinders.
  const cup = useMemo(() => {
    const t = CUP.wall;
    const profile = [
      [0, 0],
      [CUP.bottom, 0],
      [CUP.top, CUP.height],
      [CUP.top - t, CUP.height],
      [CUP.bottom - t, 0.006],
      [0, 0.006],
    ].map(([r, y]) => new THREE.Vector2(r, y));
    return new THREE.LatheGeometry(profile, 16);
  }, []);
  const beer = useMemo(() => new THREE.CylinderGeometry(0.0375, 0.0345, 0.004, 16), []);

  const positions = useMemo(() => {
    const out: Array<[number, number]> = [];
    for (let r = 0; r < CUP.rows; r++) {
      const count = CUP.rows - r;
      for (let i = 0; i < count; i++) {
        out.push([x + (i - (count - 1) / 2) * CUP.pitch, edgeZ + dir * (0.07 + r * CUP.row)]);
      }
    }
    return out;
  }, [x, edgeZ, dir]);

  return (
    <>
      {positions.map(([cx, cz], i) => (
        <group key={i} position={[cx, TABLE.height, cz]}>
          <mesh geometry={cup} castShadow={!ghost} receiveShadow>
            <PaintMaterial color={color} roughness={0.4} faces={THREE.DoubleSide} opacity={ghost ? 0.5 : 1} />
          </mesh>
          {!ghost && (
            <mesh geometry={beer} position={[0, 0.078, 0]}>
              <meshStandardMaterial color={COLORS.beer} roughness={0.25} emissive={COLORS.beer} emissiveIntensity={0.25} />
            </mesh>
          )}
        </group>
      ))}
    </>
  );
}

/**
 * Die zwei Tische als Anzeige, wer wo spielt: an jedem Ende zehn Becher in der Farbe des Teams,
 * darüber der Teamname. Team 1 steht am hinteren, Team 2 am vorderen Ende. Ohne Spiel sind die
 * Becher blass und es steht kein Name da.
 */
export function Tables({ tables }: { tables: TableInfo[] }) {
  return (
    <>
      {TABLES.map(({ x, z }, index) => {
        const info = tables.find((t) => t.n === index + 1) ?? { n: index + 1, playing: false, title: null, seats: [null, null] };
        const free = !info.playing;
        const farZ = z - TABLE.length / 2;
        const nearZ = z + TABLE.length / 2;
        // Mitte des Becherdreiecks, dort zeigt die Spitze des Namensschilds hin.
        const clusterOffset = 0.07 + (CUP.row * (CUP.rows - 1)) / 2;
        const labelY = TABLE.height + CUP.height + 0.06;
        // Der rechte Tisch liegt am Bildrand: Seine Schilder reichen nach links statt nach beiden Seiten.
        const lean = x > 0 ? 0.85 : 0.5;
        return (
          <group key={index}>
            <Table x={x} z={z} />
            <Cups x={x} edgeZ={farZ} dir={1} color={free ? COLORS.ghost : COLORS.team1} ghost={free} />
            <Cups x={x} edgeZ={nearZ} dir={-1} color={free ? COLORS.ghost : COLORS.team2} ghost={free} />
            {info.seats[0] && (
              <Label
                text={info.seats[0].name}
                players={info.seats[0].players}
                pointerAt={lean}
                wins={info.seats[0].wins}
                losses={info.seats[0].losses}
                position={[x, labelY, farZ + clusterOffset]}
              />
            )}
            {info.seats[1] && (
              <Label
                text={info.seats[1].name}
                players={info.seats[1].players}
                pointerAt={lean}
                wins={info.seats[1].wins}
                losses={info.seats[1].losses}
                position={[x, labelY, nearZ - clusterOffset]}
              />
            )}
            {info.title && <Banner text={info.title} position={[x, TABLE.height + 0.16, z]} />}
          </group>
        );
      })}
    </>
  );
}
