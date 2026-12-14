import { describe, expect, it } from "vitest";
import { buildCuesFromWords, mergeCues, splitCue, wordTimings } from "../src/lib/cues";
import { parseSubtitles, toSRT, toVTT } from "../src/lib/subtitles";
import { formatShort, formatSrtTime, parseShort } from "../src/lib/time";
import type { Word } from "../src/lib/types";

const words = (text: string, step = 0.3): Word[] =>
  text.split(" ").map((t, i) => ({ text: t, start: i * step, end: i * step + step * 0.9 }));

describe("temps", () => {
  it("formata i llegeix temps", () => {
    expect(formatSrtTime(3661.5)).toBe("01:01:01,500");
    expect(formatShort(75.5)).toBe("01:15.5");
    expect(parseShort("01:15.5")).toBeCloseTo(75.5);
    expect(parseShort("75,5")).toBeCloseTo(75.5);
    expect(parseShort("hola")).toBeNull();
  });
});

describe("tallar en subtítols", () => {
  it("respecta el màxim de paraules", () => {
    const cues = buildCuesFromWords(words("u dos tres quatre cinc sis set vuit nou"), { maxWords: 4 });
    expect(cues.map((c) => c.text)).toEqual(["u dos tres quatre", "cinc sis set vuit", "nou"]);
  });

  it("talla al final de frase i en els silencis", () => {
    const w = words("Bon dia. Com anem avui");
    w[4] = { ...w[4], start: 3, end: 3.3 };
    const cues = buildCuesFromWords(w, { maxWords: 6 });
    expect(cues.map((c) => c.text)).toEqual(["Bon dia.", "Com anem", "avui"]);
  });

  it("no fa que un subtítol trepitgi el següent", () => {
    const cues = buildCuesFromWords(words("a b c d e f", 0.5), { maxWords: 2 });
    for (let i = 0; i < cues.length - 1; i++) expect(cues[i].end).toBeLessThanOrEqual(cues[i + 1].start);
  });
});

describe("editar", () => {
  const [cue] = buildCuesFromWords(words("hola què tal anem"), { maxWords: 4 });

  it("divideix entre paraules i manté els temps", () => {
    const parts = splitCue(cue, "hola què".length)!;
    expect(parts[0].text).toBe("hola què");
    expect(parts[1].text).toBe("tal anem");
    expect(parts[0].end).toBeCloseTo(parts[1].start);
    expect(parts[1].words?.[0].start).toBeCloseTo(0.6);
  });

  it("uneix dos subtítols", () => {
    const [a, b] = splitCue(cue, 4)!;
    const m = mergeCues(a, b);
    expect(m.text).toBe("hola què tal anem");
    expect(m.start).toBe(cue.start);
  });

  it("reparteix el temps si el text s'ha editat", () => {
    const t = wordTimings({ ...cue, text: "hola bona gent", words: cue.words });
    expect(t).toHaveLength(3);
    expect(t[0].start).toBe(cue.start);
    expect(t[2].end).toBeCloseTo(cue.end);
  });
});

describe("SRT i VTT", () => {
  it("exporta i torna a importar", () => {
    const cues = buildCuesFromWords(words("Bon dia a tothom. Avui fem subtítols"), { maxWords: 3 });
    const srt = toSRT(cues);
    expect(srt.startsWith("1\n00:00:00,000 --> ")).toBe(true);
    const back = parseSubtitles(srt);
    expect(back.map((c) => c.text)).toEqual(cues.map((c) => c.text));
    expect(back[1].start).toBeCloseTo(cues[1].start, 2);
    expect(toVTT(cues).startsWith("WEBVTT")).toBe(true);
    expect(parseSubtitles(toVTT(cues))).toHaveLength(cues.length);
  });
});
