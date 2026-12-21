"use client";

import { useState } from "react";
import { FONTS, PRESETS, sameLook } from "@/lib/styles";
import { loadMyStyles, saveMyStyles, type SavedStyle } from "@/lib/storage";
import type { FontKey, HighlightMode, RevealMode, ShadowStyle, SubtitleStyle } from "@/lib/types";

interface Props {
  style: SubtitleStyle;
  onChange: (style: SubtitleStyle) => void;
  /** Aplica un estil sencer (i, si cal, torna a tallar els subtítols amb les seves paraules). */
  onPreset: (style: SubtitleStyle) => void;
  onRegroup: (maxWords: number) => void;
}

const HIGHLIGHTS: { id: HighlightMode; label: string }[] = [
  { id: "none", label: "Cap" },
  { id: "color", label: "Color" },
  { id: "box", label: "Caixa" },
  { id: "pop", label: "Salt" },
];

const REVEALS: { id: RevealMode; label: string }[] = [
  { id: "all", label: "Totes" },
  { id: "dim", label: "Karaoke" },
  { id: "word", label: "Una a una" },
];

const SHADOWS: { id: ShadowStyle | "none"; label: string }[] = [
  { id: "none", label: "Cap" },
  { id: "soft", label: "Suau" },
  { id: "hard", label: "Dura" },
  { id: "glow", label: "Neó" },
];

export function StylePanel({ style, onChange, onPreset, onRegroup }: Props) {
  const set = <K extends keyof SubtitleStyle>(key: K, value: SubtitleStyle[K]) =>
    onChange({ ...style, [key]: value });
  const [mine, setMine] = useState<SavedStyle[]>(() => loadMyStyles());
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");
  const isMine = mine.some((m) => sameLook(m.style, style));
  const shadowValue: ShadowStyle | "none" = style.shadow ? (style.shadowStyle ?? "soft") : "none";

  const saveMine = () => {
    const label = name.trim() || `El meu estil ${mine.length + 1}`;
    const next = [{ id: `${Date.now()}`, name: label.slice(0, 24), style }, ...mine].slice(0, 12);
    setMine(next);
    saveMyStyles(next);
    setNaming(false);
    setName("");
  };

  return (
    <div className="-mx-1 min-h-0 space-y-5 overflow-y-auto px-1 pb-2">
      <section>
        <h3 className="m-0 mb-1.5 px-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-tinta/50">
          Estils ràpids <span className="font-normal normal-case tracking-normal">· {PRESETS.length}</span>
        </h3>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Estils ràpids">
          {PRESETS.map((p) => (
            <PresetTile
              key={p.id}
              name={p.name}
              preset={p.style}
              on={sameLook(p.style, style)}
              onClick={() => onPreset({ ...p.style, x: style.x, position: p.style.position })}
            />
          ))}
        </div>
      </section>

      <section>
        <div className="mb-1.5 flex items-center justify-between px-1">
          <h3 className="m-0 text-[11px] font-semibold uppercase tracking-[0.08em] text-tinta/50">Els meus estils</h3>
          {!naming && !isMine && (
            <button type="button" onClick={() => setNaming(true)} className="text-xs font-semibold text-bitxo hover:underline">
              + Desa l&apos;estil actual
            </button>
          )}
        </div>
        {naming && (
          <form
            className="mb-2 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              saveMine();
            }}
          >
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nom (p. ex. Els meus reels)"
              aria-label="Nom de l'estil"
              maxLength={24}
              className="ed-field min-w-0 flex-1 py-1.5 text-sm"
            />
            <button type="submit" className="ed-btn ed-btn-primary">
              Desa
            </button>
            <button type="button" onClick={() => setNaming(false)} className="ed-btn">
              No
            </button>
          </form>
        )}
        {mine.length > 0 ? (
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Els meus estils">
            {mine.map((m) => (
              <div key={m.id} className="group relative">
                <PresetTile
                  name={m.name}
                  preset={m.style}
                  on={sameLook(m.style, style)}
                  onClick={() => onPreset({ ...m.style })}
                />
                <button
                  type="button"
                  aria-label={`Esborra ${m.name}`}
                  title="Esborra"
                  onClick={() => {
                    const next = mine.filter((x) => x.id !== m.id);
                    setMine(next);
                    saveMyStyles(next);
                  }}
                  className="absolute -right-1.5 -top-1.5 hidden h-6 w-6 place-items-center rounded-full bg-white text-xs font-bold text-tinta shadow ring-1 ring-tinta/15 group-focus-within:grid group-hover:grid"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        ) : (
          !naming && (
            <p className="m-0 px-1 text-xs leading-relaxed text-tinta/50">
              Retoca un estil al teu gust i desa&apos;l: el tindràs a punt per al proper vídeo.
            </p>
          )
        )}
      </section>

      <Section title="Lletra">
        <Row label="Font" htmlFor="estil-font">
          <select
            id="estil-font"
            value={style.font}
            onChange={(e) => set("font", e.target.value as FontKey)}
            className="ed-field w-44 py-1.5 text-sm"
          >
            {(Object.keys(FONTS) as FontKey[]).map((k) => (
              <option key={k} value={k}>
                {FONTS[k].label}
              </option>
            ))}
          </select>
        </Row>
        <Range label="Mida" min={2.5} max={14} step={0.1} value={style.size} onChange={(v) => set("size", v)} format={(v) => v.toFixed(1)} />
        <Toggle label="Tot en majúscules" checked={style.uppercase} onChange={(v) => set("uppercase", v)} />
        <ColorRow label="Color del text" value={style.color} onChange={(v) => set("color", v)} />
      </Section>

      <Section title="Paraula que sona">
        <div className="py-2.5">
        <div className="ed-seg" role="group" aria-label="Com es marca la paraula que sona">
          {HIGHLIGHTS.map((h) => (
            <button
              key={h.id}
              type="button"
              onClick={() => set("highlight", h.id)}
              aria-pressed={style.highlight === h.id}
            >
              {h.label}
            </button>
          ))}
        </div>
        </div>
        {style.highlight !== "none" && (
          <ColorRow label="Color de la paraula" value={style.highlightColor} onChange={(v) => set("highlightColor", v)} />
        )}
        <div className="py-2.5 text-sm">
          <div className="mb-2 font-medium">Paraules que encara no s&apos;han dit</div>
          <div className="ed-seg" role="group" aria-label="Paraules que encara no s'han dit">
            {REVEALS.map((r) => (
              <button key={r.id} type="button" onClick={() => set("reveal", r.id)} aria-pressed={(style.reveal ?? "all") === r.id}>
                {r.label}
              </button>
            ))}
          </div>
        </div>
      </Section>

      <Section title="Contorn i fons">
        <Range label="Contorn" min={0} max={25} step={1} value={style.outline} onChange={(v) => set("outline", v)} />
        {style.outline > 0 && (
          <ColorRow label="Color del contorn" value={style.outlineColor} onChange={(v) => set("outlineColor", v)} />
        )}
        <div className="py-2.5 text-sm">
          <div className="mb-2 font-medium">Ombra</div>
          <div className="ed-seg" role="group" aria-label="Ombra">
            {SHADOWS.map((o) => (
              <button
                key={o.id}
                type="button"
                aria-pressed={shadowValue === o.id}
                onClick={() =>
                  onChange(o.id === "none" ? { ...style, shadow: false } : { ...style, shadow: true, shadowStyle: o.id })
                }
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
        {(shadowValue === "hard" || shadowValue === "glow") && (
          <ColorRow
            label={shadowValue === "glow" ? "Color de la llum" : "Color de l'ombra"}
            value={style.shadowColor ?? (shadowValue === "glow" ? style.highlightColor : "#000000")}
            onChange={(v) => set("shadowColor", v)}
          />
        )}
        <Toggle
          label="Fons darrere el text"
          checked={style.background === "box"}
          onChange={(v) => set("background", v ? "box" : "none")}
        />
        {style.background === "box" && (
          <>
            <ColorRow label="Color del fons" value={style.backgroundColor} onChange={(v) => set("backgroundColor", v)} />
            <Range
              label="Opacitat del fons"
              min={0.1}
              max={1}
              step={0.05}
              value={style.backgroundOpacity}
              onChange={(v) => set("backgroundOpacity", v)}
              format={(v) => `${Math.round(v * 100)}%`}
            />
          </>
        )}
      </Section>

      <Section title="Posició i tall">
        <Range label="Altura" min={5} max={95} step={1} value={style.position} onChange={(v) => set("position", v)} />
        <Range label="Esquerra–dreta" min={5} max={95} step={1} value={style.x ?? 50} onChange={(v) => set("x", v)} />
        {(style.x ?? 50) !== 50 && (
          <div className="py-2">
            <button type="button" onClick={() => set("x", 50)} className="ed-btn w-full">
              Centra&apos;l al mig
            </button>
          </div>
        )}
        <Range label="Paraules per subtítol" min={1} max={12} step={1} value={style.maxWords} onChange={(v) => set("maxWords", v)} />
        <div className="py-2.5">
          <button type="button" onClick={() => onRegroup(style.maxWords)} className="ed-btn w-full">
            Torna a tallar amb {style.maxWords} {style.maxWords === 1 ? "paraula" : "paraules"}
          </button>
          <p className="mb-0 mt-1.5 text-xs text-tinta/50">Es manté el text que hagis corregit, però es refan els talls.</p>
        </div>
      </Section>
      <p className="m-0 px-1 text-xs leading-relaxed text-tinta/50">
        Truc: arrossega el subtítol sobre el vídeo per moure&apos;l i estira una cantonada per fer-lo més gran.
      </p>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="m-0 mb-1.5 px-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-tinta/50">{title}</h3>
      <div className="divide-y divide-tinta/[0.08] rounded-2xl border border-tinta/[0.08] bg-white px-3.5">{children}</div>
    </section>
  );
}

function Row({ label, children, htmlFor }: { label: string; children: React.ReactNode; htmlFor?: string }) {
  return (
    <div className="flex min-h-12 items-center justify-between gap-4 py-2 text-sm">
      <label htmlFor={htmlFor} className="shrink-0 font-medium">
        {label}
      </label>
      <div className="flex min-w-0 justify-end">{children}</div>
    </div>
  );
}

let uid = 0;
function useId(prefix: string) {
  // Id estable per lligar l'etiqueta amb el control.
  const [id] = useState(() => `${prefix}-${++uid}`);
  return id;
}

function Range(props: {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
}) {
  const id = useId("rang");
  const fill = ((props.value - props.min) / (props.max - props.min)) * 100;
  return (
    <Row label={props.label} htmlFor={id}>
      <div className="flex w-48 items-center gap-3">
        <input
          id={id}
          type="range"
          min={props.min}
          max={props.max}
          step={props.step}
          value={props.value}
          onChange={(e) => props.onChange(Number(e.target.value))}
          className="ed-range min-w-0 flex-1"
          style={{ "--fill": `${fill}%` } as React.CSSProperties}
        />
        <span className="pl-num w-9 text-right text-xs font-semibold text-tinta/55">
          {props.format ? props.format(props.value) : props.value}
        </span>
      </div>
    </Row>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  const id = useId("tog");
  return (
    <Row label={label} htmlFor={id}>
      <input id={id} type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="ed-switch" />
    </Row>
  );
}

const SWATCHES = ["#FFFFFF", "#000000", "#FFC531", "#FF4A1C", "#3DDC84", "#4FC3F7", "#FF6FB5"];

function ColorRow({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const custom = !SWATCHES.includes(value.toUpperCase());
  return (
    <div className="py-2.5 text-sm">
      <div className="mb-2 font-medium">{label}</div>
      <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label={label}>
        {SWATCHES.map((c) => {
          const on = value.toUpperCase() === c;
          return (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={c}
              title={c}
              onClick={() => onChange(c)}
              style={{ background: c }}
              className={`pl-press h-7 w-7 rounded-full border border-tinta/15 ${on ? "ring-2 ring-tinta ring-offset-2" : ""}`}
            />
          );
        })}
        <label
          title="Un altre color"
          className={`relative h-7 w-7 cursor-pointer overflow-hidden rounded-full border border-tinta/15 bg-[conic-gradient(red,yellow,lime,cyan,blue,magenta,red)] ${
            custom ? "ring-2 ring-tinta ring-offset-2" : ""
          }`}
        >
          <span className="sr-only">Un altre color</span>
          {custom && <span className="absolute inset-1.5 rounded-full" style={{ background: value }} />}
          <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" />
        </label>
      </div>
    </div>
  );
}

/** Botó d'un estil: el nom escrit amb la lletra, els colors i l'efecte de l'estil. */
function PresetTile({ name, preset, on, onClick }: { name: string; preset: SubtitleStyle; on: boolean; onClick: () => void }) {
  const font = FONTS[preset.font];
  const shadow = preset.shadow ? (preset.shadowStyle ?? "soft") : null;
  const textShadow =
    shadow === "glow"
      ? `0 0 6px ${preset.shadowColor ?? preset.highlightColor}, 0 0 12px ${preset.shadowColor ?? preset.highlightColor}`
      : shadow === "hard"
        ? `2px 2px 0 ${preset.shadowColor ?? "#000"}`
        : undefined;
  const chars = name.split("");
  const lit = Math.ceil(chars.length / 2);
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      aria-label={`Estil ${name}`}
      title={name}
      onClick={onClick}
      className={`pl-press flex h-14 w-full items-center justify-center overflow-hidden rounded-xl bg-tinta px-2 transition-shadow duration-200 ${
        on ? "shadow-[0_0_0_2px_#fffaf3,0_0_0_4px_var(--bitxo)]" : "hover:shadow-[0_6px_16px_-8px_rgb(27_20_16/0.6)]"
      }`}
    >
      <span
        aria-hidden="true"
        className="truncate"
        style={{
          fontFamily: font.family,
          fontWeight: font.weight,
          fontSize: preset.font === "anton" || preset.font === "bebas" ? 17 : 15,
          color: preset.color,
          textTransform: preset.uppercase ? "uppercase" : "none",
          WebkitTextStroke: preset.outline ? `1px ${preset.outlineColor}` : undefined,
          paintOrder: "stroke fill",
          textShadow,
          background: preset.background === "box" ? preset.backgroundColor : undefined,
          borderRadius: 4,
          padding: "0 4px",
        }}
      >
        {chars.map((ch, i) => {
          const dim = preset.reveal === "dim" && i >= lit;
          const hl = i < lit && preset.highlight !== "none";
          return (
            <span
              key={i}
              style={
                hl && preset.highlight === "box"
                  ? { background: preset.highlightColor, color: preset.color }
                  : hl
                    ? { color: preset.highlightColor }
                    : dim
                      ? { opacity: 0.4 }
                      : undefined
              }
            >
              {ch}
            </span>
          );
        })}
      </span>
    </button>
  );
}
