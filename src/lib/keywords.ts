/**
 * Paraules clau automàtiques: tria la paraula important de cada frase i la destaca.
 * Es fa al dispositiu, a l'instant i sense servidor, amb unes regles senzilles:
 * fora paraules buides («el», «que», «molt»…), i punts a favor de les paraules llargues,
 * les que porten emoji, les que acaben amb «!» i els noms propis.
 */
import { setMark, wordTimings } from "./cues";
import { suggestEmoji } from "./effects";
import type { Cue, WordMark } from "./types";

const STOP = new Set(
  (
    "a al als amb aquest aquesta aquests aquestes aquell aquella aquells aquelles aqui alla així aixi " +
    "ara abans despres després ja encara també tambe nomes només molt molta molts moltes mes més menys " +
    "tot tota tots totes res algun alguna alguns algunes cap cada altre altra altres mateix mateixa " +
    "el la els les l lo un una uns unes en de del dels d per pel pels per a sobre sota entre sense fins cap " +
    "i o ni pero però que qui què com quan on perque perquè si sí no doncs bé be ben " +
    "jo tu ell ella nosaltres vosaltres ells elles em et es se ens us li hi ho me te nos vos " +
    "meu meva meus meves teu teva seu seva seus seves nostre nostra vostre vostra " +
    "es és son són era eren sera serà ser estar esta està estan estic estem soc som sou " +
    "he has ha hem heu han havia haver fer fa faig fem feu fan fet " +
    "vaig vas va vam vau van anar anem vinc ve venir pot puc podem poden " +
    "aixo això allo allò ok eh doncs vale bueno"
  ).split(" "),
);

function norm(word: string): string {
  return word
    .toLocaleLowerCase("ca")
    .replace(/^[«"“'(¿¡]+|[»"”')?!.,;:…]+$/g, "")
    .replace(/^(l|d|s|t|m|n)['’]/, "");
}

/** Quant d'important sembla una paraula dins la frase (0 = gens). */
export function keywordScore(word: string, index: number): number {
  const w = norm(word);
  const plain = w.normalize("NFD").replace(/[̀-ͯ]/g, "");
  if (w.length < 3 || STOP.has(w) || STOP.has(plain) || /^\d/.test(w)) return 0;
  let score = Math.min([...w].length, 10);
  if (suggestEmoji(word)) score += 4;
  if (/!["»”)]?$/.test(word)) score += 3;
  if (index > 0 && /^\p{Lu}/u.test(word.replace(/^[«"“'(¿¡]+/, ""))) score += 2;
  return score;
}

/** La posició de la paraula clau del subtítol, o -1 si no n'hi ha cap de prou clara. */
export function pickKeyword(cue: Cue): number {
  let best = -1;
  let bestScore = 4;
  wordTimings(cue).forEach((w, i) => {
    const s = keywordScore(w.text, i);
    if (s >= bestScore && s > 4) {
      best = i;
      bestScore = s;
    }
  });
  return best;
}

/**
 * Destaca la paraula clau de cada subtítol. No toca els subtítols on ja has marcat alguna paraula.
 * Les marques que posa porten `auto`, així es poden treure totes sense tocar les teves.
 */
export function autoKeywords(cues: Cue[], look: Omit<WordMark, "auto">): { cues: Cue[]; added: number } {
  let added = 0;
  const next = cues.map((cue) => {
    // Si ja has destacat alguna paraula a mà (mida, color o efecte), aquest subtítol és teu.
    if (Object.values(cue.marks ?? {}).some((m) => !m.auto && (m.scale || m.color || m.fx))) return cue;
    const i = pickKeyword(cue);
    if (i < 0) return cue;
    // Si ja n'hi havia una d'automàtica (p. ex. d'abans), la canviem per la nova.
    let c = clearKeywords([cue])[0];
    c = setMark(c, i, { ...(c.marks?.[i] ?? {}), ...look, auto: true });
    added++;
    return c;
  });
  return { cues: next, added };
}

/** Treu les paraules clau posades automàticament (les que has marcat tu es queden). */
export function clearKeywords(cues: Cue[]): Cue[] {
  return cues.map((cue) => {
    let c = cue;
    for (const [k, m] of Object.entries(cue.marks ?? {})) {
      if (m.auto) c = setMark(c, Number(k), m.emoji ? { emoji: m.emoji } : null);
    }
    return c;
  });
}

export function countKeywords(cues: Cue[]): number {
  return cues.reduce((n, c) => n + Object.values(c.marks ?? {}).filter((m) => m.auto).length, 0);
}
