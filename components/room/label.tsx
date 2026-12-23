"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { HOME } from "./view";

type Drawn = { texture: THREE.CanvasTexture; w: number; h: number; anchorX: number; anchorY: number };

/** Ein Stück Text auf dem Schild mit eigener Größe und Farbe. `gap` ist der Abstand davor. */
type Part = { text: string; px: number; color: string; gap?: number };

type Spec = {
  parts: Part[];
  /** Zweite, kleinere Zeile unter dem Namen (zum Beispiel die Spieler) */
  sub?: { text: string; px: number; color: string };
  /** Spitze nach unten, die auf die Becher zeigt */
  pointer: boolean;
  /** Wo die Spitze sitzt, von links (0) bis rechts (1). So lässt sich ein Schild am Bildrand nach innen schieben. */
  pointerAt?: number;
  background: string;
};

const FONT_PX = 56;
const PAD_X = 38;
const PAD_Y = 22;
const POINTER = 22;
const SHADOW = 30;
const MAX_TEXT = 760;
const SUB_GAP = 8;
const SUB_WEIGHT = 600;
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

/** Zeichnet ein Schild: Karte mit weichem Schatten, optional Spitze, dazu der Text in mehreren Teilen. */
function drawCard({ parts, sub, pointer, pointerAt = 0.5, background }: Spec, family: string): Drawn {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  const font = (px: number, weight = 800) => `${weight} ${px}px ${family}`;
  const measure = (scale: number) =>
    parts.map((p) => {
      ctx.font = font(Math.round(p.px * scale));
      return ctx.measureText(p.text).width + (p.gap ?? 0) * scale;
    });
  const measureSub = (scale: number) => {
    if (!sub) return 0;
    ctx.font = font(Math.round(sub.px * scale), SUB_WEIGHT);
    return ctx.measureText(sub.text).width;
  };

  // Ist eine Zeile zu lang, wird alles gleichmäßig kleiner.
  let scale = 1;
  const widest = Math.max(
    measure(1).reduce((a, b) => a + b, 0),
    measureSub(1),
  );
  if (widest > MAX_TEXT) scale = MAX_TEXT / widest;
  const widths = measure(scale);
  const textWidth = Math.max(
    widths.reduce((a, b) => a + b, 0),
    measureSub(scale),
  );

  const cardW = Math.ceil(PAD_X * 2 + textWidth);
  const lineH = Math.round(Math.max(...parts.map((p) => p.px)) * scale);
  const subH = sub ? Math.round(sub.px * scale) : 0;
  const cardH = lineH + (sub ? SUB_GAP + subH : 0) + PAD_Y * 2;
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
  // Die erste Zeile sitzt oben, eine zweite Zeile darunter.
  const lineY = cardY + PAD_Y + lineH / 2;
  let x = cardX + PAD_X;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  const textX = x;
  parts.forEach((p, i) => {
    ctx.font = font(Math.round(p.px * scale));
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, x + (p.gap ?? 0) * scale, lineY + 2);
    x += widths[i];
  });
  if (sub) {
    ctx.font = font(Math.round(sub.px * scale), SUB_WEIGHT);
    ctx.fillStyle = sub.color;
    ctx.fillText(sub.text, textX, cardY + PAD_Y + lineH + SUB_GAP + subH / 2 + 1);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  texture.anisotropy = 4;
  // Anker der Sprite: die Spitze bei Schildern mit Spitze, sonst die Mitte der Karte.
  const anchorX = pointer ? tipX / w : 0.5;
  const anchorY = pointer ? (h - tip) / h : (h - midY) / h;
  return { texture, w, h, anchorX, anchorY };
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
      .then(() => (spec.sub ? document.fonts.load(`${SUB_WEIGHT} ${spec.sub.px}px ${family}`, spec.sub.text) : undefined))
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
function CardSprite({ spec, position, perPx }: { spec: Spec; position: [number, number, number]; perPx: number }) {
  const drawn = useCard(spec);
  const invalidate = useThree((s) => s.invalidate);
  const [x, y, z] = position;
  // Meter pro Bildpunkt der Leinwand: So bleibt die Schrift gleich groß, auch wenn das Schild höher wird.
  const unit = useMemo(() => perPx * Math.pow(HOME.distanceTo(new THREE.Vector3(x, y, z)) / 3, 0.55), [x, y, z, perPx]);

  useEffect(() => {
    if (drawn) invalidate();
  }, [drawn, invalidate]);

  if (!drawn) return null;
  return (
    <sprite position={position} center={[drawn.anchorX, drawn.anchorY]} scale={[unit * drawn.w, unit * drawn.h, 1]} renderOrder={10}>
      <spriteMaterial map={drawn.texture} transparent depthTest={false} toneMapped={false} />
    </sprite>
  );
}

/** Teamname mit Siegen und Niederlagen („W2 L4“) als Schild über den Bechern. */
export function Label({
  text,
  players,
  wins,
  losses,
  pointerAt,
  position,
}: {
  text: string;
  /** Die beiden Spieler, zum Beispiel „Anna Berger · Ben Huber“ */
  players: string;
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
      sub: { text: players, px: 36, color: "#5b6078" },
      pointer: true,
      pointerAt,
      background: "#ffffff",
    }),
    [text, players, wins, losses, pointerAt],
  );
  // Bezug: ein Schild mit einer Zeile ist 182 Bildpunkte hoch und 0,27 m groß.
  return <CardSprite spec={spec} position={position} perPx={0.27 / 182} />;
}

/** Dunkles Schild in der Tischmitte: um welches Spiel es geht (Gruppenphase, Halbfinale, Finale ...). */
export function Banner({ text, position }: { text: string; position: [number, number, number] }) {
  const spec = useMemo<Spec>(
    () => ({ parts: [{ text, px: 46, color: "#ffffff" }], pointer: false, background: "#14142b" }),
    [text],
  );
  // Bezug: das Spielschild ist 150 Bildpunkte hoch und 0,25 m groß.
  return <CardSprite spec={spec} position={position} perPx={0.25 / 150} />;
}
