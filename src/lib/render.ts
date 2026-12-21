import { FONTS } from "./styles";
import { wordTimings } from "./cues";
import { fade, springFromRest } from "./motion";
import { EMOJI_FONT, emojiBurst, fxState } from "./effects";
import type { Cue, SubtitleStyle } from "./types";

/** Rectangle en píxels del canvas. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** On ha quedat dibuixat el subtítol: tot el bloc i cada paraula (per poder-hi clicar). */
export interface SubtitleLayout {
  box: Box;
  words: (Box & { index: number })[];
}

/** Mida extra per a les paraules marcades com a «més grans», si no se'n diu cap altra. */
export const MARK_SCALE = 1.4;

/**
 * Dibuixa el subtítol que toca en un `canvas`.
 * Es fa servir igual per a la vista prèvia i per a l'exportació,
 * així el que veus és exactament el que s'exporta.
 * Torna on ha quedat cada cosa, perquè l'editor pugui moure'l i triar paraules.
 */
export function drawSubtitle(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  cue: Cue | undefined,
  time: number,
  style: SubtitleStyle,
  options: { measureOnly?: boolean } = {},
): SubtitleLayout | null {
  if (!cue || !cue.text.trim()) return null;
  const font = FONTS[style.font];
  const fontSize = (style.size / 100) * height;
  const fontCss = `${font.weight} ${fontSize}px ${font.family}`;
  ctx.save();
  ctx.font = fontCss;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.lineJoin = "round";

  const words = wordTimings(cue).map((w, i) => ({
    ...w,
    text: style.uppercase ? w.text.toLocaleUpperCase("ca") : w.text,
    mark: cue.marks?.[i],
  }));
  let active = -1;
  for (let i = 0; i < words.length; i++) if (time >= words[i].start) active = i;

  // Repartim les paraules en línies que càpiguen.
  const maxWidth = width * 0.86;
  const space = ctx.measureText(" ").width;
  // Amb l'efecte «salt» la paraula es fa més gran: li reservem lloc.
  const POP = 1.14;
  const reserve = style.highlight === "pop" ? POP : 1;
  const measured = words.map((w, index) => {
    const base = ctx.measureText(w.text).width * reserve;
    // Una paraula molt gran no pot sortir del vídeo: si no hi cap, l'encongim fins que hi càpiga.
    const markScale = Math.max(0.2, Math.min(w.mark?.scale ?? 1, maxWidth / Math.max(1, base)));
    return { ...w, index, markScale, width: base * markScale };
  });
  const lines: (typeof measured)[] = [];
  let line: typeof measured = [];
  let lineWidth = 0;
  for (const w of measured) {
    const extra = line.length ? space + w.width : w.width;
    if (line.length && lineWidth + extra > maxWidth) {
      lines.push(line);
      line = [];
      lineWidth = 0;
    }
    lineWidth += line.length ? space + w.width : w.width;
    line.push(w);
  }
  if (line.length) lines.push(line);

  // Cada línia és tan alta com la paraula més gran que porta.
  const baseLine = fontSize * 1.22;
  const lineHeights = lines.map((ln) => baseLine * Math.max(1, ...ln.map((w) => w.markScale)));
  const lineWidths = lines.map((ln) => ln.reduce((n, w, i) => n + w.width + (i ? space : 0), 0));
  const blockHeight = lineHeights.reduce((a, b) => a + b, 0);
  const blockWidth = Math.max(...lineWidths);
  const margin = height * 0.04;
  const marginX = width * 0.04;
  let centerY = (style.position / 100) * height;
  centerY = clamp(centerY, margin + blockHeight / 2, height - margin - blockHeight / 2);
  let centerX = ((style.x ?? 50) / 100) * width;
  centerX = clamp(centerX, marginX + blockWidth / 2, width - marginX - blockWidth / 2);
  const pad = fontSize * 0.22;

  const layout: SubtitleLayout = {
    box: {
      x: centerX - blockWidth / 2 - pad * 1.4,
      y: centerY - blockHeight / 2,
      w: blockWidth + pad * 2.8,
      h: blockHeight,
    },
    words: [],
  };

  let top = centerY - blockHeight / 2;
  lines.forEach((ln, li) => {
    const total = lineWidths[li];
    const lineHeight = lineHeights[li];
    const y = top + lineHeight / 2;
    top += lineHeight;
    let x = centerX - total / 2;

    if (style.background === "box" && !options.measureOnly) {
      // Amb «paraula a paraula», el fons creix amb les paraules que ja han sortit (com una màquina d'escriure).
      let boxWidth = total;
      if (style.reveal === "word") {
        boxWidth = 0;
        let acc = 0;
        for (let k = 0; k < ln.length; k++) {
          acc += ln[k].width + (k ? space : 0);
          if (time >= ln[k].start) boxWidth = acc;
        }
      }
      if (boxWidth > 0) {
        ctx.fillStyle = withAlpha(style.backgroundColor, style.backgroundOpacity);
        roundRect(ctx, x - pad * 1.4, y - lineHeight / 2, boxWidth + pad * 2.8, lineHeight, fontSize * 0.18);
        ctx.fill();
      }
    }

    for (const w of ln) {
      const index = w.index;
      layout.words.push({ index, x, y: y - lineHeight / 2, w: w.width, h: lineHeight });
      if (options.measureOnly) {
        x += w.width + space;
        continue;
      }
      const glow = highlightAmount(index, active, words, time, style.highlight);
      const pop = style.highlight === "pop" ? popScale(index, active, words, time, POP) : 1;
      const scale = pop * w.markScale;
      // Amplada del text a mida normal (sense marca ni salt): després ho escalem tot junt.
      const textWidth = w.width / reserve / w.markScale;
      const wordLine = baseLine;
      // Efecte de la paraula (bota, tremola…): depèn només del temps, com tota la resta.
      const fx = fxState(w.mark?.fx, time - w.start, w.end - w.start, [...w.text].length, index + 1);
      const unit = fontSize * w.markScale;
      const shown = fx.chars === undefined ? w.text : [...w.text].slice(0, fx.chars).join("");
      // Paraules que encara no s'han dit: apagades (karaoke) o amagades fins que sonen.
      const said = time >= w.start ? fade(time - w.start, REVEAL_FADE) : 0;
      const visible = style.reveal === "word" ? said : style.reveal === "dim" ? DIM + (1 - DIM) * said : 1;
      if (visible <= 0.001) {
        x += w.width + space;
        continue;
      }
      const rise = style.reveal === "word" ? (1 - said) * fontSize * 0.18 : 0;
      ctx.save();
      ctx.translate(x + w.width / 2 + fx.dx * unit, y + fx.dy * unit + rise);
      if (fx.rotate) ctx.rotate(fx.rotate);
      ctx.scale(scale * fx.scale, scale * fx.scale);
      ctx.globalAlpha *= fx.alpha * visible;

      if (glow > 0 && style.highlight === "box") {
        ctx.save();
        ctx.globalAlpha *= glow;
        ctx.fillStyle = style.highlightColor;
        roundRect(ctx, -textWidth / 2 - pad, -wordLine / 2 + pad * 0.3, textWidth + pad * 2, wordLine - pad * 0.6, fontSize * 0.16);
        ctx.fill();
        ctx.restore();
      }

      if (fx.glow > 0 && shown) {
        // Llum al voltant de la paraula, del seu color (o del color de destacar).
        ctx.save();
        ctx.shadowColor = w.mark?.color ?? style.highlightColor;
        ctx.shadowBlur = fontSize * 1.1 * fx.glow;
        ctx.fillStyle = ctx.shadowColor;
        ctx.globalAlpha *= Math.min(1, fx.glow * 1.2);
        for (let k = 0; k < 3; k++) ctx.fillText(shown, -textWidth / 2, 0);
        ctx.restore();
      }

      const shadowStyle = style.shadow ? (style.shadowStyle ?? "soft") : null;
      if (shadowStyle === "hard" && shown) {
        // Ombra dura, com un adhesiu: la mateixa paraula, desplaçada i d'un sol color.
        ctx.save();
        const off = fontSize * 0.1;
        ctx.translate(off, off * 1.15);
        ctx.fillStyle = ctx.strokeStyle = style.shadowColor ?? "#000000";
        if (style.outline > 0) {
          ctx.lineWidth = (style.outline / 100) * fontSize * 2;
          ctx.strokeText(shown, -textWidth / 2, 0);
        }
        ctx.fillText(shown, -textWidth / 2, 0);
        ctx.restore();
      } else if (shadowStyle === "glow" && shown) {
        // Llum de neó: el text difuminat del color de l'ombra, dues passades perquè brilli.
        ctx.save();
        ctx.shadowColor = style.shadowColor ?? style.highlightColor;
        ctx.shadowBlur = fontSize * 0.55;
        ctx.fillStyle = ctx.shadowColor;
        ctx.fillText(shown, -textWidth / 2, 0);
        ctx.shadowBlur = fontSize * 0.2;
        ctx.fillText(shown, -textWidth / 2, 0);
        ctx.restore();
      } else if (shadowStyle === "soft") {
        ctx.shadowColor = "rgba(0,0,0,0.55)";
        ctx.shadowBlur = fontSize * 0.18 * w.markScale;
        ctx.shadowOffsetY = fontSize * 0.06 * w.markScale;
      }
      if (style.outline > 0) {
        ctx.strokeStyle = style.outlineColor;
        ctx.lineWidth = (style.outline / 100) * fontSize * 2;
        ctx.strokeText(shown, -textWidth / 2, 0);
        ctx.shadowColor = "transparent";
      }
      ctx.fillStyle = w.mark?.color ?? style.color;
      ctx.fillText(shown, -textWidth / 2, 0);
      // El color de la paraula activa entra i surt amb un fos curt, en lloc de canviar de cop.
      if (glow > 0 && (style.highlight === "color" || style.highlight === "pop")) {
        ctx.shadowColor = "transparent";
        ctx.globalAlpha *= glow;
        ctx.fillStyle = style.highlightColor;
        ctx.fillText(shown, -textWidth / 2, 0);
      }
      ctx.restore();

      x += w.width + space;
    }
  });

  // Emojis que salten de les paraules marcades, per sobre de tot.
  if (!options.measureOnly) {
    ctx.textAlign = "center";
    ctx.shadowColor = "transparent";
    for (const wb of layout.words) {
      const w = measured[wb.index];
      if (!w.mark?.emoji) continue;
      const unit = fontSize * Math.max(1, w.markScale);
      const parts = emojiBurst(time - w.start, wb.x + wb.w / 2, wb.y + wb.h * 0.1, unit, cue.start + wb.index * 0.37 + 1);
      for (const p of parts) {
        if (p.size <= 0.5) continue;
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotate);
        ctx.font = `${p.size}px ${EMOJI_FONT}`;
        ctx.fillText(w.mark.emoji, 0, 0);
        ctx.restore();
      }
    }
  }
  ctx.restore();
  return layout;
}

function clamp(v: number, min: number, max: number) {
  // Si el text és més gran que el vídeo, el deixem centrat.
  if (min > max) return (min + max) / 2;
  return Math.min(Math.max(v, min), max);
}

/** Temps que tarda a aparèixer una paraula amb «paraula a paraula» o karaoke, en segons. */
const REVEAL_FADE = 0.12;
/** Opacitat de les paraules que encara no s'han dit, amb karaoke. */
const DIM = 0.38;

/** Temps del fos d'entrada i sortida del color de la paraula activa, en segons. */
const HIGHLIGHT_FADE = 0.08;

type Timed = { start: number };

/** Quant està destacada la paraula `i` (0 a 1): entra quan comença i surt quan comença la següent. */
function highlightAmount(i: number, active: number, words: Timed[], time: number, mode: SubtitleStyle["highlight"]) {
  if (mode === "none") return 0;
  if (i === active) return fade(time - words[i].start, HIGHLIGHT_FADE);
  if (i === active - 1) return 1 - fade(time - words[active].start, HIGHLIGHT_FADE);
  return 0;
}

/** Mida de la paraula amb l'efecte «salt»: creix amb una molla i, quan passa la torn, torna a lloc amb una altra. */
function popScale(i: number, active: number, words: Timed[], time: number, pop: number) {
  if (i === active) return 1 + (pop - 1) * springFromRest(time - words[i].start);
  if (i === active - 1) return pop - (pop - 1) * springFromRest(time - words[active].start, 520, 40);
  return 1;
}

/** Espera que les fonts dels subtítols estiguin carregades abans de dibuixar. */
export async function ensureFont(style: SubtitleStyle) {
  if (typeof document === "undefined" || !document.fonts) return;
  const font = FONTS[style.font];
  try {
    await document.fonts.load(`${font.weight} 48px ${font.family}`, "Àéíòúç");
  } catch {
    /* si falla, el navegador farà servir una font de recanvi */
  }
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

function withAlpha(hex: string, alpha: number) {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}
