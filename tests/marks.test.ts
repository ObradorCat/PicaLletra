import { describe, expect, it } from "vitest";
import { mergeCues, regroupCues, remapMarks, setMark, splitCue } from "../src/lib/cues";
import type { Cue } from "../src/lib/types";

const gran = { scale: 1.4 };
const groc = { color: "#FFC531" };

function cue(text: string, marks?: Cue["marks"]): Cue {
  const words = text.split(" ").map((t, i) => ({ text: t, start: i, end: i + 1 }));
  return { id: "x", start: 0, end: words.length, text, words, marks };
}

describe("paraules destacades", () => {
  it("segueixen la paraula quan se n'afegeix una abans", () => {
    expect(remapMarks("hola bon dia", "ei hola bon dia", { 2: gran })).toEqual({ 3: gran });
  });

  it("es perden si s'esborra la paraula marcada", () => {
    expect(remapMarks("hola bon dia", "hola dia", { 1: gran })).toBeUndefined();
  });

  it("es mantenen si només es corregeix una lletra", () => {
    expect(remapMarks("hola bom dia", "hola bon dia", { 1: groc })).toEqual({ 1: groc });
  });

  it("setMark treu la marca quan torna a normal", () => {
    const c = setMark(cue("hola bon dia"), 0, gran);
    expect(c.marks).toEqual({ 0: gran });
    expect(setMark(c, 0, { scale: 1 }).marks).toBeUndefined();
  });

  it("dividir i unir conserva les marques", () => {
    const c = cue("un dos tres quatre", { 0: gran, 3: groc });
    const [a, b] = splitCue(c, "un dos".length)!;
    expect(a.marks).toEqual({ 0: gran });
    expect(b.marks).toEqual({ 1: groc });
    expect(mergeCues(a, b).marks).toEqual({ 0: gran, 3: groc });
  });

  it("tornar a tallar conserva les marques", () => {
    const c = cue("un dos tres quatre", { 2: gran });
    const out = regroupCues([c], 2);
    expect(out).toHaveLength(2);
    expect(out[0].marks).toBeUndefined();
    expect(out[1].marks).toEqual({ 0: gran });
  });
});
