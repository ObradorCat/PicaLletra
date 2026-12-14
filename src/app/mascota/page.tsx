import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Metadata } from "next";
import { PerePreview } from "@/components/pere/PerePreview";

export const metadata: Metadata = {
  title: "En Pere · previsualització · Picalletra",
  robots: { index: false, follow: false },
};

// El model és un fitxer estàtic del repositori: es llegeix un cop i es desa a la memòria cau.
async function loadPereSvg() {
  "use cache";
  return readFile(
    path.join(process.cwd(), "public", "mascot", "pere", "model", "pere-master.svg"),
    "utf8",
  );
}

export default async function MascotaPage() {
  const svg = await loadPereSvg();
  return <PerePreview svg={svg} />;
}
