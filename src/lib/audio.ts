/**
 * Tot això passa al navegador: traiem l'àudio del vídeo, el passem a
 * 16 kHz mono (el que fa servir Whisper) i el tallem en trossos petits
 * per enviar-los a transcriure.
 */

export const SAMPLE_RATE = 16_000;

export interface AudioChunk {
  /** Segon del vídeo on comença el tros. */
  offset: number;
  samples: Float32Array;
}

/** Llegeix l'àudio d'un fitxer de vídeo o àudio i el torna a 16 kHz mono. */
export async function extractAudio(file: Blob): Promise<Float32Array> {
  const data = await file.arrayBuffer();
  const Ctx: typeof AudioContext =
    window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new Ctx();
  let decoded: AudioBuffer;
  try {
    decoded = await ctx.decodeAudioData(data);
  } finally {
    void ctx.close();
  }
  const length = Math.ceil(decoded.duration * SAMPLE_RATE);
  if (length === 0) return new Float32Array(0);
  const offline = new OfflineAudioContext(1, length, SAMPLE_RATE);
  const src = offline.createBufferSource();
  src.buffer = decoded;
  src.connect(offline.destination);
  src.start();
  const rendered = await offline.startRendering();
  return rendered.getChannelData(0);
}

/**
 * Talla l'àudio en trossos d'uns `target` segons, buscant el moment més
 * silenciós a prop de cada tall perquè no es partisquin paraules.
 */
export function splitOnSilence(
  samples: Float32Array,
  target = 60,
  window = 15,
): AudioChunk[] {
  const sr = SAMPLE_RATE;
  const chunks: AudioChunk[] = [];
  const frame = Math.round(sr * 0.02); // 20 ms
  let start = 0;
  while (start < samples.length) {
    const remaining = samples.length - start;
    if (remaining <= (target + window) * sr) {
      chunks.push({ offset: start / sr, samples: samples.subarray(start) });
      break;
    }
    const from = start + (target - window) * sr;
    const to = start + (target + window) * sr;
    let bestPos = start + target * sr;
    let bestEnergy = Infinity;
    // Mirem finestres de 0,2 s (10 marcs) i triem la més silenciosa.
    for (let pos = from; pos + frame * 10 < to; pos += frame) {
      let e = 0;
      for (let i = pos; i < pos + frame * 10; i += 4) e += samples[i] * samples[i];
      if (e < bestEnergy) {
        bestEnergy = e;
        bestPos = pos + frame * 5;
      }
    }
    chunks.push({ offset: start / sr, samples: samples.subarray(start, bestPos) });
    start = bestPos;
  }
  return chunks;
}

/** Converteix mostres a un fitxer WAV de 16 bits. */
export function encodeWav(samples: Float32Array, sampleRate = SAMPLE_RATE): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const write = (o: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(o + i, s.charCodeAt(i));
  };
  write(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  write(8, "WAVE");
  write(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  write(36, "data");
  view.setUint32(40, samples.length * 2, true);
  let o = 44;
  for (let i = 0; i < samples.length; i++, o += 2) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buffer], { type: "audio/wav" });
}
