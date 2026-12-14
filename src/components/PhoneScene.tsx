import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";

export type Pose = "saluda" | "riu" | "assenyala" | "pensa" | "selfie";

const SIZES: Record<Pose, [number, number]> = {
  saluda: [423, 313],
  riu: [385, 325],
  assenyala: [424, 378],
  pensa: [356, 373],
  selfie: [423, 323],
};

/**
 * Un mòbil amb un «vídeo» a dins: en Pere en una escena del mercat i el subtítol a sobre.
 * El subtítol el passa qui el fa servir, perquè cada estil el pinta diferent.
 */
export function PhoneScene({
  pose,
  wall = "#FFF3E2",
  className = "",
  children,
}: {
  pose: Pose;
  wall?: string;
  className?: string;
  children?: ReactNode;
}) {
  const [w, h] = SIZES[pose];
  return (
    <div
      className={`relative isolate aspect-[9/16] overflow-hidden rounded-[32px] border-[3px] border-tinta shadow-[6px_6px_0_#1B1410] ${className}`}
      style={{ background: wall }}
    >
      {/* tendal del mercat */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[12%] border-b-[3px] border-tinta"
        style={{ background: "repeating-linear-gradient(90deg,#FF4A1C 0 13%,#FFF3E2 13% 26%)" }}
      />
      {/* taulell */}
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[16%] border-t-[3px] border-tinta bg-[#B9733A]" />
      <Image
        src={`/pere/${pose}.png`}
        alt=""
        width={w}
        height={h}
        unoptimized
        priority={pose === "saluda"}
        className="absolute bottom-[10%] left-1/2 w-[112%] max-w-none -translate-x-1/2"
      />
      {/* barra de progrés del vídeo */}
      <div aria-hidden="true" className="absolute inset-x-[8%] bottom-[4%] h-1.5 rounded-full bg-tinta/40">
        <div className="pl-progress h-full rounded-full bg-mel" />
      </div>
      {children}
    </div>
  );
}

/** Paraules que surten una a una, com quan Picalletra les sincronitza amb la veu. */
export function PopWords({ text, step = 0.45, className = "", style }: { text: string; step?: number; className?: string; style?: CSSProperties }) {
  const words = text.split(" ");
  return (
    <span className={className} style={style}>
      {words.map((word, i) => (
        <span key={`${word}-${i}`}>
          <span className="pl-pop" style={{ animationDelay: `${i * step}s` }}>
            {word}
          </span>
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </span>
  );
}
