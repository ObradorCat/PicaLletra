import type { Cue, SubtitleStyle } from "./types";

/** Guardem la feina al navegador perquè no es perdi si es tanca la pestanya. */

export interface SavedProject {
  cues: Cue[];
  style: SubtitleStyle;
  savedAt: number;
}

const key = (file: File) => `picalletra:projecte:${file.name}:${file.size}`;

export function loadProject(file: File): SavedProject | null {
  try {
    const raw = localStorage.getItem(key(file));
    return raw ? (JSON.parse(raw) as SavedProject) : null;
  } catch {
    return null;
  }
}

export function saveProject(file: File, cues: Cue[], style: SubtitleStyle) {
  try {
    localStorage.setItem(key(file), JSON.stringify({ cues, style, savedAt: Date.now() }));
  } catch {
    /* sense espai: no passa res, només no es guarda */
  }
}

export function loadStyle(): SubtitleStyle | null {
  try {
    const raw = localStorage.getItem("picalletra:estil");
    return raw ? (JSON.parse(raw) as SubtitleStyle) : null;
  } catch {
    return null;
  }
}

export function saveStyle(style: SubtitleStyle) {
  try {
    localStorage.setItem("picalletra:estil", JSON.stringify(style));
  } catch {
    /* res */
  }
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Un estil que la persona ha desat amb un nom («Els meus estils»). */
export interface SavedStyle {
  id: string;
  name: string;
  style: SubtitleStyle;
}

const MY_STYLES = "picalletra:els-meus-estils";

export function loadMyStyles(): SavedStyle[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const raw = localStorage.getItem(MY_STYLES);
    const list = raw ? (JSON.parse(raw) as SavedStyle[]) : [];
    return Array.isArray(list) ? list.filter((s) => s && s.style && s.name) : [];
  } catch {
    return [];
  }
}

export function saveMyStyles(list: SavedStyle[]) {
  try {
    localStorage.setItem(MY_STYLES, JSON.stringify(list));
  } catch {
    /* sense espai */
  }
}
