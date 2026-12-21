"use client";

import { setMark, wordTimings } from "@/lib/cues";
import { MARK_SCALE } from "@/lib/render";
import type { Cue, WordMark } from "@/lib/types";
import { WordFxPicker } from "./WordFxPicker";

/** Mides que es poden triar per a una paraula destacada. */
const SIZES: { label: string; scale: number }[] = [
  { label: "Normal", scale: 1 },
  { label: "Gran", scale: MARK_SCALE },
  { label: "Molt gran", scale: 1.8 },
];

const COLORS = ["#FFC531", "#FF4A1C", "#FFFFFF", "#3DDC84", "#4FC3F7", "#FF6FB5"];

interface Props {
  cue: Cue;
  index: number;
  uppercase: boolean;
  onChange: (cue: Cue) => void;
  onClose: () => void;
}

/** Barreta per destacar una paraula: més gran i/o d'un altre color. */
export function WordMarkBar({ cue, index, uppercase, onChange, onClose }: Props) {
  const words = wordTimings(cue);
  const word = words[index]?.text;
  if (!word) return null;
  const mark: WordMark = cue.marks?.[index] ?? {};
  const scale = mark.scale ?? 1;
  // Si la toques a mà, ja és teva: deixa de ser una paraula clau automàtica.
  const update = (patch: Partial<WordMark>) => onChange(setMark(cue, index, { ...mark, ...patch, auto: undefined }));

  return (
    <div
      role="toolbar"
      aria-label={`Destaca la paraula «${word}»`}
      className="pl-rise mt-3 flex w-full max-w-[560px] flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-paper px-3 py-2.5 text-sm text-tinta shadow-[0_10px_30px_-10px_rgb(0_0_0/0.5)]"
    >
      <span className="font-semibold">
        «{uppercase ? word.toLocaleUpperCase("ca") : word}»
      </span>

      <div className="ed-seg" role="group" aria-label="Mida de la paraula">
        {SIZES.map((s) => (
          <button
            key={s.label}
            type="button"
            aria-pressed={Math.abs(scale - s.scale) < 0.01}
            onClick={() => update({ scale: s.scale })}
            className="px-2.5"
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-1" role="group" aria-label="Color de la paraula">
        <button
          type="button"
          title="Color normal"
          aria-label="Color normal"
          aria-pressed={!mark.color}
          onClick={() => update({ color: undefined })}
          className={`grid h-7 w-7 place-items-center rounded-full border border-tinta/20 bg-white text-xs font-bold text-tinta/50 ${
            !mark.color ? "ring-2 ring-tinta ring-offset-2 ring-offset-paper" : ""
          }`}
        >
          ∅
        </button>
        {COLORS.map((c) => (
          <button
            key={c}
            type="button"
            title={c}
            aria-label={`Color ${c}`}
            aria-pressed={mark.color?.toUpperCase() === c}
            onClick={() => update({ color: c })}
            style={{ background: c }}
            className={`pl-press h-7 w-7 rounded-full border border-tinta/15 ${
              mark.color?.toUpperCase() === c ? "ring-2 ring-tinta ring-offset-2 ring-offset-paper" : ""
            }`}
          />
        ))}
        <label className="relative h-7 w-7 cursor-pointer overflow-hidden rounded-full border border-tinta/15 bg-[conic-gradient(red,yellow,lime,cyan,blue,magenta,red)]" title="Un altre color">
          <span className="sr-only">Un altre color</span>
          <input
            type="color"
            value={mark.color ?? "#FFC531"}
            onChange={(e) => update({ color: e.target.value })}
            className="absolute inset-0 cursor-pointer opacity-0"
          />
        </label>
      </div>

      <div className="ml-auto flex gap-1">
        {Object.keys(mark).some((k) => k !== "auto") && (
          <button
            type="button"
            onClick={() => onChange(setMark(cue, index, null))}
            className="rounded-full px-2.5 py-1 font-semibold text-bitxo hover:bg-tinta/5"
          >
            Treu-ho
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          aria-label="Tanca"
          title="Tanca"
          className="grid h-8 w-8 place-items-center rounded-full bg-tinta/5 text-tinta/60 hover:bg-tinta/10 hover:text-tinta"
        >
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M2 2l8 8M10 2l-8 8" /></svg>
        </button>
      </div>

      <WordFxPicker word={word} mark={mark} onChange={update} />
    </div>
  );
}
