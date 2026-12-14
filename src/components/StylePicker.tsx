"use client";

import { useState } from "react";
import { PhoneScene, PopWords, type Pose } from "./PhoneScene";

const stroke = (px: number) => ({ WebkitTextStroke: `${px}px #1B1410`, paintOrder: "stroke fill" }) as const;

const STYLES = [
  {
    id: "mel",
    name: "Mel",
    text: "Groc, potent i amb molta mel. Perquè les paraules entrin pels ulls.",
    pose: "riu",
    wall: "#FFF3E2",
  },
  {
    id: "auca",
    name: "Auca",
    text: "Vinyetes, rodolins i cultura popular. Un estil molt nostre.",
    pose: "saluda",
    wall: "#FFE2B8",
  },
  {
    id: "retol",
    name: "Rètol",
    text: "Que es llegeixi fins i tot des de l'altra punta de la pantalla.",
    pose: "assenyala",
    wall: "#FFC531",
  },
  {
    id: "net",
    name: "Net",
    text: "Minimalista, elegant i sense distraccions.",
    pose: "pensa",
    wall: "#E9DCCB",
  },
] as const satisfies readonly { id: string; name: string; text: string; pose: Pose; wall: string }[];

type StyleId = (typeof STYLES)[number]["id"];

function Caption({ id }: { id: StyleId }) {
  switch (id) {
    case "mel":
      return (
        <p className="font-display absolute inset-x-3 top-[20%] m-0 text-center text-[clamp(30px,3vw,36px)] leading-[1.1] text-mel" style={stroke(7)}>
          <PopWords text="això sí que pica!" />
        </p>
      );
    case "auca":
      return (
        <p className="font-display absolute inset-x-[6%] top-[15%] m-0 rounded-2xl border-[3px] border-tinta bg-paper px-3 py-2 text-center text-[17px] leading-tight text-tinta shadow-[3px_3px_0_#1B1410]">
          <PopWords text="Volia fer vídeos ben macos, però els subtítols eren un nyap." step={0.3} />
        </p>
      );
    case "retol":
      return (
        <p className="absolute inset-x-3 top-[18%] m-0 text-center">
          <span className="font-display inline-block -rotate-3 rounded-xl border-[3px] border-tinta bg-bitxo px-4 py-1 text-[clamp(26px,2.8vw,32px)] leading-tight text-paper shadow-[3px_3px_0_#1B1410]">
            <PopWords text="escolta això!" />
          </span>
        </p>
      );
    default:
      return (
        <p className="absolute inset-x-5 top-[19%] m-0 text-center text-lg font-semibold leading-snug text-white [text-shadow:0_1px_0_#1B1410,0_0_6px_#1B1410,0_0_12px_#1B1410]">
          <PopWords text="Avui us explico com faig el pa de pagès a casa." step={0.3} />
        </p>
      );
  }
}

/** Mostra en directe de cada estil de subtítol: tries un estil i canvia el vídeo. */
export function StylePicker() {
  const [current, setCurrent] = useState<StyleId>("mel");
  const style = STYLES.find((s) => s.id === current)!;
  return (
    <div className="grid items-center gap-x-14 gap-y-10 md:grid-cols-[1fr_minmax(0,320px)]">
      <div className="flex min-w-0 flex-col gap-6">
        <h2 className="font-display m-0 text-[clamp(36px,4.2vw,56px)] leading-tight">Que els subtítols també tinguin flow</h2>
        <div role="group" aria-label="Estils de subtítol" className="grid grid-cols-2 gap-3">
          {STYLES.map((s) => {
            const on = s.id === current;
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={on}
                onClick={() => setCurrent(s.id)}
                className={`flex cursor-pointer flex-col gap-1 rounded-[20px] border-[3px] border-tinta px-4 py-3 text-left transition-transform sm:px-5 sm:py-4 hover:-translate-y-0.5 ${
                  on ? "bg-mel shadow-[4px_5px_0_#1B1410]" : "bg-paper shadow-[2px_3px_0_#1B1410]"
                }`}
              >
                <span className="text-xl font-bold">{s.name}</span>
                <span className="hidden text-[15px] leading-snug sm:block">{s.text}</span>
              </button>
            );
          })}
        </div>
        <p className="m-0 border-t-2 border-tinta pt-4 text-lg leading-normal sm:hidden" aria-live="polite">
          {style.text}
        </p>
        <p className="m-0 hidden max-w-[34em] text-lg font-medium leading-normal md:block">
          I això només és el començament: a l&apos;editor pots canviar la lletra, el color i la mida de cada estil, i
          n&apos;anirem afegint de nous.
        </p>
      </div>
      <div className="mx-auto w-[min(100%,320px)]">
        <PhoneScene key={current} pose={style.pose} wall={style.wall}>
          <Caption id={current} />
        </PhoneScene>
      </div>
    </div>
  );
}
