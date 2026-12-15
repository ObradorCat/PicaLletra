/**
 * Llegeix la capçalera d'un WAV PCM i en calcula la durada a partir dels bytes reals
 * (no del que diu la capçalera), perquè el servidor no es pugui enganyar.
 * Retorna null si no és un WAV PCM vàlid.
 */
export function wavDurationSeconds(bytes: ArrayBuffer): number | null {
  if (bytes.byteLength < 44) return null;
  const view = new DataView(bytes);
  const tag = (o: number) => String.fromCharCode(...new Uint8Array(bytes, o, 4));
  if (tag(0) !== "RIFF" || tag(8) !== "WAVE") return null;

  let offset = 12;
  let sampleRate = 0;
  let blockAlign = 0;
  while (offset + 8 <= bytes.byteLength) {
    const id = tag(offset);
    const size = view.getUint32(offset + 4, true);
    const body = offset + 8;
    if (id === "fmt ") {
      if (size < 16 || body + 16 > bytes.byteLength) return null;
      const format = view.getUint16(body, true);
      if (format !== 1) return null; // només PCM
      sampleRate = view.getUint32(body + 4, true);
      blockAlign = view.getUint16(body + 12, true);
    } else if (id === "data") {
      if (!sampleRate || !blockAlign || sampleRate < 8000 || sampleRate > 48000) return null;
      const available = bytes.byteLength - body;
      return available / blockAlign / sampleRate;
    }
    offset = body + size + (size % 2);
  }
  return null;
}
