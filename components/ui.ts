// Gemeinsame Klassen für das Bento-Design: große Kacheln mit 26px Rundung, weiche Schatten,
// Verläufe nur dort, wo gehandelt wird.

export const tile = "rounded-[26px] bg-white/90 shadow-tile backdrop-blur-[2px]";
/** Alter Name, damit bestehende Seiten weiter funktionieren */
export const card = tile;

const base =
  "inline-flex min-h-12 select-none items-center justify-center gap-2 rounded-2xl px-4 text-lg font-extrabold leading-6 transition-[transform,box-shadow,opacity] duration-150 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 disabled:active:scale-100";

export const btn = `${base} border border-line bg-white text-ink hover:shadow-md`;
export const btnPrimary = `${base} bg-hero text-white shadow-[0_10px_24px_rgb(109_40_217/0.32)] hover:shadow-[0_14px_30px_rgb(109_40_217/0.4)]`;
export const btnDanger = `${base} border border-danger/40 bg-white text-danger hover:shadow-md`;
export const btnDangerSolid = `${base} bg-danger text-white shadow-[0_8px_20px_rgb(180_35_24/0.28)]`;
export const btnOnColor = `${base} bg-white text-ink shadow-[0_8px_20px_rgb(20_20_43/0.18)]`;
export const btnOutlineOnColor = `${base} border-2 border-ink/25 bg-transparent text-ink`;

export const field =
  "h-12 w-full rounded-2xl border border-line bg-white px-3.5 text-lg font-medium text-ink placeholder:text-slate-500 transition-shadow focus:border-violet focus:shadow-[0_0_0_4px_rgb(109_40_217/0.15)] focus:outline-none";

export const label = "mb-1 block text-base font-bold leading-5";

export const h2 = "text-[22px] font-extrabold leading-7 tracking-[-0.02em]";

export const muted = "text-muted";

export const tableStyle = {
  1: {
    /** Fläche eines laufenden Spiels: heller Verlauf, dunkle Schrift */
    solid: "bg-t1-grad text-[#2a0614]",
    badge: "bg-[#2a0614]/15",
    tint: "bg-t1-tint",
    text: "text-t1",
    /** Kleiner Knopf mit weißer Schrift */
    chip: "bg-t1 text-white",
    dot: "bg-[#ff5a5f]",
  },
  2: {
    solid: "bg-t2-grad text-[#0d1233]",
    badge: "bg-[#0d1233]/15",
    tint: "bg-t2-tint",
    text: "text-t2",
    chip: "bg-t2 text-white",
    dot: "bg-[#5b8cff]",
  },
} as const;

export type TableNumber = keyof typeof tableStyle;

export const asTable = (n: number | null | undefined): TableNumber | null =>
  n === 1 || n === 2 ? n : null;
