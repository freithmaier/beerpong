import { tableStyle, type TableNumber } from "./ui";

/** Der Bierdeckel mit der Tischnummer, das Erkennungszeichen der App. */
export function Coaster({
  table,
  size = "lg",
}: {
  table: TableNumber;
  size?: "sm" | "md" | "lg";
}) {
  const t = tableStyle[table];
  const dims = {
    // kleiner Knopf auf hellem Grund
    sm: `h-6 w-6 text-[14px] ${t.chip}`,
    // weiße Scheibe, etwa in Listen
    md: `h-11 w-11 bg-white text-[24px] ${t.text} shadow-[inset_0_0_0_3px_#fff,inset_0_0_0_4.5px_currentColor]`,
    // Scheibe auf den Verlaufs-Kacheln der Tische
    lg: `h-12 w-12 text-[26px] ${t.badge} shadow-[inset_0_0_0_3px_rgb(255_255_255/0.55)]`,
  }[size];
  return (
    <span
      role="img"
      aria-label={`Tisch ${table}`}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-extrabold leading-none ${dims}`}
    >
      {table}
    </span>
  );
}
