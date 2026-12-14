/** 75.5 -> "01:15.5" (per mostrar a l'editor) */
export function formatShort(seconds: number): string {
  const s = Math.max(0, seconds);
  const m = Math.floor(s / 60);
  const rest = s - m * 60;
  return `${String(m).padStart(2, "0")}:${rest.toFixed(1).padStart(4, "0")}`;
}

/** "01:15.5", "1:15", "75.5" -> segons. Retorna null si no s'entén. */
export function parseShort(value: string): number | null {
  const v = value.trim().replace(",", ".");
  const parts = v.split(":");
  if (parts.length > 3 || parts.some((p) => p === "" || isNaN(Number(p)))) return null;
  let total = 0;
  for (const p of parts) total = total * 60 + Number(p);
  return total >= 0 ? total : null;
}

function pad(n: number, size = 2) {
  return String(n).padStart(size, "0");
}

function split(seconds: number) {
  const ms = Math.round(Math.max(0, seconds) * 1000);
  return {
    h: Math.floor(ms / 3_600_000),
    m: Math.floor((ms % 3_600_000) / 60_000),
    s: Math.floor((ms % 60_000) / 1000),
    ms: ms % 1000,
  };
}

/** Format SRT: 00:01:15,500 */
export function formatSrtTime(seconds: number): string {
  const { h, m, s, ms } = split(seconds);
  return `${pad(h)}:${pad(m)}:${pad(s)},${pad(ms, 3)}`;
}

/** Format VTT: 00:01:15.500 */
export function formatVttTime(seconds: number): string {
  return formatSrtTime(seconds).replace(",", ".");
}

/** Llegeix 00:01:15,500 o 00:01:15.500 o 01:15.500 */
export function parseSrtTime(value: string): number | null {
  const m = value.trim().match(/^(?:(\d+):)?(\d{1,2}):(\d{1,2})[,.](\d{1,3})$/);
  if (!m) return null;
  const [, h = "0", min, s, ms] = m;
  return Number(h) * 3600 + Number(min) * 60 + Number(s) + Number(ms.padEnd(3, "0")) / 1000;
}
