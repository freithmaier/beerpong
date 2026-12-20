// Klassen für den Admin-Bereich. Hier zählt, dass alles kompakt, kontrastreich und auf einen Blick
// lesbar ist: keine Verläufe, keine Schatten, keine Bewegung. Eingaben bleiben bei 16 px, damit
// das Handy beim Antippen nicht hineinzoomt.

export const aCard = "rounded-lg border border-[#c3c8d6] bg-white p-3";

const base =
  "inline-flex min-h-11 select-none items-center justify-center gap-1.5 rounded-lg px-3 text-[16px] font-semibold leading-5 disabled:cursor-not-allowed disabled:opacity-40";

export const aBtnBase = `${base} w-full`;
export const aBtn = `${base} border border-ink bg-white text-ink`;
export const aBtnPrimary = `${base} bg-violet text-white`;
export const aBtnDanger = `${base} border border-danger bg-white text-danger`;
export const aBtnDangerSolid = `${base} bg-danger text-white`;

export const aField =
  "h-11 w-full rounded-lg border border-[#7d8399] bg-white px-3 text-[16px] text-ink focus:border-violet focus:outline-none focus:ring-2 focus:ring-violet/25";
export const aLabel = "mb-0.5 block text-[14px] font-semibold";
export const aH2 = "text-[18px] font-bold leading-6";
