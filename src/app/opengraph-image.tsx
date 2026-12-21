import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// Imatge que surt quan algú comparteix l'enllaç (WhatsApp, X, Instagram, LinkedIn…).
export const alt = "Picalletra: subtítols en català per als teus vídeos, gratis i sense marca d'aigua";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const [display, sans] = await Promise.all([
    readFile(join(process.cwd(), "src/assets/og/Shrikhand-Regular.ttf")),
    readFile(join(process.cwd(), "src/assets/og/InstrumentSans-Bold.woff")),
  ]);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#FF4A1C",
          color: "#1B1410",
          padding: "64px 72px",
          fontFamily: "Instrument",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <svg width="76" height="76" viewBox="0 0 100 100">
            <rect width="100" height="100" rx="22" fill="#1B1410" />
            <g transform="translate(11 11) scale(.78)">
              <path d="M14 20h17v46h13v14H14z" fill="#FF4A1C" />
              <path d="M48 20h17v46h13v14H48z" fill="#FF4A1C" />
              <rect x="80" y="14" width="8" height="72" fill="#FFC531" />
            </g>
          </svg>
          <div style={{ display: "flex", fontSize: 54, fontWeight: 700, letterSpacing: -1 }}>
            <span>pica</span>
            <span style={{ color: "#FFC531" }}>ll</span>
            <span>etra</span>
          </div>
        </div>
        <div style={{ display: "flex", fontFamily: "Shrikhand", fontSize: 88, lineHeight: 1.05, maxWidth: 1000 }}>
          Subtítols en català que parlen com tu.
        </div>
        <div style={{ display: "flex", gap: 16, fontSize: 32, fontWeight: 700 }}>
          {["Gratis", "Sense marca d'aigua", "15 estils animats"].map((t) => (
            <span
              key={t}
              style={{
                display: "flex",
                background: "#FFC531",
                border: "4px solid #1B1410",
                borderRadius: 999,
                padding: "8px 24px",
                boxShadow: "5px 5px 0 #1B1410",
              }}
            >
              {t}
            </span>
          ))}
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Shrikhand", data: display, style: "normal", weight: 400 },
        { name: "Instrument", data: sans, style: "normal", weight: 700 },
      ],
    },
  );
}
