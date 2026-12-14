"use client";

import { useEffect, useState } from "react";
import { Pere } from "@/components/pere/Pere";
import {
  DEFAULT_FACE,
  FACE_GROUPS,
  JOINTS,
  type FaceState,
  type JointId,
  type Pose,
} from "@/lib/pere/rig";

const FACE_LABELS: Record<string, string> = {
  "eyes-open": "Oberts",
  "eyes-closed": "Tancats",
  "eyes-happy": "Contents",
  "brows-neutral": "Normals",
  "brows-happy": "Alçades",
  "brows-worried": "Preocupades",
  "mouth-smile": "Somriure",
  "mouth-rest": "Repòs",
  "mouth-talk-01": "Parla 1",
  "mouth-talk-02": "Parla 2",
  "mouth-o": "O",
};

const GROUP_LABELS: Record<keyof FaceState, string> = {
  eyes: "Ulls",
  brows: "Celles",
  mouth: "Boca",
};

const WAVE_TEST: Pose = { "arm-upper-left": -85, "arm-lower-left": 120, "hand-left": 0 };

export function PerePreview({ svg }: { svg: string }) {
  const [mode, setMode] = useState<"idle" | "static">("idle");
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [face, setFace] = useState<FaceState>(DEFAULT_FACE);
  const [pose, setPose] = useState<Pose>({});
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
        Primer pas: el model per peces, l&apos;esquelet i l&apos;animació de repòs. Compara&apos;l amb la
        referència oficial.
      </p>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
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

        <section className="pl-card order-first p-4 md:order-none" aria-labelledby="anim-title">
          <h2 id="anim-title" className="text-lg font-bold">
            {mode === "idle" ? "En Pere en repòs (idle)" : "Prova del rig"}
          </h2>
          <Pere
            svg={svg}
            mode={mode}
            paused={paused}
            speed={speed}
            face={face}
            pose={mode === "static" ? pose : undefined}
            showPivots={pivots}
            className="mt-3 aspect-square w-full [&>svg]:h-full [&>svg]:w-full"
          />
          {reduced && (
            <p className="mt-2 rounded-lg bg-mel px-3 py-2 text-sm font-semibold">
              Tens activat «reduir el moviment»: en Pere es queda quiet.
            </p>
          )}
        </section>
      </div>

      <section className="pl-card mt-6 grid gap-5 p-5" aria-label="Controls">
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-20 font-bold">Mode</span>
          <button type="button" className="pl-chip" aria-pressed={mode === "idle"} onClick={() => setMode("idle")}>
            Repòs
          </button>
          <button type="button" className="pl-chip" aria-pressed={mode === "static"} onClick={() => setMode("static")}>
            Prova del rig
          </button>
          <button type="button" className="pl-chip" aria-pressed={pivots} onClick={() => setPivots((v) => !v)}>
            Punts de gir
          </button>
        </div>

        {mode === "idle" ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-20 font-bold">Temps</span>
            <button type="button" className="pl-btn" onClick={() => setPaused((p) => !p)}>
              {paused ? "Reprèn" : "Pausa"}
            </button>
            {[0.5, 1, 2].map((s) => (
              <button key={s} type="button" className="pl-chip" aria-pressed={speed === s} onClick={() => setSpeed(s)}>
                {s}×
              </button>
            ))}
          </div>
        ) : (
          <div className="grid gap-3">
            {(Object.keys(JOINTS) as JointId[]).map((id) => (
              <label key={id} className="flex items-center gap-3">
                <span className="w-20 font-bold">{JOINTS[id].label}</span>
                <input
                  type="range"
                  min={JOINTS[id].min}
                  max={JOINTS[id].max}
                  value={pose[id] ?? 0}
                  onChange={(e) => setPose((p) => ({ ...p, [id]: Number(e.target.value) }))}
                  className="w-full accent-[#FF4A1C]"
                />
                <span className="w-12 text-right tabular-nums">{pose[id] ?? 0}°</span>
              </label>
            ))}
            <div className="flex flex-wrap gap-2">
              <button type="button" className="pl-btn" onClick={() => setPose({})}>
                Pose neutra
              </button>
              <button type="button" className="pl-btn pl-btn-mel" onClick={() => setPose(WAVE_TEST)}>
                Braç amunt (prova)
              </button>
            </div>
          </div>
        )}

        {(Object.keys(FACE_GROUPS) as (keyof FaceState)[]).map((group) => (
          <div key={group} className="flex flex-wrap items-center gap-2">
            <span className="w-20 font-bold">{GROUP_LABELS[group]}</span>
            {FACE_GROUPS[group].map((id) => (
              <button
                key={id}
                type="button"
                className="pl-chip"
                aria-pressed={face[group] === id}
                onClick={() => setFace((f) => ({ ...f, [group]: id }))}
              >
                {FACE_LABELS[id]}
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
              <div style={{ width: size, height: size }}>
                <Pere svg={svg} face={face} className="h-full w-full [&>svg]:h-full [&>svg]:w-full" />
              </div>
              <span>{size} px</span>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
