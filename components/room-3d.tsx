"use client";

import dynamic from "next/dynamic";
import type { TableInfo } from "./room/types";

const Loading = () => (
  <p className="absolute inset-0 flex items-center justify-center text-[17px] font-bold text-muted">Raum wird aufgebaut …</p>
);

/** three.js greift beim Laden auf den Browser zu, deshalb nur dort laden. */
const RoomCanvas = dynamic(() => import("./room/room-canvas").then((m) => m.RoomCanvas), {
  ssr: false,
  loading: Loading,
});

/**
 * Der Raum als 3D-Ansicht: Die zwei Tische zeigen, wer gerade wo spielt. Ohne Rahmen und
 * randlos: Die Ansicht füllt die ganze Breite und den Platz von der Kopfzeile bis zur Navigation
 * (die negativen Abstände heben den Seitenrand und den Platz unter der Navigation auf).
 */
export function Room3D({ tables }: { tables: TableInfo[] }) {
  return (
    <section
      aria-label="Plätze: wer spielt gerade wo"
      className="relative -mx-4 -mt-4 -mb-5 min-h-[420px] flex-1 overflow-hidden"
    >
      {/* Absolut, weil die Höhe der Kachel erst aus dem Layout kommt und nicht fest vorgegeben ist. */}
      <div className="absolute inset-0">
        <RoomCanvas tables={tables} />
      </div>

      {/* Leichte Randabdunklung wie bei einer Kamera, lenkt den Blick auf die Tische. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_55%,transparent_55%,rgba(20,14,8,0.28)_100%)]"
      />

      <ul className="sr-only">
        {tables.map((t) => (
          <li key={t.n}>
            Tisch {t.n}:{" "}
            {t.playing ? `${t.title}, ${t.seats[0] ? `${t.seats[0].name} (${t.seats[0].players})` : "offen"} gegen ${t.seats[1] ? `${t.seats[1].name} (${t.seats[1].players})` : "offen"}` : "frei"}
          </li>
        ))}
      </ul>

      <p className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center p-3">
        <span className="rounded-full bg-white/75 px-3 py-1 text-[12px] font-semibold text-muted">
          <span className="hidden [@media(hover:hover)]:inline">Maus bewegen</span>
          <span className="[@media(hover:hover)]:hidden">Finger ziehen</span> zum Umschauen
        </span>
      </p>
    </section>
  );
}
