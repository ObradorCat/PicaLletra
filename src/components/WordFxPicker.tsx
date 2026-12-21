"use client";

import { useState } from "react";
import { EMOJI_PICKS, FX_OPTIONS, suggestEmoji } from "@/lib/effects";
import type { WordMark } from "@/lib/types";

interface Props {
  word: string;
  mark: WordMark;
  onChange: (patch: Partial<WordMark>) => void;
}

const chip = (on: boolean) =>
  `rounded-full border-2 border-tinta px-2.5 py-1 font-semibold ${on ? "bg-mel" : "bg-white hover:bg-crema-2"}`;

/** Animació i emoji que salta d'una paraula destacada. */
export function WordFxPicker({ word, mark, onChange }: Props) {
  const suggested = suggestEmoji(word);
  const [custom, setCustom] = useState("");
  const picks = suggested ? [suggested, ...EMOJI_PICKS.filter((e) => e !== suggested)] : EMOJI_PICKS;
  // Si l'emoji triat no és a la llista (l'han escrit a mà), també el mostrem.
  const list = mark.emoji && !picks.includes(mark.emoji) ? [mark.emoji, ...picks] : picks;

  return (
    <div className="flex basis-full flex-col gap-2 border-t border-tinta/15 pt-2">
      <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Animació de la paraula">
        <span className="mr-1 w-16 text-xs font-bold uppercase tracking-wide text-tinta/60">Efecte</span>
        <button type="button" aria-pressed={!mark.fx} onClick={() => onChange({ fx: undefined })} className={chip(!mark.fx)}>
          Cap
        </button>
        {FX_OPTIONS.map((o) => (
          <button
            key={o.key}
            type="button"
            title={o.hint}
            aria-pressed={mark.fx === o.key}
            onClick={() => onChange({ fx: o.key })}
            className={chip(mark.fx === o.key)}
          >
            {o.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Emoji que salta de la paraula">
        <span className="mr-1 w-16 text-xs font-bold uppercase tracking-wide text-tinta/60">Emoji</span>
        <button type="button" aria-pressed={!mark.emoji} onClick={() => onChange({ emoji: undefined })} className={chip(!mark.emoji)}>
          Cap
        </button>
        {list.map((e) => {
          const on = mark.emoji === e;
          const isSuggested = e === suggested;
          return (
            <button
              key={e}
              type="button"
              aria-pressed={on}
              aria-label={isSuggested ? `Emoji ${e} (suggerit)` : `Emoji ${e}`}
              title={isSuggested ? "Suggerit per aquesta paraula" : undefined}
              onClick={() => onChange({ emoji: on ? undefined : e })}
              className={`relative grid h-8 w-8 place-items-center rounded-full border-2 text-lg leading-none ${
                on ? "border-tinta bg-mel" : isSuggested ? "border-mel bg-white" : "border-tinta/20 bg-white hover:border-tinta"
              }`}
            >
              {e}
              {isSuggested && !on && (
                <span aria-hidden="true" className="absolute -right-1 -top-1 text-[10px]">
                  ✦
                </span>
              )}
            </button>
          );
        })}
        <form
          className="flex items-center"
          onSubmit={(ev) => {
            ev.preventDefault();
            const v = custom.trim();
            if (v) onChange({ emoji: firstGrapheme(v) });
            setCustom("");
          }}
        >
          <input
            value={custom}
            onChange={(ev) => setCustom(ev.target.value)}
            placeholder="Un altre…"
            aria-label="Escriu o enganxa un altre emoji"
            className="h-8 w-24 rounded-full border-2 border-tinta/20 bg-white px-3 text-sm outline-none focus:border-tinta"
          />
        </form>
      </div>
    </div>
  );
}

/** El primer «caràcter» tal com el veu la gent (un emoji amb pell o família compta com un). */
function firstGrapheme(text: string): string {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const seg = new Intl.Segmenter("ca", { granularity: "grapheme" });
    for (const g of seg.segment(text)) return g.segment;
  }
  return [...text][0] ?? "";
}
