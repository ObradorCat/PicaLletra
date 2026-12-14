import { cueAt } from "./cues";
import { exportRealtime, type ExportHandle } from "./exportRealtime";
import { drawSubtitle, ensureFont } from "./render";
import type { Cue, SubtitleStyle } from "./types";
import { outputSize } from "./videoSize";

export { pickMimeType, type ExportHandle } from "./exportRealtime";

/**
 * Crema els subtítols dins del vídeo, tot al dispositiu de l'usuari.
 *
 * Camí ràpid (WebCodecs + Mediabunny): descodifiquem cada fotograma, hi dibuixem
 * el subtítol amb el mateix `drawSubtitle` de la vista prèvia i el tornem a codificar
 * en MP4 (H.264). No cal reproduir el vídeo, així que sol anar més ràpid que el temps
 * real, no perd fotogrames i l'àudio es copia tal qual.
 *
 * Si el navegador no ho permet, tornem a l'exportació antiga (`exportRealtime`).
 */

export function canExportFast(): boolean {
  return typeof window !== "undefined" && typeof VideoEncoder !== "undefined" && typeof VideoDecoder !== "undefined";
}

class FastPathUnavailable extends Error {}

export function exportBurnedVideo(
  file: Blob,
  cues: Cue[],
  style: SubtitleStyle,
  onProgress: (fraction: number) => void,
): ExportHandle {
  let cancelled = false;
  let cancelCurrent: () => void = () => {};

  const promise = (async () => {
    if (canExportFast()) {
      try {
        const fast = exportFast(file, cues, style, onProgress);
        cancelCurrent = fast.cancel;
        return await fast.promise;
      } catch (e) {
        if (cancelled || (e as Error)?.name === "AbortError") throw new DOMException("Cancel·lat", "AbortError");
        // Si el camí ràpid falla (còdec no suportat, fitxer estrany…), provem el de sempre.
        console.warn("[Picalletra] Exportació ràpida no disponible, faig servir la de recanvi.", e);
        onProgress(0);
      }
    }
    if (cancelled) throw new DOMException("Cancel·lat", "AbortError");
    const slow = exportRealtime(file, cues, style, onProgress);
    cancelCurrent = slow.cancel;
    return slow.promise;
  })();

  return {
    promise,
    cancel: () => {
      cancelled = true;
      cancelCurrent();
    },
  };
}

function exportFast(
  file: Blob,
  cues: Cue[],
  style: SubtitleStyle,
  onProgress: (fraction: number) => void,
): ExportHandle {
  let cancelled = false;
  let conversion: { cancel: () => Promise<void> } | null = null;

  const promise = (async () => {
    const mb = await import("mediabunny");
    await ensureFont(style);

    const input = new mb.Input({ source: new mb.BlobSource(file), formats: mb.ALL_FORMATS });
    const videoTrack = await input.getPrimaryVideoTrack();
    if (!videoTrack) throw new FastPathUnavailable("El fitxer no té vídeo.");

    // Mida tal com es veu (amb la rotació dels mòbils ja aplicada).
    const rotation = await videoTrack.getRotation();
    const sw = await videoTrack.getSquarePixelWidth();
    const sh = await videoTrack.getSquarePixelHeight();
    const turned = rotation === 90 || rotation === 270;
    const { width, height } = outputSize(turned ? sh : sw, turned ? sw : sh);

    // Volem MP4 amb H.264, que és el que accepten totes les xarxes.
    const canAvc = await mb.canEncodeVideo("avc", { width, height });
    if (!canAvc) throw new FastPathUnavailable("Aquest navegador no codifica H.264.");
    // L'àudio AAC o MP3 es copia sense tocar. Si és un altre (p. ex. Opus d'un WebM),
    // el passem a AAC si el navegador sap fer-ho, i si no a Opus.
    const audioTrack = await input.getPrimaryAudioTrack();
    const sourceAudio = audioTrack ? await audioTrack.getCodec() : null;
    const audioCodec =
      !audioTrack || sourceAudio === "aac" || sourceAudio === "mp3"
        ? null
        : await mb.getFirstEncodableAudioCodec(["aac", "opus"]);

    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new FastPathUnavailable("Sense canvas 2D.");

    const output = new mb.Output({
      format: new mb.Mp4OutputFormat({ fastStart: "in-memory" }),
      target: new mb.BufferTarget(),
    });

    const conv = await mb.Conversion.init({
      input,
      output,
      showWarnings: false,
      video: {
        codec: "avc",
        quality: mb.QUALITY_HIGH,
        forceTranscode: true,
        // La rotació la "cremem" als píxels, així els subtítols queden drets.
        allowTransformationMetadata: false,
        processedWidth: width,
        processedHeight: height,
        process: (sample) => {
          sample.draw(ctx as unknown as CanvasRenderingContext2D, 0, 0, width, height);
          drawSubtitle(
            ctx as unknown as CanvasRenderingContext2D,
            width,
            height,
            cueAt(cues, sample.timestamp),
            sample.timestamp,
            style,
          );
          return canvas;
        },
      },
      audio: audioCodec ? { codec: audioCodec } : undefined,
    });
    conversion = conv;
    if (cancelled) await conv.cancel();
    if (!conv.isValid) {
      throw new FastPathUnavailable(
        "Conversió no vàlida: " + conv.discardedTracks.map((t) => t.reason).join(", "),
      );
    }

    conv.onProgress = (p) => onProgress(Math.min(1, p));
    try {
      await conv.execute();
    } catch (e) {
      if (e instanceof mb.ConversionCanceledError || cancelled) throw new DOMException("Cancel·lat", "AbortError");
      throw e;
    }

    const buffer = (output.target as InstanceType<typeof mb.BufferTarget>).buffer;
    if (!buffer) throw new Error("No s'ha pogut generar el vídeo.");
    onProgress(1);
    return { blob: new Blob([buffer], { type: "video/mp4" }), extension: "mp4" };
  })();

  return {
    promise,
    cancel: () => {
      cancelled = true;
      conversion?.cancel().catch(() => {});
    },
  };
}
