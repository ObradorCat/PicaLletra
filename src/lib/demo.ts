import { buildCuesFromWords } from "./cues";
import type { Cue, Word } from "./types";

const TEXT =
  "Bon dia a tothom! Avui us ensenyo com poso subtítols en català als meus vídeos en un moment. " +
  "Primer pujo el vídeo, després el reviso i el deixo ben bonic. I a publicar!";

/** Subtítols d'exemple per provar l'editor quan la transcripció no està activada. */
export function demoCues(duration: number, maxWords: number): Cue[] {
  const tokens = TEXT.split(" ");
  const total = Math.min(duration || 20, tokens.length * 0.42);
  const step = total / tokens.length;
  const words: Word[] = tokens.map((t, i) => ({ text: t, start: i * step, end: (i + 0.9) * step }));
  return buildCuesFromWords(words, { maxWords });
}
