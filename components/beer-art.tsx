import type { CSSProperties } from "react";

// Beerpong-Motive als SVG: Becher, Ball und die Becher-Pyramide. Sie haben keine Logik und
// lassen sich überall einsetzen (auch in Server-Komponenten).

export type CupTone = "red" | "blue" | "yellow";

const CUP: Record<CupTone, { light: string; main: string; dark: string; rim: string; inner: string }> = {
  red: { light: "#ff9a9a", main: "#f0457a", dark: "#b81c58", rim: "#ffb3c7", inner: "#7d1139" },
  blue: { light: "#a9c8ff", main: "#6f7dff", dark: "#4540cf", rim: "#c4d2ff", inner: "#26267f" },
  yellow: { light: "#fff0a3", main: "#ffcf3d", dark: "#e09b0f", rim: "#fff6c4", inner: "#9a6407" },
};

/** Ein Becher von der Seite, oben mit Rand und Öffnung. */
export function Cup({
  tone = "red",
  className,
  style,
}: {
  tone?: CupTone;
  className?: string;
  style?: CSSProperties;
}) {
  const c = CUP[tone];
  const id = `cup-${tone}`;
  return (
    <svg viewBox="0 0 60 76" className={className} style={style} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor={c.light} />
          <stop offset="0.45" stopColor={c.main} />
          <stop offset="1" stopColor={c.dark} />
        </linearGradient>
      </defs>
      <path d="M6 10h48l-7 60q-.6 4-5 4H18q-4.4 0-5-4z" fill={`url(#${id})`} />
      <path d="M11 30q19 6 38 0M13.5 46q16.5 5.5 33 0" fill="none" stroke="#fff" strokeOpacity=".32" strokeWidth="2" strokeLinecap="round" />
      <path d="M15 17l4.5 48" stroke="#fff" strokeOpacity=".28" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="30" cy="10" rx="24" ry="6" fill={c.rim} />
      <ellipse cx="30" cy="10.8" rx="20.5" ry="4.4" fill={c.inner} />
    </svg>
  );
}

/** Ein Tischtennisball mit Glanzpunkt. */
export function Ball({
  tone = "white",
  className,
  style,
}: {
  tone?: "white" | "orange";
  className?: string;
  style?: CSSProperties;
}) {
  const id = `ball-${tone}`;
  const stops = tone === "white" ? ["#ffffff", "#dfe3f5"] : ["#fff1c9", "#ff9f1c"];
  return (
    <svg viewBox="0 0 40 40" className={className} style={style} aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={id} cx="0.35" cy="0.3" r="0.85">
          <stop offset="0" stopColor={stops[0]} />
          <stop offset="1" stopColor={stops[1]} />
        </radialGradient>
      </defs>
      <circle cx="20" cy="20" r="18" fill={`url(#${id})`} stroke="#14142b" strokeOpacity=".12" />
      <ellipse cx="14" cy="12" rx="5" ry="3" fill="#fff" fillOpacity=".75" transform="rotate(-28 14 12)" />
    </svg>
  );
}

/** Die klassische Aufstellung: 4, 3, 2, 1 Becher als Dreieck, hier als flache Umrisse. */
export function CupPyramid({
  className,
  style,
  tone = "red",
}: {
  className?: string;
  style?: CSSProperties;
  tone?: CupTone;
}) {
  const c = CUP[tone];
  const rows = [4, 3, 2, 1];
  const cups: { x: number; y: number }[] = [];
  rows.forEach((n, r) => {
    for (let i = 0; i < n; i++) cups.push({ x: 60 + (i - (n - 1) / 2) * 34 + 0, y: 18 + r * 30 });
  });
  return (
    <svg viewBox="0 0 120 130" className={className} style={style} aria-hidden="true" focusable="false">
      {cups.map((p, i) => (
        <g key={i}>
          <ellipse cx={p.x} cy={p.y} rx="15" ry="5" fill="none" stroke={c.main} strokeWidth="2" />
          <ellipse cx={p.x} cy={p.y} rx="10.5" ry="3" fill={c.main} fillOpacity=".25" />
        </g>
      ))}
    </svg>
  );
}
