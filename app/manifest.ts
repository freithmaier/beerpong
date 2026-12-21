import type { MetadataRoute } from "next";
import { BRAND } from "@/lib/brand";
import { TOURNAMENT_NAME } from "@/lib/tournament";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: TOURNAMENT_NAME,
    short_name: "Beerpong",
    description: "Tabellen, Tische und Spielplan des Beerpong Turniers.",
    lang: "de",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: BRAND.page,
    theme_color: BRAND.page,
    // Nicht unter /icons/ ablegen: Apache auf dem Server belegt diesen Pfad selbst und liefert dort 404.
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/brand/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
