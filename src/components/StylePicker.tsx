"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { springs } from "./motion/springs";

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

const fade = "transition-[opacity,scale,translate] duration-(--pl-soft-dur) ease-(--pl-soft)";
// Opacitat amb la molla suau (sense rebot) i mida amb la molla «pop» (amb rebot).
const popIn = "[transition:opacity_var(--pl-soft-dur)_var(--pl-soft),scale_var(--pl-pop-dur)_var(--pl-pop)]";
const colorFade = "transition-[background-color] duration-(--pl-soft-dur) ease-(--pl-soft)";

/**
 * Mostra en directe de cada estil de subtítol: tries un estil i canvia el vídeo.
 * Els quatre estils hi són sempre, un damunt de l'altre, i passem d'un a l'altre fent un fos
 * (així el text no salta de cop ni la targeta canvia d'alçada).
 */
export function StylePicker() {
  const [current, setCurrent] = useState<StyleId>("mel");
  const style = STYLES.find((s) => s.id === current)!;
  const [bg, head, body] = style.scene;
  return (
    <div className="grid items-center gap-10 md:grid-cols-[1fr_minmax(0,340px)]">
      <div className="pl-card flex flex-col gap-5 p-6 sm:p-8">
        <h3 className="m-0 text-2xl font-bold">Tria un estil</h3>
        <div role="group" aria-label="Estils de subtítol" className="flex flex-wrap gap-3">
          {STYLES.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={s.id === current}
              onClick={() => setCurrent(s.id)}
              className="pl-chip pl-chip-pill relative min-w-24 text-lg"
            >
              {/* La pastilla groga llisca d'un estil a l'altre amb una molla. */}
              {s.id === current && (
                <motion.span
                  layoutId="style-pill"
                  aria-hidden="true"
                  className="absolute -inset-[2px] rounded-full border-2 border-tinta bg-mel shadow-[3px_3px_0_#1B1410]"
                  transition={springs.settle}
                />
              )}
              <span className="relative">{s.name}</span>
            </button>
          ))}
        </div>
        <div className="grid border-t-2 border-tinta pt-4">
          {STYLES.map((s) => {
            const on = s.id === current;
            return (
              <p
                key={s.id}
                aria-hidden="true"
                className={`col-start-1 row-start-1 m-0 text-lg leading-normal ${fade} ${on ? "opacity-100" : "translate-y-1 opacity-0"}`}
              >
                {s.text}
              </p>
            );
          })}
          <p className="sr-only" aria-live="polite">
            {style.text}
          </p>
        </div>
      </div>
      <div className="mx-auto w-[min(100%,340px)] rotate-2">
        <div
          className={`relative aspect-[9/16] overflow-hidden rounded-[32px] border-[3px] border-tinta shadow-[6px_6px_0_#1B1410] ${colorFade}`}
          style={{ background: bg }}
        >
          <div
            className={`absolute left-1/2 top-[16%] aspect-square w-[40%] -translate-x-1/2 rounded-full ${colorFade}`}
            style={{ background: head }}
          />
          <div
            className={`absolute left-1/2 top-[40%] h-[70%] w-[80%] -translate-x-1/2 rounded-t-[120px] ${colorFade}`}
            style={{ background: body }}
          />
          {STYLES.map((s) => {
            const on = s.id === current;
            return (
              <div
                key={s.id}
                aria-hidden={!on}
                className={`absolute inset-0 origin-[50%_80%] ${
                  on ? `scale-100 opacity-100 ${popIn}` : `scale-90 opacity-0 ${fade}`
                }`}
              >
                <Caption id={s.id} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
