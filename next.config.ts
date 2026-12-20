import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Für das Hosting bei netcup: ein eigenständiger Server mit nur den nötigen Paketen (siehe .github/workflows/deploy.yml)
  output: "standalone",
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  // Blendet den runden Next-Indikator unten links im Dev-Modus aus. Fehler erscheinen weiter.
  devIndicators: false,
  // Zum Testen vom Handy im Heimnetz: ohne diese Einträge blockiert der Dev-Server
  // /_next/hmr und andere Dev-Ressourcen von fremden Hostnamen.
  allowedDevOrigins: ["192.168.178.136", "192.168.178.*"],
  // Die Seite „Plätze“ ist die Startseite, die 3D-Ansicht gehört jetzt dorthin
  async redirects() {
    return [
      { source: "/plaetze", destination: "/", permanent: false },
      { source: "/3d", destination: "/", permanent: false },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
