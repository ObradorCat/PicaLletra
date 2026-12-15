import { describe, expect, it } from "vitest";
import { outputSize } from "../src/lib/videoSize";

describe("outputSize", () => {
  it("deixa igual un vídeo vertical 1080x1920", () => {
    expect(outputSize(1080, 1920)).toEqual({ width: 1080, height: 1920 });
  });
  it("redueix un 4K a 1920 pel costat llarg", () => {
    expect(outputSize(3840, 2160)).toEqual({ width: 1920, height: 1080 });
  });
  it("sempre dona mides parelles", () => {
    const { width, height } = outputSize(1281, 719);
    expect(width % 2).toBe(0);
    expect(height % 2).toBe(0);
  });
});
