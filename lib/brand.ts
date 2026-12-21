/** Adresse der Seite. Wird für die Vorschaubilder beim Teilen (WhatsApp, Telegram ...) gebraucht, die eine volle URL verlangen. */
export const SITE_URL = "https://beerpong.kek0.de";

export const BRAND = {
  /** Verlauf wie die Kopfkarten in der App */
  from: "#6d28d9",
  to: "#db2777",
  /** Hintergrundfarbe der App, auch für die Adressleiste */
  page: "#e9ebf4",
} as const;

type MarkOptions = {
  /** Mit abgerundetem Hintergrund-Quadrat und Verlauf. Ohne bleibt nur Becher und Ball übrig. */
  background?: "none" | "rounded" | "full";
  /** Becher und Ball auf diese Größe verkleinern (1 = Standard), damit bei „maskable“ Icons Rand bleibt */
  scale?: number;
};

/**
 * Das Zeichen der App als SVG: ein Becher mit Bier und ein Tischtennisball darüber.
 * Zeichenfläche 512 × 512, damit sich daraus alle Icon-Größen rendern lassen.
 */
export function markSvg({ background = "rounded", scale = 1 }: MarkOptions = {}): string {
  const bg =
    background === "none"
      ? ""
      : `<rect width="512" height="512" rx="${background === "rounded" ? 116 : 0}" fill="url(#bg)"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${BRAND.from}"/>
      <stop offset="1" stop-color="${BRAND.to}"/>
    </linearGradient>
    <radialGradient id="ball" cx="0.38" cy="0.34" r="0.75">
      <stop offset="0" stop-color="#ffffff"/>
      <stop offset="0.65" stop-color="#ffffff"/>
      <stop offset="1" stop-color="#ddd6f0"/>
    </radialGradient>
    <linearGradient id="cup" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffffff"/>
      <stop offset="1" stop-color="#ece8f7"/>
    </linearGradient>
  </defs>
  ${bg}
  <g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
    <ellipse cx="256" cy="438" rx="104" ry="14" fill="#14142b" opacity="0.22"/>
    <path d="M140 188 H372 L338 408 Q335 432 311 432 H201 Q177 432 174 408 Z" fill="url(#cup)"/>
    <path d="M152 262 H360 L351 322 H161 Z" fill="${BRAND.to}" opacity="0.9"/>
    <ellipse cx="256" cy="188" rx="116" ry="24" fill="#ffffff"/>
    <ellipse cx="256" cy="190" rx="98" ry="16" fill="#f59e0b"/>
    <ellipse cx="256" cy="186" rx="98" ry="12" fill="#fcd34d"/>
    <circle cx="332" cy="104" r="40" fill="url(#ball)"/>
  </g>
</svg>`;
}
