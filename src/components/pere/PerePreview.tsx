"use client";

import { useEffect, useState } from "react";
import { Pere } from "@/components/pere/Pere";
import { DEFAULT_FACE, FACE_OPTIONS, IDLE_DURATION, type FaceState } from "@/lib/pere/rig";

const LABELS: Record<string, string> = {
  "eyes-open": "Oberts",
  "eyes-closed": "Tancats",
  "eyes-happy": "Riu",
  "brows-neutral": "Normals",
  "brows-up": "Alçades",
  "brows-frown": "Arrufades",
  "mouth-smile": "Somriure",
  "mouth-talk": "Parla",
  "mouth-laugh": "Riu",
  "mouth-small": "Dubte",
};

const GROUPS: Record<keyof FaceState, string> = { eyes: "Ulls", brows: "Celles", mouth: "Boca" };

export function PerePreview({ svg }: { svg: string }) {
  const [mode, setMode] = useState<"idle" | "static">("idle");
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [seek, setSeek] = useState<number | undefined>(undefined);
  const [face, setFace] = useState<FaceState>(DEFAULT_FACE);
  const [tilt, setTilt] = useState(0);
  const [pivots, setPivots] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(m.matches);
    update();
    m.addEventListener("change", update);
    return () => m.removeEventListener("change", update);
  }, []);

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="font-display text-4xl text-paper sm:text-5xl">En Pere · prova d&apos;animació</h1>
      <p className="mt-2 max-w-2xl font-semibold text-paper">
        Model tret directament del dibuix oficial, tallat per peces. Compara&apos;l amb la referència.
      </p>

      <div className="mt-6 grid gap-6 md:grid-cols-2 md:items-start">
        <section className="pl-card order-first overflow-hidden md:order-none" aria-labelledby="anim-title">
          <h2 id="anim-title" className="px-4 pt-4 text-lg font-bold">
            {mode === "idle" ? "En Pere en repòs" : "Cares i rig"}
          </h2>
          <Pere
            svg={svg}
            mode={mode}
            paused={paused}
            speed={speed}
            seek={seek}
            face={face}
            headTilt={tilt}
            showPivots={pivots}
            className="mt-1 block aspect-[640/630] w-full [&>svg]:block [&>svg]:h-full [&>svg]:w-full"
          />
          {reduced && (
            <p className="border-t-3 border-tinta bg-mel px-4 py-2 text-sm font-semibold">
              Tens activat «reduir el moviment»: en Pere es queda quiet.
            </p>
          )}
        </section>

        <section className="pl-card p-4" aria-labelledby="ref-title">
          <h2 id="ref-title" className="text-lg font-bold">Referència oficial</h2>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/mascot/pere/reference/pere-saluda.png"
            alt="En Pere saludant, del full de referència oficial"
            className="mt-3 w-full"
            width={440}
            height={325}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/mascot/pere/reference/pere-master.webp"
            alt="En Pere gravant al mercat, la imatge mestra"
            className="mt-3 w-2/3 rounded-xl border-2 border-tinta"
            width={372}
            height={303}
          />
        </section>
      </div>

      <section className="pl-card mt-6 grid gap-5 p-5" aria-label="Controls">
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-20 font-bold">Mode</span>
          <button type="button" className="pl-chip" aria-pressed={mode === "idle"} onClick={() => setMode("idle")}>
            Repòs
          </button>
          <button type="button" className="pl-chip" aria-pressed={mode === "static"} onClick={() => setMode("static")}>
            Cares i rig
          </button>
          <button type="button" className="pl-chip" aria-pressed={pivots} onClick={() => setPivots((v) => !v)}>
            Punts de gir
          </button>
        </div>

        {mode === "idle" ? (
          <div className="grid gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-20 font-bold">Temps</span>
              <button
                type="button"
                className="pl-btn"
                onClick={() => {
                  setSeek(undefined);
                  setPaused((p) => !p);
                }}
              >
                {paused || seek !== undefined ? "Reprèn" : "Pausa"}
              </button>
              {[0.5, 1, 2].map((s) => (
                <button key={s} type="button" className="pl-chip" aria-pressed={speed === s} onClick={() => setSpeed(s)}>
                  {s}×
                </button>
              ))}
            </div>
            <label className="flex items-center gap-3">
              <span className="w-20 font-bold">Fotograma</span>
              <input
                type="range"
                min={0}
                max={IDLE_DURATION}
                step={0.01}
                value={seek ?? 0}
                onChange={(e) => setSeek(Number(e.target.value))}
                className="w-full accent-[#FF4A1C]"
              />
              <span className="w-14 text-right tabular-nums">{(seek ?? 0).toFixed(2)} s</span>
            </label>
          </div>
        ) : (
          <label className="flex items-center gap-3">
            <span className="w-20 font-bold">Cap</span>
            <input
              type="range"
              min={-4}
              max={4}
              step={0.5}
              value={tilt}
              onChange={(e) => setTilt(Number(e.target.value))}
              className="w-full accent-[#FF4A1C]"
            />
            <span className="w-12 text-right tabular-nums">{tilt}°</span>
          </label>
        )}

        {(Object.keys(FACE_OPTIONS) as (keyof FaceState)[]).map((group) => (
          <div key={group} className="flex flex-wrap items-center gap-2">
            <span className="w-20 font-bold">{GROUPS[group]}</span>
            {FACE_OPTIONS[group].map((id) => (
              <button
                key={id}
                type="button"
                className="pl-chip"
                aria-pressed={face[group] === id}
                onClick={() => setFace((f) => ({ ...f, [group]: id }))}
              >
                {LABELS[id]}
              </button>
            ))}
          </div>
        ))}
      </section>

      <section className="pl-card mt-6 p-5" aria-labelledby="mides-title">
        <h2 id="mides-title" className="text-lg font-bold">Mides petites (avatar, icona)</h2>
        <div className="mt-3 flex flex-wrap items-end gap-6">
          {[64, 120, 200].map((size) => (
            <div key={size} className="text-center text-sm font-semibold">
              <div
                className="overflow-hidden rounded-2xl border-2 border-tinta bg-crema-2"
                style={{ width: size, height: size }}
              >
                <Pere svg={svg} className="h-full w-full [&>svg]:block [&>svg]:h-full [&>svg]:w-full" />
              </div>
              <span>{size} px</span>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
