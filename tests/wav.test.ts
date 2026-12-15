import { describe, expect, it } from "vitest";
import { wavDurationSeconds } from "../src/lib/wav";

function wav(samples: number, sampleRate = 16000, headerSamples = samples): ArrayBuffer {
  const buf = new ArrayBuffer(44 + samples * 2);
  const v = new DataView(buf);
  const w = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF");
  v.setUint32(4, 36 + headerSamples * 2, true);
  w(8, "WAVE");
  w(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  w(36, "data");
  v.setUint32(40, headerSamples * 2, true);
  return buf;
}

describe("wavDurationSeconds", () => {
  it("calcula la durada d'un WAV PCM", () => {
    expect(wavDurationSeconds(wav(16000 * 60))).toBeCloseTo(60);
  });
  it("es fia dels bytes reals, no de la capçalera", () => {
    expect(wavDurationSeconds(wav(16000 * 30, 16000, 10))).toBeCloseTo(30);
  });
  it("rebutja fitxers que no són WAV", () => {
    expect(wavDurationSeconds(new TextEncoder().encode("hola, això no és un wav, ni de lluny!!!!!!!!!!").buffer)).toBeNull();
  });
  it("rebutja freqüències estranyes", () => {
    expect(wavDurationSeconds(wav(100, 1))).toBeNull();
  });
});

import { supabaseBaseUrl } from "../src/lib/supabaseUrl";
describe("supabaseBaseUrl", () => {
  it("treu /rest/v1/ i barres del final", () => {
    expect(supabaseBaseUrl("https://abc.supabase.co/rest/v1/")).toBe("https://abc.supabase.co");
    expect(supabaseBaseUrl(" https://abc.supabase.co/ ")).toBe("https://abc.supabase.co");
    expect(supabaseBaseUrl("")).toBeUndefined();
  });
});
