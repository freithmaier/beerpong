"use client";

import { PerspectiveCamera } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Building } from "./building";
import { Details } from "./details";
import { Tables } from "./furniture";
import { Lighting, ShadowBake } from "./lighting";
import { LookRig } from "./look-rig";
import type { TableInfo } from "./types";
import { HOME, fovFor } from "./view";

/** Die Kamera mit dem Weitwinkel, der zur Bildschirmform passt. */
function Camera() {
  const size = useThree((s) => s.size);
  return <PerspectiveCamera makeDefault position={HOME} fov={fovFor(size.width / size.height)} near={0.05} far={40} />;
}

/** Der ganze Raum als react-three-fiber-Szene. */
export function RoomCanvas({ tables }: { tables: TableInfo[] }) {
  // Die Daten kommen bei jedem Neuladen als neues Objekt an. Verglichen wird der Inhalt, damit die
  // Schatten nur neu berechnet werden, wenn sich an den Tischen wirklich etwas ändert.
  const contentKey = JSON.stringify(tables);
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
      shadows={{ type: THREE.PCFShadowMap }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NeutralToneMapping;
        gl.toneMappingExposure = 1;
      }}
      style={{ touchAction: "none" }}
      aria-label="3D-Ansicht des Raums mit den zwei Tischen"
    >
      <Camera />
      <LookRig />
      <Lighting />
      <Building />
      <Details />
      <Tables tables={tables} />
      {/* Als Letztes, damit alle Objekte schon stehen, wenn die Schatten berechnet werden. */}
      <ShadowBake version={contentKey} />
    </Canvas>
  );
}
