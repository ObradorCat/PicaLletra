import { describe, expect, it, vi } from "vitest";

// Les fonts de next/font només funcionen dins de Next: aquí n'hi ha prou amb un nom.
vi.mock("../src/lib/fonts", () => {
  const f = { style: { fontFamily: "test" }, variable: "" };
  return {
    shrikhand: f, instrument: f, unbounded: f, inter: f, montserrat: f,
    anton: f, bebas: f, marker: f, serif: f, rounded: f,
  };
});

const { FONTS, PRESETS, sameLook } = await import("../src/lib/styles");

describe("estils ràpids", () => {
  it("cada estil es distingeix dels altres (així el panell marca el bo)", () => {
    for (const a of PRESETS) {
      const twins = PRESETS.filter((b) => sameLook(a.style, b.style));
      expect(twins.map((t) => t.id)).toEqual([a.id]);
    }
  });

  it("tenen ids únics i fonts que existeixen", () => {
    expect(new Set(PRESETS.map((p) => p.id)).size).toBe(PRESETS.length);
    for (const p of PRESETS) expect(FONTS[p.style.font]).toBeDefined();
  });

  it("canviar la mida o la posició no canvia l'estil", () => {
    const s = PRESETS[0].style;
    expect(sameLook(s, { ...s, size: s.size + 2, position: 10, x: 20 })).toBe(true);
    expect(sameLook(s, { ...s, reveal: "word" })).toBe(false);
  });
});
