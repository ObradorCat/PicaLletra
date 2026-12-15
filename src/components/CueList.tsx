"use client";

import { useEffect, useRef, useState } from "react";
import { mergeCues, newId, remapMarks, splitCue, wordTimings } from "@/lib/cues";
import { formatShort, parseShort } from "@/lib/time";
import type { Cue } from "@/lib/types";

interface Props {
  cues: Cue[];
  activeId?: string;
  duration: number;
  onChange: (cues: Cue[]) => void;
  onSeek: (time: number) => void;
  selectedWord?: { cueId: string; index: number } | null;
  onSelectWord?: (word: { cueId: string; index: number } | null) => void;
}

export function CueList({ cues, activeId, duration, onChange, onSeek, selectedWord, onSelectWord }: Props) {
  const listRef = useRef<HTMLOListElement>(null);
  const [follow, setFollow] = useState(true);
  // Subtítols amb la fila de paraules oberta per destacar-ne alguna.
  const [openWords, setOpenWords] = useState<Set<string>>(new Set());
  const toggleWords = (id: string) =>
    setOpenWords((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  // Mantenim a la vista el subtítol que s'està reproduint.
  useEffect(() => {
    if (!follow || !activeId) return;
    const el = listRef.current?.querySelector<HTMLElement>(`[data-id="${activeId}"]`);
    if (!el || el.contains(document.activeElement)) return;
    el.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [activeId, follow]);

  const update = (id: string, patch: Partial<Cue>) =>
    onChange(cues.map((c) => (c.id === id ? { ...c, ...patch } : c)));

  const remove = (id: string) => onChange(cues.filter((c) => c.id !== id));

  const split = (index: number, at: number) => {
    const parts = splitCue(cues[index], at);
    if (!parts) return;
    onChange([...cues.slice(0, index), ...parts, ...cues.slice(index + 1)]);
  };

  const mergeNext = (index: number) => {
    if (index >= cues.length - 1) return;
    onChange([...cues.slice(0, index), mergeCues(cues[index], cues[index + 1]), ...cues.slice(index + 2)]);
  };

  const addAfter = (index: number) => {
    const prev = cues[index];
    const next = cues[index + 1];
    const start = prev ? prev.end : 0;
    const end = Math.min(next ? next.start : start + 2, start + 2, duration || start + 2);
    const cue: Cue = { id: newId(), start, end: Math.max(end, start + 0.5), text: "" };
    onChange([...cues.slice(0, index + 1), cue, ...cues.slice(index + 1)]);
    requestAnimationFrame(() =>
      listRef.current?.querySelector<HTMLTextAreaElement>(`[data-id="${cue.id}"] textarea`)?.focus(),
    );
  };

  if (!cues.length) {
    return (
      <div className="rounded-2xl border-2 border-dashed border-tinta p-8 text-center text-tinta/70">
        <p>No hi ha cap subtítol.</p>
        <button
          type="button"
          onClick={() => addAfter(-1)}
          className="pl-btn pl-btn-mel mt-4"
        >
          Afegeix el primer
        </button>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="pl-num mb-2 flex items-center justify-between text-xs text-tinta/70">
        <span>
          {cues.length} subtítols · <kbd className="rounded bg-crema-2 px-1">Enter</kbd> divideix al cursor
        </span>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={follow} onChange={(e) => setFollow(e.target.checked)} />
          Segueix el vídeo
        </label>
      </div>
      <ol ref={listRef} className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
        {cues.map((cue, i) => {
          const active = cue.id === activeId;
          return (
            <li
              key={cue.id}
              data-id={cue.id}
              className={`rounded-2xl border-2 border-tinta p-3 transition-[background-color,box-shadow] duration-(--pl-soft-dur) ease-(--pl-soft) ${
                active ? "bg-mel shadow-[3px_3px_0_#1B1410]" : "bg-white"
              }`}
            >
              <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => onSeek(cue.start)}
                  className="rounded-full bg-tinta px-2.5 py-1 font-bold text-paper hover:bg-tinta-3"
                  aria-label={`Reprodueix des del subtítol ${i + 1}`}
                >
                  ▶ {i + 1}
                </button>
                <TimeInput label="Inici" value={cue.start} onCommit={(v) => update(cue.id, { start: v })} />
                <span className="text-tinta/70">→</span>
                <TimeInput label="Final" value={cue.end} onCommit={(v) => update(cue.id, { end: v })} />
                {cue.end <= cue.start && <span className="font-semibold text-[#A3200A]">El final ha de ser després de l&apos;inici</span>}
                <div className="ml-auto flex gap-1">
                  {onSelectWord && (
                    <IconButton label="Destaca paraules (més grans o d'un altre color)" onClick={() => toggleWords(cue.id)} pressed={openWords.has(cue.id) || !!cue.marks}>
                      ✦
                    </IconButton>
                  )}
                  <IconButton label="Uneix amb el següent" onClick={() => mergeNext(i)} disabled={i === cues.length - 1}>
                    ⤓
                  </IconButton>
                  <IconButton label="Afegeix-ne un després" onClick={() => addAfter(i)}>
                    +
                  </IconButton>
                  <IconButton label="Esborra" onClick={() => remove(cue.id)}>
                    ✕
                  </IconButton>
                </div>
              </div>
              <textarea
                value={cue.text}
                rows={Math.min(3, Math.max(1, Math.ceil(cue.text.length / 38)))}
                onChange={(e) => {
                  const text = e.target.value.replace(/\n/g, " ");
                  update(cue.id, { text, marks: remapMarks(cue.text, text, cue.marks) });
                }}
                onFocus={() => onSeek(cue.start + 0.01)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    split(i, e.currentTarget.selectionStart);
                  }
                }}
                className="w-full resize-none rounded-lg bg-transparent px-1 text-base leading-snug text-tinta outline-none focus:bg-white"
                aria-label={`Text del subtítol ${i + 1}`}
              />
              {onSelectWord && (openWords.has(cue.id) || cue.marks) && (
                <div className="mt-2 flex flex-wrap gap-1" role="group" aria-label={`Paraules del subtítol ${i + 1}`}>
                  {wordTimings(cue).map((w, wi) => {
                    const mark = cue.marks?.[wi];
                    const selected = selectedWord?.cueId === cue.id && selectedWord.index === wi;
                    return (
                      <button
                        key={wi}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => {
                          onSelectWord(selected ? null : { cueId: cue.id, index: wi });
                          if (!selected) onSeek(w.start + 0.01);
                        }}
                        title="Toca per destacar-la"
                        className={`rounded-md border-2 px-1.5 py-0.5 text-sm ${
                          selected ? "border-tinta bg-mel" : mark ? "border-tinta bg-tinta" : "border-tinta/20 bg-white hover:border-tinta"
                        } ${mark?.scale && mark.scale > 1 ? "font-extrabold" : ""}`}
                        style={mark && !selected ? { color: mark.color ?? "#FFFFFF" } : undefined}
                      >
                        {w.text}
                        {mark?.emoji ? ` ${mark.emoji}` : ""}
                      </button>
                    );
                  })}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function TimeInput({ label, value, onCommit }: { label: string; value: number; onCommit: (v: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input
      aria-label={label}
      value={draft ?? formatShort(value)}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        if (draft !== null) {
          const v = parseShort(draft);
          if (v !== null) onCommit(v);
        }
        setDraft(null);
      }}
      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      className="w-[4.6rem] rounded-md border-2 border-tinta bg-white px-1.5 py-1 font-mono text-xs text-tinta tabular-nums"
    />
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  pressed,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  pressed?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      aria-pressed={pressed}
      className={`grid h-7 w-6 place-items-center rounded-md hover:bg-crema-2 hover:text-tinta disabled:opacity-30 ${
        pressed ? "bg-crema-2 text-tinta" : "text-tinta/70"
      }`}
    >
      {children}
    </button>
  );
}
