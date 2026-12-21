"use client";

import { useRef } from "react";
import type { Cue } from "@/lib/types";

interface Props {
  cues: Cue[];
  time: number;
  duration: number;
  playing: boolean;
  muted: boolean;
  activeId?: string;
  onToggle: () => void;
  onSeek: (time: number) => void;
  onMute: () => void;
}

/**
 * Controls propis sota el vídeo, com als editors de vídeo: play/pausa, temps i una línia de temps
 * amb un bloc per a cada subtítol. Substitueixen els controls del navegador, que tapaven els subtítols.
 */
export function Transport({ cues, time, duration, playing, muted, activeId, onToggle, onSeek, onMute }: Props) {
  const track = useRef<HTMLDivElement>(null);
  const dragging = useRef<number | null>(null);
  const total = duration > 0 ? duration : 1;
  const pct = (t: number) => `${(Math.min(Math.max(t, 0), total) / total) * 100}%`;

  const timeAt = (clientX: number) => {
    const rect = track.current!.getBoundingClientRect();
    return Math.min(Math.max((clientX - rect.left) / rect.width, 0), 1) * total;
  };

  const onKey = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 5 : 1;
    const keys: Record<string, number> = {
      ArrowLeft: time - step,
      ArrowRight: time + step,
      Home: 0,
      End: total,
      PageDown: time - 10,
      PageUp: time + 10,
    };
    if (e.key in keys) {
      e.preventDefault();
      e.stopPropagation();
      onSeek(Math.min(Math.max(keys[e.key], 0), total));
    }
  };

  return (
    <div className="flex w-full items-center gap-3 pt-3">
      <button
        type="button"
        onClick={onToggle}
        aria-label={playing ? "Pausa (espai)" : "Reprodueix (espai)"}
        title={playing ? "Pausa · espai" : "Reprodueix · espai"}
        className="pl-press grid h-11 w-11 flex-none place-items-center rounded-full bg-paper text-tinta hover:bg-white"
      >
        {playing ? <PauseIcon /> : <PlayIcon />}
      </button>

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div
          ref={track}
          role="slider"
          tabIndex={0}
          aria-label="Línia de temps"
          aria-valuemin={0}
          aria-valuemax={Math.round(total)}
          aria-valuenow={Math.round(time)}
          aria-valuetext={`${clock(time)} de ${clock(total)}`}
          onKeyDown={onKey}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            dragging.current = e.pointerId;
            onSeek(timeAt(e.clientX));
          }}
          onPointerMove={(e) => {
            if (dragging.current === e.pointerId) onSeek(timeAt(e.clientX));
          }}
          onPointerUp={() => (dragging.current = null)}
          onPointerCancel={() => (dragging.current = null)}
          className="group relative h-9 cursor-pointer touch-none overflow-hidden rounded-[10px] bg-white/8"
        >
          {cues.map((c) => (
            <span
              key={c.id}
              aria-hidden="true"
              className={`absolute inset-y-1.5 overflow-hidden rounded-md px-1.5 text-[10px] font-semibold leading-6 whitespace-nowrap transition-colors duration-200 ${
                c.id === activeId ? "bg-mel text-tinta" : "bg-white/16 text-paper/70"
              }`}
              style={{ left: pct(c.start), width: `calc(${pct(c.end)} - ${pct(c.start)} - 2px)` }}
            >
              {c.text}
            </span>
          ))}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 rounded-full bg-paper shadow-[0_0_0_1px_rgb(27_20_16/0.4)]"
            style={{ left: pct(time) }}
          >
            <span className="absolute -top-0.5 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-paper" />
          </span>
        </div>
        <div className="pl-num flex justify-between text-[11px] font-semibold text-paper/50">
          <span>{clock(time)}</span>
          <span>{clock(total)}</span>
        </div>
      </div>

      <button
        type="button"
        onClick={onMute}
        aria-label={muted ? "Activa el so" : "Silencia"}
        aria-pressed={muted}
        title={muted ? "Activa el so · M" : "Silencia · M"}
        className="pl-press grid h-11 w-11 flex-none place-items-center rounded-full text-paper/80 hover:bg-white/10 hover:text-paper"
      >
        {muted ? <MutedIcon /> : <SoundIcon />}
      </button>
    </div>
  );
}

/** 75.4 → «1:15» */
export function clock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

const svg = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  "aria-hidden": true,
} as const;

function PlayIcon() {
  return (
    <svg {...svg} fill="currentColor">
      <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.6-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg {...svg} fill="currentColor">
      <rect x="6" y="5" width="4.5" height="14" rx="1.5" />
      <rect x="13.5" y="5" width="4.5" height="14" rx="1.5" />
    </svg>
  );
}

function SoundIcon() {
  return (
    <svg {...svg} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 9.5v5h3.5L12 19V5L7.5 9.5H4z" fill="currentColor" />
      <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
    </svg>
  );
}

function MutedIcon() {
  return (
    <svg {...svg} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 9.5v5h3.5L12 19V5L7.5 9.5H4z" fill="currentColor" />
      <path d="M16 9.5l5 5M21 9.5l-5 5" />
    </svg>
  );
}
