"use client";

import { useState } from "react";
import { autoEmojis, clearEmojis, countEmojis } from "@/lib/effects";
import type { Cue } from "@/lib/types";

/** Posa (o treu) emojis que salten a tot el vídeo, d'un sol cop. */
export function AutoEmojiButton({ cues, onChange }: { cues: Cue[]; onChange: (cues: Cue[]) => void }) {
  const [note, setNote] = useState("");
  const count = countEmojis(cues);

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
      <button
        type="button"
        onClick={() => {
          const { cues: next, added } = autoEmojis(cues);
          onChange(next);
          setNote(added ? `${added} emoji${added === 1 ? "" : "s"} nous. Toca una paraula per canviar-los.` : "No he trobat paraules noves per posar-hi emoji.");
        }}
        className="rounded-full border-2 border-tinta bg-white px-3 py-1 font-semibold hover:bg-mel"
        title="Picalletra busca paraules com «hola», «foc» o «festa» i hi posa un emoji que salta"
      >
        ✨ Emojis automàtics
      </button>
      {count > 0 && (
        <button
          type="button"
          onClick={() => {
            onChange(clearEmojis(cues));
            setNote("Emojis trets.");
          }}
          className="rounded-full px-3 py-1 font-semibold text-tinta/70 hover:bg-tinta/5"
        >
          Treu els emojis ({count})
        </button>
      )}
      {note && (
        <span role="status" className="text-tinta/60">
          {note}
        </span>
      )}
    </div>
  );
}
