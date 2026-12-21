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
      <div className="flex flex-1 flex-col items-center justify-center rounded-2xl bg-tinta/[0.03] p-8 text-center">
        <p className="m-0 font-semibold">Encara no hi ha cap subtítol</p>
        <p className="m-0 mt-1 text-sm text-tinta/55">Posa el vídeo on vulguis i afegeix-ne un.</p>
        <button
          type="button"
          onClick={() => addAfter(-1)}
          className="ed-btn ed-btn-primary mt-4"
        >
          Afegeix el primer
        </button>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="pl-num mb-2 flex items-center justify-between gap-3 px-1 text-xs text-tinta/55">
        <span>
          {cues.length} subtítols · <kbd className="rounded border border-tinta/15 bg-white px-1 font-sans">Enter</kbd> divideix
        </span>
        <label className="flex cursor-pointer items-center gap-2 font-medium">
          Segueix el vídeo
          <input type="checkbox" className="ed-switch scale-[0.8]" checked={follow} onChange={(e) => setFollow(e.target.checked)} />
        </label>
      </div>
      <ol ref={listRef} className="-mx-1 min-h-0 flex-1 space-y-1 overflow-y-auto px-1 pb-2">
        {cues.map((cue, i) => {
          const active = cue.id === activeId;
          return (
            <li
              key={cue.id}
              data-id={cue.id}
              className={`group/cue relative rounded-2xl px-3 pb-2.5 pt-2 transition-[background-color,box-shadow] duration-(--pl-soft-dur) ease-(--pl-soft) focus-within:bg-white focus-within:shadow-[0_0_0_1px_rgb(27_20_16/0.12),0_4px_14px_-6px_rgb(27_20_16/0.2)] ${
                active ? "bg-mel/35" : "hover:bg-tinta/[0.035]"
              }`}
            >
              {active && <span aria-hidden="true" className="absolute inset-y-3 left-0 w-[3px] rounded-full bg-bitxo" />}
              <div className="mb-0.5 flex flex-wrap items-center gap-1 text-xs">
                <button
                  type="button"
                  onClick={() => onSeek(cue.start)}
                  className={`pl-num grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-[11px] font-bold transition-colors ${
                    active ? "bg-tinta text-paper" : "bg-tinta/[0.07] text-tinta/60 hover:bg-tinta hover:text-paper"
                  }`}
                  aria-label={`Reprodueix des del subtítol ${i + 1}`}
                  title="Reprodueix des d'aquí"
                >
                  {i + 1}
                </button>
                <TimeInput label="Inici" value={cue.start} onCommit={(v) => update(cue.id, { start: v })} />
                <span aria-hidden="true" className="text-tinta/30">–</span>
                <TimeInput label="Final" value={cue.end} onCommit={(v) => update(cue.id, { end: v })} />
                {cue.end <= cue.start && <span className="font-semibold text-[#C2290C]">El final ha de ser després de l&apos;inici</span>}
                <div className="ml-auto flex gap-0.5 opacity-100 transition-opacity [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/cue:opacity-100 [@media(hover:hover)]:group-focus-within/cue:opacity-100">
                  {onSelectWord && (
                    <IconButton label="Destaca paraules (més grans o d'un altre color)" onClick={() => toggleWords(cue.id)} pressed={openWords.has(cue.id) || !!cue.marks}>
                      <Ico d="M12 3l2.2 5.6L20 9.3l-4.5 3.9L17 19l-5-3.1L7 19l1.5-5.8L4 9.3l5.8-.7z" />
                    </IconButton>
                  )}
                  <IconButton label="Uneix amb el següent" onClick={() => mergeNext(i)} disabled={i === cues.length - 1}>
                    <Ico d="M12 4v10M7 9l5 5 5-5M5 20h14" />
                  </IconButton>
                  <IconButton label="Afegeix-ne un després" onClick={() => addAfter(i)}>
                    <Ico d="M12 5v14M5 12h14" />
                  </IconButton>
                  <IconButton label="Esborra" onClick={() => remove(cue.id)}>
                    <Ico d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12" />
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
                className="block w-full resize-none bg-transparent px-0.5 text-[15px] leading-snug text-tinta outline-none"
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
                        className={`rounded-lg px-2 py-0.5 text-sm transition-colors ${
                          selected ? "bg-mel ring-2 ring-tinta" : mark ? "bg-tinta" : "bg-tinta/[0.06] hover:bg-tinta/[0.12]"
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
      className="w-[4.2rem] rounded-md border border-transparent bg-transparent px-1 py-0.5 text-xs text-tinta/55 tabular-nums outline-none hover:border-tinta/15 focus:border-tinta focus:bg-white focus:text-tinta"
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
      className={`pl-press grid h-7 w-7 place-items-center rounded-full hover:bg-tinta/[0.07] hover:text-tinta disabled:opacity-25 disabled:hover:bg-transparent ${
        pressed ? "text-bitxo" : "text-tinta/50"
      }`}
    >
      {children}
    </button>
  );
}

function Ico({ d }: { d: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
