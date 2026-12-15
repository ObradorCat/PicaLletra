/**
 * Efectes per paraula: animacions i emojis que salten.
 * Tot és funció pura del temps (com motion.ts), així la vista prèvia i el vídeo exportat
 * són idèntics fotograma a fotograma.
 */
import { fade, springFromRest } from "./motion";
import type { Cue, WordFx } from "./types";
import { setMark, wordTimings } from "./cues";

export const FX_OPTIONS: { key: WordFx; label: string; hint: string }[] = [
  { key: "bounce", label: "Bota", hint: "La paraula salta quan es diu" },
  { key: "shake", label: "Tremola", hint: "Tremola mentre es diu" },
  { key: "zoom", label: "Zoom", hint: "Entra gran i s'encongeix d'un cop" },
  { key: "glow", label: "Brilla", hint: "Fa llum quan es diu" },
  { key: "type", label: "Lletra a lletra", hint: "S'escriu lletra a lletra" },
];

/** Com es mou una paraula en un instant: desplaçament (en mides de lletra), gir, mida i llum. */
export interface FxState {
  dx: number;
  dy: number;
  rotate: number;
  scale: number;
  alpha: number;
  /** 0 a 1: quanta llum fa (efecte «Brilla»). */
  glow: number;
  /** Quantes lletres es veuen (efecte «Lletra a lletra»); si no hi és, totes. */
  chars?: number;
}

const REST: FxState = { dx: 0, dy: 0, rotate: 0, scale: 1, alpha: 1, glow: 0 };

/**
 * Estat de l'efecte `fx` a `s` segons de l'inici de la paraula (negatiu = encara no s'ha dit).
 * `dur` és el que dura la paraula; `seed` fa que dues paraules no tremolin igual.
 */
export function fxState(fx: WordFx | undefined, s: number, dur: number, length: number, seed = 0): FxState {
  if (!fx) return REST;
  switch (fx) {
    case "bounce": {
      if (s <= 0) return REST;
      // Dos o tres bots que es van apagant.
      const h = Math.exp(-3.2 * s) * Math.abs(Math.sin(9 * s));
      return { ...REST, dy: -0.75 * h, scale: 1 + 0.1 * h };
    }
    case "shake": {
      const span = Math.max(0.35, dur) + 0.15;
      if (s <= 0 || s > span) return REST;
      const amp = fade(s, 0.05) * (1 - fade(s - (span - 0.15), 0.15));
      return {
        ...REST,
        dx: 0.12 * amp * Math.sin(s * 58 + seed),
        dy: 0.07 * amp * Math.sin(s * 47 + seed * 2),
        rotate: 0.09 * amp * Math.sin(s * 39 + seed * 3),
      };
    }
    case "zoom": {
      if (s <= 0) return REST;
      const k = springFromRest(s, 380, 20);
      return { ...REST, scale: 1.9 - 0.9 * k, alpha: fade(s, 0.06) };
    }
    case "glow": {
      if (s <= 0) return REST;
      const pulse = 0.75 + 0.25 * Math.cos(s * 7);
      return { ...REST, glow: fade(s, 0.12) * pulse, scale: 1 + 0.05 * (1 - fade(s - 0.15, 0.3)) * fade(s, 0.08) };
    }
    case "type": {
      const total = Math.min(Math.max(dur * 0.9, 0.2), 0.7);
      const chars = s <= 0 ? 0 : Math.min(length, Math.ceil((s / total) * length));
      return { ...REST, chars };
    }
  }
}

/* ---------------- Emojis que salten ---------------- */

/** Quant dura la ruixada d'emojis, en segons. */
export const BURST_TIME = 1.5;
const PARTICLES = 6;

export interface EmojiParticle {
  x: number;
  y: number;
  size: number;
  rotate: number;
  alpha: number;
}

/**
 * On és cada emoji de la ruixada a `s` segons de començar la paraula.
 * Surten de damunt la paraula cap amunt, en ventall, i cauen una mica i s'esvaeixen.
 * `unit` és la mida de la lletra en píxels.
 */
export function emojiBurst(s: number, cx: number, cy: number, unit: number, seed: number): EmojiParticle[] {
  if (s <= 0 || s >= BURST_TIME) return [];
  const out: EmojiParticle[] = [];
  const rand = mulberry(Math.floor(seed * 9973) + 1);
  for (let i = 0; i < PARTICLES; i++) {
    const spread = (i / (PARTICLES - 1) - 0.5) * 2; // -1 a 1
    const angle = -Math.PI / 2 + spread * 0.95 + (rand() - 0.5) * 0.35;
    const speed = unit * (4.6 + rand() * 2.2);
    const delay = i % 2 ? 0.06 * rand() : 0.03 * rand();
    const t = s - delay;
    if (t <= 0) continue;
    const gravity = unit * 6;
    const x = cx + Math.cos(angle) * speed * t;
    const y = cy + Math.sin(angle) * speed * t + 0.5 * gravity * t * t;
    const grow = springFromRest(t, 520, 22);
    const size = unit * (1.05 + rand() * 0.45) * grow;
    const rotate = (rand() - 0.5) * 0.9 * t * 2 + spread * 0.25;
    const alpha = 1 - fade(t - (BURST_TIME - 0.55), 0.5);
    out.push({ x, y, size, rotate, alpha });
  }
  return out;
}

export const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';

/** Petit generador pseudoaleatori amb llavor, perquè el mateix instant doni sempre el mateix. */
function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------------- Emojis suggerits ---------------- */

const DICT: Record<string, string> = {};
function add(emoji: string, words: string) {
  for (const w of words.split(" ")) DICT[normalize(w)] = emoji;
}
add("👋", "hola holaa holaaa adeu adeeeu adeu-siau ciao chao bondia bonvespre bonanit");
add("🙏", "gracies merci");
add("🔥", "foc cremant brutal bestial");
add("❤️", "amor estimo estimem cor carinyo enamorat enamorada");
add("😂", "haha hahaha jaja riure riu rient broma");
add("😄", "feliç felic content contenta alegria");
add("😢", "trist trista plorar plora llàgrimes");
add("😱", "por espant terror");
add("🤯", "increible al·lucinant alucinant flipant flipo boig");
add("😮", "uau wow ostres hala");
add("💰", "diners euros pasta calers preu barat car");
add("🎉", "festa celebrar celebrem felicitats enhorabona sorpresa");
add("🎂", "aniversari pastis");
add("☀️", "sol estiu");
add("🌧️", "pluja plou");
add("❄️", "neu fred hivern");
add("🌊", "mar onades");
add("🏖️", "platja vacances");
add("⛰️", "muntanya muntanyes cim");
add("🏠", "casa");
add("🚗", "cotxe");
add("✈️", "viatge viatjar avio");
add("🐶", "gos gossos");
add("🐱", "gat gats");
add("💡", "idea idees truc consell");
add("⚠️", "compte atencio alerta perill");
add("❗", "important");
add("🤫", "secret");
add("⏰", "rellotge");
add("⚡", "rapid rapida rapidament");
add("💪", "força forca forts entrenar gimnas");
add("⚽", "gol futbol");
add("🏆", "guanyar guanyat campio campions premi");
add("⭐", "estrella");
add("👑", "rei reina");
add("😴", "dormir son cansat cansada");
add("❓", "pregunta preguntes");
add("📚", "llibre llibres estudiar");
add("💻", "ordinador");
add("📱", "mobil");
add("🎬", "video videos");
add("📸", "foto fotos");
add("🎵", "musica cançó canço");
add("😋", "boníssim bonissim deliciós delicios menjar");
add("🍕", "pizza");
add("☕", "cafe");
add("🍷", "vi");
add("🍺", "cervesa");
add("🍅", "tomaquet");
add("🎄", "nadal");
add("🎁", "regal regals");
add("👌", "perfecte ok d'acord");
add("🥵", "calor");
add("💀", "mort morta");
add("🙌", "som-hi vinga endavant");

/** Treu accents, majúscules, signes i apòstrofs del davant (l', d', t'…). */
function normalize(word: string): string {
  return word
    .toLocaleLowerCase("ca")
    .replace(/^[«"“'(¿¡]+|[»"”')?!.,;:…]+$/g, "")
    .replace(/^(l|d|s|t|m|n)['’]/, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[·.]/g, "");
}

/** Emoji que encaixa amb la paraula, si en trobem un. */
export function suggestEmoji(word: string): string | undefined {
  const w = normalize(word);
  if (!w) return undefined;
  return DICT[w];
}

/** Emojis per triar a mà, a més del suggerit. */
export const EMOJI_PICKS = ["👋", "🔥", "❤️", "😂", "🤯", "🎉", "💡", "💰", "✨", "👀", "💪", "😱"];

/**
 * Posa emojis sols a tot el vídeo: com a molt un per subtítol, a la paraula on encaixa.
 * No toca les paraules que ja tenen emoji. Torna els subtítols nous i quants n'ha posat.
 */
export function autoEmojis(cues: Cue[]): { cues: Cue[]; added: number } {
  let added = 0;
  const next = cues.map((cue) => {
    const words = wordTimings(cue);
    if (words.some((_, i) => cue.marks?.[i]?.emoji)) return cue;
    const i = words.findIndex((w) => suggestEmoji(w.text));
    if (i < 0) return cue;
    added++;
    return setMark(cue, i, { ...(cue.marks?.[i] ?? {}), emoji: suggestEmoji(words[i].text) });
  });
  return { cues: next, added };
}

/** Treu tots els emojis del vídeo (les altres marques es queden). */
export function clearEmojis(cues: Cue[]): Cue[] {
  return cues.map((cue) => {
    let c = cue;
    for (const [k, m] of Object.entries(cue.marks ?? {})) {
      if (m.emoji) c = setMark(c, Number(k), { ...m, emoji: undefined });
    }
    return c;
  });
}

export function countEmojis(cues: Cue[]): number {
  return cues.reduce((n, c) => n + Object.values(c.marks ?? {}).filter((m) => m.emoji).length, 0);
}
