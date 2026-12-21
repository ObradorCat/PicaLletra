/** Una paraula amb el seu temps (en segons). */
export interface Word {
  text: string;
  start: number;
  end: number;
}

/** Un subtítol: un tros de text que es veu entre `start` i `end` (segons). */
export interface Cue {
  id: string;
  start: number;
  end: number;
  text: string;
  /** Temps de cada paraula, si el model els ha donat. */
  words?: Word[];
  /** Paraules destacades a mà, per posició dins del text (0 = la primera). */
  marks?: Record<number, WordMark>;
}

/** Com es destaca una paraula concreta: més gran, d'un altre color, o totes dues. */
export interface WordMark {
  /** Multiplica la mida de la lletra (1 = igual). */
  scale?: number;
  color?: string;
  /** Animació de la paraula quan es diu. */
  fx?: WordFx;
  /** Emoji que salta de la paraula quan es diu. */
  emoji?: string;
  /** La va posar «Paraules clau automàtiques» (es pot treure de cop). */
  auto?: boolean;
}

/** Animacions per paraula: bota, tremola, zoom, brilla, lletra a lletra. */
export type WordFx = "bounce" | "shake" | "zoom" | "glow" | "type";

export type FontKey =
  | "shrikhand"
  | "instrument"
  | "unbounded"
  | "inter"
  | "montserrat"
  | "anton"
  | "bebas"
  | "marker";

export type HighlightMode = "none" | "color" | "box" | "pop";
export type BackgroundMode = "none" | "box";

export interface SubtitleStyle {
  font: FontKey;
  /** Mida de la lletra, en % de l'alçada del vídeo. */
  size: number;
  uppercase: boolean;
  color: string;
  /** Com es marca la paraula que s'està dient. */
  highlight: HighlightMode;
  highlightColor: string;
  outlineColor: string;
  /** Gruix del contorn, en % de la mida de la lletra. */
  outline: number;
  shadow: boolean;
  background: BackgroundMode;
  backgroundColor: string;
  backgroundOpacity: number;
  /** Posició vertical del centre del text, en % des de dalt. */
  position: number;
  /** Posició horitzontal del centre del text, en % des de l'esquerra (si no hi és, 50). */
  x?: number;
  /** Paraules màximes per subtítol en tallar automàticament. */
  maxWords: number;
}
