"use client";

import { useState } from "react";
import { autoEmojis, clearEmojis, countEmojis } from "@/lib/effects";
import { autoKeywords, clearKeywords, countKeywords } from "@/lib/keywords";
import type { Cue, SubtitleStyle, WordMark } from "@/lib/types";

/** Com queda una paraula clau automàtica amb l'estil triat. */
export function keywordLook(style: SubtitleStyle): Omit<WordMark, "auto"> {
  // Amb «requadre», el color de destacar és el del requadre: la lletra hi desapareixeria.
  const color = style.highlight === "box" ? undefined : style.highlightColor;
  return { scale: 1.25, color, fx: "zoom" };
}

const btn = "rounded-full border-2 border-tinta bg-white px-3 py-1 font-semibold hover:bg-mel";
const undo = "rounded-full px-3 py-1 font-semibold text-tinta/70 hover:bg-tinta/5";

/** Botons per fer de cop tot el vídeo més viu: paraules clau destacades i emojis que salten. */
export function AutoFxButtons({ cues, style, onChange }: { cues: Cue[]; style: SubtitleStyle; onChange: (cues: Cue[]) => void }) {
  const [note, setNote] = useState("");
  const emojis = countEmojis(cues);
  const keys = countKeywords(cues);
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
      <button
        type="button"
        onClick={() => {
          const { cues: next, added } = autoKeywords(cues, keywordLook(style));
          onChange(next);
          setNote(
            added
              ? `${plural(added, "paraula clau destacada", "paraules clau destacades")}. Toca'n una per canviar-la.`
              : "No he trobat paraules clau noves (les frases on has marcat tu no les toco).",
          );
        }}
        className={btn}
        title="Picalletra tria la paraula important de cada frase i la destaca amb el color de l'estil, més gran i amb zoom"
      >
        ⚡ Paraules clau
      </button>
      <button
        type="button"
        onClick={() => {
          const { cues: next, added } = autoEmojis(cues);
          onChange(next);
          setNote(added ? `${plural(added, "emoji nou", "emojis nous")}. Toca una paraula per canviar-los.` : "No he trobat paraules noves per posar-hi emoji.");
        }}
        className={btn}
        title="Picalletra busca paraules com «hola», «foc» o «festa» i hi posa un emoji que salta"
      >
        ✨ Emojis automàtics
      </button>
      {keys > 0 && (
        <button
          type="button"
          onClick={() => {
            onChange(clearKeywords(cues));
            setNote("Paraules clau automàtiques tretes. Les que has marcat tu es queden.");
          }}
          className={undo}
        >
          Treu les paraules clau ({keys})
        </button>
      )}
      {emojis > 0 && (
        <button
          type="button"
          onClick={() => {
            onChange(clearEmojis(cues));
            setNote("Emojis trets.");
          }}
          className={undo}
        >
          Treu els emojis ({emojis})
        </button>
      )}
      {note && (
        <span role="status" className="basis-full text-tinta/60">
          {note}
        </span>
      )}
    </div>
  );
}
