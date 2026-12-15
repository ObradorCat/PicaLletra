import type { ReactNode } from "react";

/** Poses oficials d'en Pere (retallades de design/mascota-pere/retalls). */
export const PERE_POSES = {
  saluda: { src: "/portada/pere-saluda.webp", w: 423, h: 313, alt: "En Pere saludant a càmera", pos: "left-[-22%]" },
  riu: { src: "/portada/pere-riu.webp", w: 385, h: 325, alt: "En Pere rient", pos: "left-1/2 -translate-x-1/2" },
  selfie: { src: "/portada/pere-selfie.webp", w: 423, h: 323, alt: "En Pere gravant-se amb el mòbil", pos: "left-[-14%]" },
  assenyala: { src: "/portada/pere-assenyala.webp", w: 424, h: 378, alt: "En Pere assenyalant", pos: "left-1/2 -translate-x-1/2" },
  pensa: { src: "/portada/pere-pensa.webp", w: 356, h: 373, alt: "En Pere pensant", pos: "left-1/2 -translate-x-1/2" },
} as const;

export type PerePose = keyof typeof PERE_POSES;

const fade = "transition-[opacity,background-color] duration-(--pl-soft-dur) ease-(--pl-soft)";

/**
 * La «pantalla» d'un vídeo vertical amb en Pere parlant a càmera: paret crema amb puntets,
 * un llum de color darrere el cap i en Pere a baix. Els subtítols van a `children`.
 * Si es passen diverses poses, només es veu la de `pose` i les altres fan un fos.
 */
export function PereScene({
  pose,
  poses = [pose],
  ring = "#FFC531",
  className = "",
  children,
}: {
  pose: PerePose;
  poses?: readonly PerePose[];
  ring?: string;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div
      className={`relative aspect-[9/16] overflow-hidden border-[3px] border-tinta bg-paper shadow-[6px_6px_0_#1B1410] ${className}`}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-60"
        style={{ backgroundImage: "radial-gradient(#F7E2C2 2.5px, transparent 2.5px)", backgroundSize: "18px 18px" }}
      />
      <div
        aria-hidden="true"
        className={`absolute left-1/2 top-[36%] aspect-square w-[88%] -translate-x-1/2 rounded-full border-[3px] border-tinta ${fade}`}
        style={{ backgroundColor: ring }}
      />
      <div className="absolute left-4 top-4 flex items-center gap-1.5 rounded-full border-2 border-tinta bg-paper px-2.5 py-0.5 text-xs font-bold">
        <span className="h-2 w-2 animate-pulse rounded-full bg-bitxo" aria-hidden="true" />
        REC
      </div>
      {poses.map((p) => {
        const info = PERE_POSES[p];
        const on = p === pose;
        return (
          // eslint-disable-next-line @next/next/no-img-element -- dibuixos oficials d'en Pere, ja optimitzats
          <img
            key={p}
            src={info.src}
            alt={on ? info.alt : ""}
            aria-hidden={!on}
            width={info.w}
            height={info.h}
            className={`absolute bottom-0 h-[58%] w-auto max-w-none ${info.pos} ${fade} ${on ? "opacity-100" : "opacity-0"}`}
          />
        );
      })}
      {children}
    </div>
  );
}
