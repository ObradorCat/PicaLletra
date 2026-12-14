import type { Cue } from "./types";
import { formatSrtTime, formatVttTime, parseSrtTime } from "./time";
import { newId } from "./cues";

export function toSRT(cues: Cue[]): string {
  return (
    cues
      .map((c, i) => `${i + 1}\n${formatSrtTime(c.start)} --> ${formatSrtTime(c.end)}\n${c.text.trim()}`)
      .join("\n\n") + "\n"
  );
}

export function toVTT(cues: Cue[]): string {
  const body = cues
    .map((c) => `${formatVttTime(c.start)} --> ${formatVttTime(c.end)}\n${c.text.trim()}`)
    .join("\n\n");
  return `WEBVTT\n\n${body}\n`;
}

/** Llegeix un fitxer .srt o .vtt i en treu els subtítols. */
export function parseSubtitles(content: string): Cue[] {
  const blocks = content.replace(/\r/g, "").replace(/^﻿/, "").split(/\n{2,}/);
  const cues: Cue[] = [];
  for (const block of blocks) {
    const lines = block.split("\n").filter((l) => l.trim() !== "");
    const idx = lines.findIndex((l) => l.includes("-->"));
    if (idx === -1) continue;
    const [a, b] = lines[idx].split("-->");
    const start = parseSrtTime(a);
    const end = parseSrtTime((b ?? "").trim().split(/\s+/)[0]);
    if (start === null || end === null) continue;
    const text = lines
      .slice(idx + 1)
      .join("\n")
      .replace(/<[^>]+>/g, "")
      .trim();
    if (text) cues.push({ id: newId(), start, end, text });
  }
  return cues.sort((x, y) => x.start - y.start);
}
