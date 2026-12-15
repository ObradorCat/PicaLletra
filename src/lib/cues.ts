import type { Cue, Word, WordMark } from "./types";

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
  // Les marques van per posició global de paraula, així no es perden en tornar a tallar.
  const globalMarks: (WordMark | undefined)[] = cues.flatMap((c) => wordTimings(c).map((_, i) => c.marks?.[i]));
  const rebuilt = buildCuesFromWords(words, { maxWords });
  let offset = 0;
  for (const cue of rebuilt) {
    const count = cue.words?.length ?? 0;
    const marks = collectMarks(globalMarks.slice(offset, offset + count));
    if (marks) cue.marks = marks;
    offset += count;
  }
  return rebuilt;
}

function collectMarks(list: (WordMark | undefined)[]): Record<number, WordMark> | undefined {
  const out: Record<number, WordMark> = {};
  list.forEach((m, i) => {
    if (m) out[i] = m;
  });
  return Object.keys(out).length ? out : undefined;
}

function tokens(text: string) {
  return text.split(/\s+/).filter(Boolean);
}

const norm = (t: string) => t.toLocaleLowerCase("ca").replace(/[^\p{L}\p{N}]/gu, "");

/**
 * Quan s'edita el text d'un subtítol, les paraules marcades han de seguir
 * a la mateixa paraula encara que se n'afegeixin o se n'esborrin d'altres.
 */
export function remapMarks(
  oldText: string,
  newText: string,
  marks: Record<number, WordMark> | undefined,
): Record<number, WordMark> | undefined {
  if (!marks || !Object.keys(marks).length) return undefined;
  const a = tokens(oldText);
  const b = tokens(newText);
  if (a.length === b.length) return marks;
  let prefix = 0;
  while (prefix < a.length && prefix < b.length && a[prefix] === b[prefix]) prefix++;
  let suffix = 0;
  while (
    suffix < a.length - prefix &&
    suffix < b.length - prefix &&
    a[a.length - 1 - suffix] === b[b.length - 1 - suffix]
  )
    suffix++;
  const out: Record<number, WordMark> = {};
  for (const [key, mark] of Object.entries(marks)) {
    const i = Number(key);
    let j = -1;
    if (i < prefix) j = i;
    else if (i >= a.length - suffix) j = b.length - (a.length - i);
    else {
      // Paraula del tros canviat: busquem la mateixa paraula més a prop.
      const target = norm(a[i] ?? "");
      let best = Infinity;
      b.forEach((t, k) => {
        if (target && norm(t) === target && Math.abs(k - i) < best && !(k in out)) {
          best = Math.abs(k - i);
          j = k;
        }
      });
    }
    if (j >= 0 && j < b.length) out[j] = mark;
  }
  return Object.keys(out).length ? out : undefined;
}

/** Posa, canvia o treu la marca d'una paraula. */
export function setMark(cue: Cue, index: number, mark: WordMark | null): Cue {
  const marks = { ...(cue.marks ?? {}) };
  const m: WordMark = {};
  if (mark?.scale && mark.scale !== 1) m.scale = mark.scale;
  if (mark?.color) m.color = mark.color;
  if (mark?.fx) m.fx = mark.fx;
  if (mark?.emoji) m.emoji = mark.emoji;
  if (mark?.auto && Object.keys(m).length) m.auto = true;
  if (Object.keys(m).length) marks[index] = m;
  else delete marks[index];
  if (Object.keys(marks).length) return { ...cue, marks };
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { marks: _gone, ...rest } = cue;
  return rest;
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
  // Les marques de la dreta compten des del final, per si el tall parteix una paraula.
  const shift = timings.length - rightCount;
  const lm: (WordMark | undefined)[] = [];
  const rm: (WordMark | undefined)[] = [];
  for (const [key, mark] of Object.entries(cue.marks ?? {})) {
    const i = Number(key);
    if (i < leftCount) lm[i] = mark;
    if (i >= shift) rm[i - shift] = mark;
  }
  const a: Cue = { id: newId(), start: cue.start, end: mid, text: left, words: lw };
  const b: Cue = { id: newId(), start: mid, end: cue.end, text: right, words: rw };
  const am = collectMarks(lm);
  const bm = collectMarks(rm);
  if (am) a.marks = am;
  if (bm) b.marks = bm;
  return [a, b];
}

/** Uneix dos subtítols seguits. */
export function mergeCues(a: Cue, b: Cue): Cue {
  const aWords = wordTimings(a);
  const merged: Cue = {
    id: newId(),
    start: Math.min(a.start, b.start),
    end: Math.max(a.end, b.end),
    text: `${a.text.trim()} ${b.text.trim()}`,
    words: [...aWords, ...wordTimings(b)],
  };
  const marks = collectMarks([
    ...aWords.map((_, i) => a.marks?.[i]),
    ...wordTimings(b).map((_, i) => b.marks?.[i]),
  ]);
  if (marks) merged.marks = marks;
  return merged;
}

export function cueAt(cues: Cue[], time: number): Cue | undefined {
  return cues.find((c) => time >= c.start && time < c.end);
}
