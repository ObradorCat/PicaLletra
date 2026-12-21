"use client";

import { useEffect, useRef, useState } from "react";
import { buildCuesFromWords, cueAt } from "@/lib/cues";
import { drawSubtitle, ensureFont } from "@/lib/render";
import { PRESETS } from "@/lib/styles";
import type { Cue, SubtitleStyle, Word } from "@/lib/types";

/** Frases d'exemple: cada estil en diu una, perquè la graella no sembli una fotocòpia. */
const PHRASES = [
  "Avui us ensenyo el meu poble",
  "Això sí que pica!",
  "Bon dia, bona gent!",
  "Tres coses que no sabies",
  "Vinga, som-hi!",
  "El millor pa de Vilafranca",
  "Ho has de provar",
  "Fins demà, maques!",
];

/** Fons de cada targeta: degradats amb els colors de la marca, en lloc d'un vídeo. */
const BACKGROUNDS = [
  ["#2B1170", "#FF4A1C"],
  ["#1B1410", "#5A2A16"],
  ["#FF4A1C", "#FFC531"],
  ["#13324A", "#1E7A46"],
  ["#1B1410", "#7B5CFF"],
  ["#5A2A16", "#FFC531"],
];

const LOOP = 3.4; // segons que dura cada volta

function cuesFor(phrase: string, style: SubtitleStyle): Cue[] {
  const tokens = phrase.split(" ");
  const step = 2.4 / tokens.length;
  const words: Word[] = tokens.map((t, i) => ({ text: t, start: 0.25 + i * step, end: 0.25 + (i + 0.92) * step }));
  const cues = buildCuesFromWords(words, { maxWords: Math.min(style.maxWords, 4), maxDuration: 10 });
  // L'últim subtítol es queda fins al final de la volta.
  if (cues.length) cues[cues.length - 1].end = LOOP;
  return cues;
}

/**
 * Graella amb tots els estils, dibuixats amb el mateix motor que l'editor i l'exportació.
 * Només s'animen les targetes que es veuen, i amb «menys moviment» queden quietes.
 */
export function StyleGallery() {
  return (
    <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
      {PRESETS.map((p, i) => (
        <li key={p.id}>
          <StyleCard name={p.name} style={p.style} phrase={PHRASES[i % PHRASES.length]} bg={BACKGROUNDS[i % BACKGROUNDS.length]} />
        </li>
      ))}
    </ul>
  );
}

function StyleCard({ name, style, phrase, bg }: { name: string; style: SubtitleStyle; phrase: string; bg: string[] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    // Mida del dibuix en píxels reals (nítid a les pantalles retina).
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(el.clientWidth * ratio);
    const h = Math.round(el.clientHeight * ratio);
    el.width = w;
    el.height = h;
    // A la targeta, el text va al mig i una mica més gran, perquè es llegeixi en petit.
    const look: SubtitleStyle = { ...style, position: 55, x: 50, size: style.size * 1.5 };
    const cues = cuesFor(phrase, look);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let raf = 0;
    let visible = false;
    const t0 = performance.now() - Math.random() * 1000;
    const draw = (now: number) => {
      const t = still ? LOOP - 0.3 : ((now - t0) / 1000) % LOOP;
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, bg[0]);
      g.addColorStop(1, bg[1]);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      drawSubtitle(ctx, w, h, cueAt(cues, t), t, look);
      if (visible && !still) raf = requestAnimationFrame(draw);
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) raf = requestAnimationFrame(draw);
    });
    let alive = true;
    ensureFont(look).then(() => {
      if (!alive) return;
      setReady(true);
      io.observe(el);
      draw(performance.now());
    });
    return () => {
      alive = false;
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [style, phrase, bg]);

  return (
    <figure className="m-0">
      <canvas
        ref={canvas}
        aria-label={`Exemple de l'estil ${name}: «${phrase}»`}
        role="img"
        className={`block aspect-[4/5] w-full sm:aspect-[9/14] rounded-2xl border-[3px] border-tinta bg-tinta shadow-[4px_4px_0_#1B1410] transition-opacity duration-300 ${
          ready ? "opacity-100" : "opacity-60"
        }`}
      />
      <figcaption className="mt-2 text-center text-base font-bold">{name}</figcaption>
    </figure>
  );
}
