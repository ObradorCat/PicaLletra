import { cueAt } from "./cues";
import { drawSubtitle, ensureFont } from "./render";
import type { Cue, SubtitleStyle } from "./types";

/**
 * Crema els subtítols dins del vídeo, tot al dispositiu de l'usuari:
 * reproduïm el vídeo en un canvas, hi dibuixem els subtítols i ho gravem.
 * Va a velocitat normal: un vídeo d'1 minut tarda ~1 minut.
 */

const MIME_TYPES = [
  "video/mp4;codecs=avc1.640028,mp4a.40.2",
  "video/mp4;codecs=avc1,mp4a",
  "video/mp4",
  "video/webm;codecs=vp9,opus",
  "video/webm;codecs=vp8,opus",
  "video/webm",
];

export function pickMimeType(): string | null {
  if (typeof MediaRecorder === "undefined") return null;
  return MIME_TYPES.find((t) => MediaRecorder.isTypeSupported(t)) ?? null;
}

export interface ExportHandle {
  promise: Promise<{ blob: Blob; extension: string }>;
  cancel: () => void;
}

export function exportBurnedVideo(
  file: Blob,
  cues: Cue[],
  style: SubtitleStyle,
  onProgress: (fraction: number) => void,
): ExportHandle {
  let cancelled = false;
  let cleanup = () => {};

  const promise = (async () => {
    const mimeType = pickMimeType();
    if (!mimeType) throw new Error("Aquest navegador no pot gravar vídeo. Prova amb Chrome, Edge o Safari actualitzats.");
    await ensureFont(style);

    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.src = url;
    video.playsInline = true;
    video.preload = "auto";
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error("No s'ha pogut obrir el vídeo."));
    });

    // Limitem la mida a 1920 px pel costat llarg perquè vagi fluid.
    const scale = Math.min(1, 1920 / Math.max(video.videoWidth, video.videoHeight));
    const width = Math.round((video.videoWidth * scale) / 2) * 2;
    const height = Math.round((video.videoHeight * scale) / 2) * 2;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d")!;

    const stream = canvas.captureStream(30);
    const audioCtx = new AudioContext();
    const source = audioCtx.createMediaElementSource(video);
    const dest = audioCtx.createMediaStreamDestination();
    source.connect(dest);
    dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));

    const recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: 10_000_000,
      audioBitsPerSecond: 192_000,
    });
    const parts: Blob[] = [];
    recorder.ondataavailable = (e) => e.data.size && parts.push(e.data);

    let raf = 0;
    const draw = () => {
      ctx.drawImage(video, 0, 0, width, height);
      drawSubtitle(ctx, width, height, cueAt(cues, video.currentTime), video.currentTime, style);
      onProgress(video.duration ? Math.min(1, video.currentTime / video.duration) : 0);
      if (!video.paused && !video.ended) raf = requestAnimationFrame(draw);
    };

    let cleaned = false;
    cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      cancelAnimationFrame(raf);
      video.pause();
      if (recorder.state !== "inactive") recorder.stop();
      stream.getTracks().forEach((t) => t.stop());
      audioCtx.close().catch(() => {});
      URL.revokeObjectURL(url);
    };

    const finished = new Promise<void>((resolve) => {
      recorder.onstop = () => resolve();
      video.onended = () => {
        draw();
        setTimeout(() => recorder.state !== "inactive" && recorder.stop(), 150);
      };
    });

    if (video.readyState < 3) await new Promise((r) => (video.oncanplay = r));
    ctx.drawImage(video, 0, 0, width, height);
    await audioCtx.resume().catch(() => {});
    recorder.start(1000);
    try {
      await video.play();
    } catch {
      cleanup();
      throw new Error("El navegador no ha deixat reproduir el vídeo. Torna a prémer el botó d'exportar.");
    }
    raf = requestAnimationFrame(draw);
    await finished;
    cleanup();
    if (cancelled) throw new DOMException("Cancel·lat", "AbortError");
    onProgress(1);
    return {
      blob: new Blob(parts, { type: mimeType.split(";")[0] }),
      extension: mimeType.startsWith("video/mp4") ? "mp4" : "webm",
    };
  })();

  return {
    promise,
    cancel: () => {
      cancelled = true;
      cleanup();
    },
  };
}
