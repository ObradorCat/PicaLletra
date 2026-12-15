"use client";

import { FONTS, PRESETS } from "@/lib/styles";
import type { FontKey, HighlightMode, SubtitleStyle } from "@/lib/types";

interface Props {
  style: SubtitleStyle;
  onChange: (style: SubtitleStyle) => void;
  onRegroup: (maxWords: number) => void;
}

const HIGHLIGHTS: { id: HighlightMode; label: string }[] = [
  { id: "none", label: "Cap" },
  { id: "color", label: "Color" },
  { id: "box", label: "Caixa" },
  { id: "pop", label: "Salt" },
];

export function StylePanel({ style, onChange, onRegroup }: Props) {
  const set = <K extends keyof SubtitleStyle>(key: K, value: SubtitleStyle[K]) =>
    onChange({ ...style, [key]: value });

  return (
    <div className="space-y-6 overflow-y-auto pr-1">
      <Section title="Estils ràpids">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onChange({ ...p.style, maxWords: style.maxWords, x: style.x })}
              className="flex h-16 items-center justify-center rounded-2xl border-2 border-tinta bg-tinta px-2 hover:shadow-[3px_3px_0_#1B1410]"
            >
              <span
                style={{
                  fontFamily: FONTS[p.style.font].family,
                  fontWeight: FONTS[p.style.font].weight,
                  color: p.style.color,
                  textTransform: p.style.uppercase ? "uppercase" : "none",
                  WebkitTextStroke: p.style.outline ? `1px ${p.style.outlineColor}` : undefined,
                  background: p.style.background === "box" ? p.style.backgroundColor : undefined,
                  padding: "0 4px",
                }}
              >
                {p.name.split("").map((ch, i) => (
                  <span key={i} style={i < 4 && p.style.highlight !== "none" ? { color: p.style.highlightColor } : undefined}>
                    {ch}
                  </span>
                ))}
              </span>
            </button>
          ))}
        </div>
      </Section>

      <Section title="Lletra">
        <Row label="Font">
          <select
            value={style.font}
            onChange={(e) => set("font", e.target.value as FontKey)}
            className="w-full rounded-lg border-2 border-tinta bg-white px-3 py-2 text-sm"
          >
            {(Object.keys(FONTS) as FontKey[]).map((k) => (
              <option key={k} value={k}>
                {FONTS[k].label}
              </option>
            ))}
          </select>
        </Row>
        <Range label="Mida" min={2.5} max={14} step={0.1} value={style.size} onChange={(v) => set("size", v)} />
        <Toggle label="Tot en majúscules" checked={style.uppercase} onChange={(v) => set("uppercase", v)} />
        <ColorRow label="Color del text" value={style.color} onChange={(v) => set("color", v)} />
      </Section>

      <Section title="Paraula que sona">
        <div className="grid grid-cols-4 gap-1 rounded-full border-2 border-tinta bg-white p-1">
          {HIGHLIGHTS.map((h) => (
            <button
              key={h.id}
              type="button"
              onClick={() => set("highlight", h.id)}
              aria-pressed={style.highlight === h.id}
              className={`rounded-full py-2 text-sm font-semibold ${
                style.highlight === h.id ? "bg-mel" : "hover:bg-crema-2"
              }`}
            >
              {h.label}
            </button>
          ))}
        </div>
        {style.highlight !== "none" && (
          <ColorRow label="Color de la paraula" value={style.highlightColor} onChange={(v) => set("highlightColor", v)} />
        )}
      </Section>

      <Section title="Contorn i fons">
        <Range label="Contorn" min={0} max={25} step={1} value={style.outline} onChange={(v) => set("outline", v)} />
        {style.outline > 0 && (
          <ColorRow label="Color del contorn" value={style.outlineColor} onChange={(v) => set("outlineColor", v)} />
        )}
        <Toggle label="Ombra" checked={style.shadow} onChange={(v) => set("shadow", v)} />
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
            />
          </>
        )}
      </Section>

      <Section title="Posició i tall">
        <p className="text-xs text-tinta/70">
          També pots arrossegar el subtítol sobre el vídeo i estirar-ne una cantonada per fer-lo més gran.
        </p>
        <Range label="Altura (de dalt a baix)" min={5} max={95} step={1} value={style.position} onChange={(v) => set("position", v)} />
        <Range label="D'esquerra a dreta" min={5} max={95} step={1} value={style.x ?? 50} onChange={(v) => set("x", v)} />
        {(style.x ?? 50) !== 50 && (
          <button type="button" onClick={() => set("x", 50)} className="pl-btn w-full text-sm">
            Centra&apos;l al mig
          </button>
        )}
        <Range label="Paraules per subtítol" min={1} max={12} step={1} value={style.maxWords} onChange={(v) => set("maxWords", v)} />
        <button
          type="button"
          onClick={() => onRegroup(style.maxWords)}
          className="pl-btn w-full text-sm"
        >
          Torna a tallar els subtítols amb {style.maxWords} paraules
        </button>
        <p className="text-xs text-tinta/70">Es manté el text que hagis corregit, però es refan els talls.</p>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-tinta/70">{title}</h3>
      {children}
    </section>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex items-center justify-between gap-4 text-sm">
      <span className="shrink-0">{label}</span>
      <span className="w-40">{children}</span>
    </label>
  );
}

function Range(props: { label: string; min: number; max: number; step: number; value: number; onChange: (v: number) => void }) {
  return (
    <Row label={props.label}>
      <input
        type="range"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        onChange={(e) => props.onChange(Number(e.target.value))}
        className="w-full"
      />
    </Row>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center justify-between text-sm">
      <span>{label}</span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-5 w-5 accent-[#1B1410]" />
    </label>
  );
}

function ColorRow({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex items-center justify-between text-sm">
      <span>{label}</span>
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 w-14 cursor-pointer rounded border border-tinta bg-transparent"
      />
    </label>
  );
}
