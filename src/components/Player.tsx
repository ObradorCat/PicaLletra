"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { cueAt } from "@/lib/cues";
import { drawSubtitle, ensureFont, type SubtitleLayout } from "@/lib/render";
import type { Cue, SubtitleStyle } from "@/lib/types";
import { Transport } from "./Transport";
import { WordMarkBar } from "./WordMarkBar";
import { AutoFxButtons } from "./AutoFxButtons";

/** La paraula triada per destacar-la: subtítol i posició dins del text. */
export interface WordRef {
  cueId: string;
  index: number;
}

export const MIN_SIZE = 2.5;
export const MAX_SIZE = 14;

export interface PlayerHandle {
  seek: (time: number) => void;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  toggleMute: () => void;
  readonly time: number;
}

interface Props {
  src: string;
  cues: Cue[];
  style: SubtitleStyle;
  /** Temps actual i durada (els porta l'editor), per a la línia de temps. */
  time: number;
  duration: number;
  activeId?: string;
  onTime: (time: number) => void;
  onDuration: (duration: number) => void;
  /** Si hi és, es pot moure i redimensionar el subtítol directament sobre el vídeo. */
  onStyleChange?: (style: SubtitleStyle) => void;
  onCuesChange?: (cues: Cue[]) => void;
  selectedWord?: WordRef | null;
  onSelectWord?: (word: WordRef | null) => void;
}

type Gesture =
  | { kind: "move"; id: number; x0: number; y0: number; cx: number; cy: number; moved: boolean; halfW: number; halfH: number }
  | { kind: "resize"; id: number; cx: number; cy: number; d0: number; size0: number };

const SNAP = 1.5;

/** El vídeo amb els subtítols dibuixats a sobre, igual que quedaran exportats. */
export const Player = forwardRef<PlayerHandle, Props>(function Player(
  { src, cues, style, time, duration, activeId, onTime, onDuration, onStyleChange, onCuesChange, selectedWord, onSelectWord },
  ref,
) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const wordRef = useRef<HTMLDivElement>(null);
  const state = useRef({ cues, style, selectedWord });
  state.current = { cues, style, selectedWord };
  // Últim dibuix: on és el subtítol, en píxels del canvas, i quin subtítol era.
  const layout = useRef<{ layout: SubtitleLayout | null; cueId?: string; dpr: number }>({ layout: null, dpr: 1 });
  const gesture = useRef<Gesture | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [guide, setGuide] = useState<{ v: boolean; h: boolean }>({ v: false, h: false });
  const editable = !!onStyleChange;

  useImperativeHandle(ref, () => ({
    seek: (t) => {
      if (videoRef.current) videoRef.current.currentTime = Math.max(0, t);
    },
    play: () => void videoRef.current?.play(),
    pause: () => videoRef.current?.pause(),
    toggle,
    toggleMute,
    get time() {
      return videoRef.current?.currentTime ?? 0;
    },
  }));

  function toggle() {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused || v.ended) void v.play();
    else v.pause();
  }

  function toggleMute() {
    const v = videoRef.current;
    if (v) v.muted = !v.muted;
  }

  useEffect(() => {
    void ensureFont(style);
  }, [style]);

  useEffect(() => {
    let raf = 0;
    let lastTime = -1;
    const loop = () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (video && canvas) {
        const rect = canvas.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        const w = Math.round(rect.width * dpr);
        const h = Math.round(rect.height * dpr);
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        const ctx = canvas.getContext("2d");
        if (ctx && w && h) {
          ctx.clearRect(0, 0, w, h);
          const t = video.currentTime;
          const cue = cueAt(state.current.cues, t);
          const drawn = drawSubtitle(ctx, w, h, cue, t, state.current.style);
          const dpr = w / Math.max(1, rect.width);
          layout.current = { layout: drawn, cueId: cue?.id, dpr };
          placeOverlay(drawn, cue?.id, dpr);
          if (t !== lastTime) {
            lastTime = t;
            onTime(t);
          }
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [onTime]);

  /** Col·loca el requadre (i la paraula triada) damunt del subtítol, sense passar per React a cada fotograma. */
  function placeOverlay(drawn: SubtitleLayout | null, cueId: string | undefined, dpr: number) {
    const box = boxRef.current;
    if (box) {
      if (!drawn) box.style.display = "none";
      else {
        const b = drawn.box;
        box.style.display = "block";
        box.style.transform = `translate(${b.x / dpr}px, ${b.y / dpr}px)`;
        box.style.width = `${b.w / dpr}px`;
        box.style.height = `${b.h / dpr}px`;
      }
    }
    const word = wordRef.current;
    if (word) {
      const sel = state.current.selectedWord;
      const wb = drawn && sel && sel.cueId === cueId ? drawn.words.find((x) => x.index === sel.index) : undefined;
      if (!wb) word.style.display = "none";
      else {
        word.style.display = "block";
        word.style.transform = `translate(${wb.x / dpr}px, ${wb.y / dpr}px)`;
        word.style.width = `${wb.w / dpr}px`;
        word.style.height = `${wb.h / dpr}px`;
      }
    }
  }

  const percentOf = (e: React.PointerEvent) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
      rect,
    };
  };

  /** Centre actual del subtítol i mida, en % del vídeo (el que es veu, ja ajustat als marges). */
  const currentBox = () => {
    const l = layout.current.layout;
    const canvas = canvasRef.current;
    if (!l || !canvas) return null;
    const { x, y, w, h } = l.box;
    return {
      cx: ((x + w / 2) / canvas.width) * 100,
      cy: ((y + h / 2) / canvas.height) * 100,
      halfW: (w / 2 / canvas.width) * 100,
      halfH: (h / 2 / canvas.height) * 100,
    };
  };

  const onBoxDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!editable || e.button !== 0) return;
    const b = currentBox();
    if (!b) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = percentOf(e);
    gesture.current = { kind: "move", id: e.pointerId, x0: p.x, y0: p.y, cx: b.cx, cy: b.cy, moved: false, halfW: b.halfW, halfH: b.halfH };
  };

  const onHandleDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!editable || e.button !== 0) return;
    const b = currentBox();
    const canvas = canvasRef.current;
    if (!b || !canvas) return;
    e.preventDefault();
    e.stopPropagation();
    boxRef.current?.setPointerCapture(e.pointerId);
    const p = percentOf(e);
    const aspect = p.rect.width / p.rect.height;
    const d0 = Math.hypot((p.x - b.cx) * aspect, p.y - b.cy) || 1;
    gesture.current = { kind: "resize", id: e.pointerId, cx: b.cx, cy: b.cy, d0, size0: state.current.style.size };
  };

  const onBoxMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId || !onStyleChange) return;
    const p = percentOf(e);
    const st = state.current.style;
    if (g.kind === "move") {
      const dx = p.x - g.x0;
      const dy = p.y - g.y0;
      if (!g.moved && Math.hypot(dx * (p.rect.width / 100), dy * (p.rect.height / 100)) < 4) return;
      g.moved = true;
      let x = g.cx + dx;
      let y = g.cy + dy;
      // S'enganxa al mig, com als editors de vídeo.
      const v = Math.abs(x - 50) < SNAP;
      const h = Math.abs(y - 50) < SNAP;
      if (v) x = 50;
      if (h) y = 50;
      x = clampRange(x, 4 + g.halfW, 96 - g.halfW);
      y = clampRange(y, 4 + g.halfH, 96 - g.halfH);
      setGuide((cur) => (cur.v === v && cur.h === h ? cur : { v, h }));
      onStyleChange({ ...st, x: round1(x), position: round1(y) });
    } else {
      const aspect = p.rect.width / p.rect.height;
      const d = Math.hypot((p.x - g.cx) * aspect, p.y - g.cy);
      const size = Math.min(MAX_SIZE, Math.max(MIN_SIZE, g.size0 * (d / g.d0)));
      onStyleChange({ ...st, size: round1(size) });
    }
  };

  const onBoxUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    gesture.current = null;
    setGuide({ v: false, h: false });
    // Un toc sense arrossegar tria la paraula que hi ha a sota.
    if (g.kind === "move" && !g.moved && onSelectWord) {
      const l = layout.current;
      const rect = canvasRef.current!.getBoundingClientRect();
      const px = (e.clientX - rect.left) * l.dpr;
      const py = (e.clientY - rect.top) * l.dpr;
      const hit = l.layout?.words.find((w) => px >= w.x && px <= w.x + w.w && py >= w.y && py <= w.y + w.h);
      if (hit && l.cueId) {
        videoRef.current?.pause();
        const same = selectedWord?.cueId === l.cueId && selectedWord.index === hit.index;
        onSelectWord(same ? null : { cueId: l.cueId, index: hit.index });
      }
    }
  };

  const onBoxKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!onStyleChange) return;
    const st = state.current.style;
    const step = e.shiftKey ? 5 : 1;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    if (moves[e.key]) {
      e.preventDefault();
      const [dx, dy] = moves[e.key];
      onStyleChange({ ...st, x: clampRange((st.x ?? 50) + dx, 5, 95), position: clampRange(st.position + dy, 5, 95) });
    } else if (e.key === "+" || e.key === "=" || e.key === "-") {
      e.preventDefault();
      const size = st.size + (e.key === "-" ? -0.2 : 0.2);
      onStyleChange({ ...st, size: round1(Math.min(MAX_SIZE, Math.max(MIN_SIZE, size))) });
    } else if (e.key === "Escape") onSelectWord?.(null);
  };

  const selectedCue = selectedWord ? cues.find((c) => c.id === selectedWord.cueId) : undefined;

  return (
    <div className="flex w-full flex-col items-center">
    <div className="relative mx-auto w-fit max-w-full overflow-hidden rounded-[14px] bg-black">
      <video
        ref={videoRef}
        src={src}
        playsInline
        className="block max-h-[38vh] max-w-full sm:max-h-[52vh] lg:max-h-[calc(100vh-19rem)]"
        onLoadedMetadata={(e) => onDuration(e.currentTarget.duration)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
        onClick={toggle}
      />
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />
      {editable && (
        <>
          {guide.v && <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-bitxo" />}
          {guide.h && <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-bitxo" />}
          <div
            ref={wordRef}
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 hidden rounded-md outline-2 outline-offset-1 outline-mel"
          />
          <div
            ref={boxRef}
            role="group"
            tabIndex={0}
            aria-label="Subtítol: arrossega'l per moure'l, estira una cantonada per canviar-ne la mida o toca una paraula per destacar-la. Amb el teclat: fletxes per moure i + o − per la mida."
            title="Arrossega per moure · estira una cantonada per la mida · toca una paraula per destacar-la"
            onPointerDown={onBoxDown}
            onPointerMove={onBoxMove}
            onPointerUp={onBoxUp}
            onPointerCancel={onBoxUp}
            onKeyDown={onBoxKey}
            className="group absolute left-0 top-0 hidden cursor-move touch-none rounded-lg outline-2 outline-dashed outline-transparent hover:outline-white/90 focus-visible:outline-mel active:outline-white/90"
          >
            {(["-left-2 -top-2 cursor-nwse-resize", "-right-2 -top-2 cursor-nesw-resize", "-left-2 -bottom-2 cursor-nesw-resize", "-right-2 -bottom-2 cursor-nwse-resize"] as const).map((pos) => (
              <div
                key={pos}
                aria-hidden="true"
                onPointerDown={onHandleDown}
                className={`absolute h-4 w-4 rounded-full border-2 border-tinta bg-mel opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 group-active:opacity-100 [@media(pointer:coarse)]:h-6 [@media(pointer:coarse)]:w-6 [@media(pointer:coarse)]:opacity-100 ${pos}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
    <div className="w-full max-w-[560px]">
    <Transport
      cues={cues}
      time={time}
      duration={duration}
      playing={playing}
      muted={muted}
      activeId={activeId}
      onToggle={toggle}
      onMute={toggleMute}
      onSeek={(t) => {
        if (videoRef.current) videoRef.current.currentTime = t;
      }}
    />
    </div>
    {editable && selectedWord && selectedCue && onCuesChange && (
      <WordMarkBar
        cue={selectedCue}
        index={selectedWord.index}
        uppercase={style.uppercase}
        onChange={(next) => onCuesChange(cues.map((c) => (c.id === next.id ? next : c)))}
        onClose={() => onSelectWord?.(null)}
      />
    )}
    {editable && !selectedWord && onCuesChange && cues.length > 0 && (
      <AutoFxButtons cues={cues} style={style} onChange={onCuesChange} />
    )}
    </div>
  );
});

function clampRange(v: number, min: number, max: number) {
  if (min > max) return 50;
  return Math.min(Math.max(v, min), max);
}

const round1 = (v: number) => Math.round(v * 10) / 10;
