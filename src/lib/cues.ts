import type { Cue, Word } from "./types";

let counter = 0;
export function newId(): string {
  counter += 1;
  return `c${Date.now().toString(36)}${counter.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

const SENTENCE_END = /[.?!…]["»”)]?$/;
const SOFT_BREAK = /[,;:]["»”)]?$/;

export interface BuildOptions {
  maxWords: number;
  /** Silenci (s) a partir del qual comencem un subtítol nou. */
  maxGap?: number;
  /** Durada màxima d'un subtítol (s). */
  maxDuration?: number;
}

/** Agrupa paraules amb temps en subtítols curts, bons per a vídeos verticals. */
export function buildCuesFromWords(words: Word[], opts: BuildOptions): Cue[] {
  const { maxWords, maxGap = 0.6, maxDuration = 4 } = opts;
  const maxChars = Math.max(14, maxWords * 9);
  const cues: Cue[] = [];
  let current: Word[] = [];

  const flush = () => {
    if (!current.length) return;
    cues.push({
      id: newId(),
      start: current[0].start,
      end: current[current.length - 1].end,
      text: current.map((w) => w.text).join(" "),
      words: current,
    });
    current = [];
  };

  for (const raw of words) {
    const w = { ...raw, text: raw.text.trim() };
    if (!w.text) continue;
    if (current.length) {
      const prev = current[current.length - 1];
      const chars = current.reduce((n, x) => n + x.text.length + 1, 0) + w.text.length;
      const breakHere =
        current.length >= maxWords ||
        w.start - prev.end > maxGap ||
        SENTENCE_END.test(prev.text) ||
        (SOFT_BREAK.test(prev.text) && current.length >= Math.ceil(maxWords / 2)) ||
        w.end - current[0].start > maxDuration ||
        chars > maxChars;
      if (breakHere) flush();
    }
    current.push(w);
  }
  flush();

  // Allarguem una mica cada subtítol perquè no desaparegui de cop,
  // sense trepitjar el següent.
  for (let i = 0; i < cues.length; i++) {
    const next = cues[i + 1];
    const limit = next ? next.start : cues[i].end + 0.4;
    cues[i].end = Math.max(cues[i].end, Math.min(cues[i].end + 0.4, limit));
  }
  return cues;
}

/** Torna a agrupar tots els subtítols amb un altre nombre de paraules. */
export function regroupCues(cues: Cue[], maxWords: number): Cue[] {
  const words = cues.flatMap((c) => wordTimings(c));
  return buildCuesFromWords(words, { maxWords });
}

/**
 * Temps de cada paraula del text actual del subtítol.
 * Si el text s'ha editat i ja no quadra amb les paraules del model,
 * repartim el temps segons la llargada de cada paraula.
 */
export function wordTimings(cue: Cue): Word[] {
  const tokens = cue.text.split(/\s+/).filter(Boolean);
  if (cue.words && cue.words.length === tokens.length) {
    return tokens.map((t, i) => ({ text: t, start: cue.words![i].start, end: cue.words![i].end }));
  }
  const total = tokens.reduce((n, t) => n + t.length, 0) || 1;
  const dur = Math.max(0.01, cue.end - cue.start);
  let t = cue.start;
  return tokens.map((text) => {
    const d = (text.length / total) * dur;
    const w = { text, start: t, end: t + d };
    t += d;
    return w;
  });
}

/** Divideix un subtítol en dos a la posició `at` del text. */
export function splitCue(cue: Cue, at: number): [Cue, Cue] | null {
  const left = cue.text.slice(0, at).trim();
  const right = cue.text.slice(at).trim();
  if (!left || !right) return null;
  const timings = wordTimings(cue);
  const leftCount = left.split(/\s+/).length;
  const rightCount = right.split(/\s+/).length;
  // Si el tall cau entre dues paraules senceres, tallem el temps entre elles.
  const aligned = leftCount + rightCount === timings.length;
  const mid = aligned
    ? (timings[leftCount - 1].end + timings[leftCount].start) / 2
    : cue.start + (cue.end - cue.start) * (at / cue.text.length);
  const lw = aligned ? timings.slice(0, leftCount) : undefined;
  const rw = aligned ? timings.slice(leftCount) : undefined;
  return [
    { id: newId(), start: cue.start, end: mid, text: left, words: lw },
    { id: newId(), start: mid, end: cue.end, text: right, words: rw },
  ];
}

/** Uneix dos subtítols seguits. */
export function mergeCues(a: Cue, b: Cue): Cue {
  return {
    id: newId(),
    start: Math.min(a.start, b.start),
    end: Math.max(a.end, b.end),
    text: `${a.text.trim()} ${b.text.trim()}`,
    words: [...wordTimings(a), ...wordTimings(b)],
  };
}

export function cueAt(cues: Cue[], time: number): Cue | undefined {
  return cues.find((c) => time >= c.start && time < c.end);
}
