import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { BRAND, SITE_URL, markSvg } from "@/lib/brand";
import { TOURNAMENT_NAME } from "@/lib/tournament";

export const alt = `${TOURNAMENT_NAME}: Beerpong mit Live-Tabellen, Tischen und Spielplan`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const font = (weight: 700 | 800) =>
  readFile(join(process.cwd(), `node_modules/@fontsource/figtree/files/figtree-latin-${weight}-normal.woff`));
const [bold, extraBold] = await Promise.all([font(700), font(800)]);

const mark = `data:image/svg+xml;base64,${Buffer.from(markSvg({ background: "none" })).toString("base64")}`;
const host = new URL(SITE_URL).host;

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          overflow: "hidden",
          fontFamily: "Figtree",
          color: "#ffffff",
          backgroundImage: `linear-gradient(135deg, ${BRAND.from} 0%, ${BRAND.to} 100%)`,
        }}
      >
        {/* weiche Lichtflecken im Hintergrund */}
        <div
          style={{
            position: "absolute",
            right: -120,
            top: -200,
            width: 760,
            height: 760,
            borderRadius: 760,
            backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0) 68%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: -220,
            bottom: -320,
            width: 700,
            height: 700,
            borderRadius: 700,
            backgroundImage: "radial-gradient(circle, rgba(20,20,43,0.30) 0%, rgba(20,20,43,0) 68%)",
          }}
        />

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            flex: 1,
            padding: "0 0 0 84px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignSelf: "flex-start",
              padding: "10px 26px",
              borderRadius: 999,
              fontSize: 30,
              fontWeight: 700,
              letterSpacing: 3,
              backgroundColor: "rgba(255,255,255,0.20)",
            }}
          >
            BEERPONG
          </div>
          <div style={{ display: "flex", marginTop: 30, fontSize: 126, fontWeight: 800, lineHeight: 1.02, letterSpacing: -3 }}>
            Kühbach
          </div>
          <div style={{ display: "flex", fontSize: 126, fontWeight: 800, lineHeight: 1.02, letterSpacing: -3 }}>Turnier</div>
          <div style={{ display: "flex", marginTop: 34, fontSize: 38, fontWeight: 700, color: "rgba(255,255,255,0.86)" }}>
            Live-Tabellen, Tische und Spielplan
          </div>
        </div>

        <div style={{ display: "flex", width: 500, alignItems: "center", justifyContent: "center", paddingRight: 40 }}>
          <img src={mark} width={430} height={430} alt="" />
        </div>

        <div
          style={{
            position: "absolute",
            left: 84,
            bottom: 46,
            display: "flex",
            fontSize: 28,
            fontWeight: 700,
            color: "rgba(255,255,255,0.72)",
          }}
        >
          {host}
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Figtree", data: bold, style: "normal", weight: 700 },
        { name: "Figtree", data: extraBold, style: "normal", weight: 800 },
      ],
    },
  );
}
