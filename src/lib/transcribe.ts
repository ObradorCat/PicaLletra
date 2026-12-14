import { encodeWav, extractAudio, splitOnSilence } from "./audio";
import type { Usage } from "./plans";
import type { Word } from "./types";

export type TranscribeStage =
  | { stage: "audio" }
  | { stage: "transcribing"; done: number; total: number };

export class NoKeyError extends Error {}
/** Cal entrar al compte per transcriure. */
export class LoginRequiredError extends Error {}
/** S'han acabat els minuts del mes. */
export class LimitReachedError extends Error {}

export interface TranscribeOptions {
  vocabulary?: string;
  /** Token de la sessió, si la persona ha entrat. */
  token?: string;
  /** Es crida amb els minuts actualitzats després de cada tros. */
  onUsage?: (u: Usage) => void;
}

/**
 * Transcriu un vídeo en català:
 * 1. treu l'àudio al navegador,
 * 2. el talla en trossos d'~1 minut,
 * 3. envia cada tros al servidor i ajunta les paraules.
 */
export async function transcribeFile(
  file: Blob,
  onProgress: (s: TranscribeStage) => void,
  { vocabulary = "", token, onUsage }: TranscribeOptions = {},
): Promise<Word[]> {
  onProgress({ stage: "audio" });
  const samples = await extractAudio(file);
  const chunks = splitOnSilence(samples);
  const words: Word[] = [];
  const job = crypto.randomUUID();
  let done = 0;
  onProgress({ stage: "transcribing", done, total: chunks.length });

  // Fem com a màxim 3 trossos alhora.
  const results: Word[][] = new Array(chunks.length);
  let next = 0;
  let failed = false;
  const worker = async () => {
    while (next < chunks.length && !failed) {
      const i = next++;
      const chunk = chunks[i];
      const form = new FormData();
      form.append("file", encodeWav(chunk.samples), "audio.wav");
      form.append("job", job);
      // Una pista de context ajuda Whisper a mantenir el català i els noms propis.
      form.append("prompt", `Transcripció en català. ${vocabulary}`.trim());
      const res = await fetch("/api/transcribe", {
        method: "POST",
        body: form,
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) failed = true;
      if (res.status === 501) throw new NoKeyError(data.message);
      if (res.status === 401) throw new LoginRequiredError(data.message);
      if (res.status === 402) throw new LimitReachedError(data.message);
      if (res.status === 403) throw new Error(data.message ?? "Aquest compte està blocat.");
      if (data.usage) onUsage?.(data.usage as Usage);
      if (!res.ok) throw new Error(data.message ?? "No s'ha pogut transcriure.");
      results[i] = (data.words as Word[]).map((w) => ({
        text: w.text,
        start: w.start + chunk.offset,
        end: w.end + chunk.offset,
      }));
      done++;
      onProgress({ stage: "transcribing", done, total: chunks.length });
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  for (const r of results) words.push(...r);
  return words;
}
