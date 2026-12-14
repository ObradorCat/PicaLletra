"use client";

import { useState } from "react";

const outline = { WebkitTextStroke: "6px #000", paintOrder: "stroke fill" } as const;

const STYLES = [
  {
    id: "mel",
    name: "Mel",
    text: "Groc, potent i amb molta mel. Perquè les paraules entrin pels ulls.",
    scene: ["#3A2A22", "#8A6A55", "#6E5242"],
  },
  {
    id: "auca",
    name: "Auca",
    text: "Vinyetes, rodolins i cultura popular. Un estil molt nostre.",
    scene: ["#24343A", "#5D7C86", "#43606A"],
  },
  {
    id: "retol",
    name: "Rètol",
    text: "Que es llegeixi fins i tot des de l'altra punta de la pantalla.",
    scene: ["#41321F", "#9B7F52", "#7A6240"],
  },
  {
    id: "net",
    name: "Net",
    text: "Minimalista, elegant i sense distraccions.",
    scene: ["#2C2C2C", "#777777", "#555555"],
  },
] as const;

type StyleId = (typeof STYLES)[number]["id"];

function Caption({ id }: { id: StyleId }) {
  switch (id) {
    case "mel":
      return (
        <p className="font-display absolute inset-x-3 bottom-[18%] m-0 text-center text-[clamp(26px,3vw,34px)] leading-tight text-white" style={outline}>
          <span className="pl-kara">això</span> <span className="pl-kara [animation-delay:1s]">sí</span>{" "}
          <span className="pl-kara [animation-delay:2s]">que</span> <span className="pl-kara [animation-delay:3s]">pica</span>
        </p>
      );
    case "auca":
      return (
        <p className="font-display absolute inset-x-0 bottom-0 m-0 border-t-4 border-tinta bg-paper px-3 pb-5 pt-3 text-center text-lg leading-tight text-tinta">
          Volia fer vídeos ben macos,
          <br />
          però els subtítols eren un nyap.
        </p>
      );
    case "retol":
      return (
        <p className="absolute inset-x-3 bottom-[18%] m-0 text-center">
          <span className="font-display inline-block -rotate-3 rounded-xl border-4 border-tinta bg-bitxo px-4 py-1 text-[clamp(24px,2.6vw,30px)] leading-tight text-tinta">
            escolta això!
          </span>
        </p>
      );
    default:
      return (
        <p className="absolute inset-x-4 bottom-[14%] m-0 text-center text-lg font-semibold leading-snug text-white [text-shadow:0_2px_0_#000,0_0_8px_#000]">
          Avui us explico com faig el pa de pagès a casa.
        </p>
      );
  }
}

/** Mostra en directe de cada estil de subtítol: tries un botó i canvia el vídeo. */
export function StylePicker() {
  const [current, setCurrent] = useState<StyleId>("mel");
  const style = STYLES.find((s) => s.id === current)!;
  const [bg, head, body] = style.scene;
  return (
    <div className="grid items-center gap-10 md:grid-cols-[1fr_minmax(0,340px)]">
      <div className="flex flex-col gap-6">
        <div role="group" aria-label="Estils de subtítol" className="flex flex-wrap gap-3">
          {STYLES.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={s.id === current}
              onClick={() => setCurrent(s.id)}
              className={`font-display min-h-12 rounded-2xl border-4 px-6 text-2xl ${
                s.id === current ? "border-mel bg-mel text-tinta" : "border-paper text-paper hover:border-mel hover:text-mel"
              }`}
            >
              {s.name}
            </button>
          ))}
        </div>
        <p className="m-0 max-w-[26em] text-xl leading-normal text-paper" aria-live="polite">
          {style.text}
        </p>
      </div>
      <div className="mx-auto w-[min(100%,340px)]">
        <div className="relative aspect-[9/16] overflow-hidden rounded-[36px] border-4 border-paper" style={{ background: bg }}>
          <div className="absolute left-1/2 top-[16%] aspect-square w-[40%] -translate-x-1/2 rounded-full" style={{ background: head }} />
          <div className="absolute left-1/2 top-[40%] h-[70%] w-[80%] -translate-x-1/2 rounded-t-[120px]" style={{ background: body }} />
          <Caption id={current} />
        </div>
      </div>
    </div>
  );
}
