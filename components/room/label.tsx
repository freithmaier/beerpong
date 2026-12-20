"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { HOME } from "./view";

type Drawn = { texture: THREE.CanvasTexture; aspect: number; anchorX: number; anchorY: number };

/** Ein Stück Text auf dem Schild mit eigener Größe und Farbe. `gap` ist der Abstand davor. */
type Part = { text: string; px: number; color: string; gap?: number };

type Spec = {
  parts: Part[];
  /** Farbiger Punkt vor dem Text (Teamfarbe), sonst keiner */
  dot?: string;
  /** Spitze nach unten, die auf die Becher zeigt */
  pointer: boolean;
  /** Wo die Spitze sitzt, von links (0) bis rechts (1). So lässt sich ein Schild am Bildrand nach innen schieben. */
  pointerAt?: number;
  background: string;
};

const FONT_PX = 56;
const PAD_X = 38;
const PAD_Y = 22;
const DOT = 15;
const DOT_GAP = 16;
const POINTER = 22;
const SHADOW = 30;
const MAX_TEXT = 760;
const WIN = "#15803d";
const LOSS = "#b91c1c";

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Zeichnet ein Schild: Karte mit weichem Schatten, optional Punkt und Spitze, dazu der Text in mehreren Teilen. */
function drawCard({ parts, dot, pointer, pointerAt = 0.5, background }: Spec, family: string): Drawn {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  const font = (px: number) => `800 ${px}px ${family}`;
  const measure = (scale: number) =>
    parts.map((p) => {
      ctx.font = font(Math.round(p.px * scale));
      return ctx.measureText(p.text).width + (p.gap ?? 0) * scale;
    });

  // Ist der Text zu lang, wird alles gleichmäßig kleiner.
  let scale = 1;
  const total = measure(1).reduce((a, b) => a + b, 0);
  if (total > MAX_TEXT) scale = MAX_TEXT / total;
  const widths = measure(scale);
  const textWidth = widths.reduce((a, b) => a + b, 0);

  const lead = dot ? DOT * 2 + DOT_GAP : 0;
  const cardW = Math.ceil(PAD_X * 2 + lead + textWidth);
  const cardH = Math.round(Math.max(...parts.map((p) => p.px)) * scale) + PAD_Y * 2;
  const tipH = pointer ? POINTER : 0;
  const w = cardW + SHADOW * 2;
  const h = cardH + tipH + SHADOW * 2;
  canvas.width = w;
  canvas.height = h;

  const cardX = SHADOW;
  const cardY = SHADOW - 8;
  const tip = cardY + cardH + tipH;
  // Die Spitze bleibt ein Stück von den runden Ecken weg.
  const tipX = cardX + Math.min(Math.max(pointerAt * cardW, 56), cardW - 56);
  const shape = () => {
    roundedRect(ctx, cardX, cardY, cardW, cardH, cardH / 2 > 34 ? 30 : cardH / 2);
    if (pointer) {
      ctx.moveTo(tipX - POINTER, cardY + cardH - 2);
      ctx.lineTo(tipX + POINTER, cardY + cardH - 2);
      ctx.lineTo(tipX, tip);
      ctx.closePath();
    }
  };

  ctx.save();
  ctx.shadowColor = "rgba(20, 20, 43, 0.32)";
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = background;
  shape();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = background;
  shape();
  ctx.fill();

  const midY = cardY + cardH / 2;
  let x = cardX + PAD_X;
  if (dot) {
    ctx.fillStyle = dot;
    ctx.beginPath();
    ctx.arc(x + DOT, midY, DOT, 0, Math.PI * 2);
    ctx.fill();
    x += lead;
  }
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  parts.forEach((p, i) => {
    ctx.font = font(Math.round(p.px * scale));
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, x + (p.gap ?? 0) * scale, midY + 2);
    x += widths[i];
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  texture.anisotropy = 4;
  // Anker der Sprite: die Spitze bei Schildern mit Spitze, sonst die Mitte der Karte.
  const anchorX = pointer ? tipX / w : 0.5;
  const anchorY = pointer ? (h - tip) / h : (h - midY) / h;
  return { texture, aspect: w / h, anchorX, anchorY };
}

/** Wartet, bis die Schrift der Seite geladen ist, und malt dann das Schild. */
function useCard(spec: Spec) {
  const [drawn, setDrawn] = useState<Drawn | null>(null);
  useEffect(() => {
    let cancelled = false;
    let current: Drawn | null = null;
    const family = getComputedStyle(document.body).fontFamily;
    document.fonts
      .load(`800 ${FONT_PX}px ${family}`, spec.parts.map((p) => p.text).join(" "))
      .catch(() => undefined)
      .then(() => {
        if (cancelled) return;
        current = drawCard(spec, family);
        setDrawn(current);
      });
    return () => {
      cancelled = true;
      current?.texture.dispose();
    };
  }, [spec]);
  return drawn;
}

/** Ein Schild als Sprite: zeigt immer zur Kamera und wird mit der Entfernung nur abgeschwächt kleiner, damit Namen hinten lesbar bleiben. */
function CardSprite({ spec, position, height }: { spec: Spec; position: [number, number, number]; height: number }) {
  const drawn = useCard(spec);
  const invalidate = useThree((s) => s.invalidate);
  const [x, y, z] = position;
  const size = useMemo(() => height * Math.pow(HOME.distanceTo(new THREE.Vector3(x, y, z)) / 3, 0.55), [x, y, z, height]);

  useEffect(() => {
    if (drawn) invalidate();
  }, [drawn, invalidate]);

  if (!drawn) return null;
  return (
    <sprite position={position} center={[drawn.anchorX, drawn.anchorY]} scale={[size * drawn.aspect, size, 1]} renderOrder={10}>
      <spriteMaterial map={drawn.texture} transparent depthTest={false} toneMapped={false} />
    </sprite>
  );
}

/** Teamname mit Siegen und Niederlagen („W2 L4“) als Schild über den Bechern. */
export function Label({
  text,
  accent,
  wins,
  losses,
  pointerAt,
  position,
}: {
  text: string;
  accent: string;
  wins: number;
  losses: number;
  /** Wo die Spitze am Schild sitzt (0 links bis 1 rechts), Standard Mitte */
  pointerAt?: number;
  position: [number, number, number];
}) {
  const spec = useMemo<Spec>(
    () => ({
      parts: [
        { text, px: FONT_PX, color: "#14142b" },
        { text: `W${wins}`, px: 38, color: WIN, gap: 20 },
        { text: `L${losses}`, px: 38, color: LOSS, gap: 12 },
      ],
      dot: accent,
      pointer: true,
      pointerAt,
      background: "#ffffff",
    }),
    [text, accent, wins, losses, pointerAt],
  );
  return <CardSprite spec={spec} position={position} height={0.27} />;
}

/** Dunkles Schild in der Tischmitte: um welches Spiel es geht (Gruppe, Halbfinale, Finale ...). */
export function Banner({ text, position }: { text: string; position: [number, number, number] }) {
  const spec = useMemo<Spec>(
    () => ({ parts: [{ text, px: 46, color: "#ffffff" }], pointer: false, background: "#14142b" }),
    [text],
  );
  return <CardSprite spec={spec} position={position} height={0.25} />;
}
