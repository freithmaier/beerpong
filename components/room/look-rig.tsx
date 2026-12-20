"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { BASE_PITCH, BASE_YAW } from "./view";

/** So weit lässt sich der Blick aus der Grundstellung drehen: seitlich bis ganz nach hinten, hoch und runter bis 55°. */
const MAX_YAW = Math.PI;
const MAX_PITCH = THREE.MathUtils.degToRad(55);
/** Kurve für die seitliche Drehung: Nahe der Mitte fein, zum Rand hin schneller. */
const YAW_CURVE = 1.4;
/** Mitte des Bildschirms (Maus) bleibt ruhig, damit die Grundstellung nicht wackelt. */
const DEAD_ZONE = 0.12;
/** Wie schnell der Blick der Eingabe folgt und wie schnell er zurückspringt (je größer, desto schneller). */
const FOLLOW = 7;
const RETURN = 4.5;

const clamp = (v: number) => Math.max(-1, Math.min(1, v));
const curve = (v: number) => Math.sign(v) * Math.abs(v) ** YAW_CURVE;
const shape = (v: number) => Math.sign(v) * clamp((Math.abs(v) - DEAD_ZONE) / (1 - DEAD_ZONE));

/**
 * Die Kamera bleibt immer an ihrem Platz und dreht nur den Kopf.
 *
 * - Maus: Die Position über dem Bild bestimmt die Blickrichtung (Hover). Mitte = Grundstellung,
 *   Rand = ganz nach hinten gedreht. Verlässt die Maus das Bild, springt der Blick zurück.
 * - Finger: Mit dem Finger ziehen dreht den Blick wie in einem Panorama. Beim Loslassen springt er
 *   zurück.
 *
 * Gedreht wird weich gedämpft, bei Bedarf wird neu gerendert (frameloop „demand“).
 */
export function LookRig() {
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  /** Gewünschte Blickrichtung von −1 bis 1: x nach rechts, y nach oben */
  const input = useRef({ x: 0, y: 0 });
  const view = useRef({ yaw: 0, pitch: 0 });

  useEffect(() => {
    const el = gl.domElement;
    let drag: { id: number; x: number; y: number } | null = null;

    const onMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      if (e.pointerType === "mouse") {
        input.current = {
          x: shape(((e.clientX - rect.left) / rect.width) * 2 - 1),
          y: shape(-(((e.clientY - rect.top) / rect.height) * 2 - 1)),
        };
      } else if (drag && e.pointerId === drag.id) {
        input.current = {
          x: clamp(-(e.clientX - drag.x) / (rect.width * 0.45)),
          y: clamp((e.clientY - drag.y) / (rect.height * 0.3)),
        };
      }
      invalidate();
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse") return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      el.setPointerCapture(e.pointerId);
    };
    const home = () => {
      input.current = { x: 0, y: 0 };
      invalidate();
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerType === "mouse") return;
      drag = null;
      home();
    };
    const onLeave = (e: PointerEvent) => {
      if (e.pointerType === "mouse") home();
    };

    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, [gl, invalidate]);

  useFrame((state, delta) => {
    const v = view.current;
    const { x, y } = input.current;
    const targetYaw = -curve(x) * MAX_YAW;
    const targetPitch = y * MAX_PITCH;
    const speed = x === 0 && y === 0 ? RETURN : FOLLOW;
    v.yaw = THREE.MathUtils.damp(v.yaw, targetYaw, speed, delta);
    v.pitch = THREE.MathUtils.damp(v.pitch, targetPitch, speed, delta);
    camera.rotation.set(BASE_PITCH + v.pitch, BASE_YAW + v.yaw, 0, "YXZ");
    if (Math.abs(v.yaw - targetYaw) > 0.0005 || Math.abs(v.pitch - targetPitch) > 0.0005) state.invalidate();
  });

  return null;
}
