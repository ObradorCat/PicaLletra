import { describe, expect, it } from "vitest";
import { fade, springFromRest } from "../src/lib/motion";

describe("moviment", () => {
  it("la molla surt de 0 sense salt i arriba a 1", () => {
    expect(springFromRest(0)).toBe(0);
    expect(springFromRest(-1)).toBe(0);
    // El primer fotograma a 120 FPS gairebé no s'ha mogut (velocitat inicial zero).
    expect(springFromRest(1 / 120)).toBeLessThan(0.02);
    expect(Math.abs(springFromRest(2) - 1)).toBeLessThan(0.001);
  });

  it("la molla «salt» passa una mica d'1, però poc", () => {
    let max = 0;
    for (let t = 0; t < 1; t += 1 / 240) max = Math.max(max, springFromRest(t));
    expect(max).toBeGreaterThan(1);
    expect(max).toBeLessThan(1.2);
  });

  it("amb amortiment crític no rebota", () => {
    for (let t = 0; t < 1; t += 1 / 240) expect(springFromRest(t, 520, 60)).toBeLessThanOrEqual(1);
  });

  it("el fos va de 0 a 1", () => {
    expect(fade(0, 0.1)).toBe(0);
    expect(fade(0.05, 0.1)).toBeCloseTo(0.5);
    expect(fade(0.2, 0.1)).toBe(1);
  });

  it("dóna el mateix valor cridat en qualsevol ordre", () => {
    const a = springFromRest(0.3);
    springFromRest(0.9);
    expect(springFromRest(0.3)).toBe(a);
  });
});
