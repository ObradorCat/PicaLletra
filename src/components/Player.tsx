"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { cueAt } from "@/lib/cues";
import { drawSubtitle, ensureFont } from "@/lib/render";
import type { Cue, SubtitleStyle } from "@/lib/types";

export interface PlayerHandle {
  seek: (time: number) => void;
  play: () => void;
  pause: () => void;
  readonly time: number;
}

interface Props {
  src: string;
  cues: Cue[];
  style: SubtitleStyle;
  onTime: (time: number) => void;
  onDuration: (duration: number) => void;
}

/** El vídeo amb els subtítols dibuixats a sobre, igual que quedaran exportats. */
export const Player = forwardRef<PlayerHandle, Props>(function Player(
  { src, cues, style, onTime, onDuration },
  ref,
) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const state = useRef({ cues, style });
  state.current = { cues, style };

  useImperativeHandle(ref, () => ({
    seek: (t) => {
      if (videoRef.current) videoRef.current.currentTime = Math.max(0, t);
    },
    play: () => void videoRef.current?.play(),
    pause: () => videoRef.current?.pause(),
    get time() {
      return videoRef.current?.currentTime ?? 0;
    },
  }));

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
          drawSubtitle(ctx, w, h, cueAt(state.current.cues, t), t, state.current.style);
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

  return (
    <div className="relative mx-auto w-fit max-w-full overflow-hidden rounded-[28px] border-[3px] border-tinta bg-tinta shadow-[4px_4px_0_#1B1410]">
      <video
        ref={videoRef}
        src={src}
        controls
        playsInline
        className="block max-h-[52vh] max-w-full lg:max-h-[calc(100vh-15rem)]"
        onLoadedMetadata={(e) => onDuration(e.currentTarget.duration)}
      />
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />
    </div>
  );
});
