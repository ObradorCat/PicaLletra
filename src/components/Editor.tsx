"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CueList } from "./CueList";
import { Logo } from "./Logo";
import { Player, type PlayerHandle } from "./Player";
import { StylePanel } from "./StylePanel";
import { buildCuesFromWords, cueAt, regroupCues } from "@/lib/cues";
import { demoCues } from "@/lib/demo";
import { exportBurnedVideo, pickMimeType, type ExportHandle } from "@/lib/exportVideo";
import { DEFAULT_STYLE } from "@/lib/styles";
import { downloadBlob, loadProject, loadStyle, saveProject, saveStyle } from "@/lib/storage";
import { parseSubtitles, toSRT, toVTT } from "@/lib/subtitles";
import { NoKeyError, transcribeFile, type TranscribeStage } from "@/lib/transcribe";
import type { Cue, SubtitleStyle } from "@/lib/types";

type Phase = "pick" | "setup" | "working" | "edit";

export function Editor() {
  const [file, setFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string>("");
  const [phase, setPhase] = useState<Phase>("pick");
  const [cues, setCuesRaw] = useState<Cue[]>([]);
  const [history, setHistory] = useState<Cue[][]>([]);
  // Recuperem l'últim estil que va fer servir la persona.
  const [style, setStyle] = useState<SubtitleStyle>(() => {
    const saved = typeof window !== "undefined" ? loadStyle() : null;
    return saved ? { ...DEFAULT_STYLE, ...saved } : DEFAULT_STYLE;
  });
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [progress, setProgress] = useState<TranscribeStage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [noKey, setNoKey] = useState(false);
  const [vocabulary, setVocabulary] = useState("");
  const [tab, setTab] = useState<"text" | "style">("text");
  const [exporting, setExporting] = useState<{ fraction: number; handle: ExportHandle } | null>(null);
  const player = useRef<PlayerHandle>(null);
  const srtInput = useRef<HTMLInputElement>(null);

  useEffect(() => () => void (videoUrl && URL.revokeObjectURL(videoUrl)), [videoUrl]);

  // Desa automàticament.
  useEffect(() => {
    if (file && phase === "edit") saveProject(file, cues, style);
  }, [file, phase, cues, style]);
  useEffect(() => saveStyle(style), [style]);

  const setCues = useCallback(
    (next: Cue[], record = true) => {
      if (record) setHistory((h) => [...h.slice(-49), cues]);
      setCuesRaw(next);
    },
    [cues],
  );

  const undo = useCallback(() => {
    if (!history.length) return;
    setCuesRaw(history[history.length - 1]);
    setHistory(history.slice(0, -1));
  }, [history]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !e.shiftKey && phase === "edit") {
        const target = e.target as HTMLElement;
        if (target.tagName === "TEXTAREA" || target.tagName === "INPUT") return;
        e.preventDefault();
        undo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, undo]);

  const saved = useMemo(() => (file ? loadProject(file) : null), [file]);
  const activeId = useMemo(() => cueAt(cues, time)?.id, [cues, time]);
  const baseName = file ? file.name.replace(/\.[^.]+$/, "") : "subtitols";

  const chooseFile = (f: File | undefined) => {
    if (!f) return;
    if (!f.type.startsWith("video/") && !f.type.startsWith("audio/")) {
      setError("Això no sembla un vídeo. Prova amb un fitxer MP4, MOV o WebM.");
      return;
    }
    setError(null);
    setNoKey(false);
    setFile(f);
    setVideoUrl(URL.createObjectURL(f));
    setCuesRaw([]);
    setHistory([]);
    setPhase("setup");
  };

  const startTranscription = async () => {
    if (!file) return;
    setError(null);
    setPhase("working");
    try {
      const words = await transcribeFile(file, setProgress, vocabulary);
      if (!words.length) {
        setError("No hem sentit cap paraula. Té veu, aquest vídeo?");
        setPhase("setup");
        return;
      }
      setCues(buildCuesFromWords(words, { maxWords: style.maxWords }), false);
      setPhase("edit");
    } catch (e) {
      if (e instanceof NoKeyError) setNoKey(true);
      else setError(e instanceof Error ? e.message : "Alguna cosa ha fallat.");
      setPhase("setup");
    } finally {
      setProgress(null);
    }
  };

  const importSrt = async (f: File | undefined) => {
    if (!f) return;
    const parsed = parseSubtitles(await f.text());
    if (!parsed.length) {
      setError("No he trobat subtítols dins d'aquest fitxer.");
      return;
    }
    setCues(parsed);
    setPhase("edit");
  };

  const startExport = () => {
    if (!file) return;
    player.current?.pause();
    setError(null);
    const handle = exportBurnedVideo(file, cues, style, (fraction) =>
      setExporting((cur) => (cur ? { ...cur, fraction } : cur)),
    );
    setExporting({ fraction: 0, handle });
    handle.promise
      .then(({ blob, extension }) => downloadBlob(blob, `${baseName}-picalletra.${extension}`))
      .catch((e) => {
        if (e?.name !== "AbortError") setError(e instanceof Error ? e.message : "No s'ha pogut exportar.");
      })
      .finally(() => setExporting(null));
  };

  // ---------- Pantalles ----------

  if (phase === "pick") {
    return (
      <Shell step={1}>
        <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-5 py-10">
          <h1 className="font-display text-3xl font-extrabold sm:text-4xl">
            Quin vídeo subtitulem?
          </h1>
          <p className="mt-3 text-boira">
            El vídeo no surt del teu dispositiu: els subtítols s&apos;hi enganxen allà mateix. Només n&apos;enviem
            l&apos;àudio per transcriure&apos;l.
          </p>
          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              chooseFile(e.dataTransfer.files[0]);
            }}
            className="mt-8 flex cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed border-bitxo/60 bg-tinta-2 px-6 py-16 text-center hover:border-mel"
          >
            <span className="font-display text-lg font-semibold">Arrossega el vídeo aquí</span>
            <span className="mt-2 text-sm text-boira">o toca per triar-lo · MP4, MOV, WebM</span>
            <input
              type="file"
              accept="video/*,audio/*"
              className="sr-only"
              onChange={(e) => chooseFile(e.target.files?.[0])}
            />
          </label>
          {error && <ErrorBox>{error}</ErrorBox>}
        </div>
      </Shell>
    );
  }

  return (
    <Shell
      step={exporting ? 3 : 2}
      actions={
        phase === "edit" && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={undo}
              disabled={!history.length}
              className="rounded-full px-3 py-2 text-sm text-boira hover:text-white disabled:opacity-30"
            >
              Desfés
            </button>
            <button
              type="button"
              onClick={() => downloadBlob(new Blob([toSRT(cues)], { type: "text/plain" }), `${baseName}.srt`)}
              className="rounded-full border border-linia px-4 py-2 text-sm font-medium hover:border-white"
            >
              Baixa .srt
            </button>
            <button
              type="button"
              onClick={() => downloadBlob(new Blob([toVTT(cues)], { type: "text/vtt" }), `${baseName}.vtt`)}
              className="hidden rounded-full border border-linia px-4 py-2 text-sm font-medium hover:border-white sm:block"
            >
              .vtt
            </button>
            <button
              type="button"
              onClick={startExport}
              disabled={!!exporting || !cues.length}
              className="rounded-full bg-mel px-5 py-2 text-sm font-bold text-tinta hover:brightness-110 disabled:opacity-50"
            >
              Exporta el vídeo
            </button>
          </div>
        )
      }
    >
      <div className="mx-auto grid w-full max-w-7xl flex-1 gap-6 px-4 pb-6 pt-5 lg:grid-cols-[minmax(0,1fr)_420px] lg:px-6">
        <div className="min-w-0">
          {videoUrl && (
            <Player
              ref={player}
              src={videoUrl}
              cues={cues}
              style={style}
              onTime={setTime}
              onDuration={setDuration}
            />
          )}
          <p className="mt-2 truncate text-center text-xs text-boira">{file?.name}</p>
        </div>

        <aside className="flex min-h-0 flex-col lg:h-[calc(100vh-7rem)]">
          {error && <ErrorBox>{error}</ErrorBox>}

          {phase === "setup" && (
            <div className="space-y-4">
              {saved && saved.cues.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setCues(saved.cues, false);
                    setStyle({ ...DEFAULT_STYLE, ...saved.style });
                    setPhase("edit");
                  }}
                  className="w-full rounded-2xl border border-bitxo bg-bitxo/15 p-4 text-left hover:bg-bitxo/25"
                >
                  <span className="font-semibold">Continua on ho vas deixar</span>
                  <span className="block text-sm text-boira">
                    {saved.cues.length} subtítols desats el {new Date(saved.savedAt).toLocaleString("ca")}
                  </span>
                </button>
              )}

              <div className="rounded-2xl border border-linia bg-tinta-2 p-5">
                <h2 className="font-display text-lg font-semibold">Transcriu en català</h2>
                <p className="mt-1 text-sm text-boira">
                  Escoltem el vídeo i t&apos;escrivim els subtítols paraula a paraula.
                </p>
                <label className="mt-4 block text-sm">
                  Noms o paraules difícils <span className="text-boira">(opcional)</span>
                  <input
                    value={vocabulary}
                    onChange={(e) => setVocabulary(e.target.value)}
                    placeholder="p. ex. Picalletra, Vilafranca, Txell"
                    className="mt-1 w-full rounded-lg border border-linia bg-tinta px-3 py-2 text-sm placeholder:text-boira/60"
                  />
                </label>
                <button
                  type="button"
                  onClick={startTranscription}
                  className="mt-4 w-full rounded-full bg-mel px-5 py-3 font-bold text-tinta hover:brightness-110"
                >
                  Fes-me els subtítols
                </button>
              </div>

              {noKey && (
                <div className="rounded-2xl border border-bitxo/50 bg-tinta-2 p-5 text-sm">
                  <p className="font-semibold">La transcripció automàtica encara no està activada.</p>
                  <p className="mt-1 text-boira">
                    Mentrestant, pots provar l&apos;editor amb uns subtítols d&apos;exemple.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCues(demoCues(duration, style.maxWords), false);
                      setPhase("edit");
                    }}
                    className="mt-3 rounded-full bg-bitxo px-4 py-2 font-semibold text-white"
                  >
                    Prova amb subtítols d&apos;exemple
                  </button>
                </div>
              )}

              <div className="flex flex-wrap gap-2 text-sm">
                <button
                  type="button"
                  onClick={() => srtInput.current?.click()}
                  className="rounded-full border border-linia px-4 py-2 hover:border-white"
                >
                  Ja tinc un .srt
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCues([], false);
                    setPhase("edit");
                  }}
                  className="rounded-full border border-linia px-4 py-2 hover:border-white"
                >
                  Començo en blanc
                </button>
                <button
                  type="button"
                  onClick={() => setPhase("pick")}
                  className="rounded-full px-4 py-2 text-boira hover:text-white"
                >
                  Canvia de vídeo
                </button>
              </div>
              <input
                ref={srtInput}
                type="file"
                accept=".srt,.vtt,text/vtt"
                className="sr-only"
                onChange={(e) => importSrt(e.target.files?.[0])}
              />
            </div>
          )}

          {phase === "working" && (
            <div className="rounded-2xl border border-linia bg-tinta-2 p-6" role="status" aria-live="polite">
              <h2 className="font-display text-lg font-semibold">Escoltant el vídeo…</h2>
              <p className="mt-2 text-sm text-boira">
                {progress?.stage === "transcribing"
                  ? `Transcrivint: ${progress.done} de ${progress.total} trossos`
                  : "Traient l'àudio del vídeo"}
              </p>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-tinta-3">
                <div
                  className="h-full rounded-full bg-mel transition-all"
                  style={{
                    width:
                      progress?.stage === "transcribing"
                        ? `${10 + (90 * progress.done) / Math.max(1, progress.total)}%`
                        : "6%",
                  }}
                />
              </div>
            </div>
          )}

          {phase === "edit" && (
            <>
              <div className="mb-4 grid grid-cols-2 gap-1 rounded-full bg-tinta-2 p-1">
                {(["text", "style"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTab(t)}
                    aria-pressed={tab === t}
                    className={`rounded-full py-2 text-sm font-semibold ${
                      tab === t ? "bg-white text-tinta" : "text-boira hover:text-white"
                    }`}
                  >
                    {t === "text" ? "Text" : "Estil"}
                  </button>
                ))}
              </div>
              {tab === "text" ? (
                <CueList
                  cues={cues}
                  activeId={activeId}
                  duration={duration}
                  onChange={setCues}
                  onSeek={(t) => player.current?.seek(t)}
                />
              ) : (
                <StylePanel
                  style={style}
                  onChange={setStyle}
                  onRegroup={(maxWords) => setCues(regroupCues(cues, maxWords))}
                />
              )}
            </>
          )}
        </aside>
      </div>

      {exporting && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-tinta/85 p-6 backdrop-blur" role="dialog" aria-modal="true" aria-labelledby="export-title">
          <div className="w-full max-w-md rounded-3xl border border-linia bg-tinta-2 p-7 text-center">
            <h2 id="export-title" className="font-display text-xl font-bold">
              Cremant els subtítols…
            </h2>
            <p className="mt-2 text-sm text-boira">
              Es fa al teu dispositiu i tarda el mateix que dura el vídeo. No canviïs de pestanya mentrestant.
            </p>
            <div className="mt-6 h-3 overflow-hidden rounded-full bg-tinta-3">
              <div className="h-full bg-mel transition-all" style={{ width: `${Math.round(exporting.fraction * 100)}%` }} />
            </div>
            <p className="mt-2 font-mono text-sm">{Math.round(exporting.fraction * 100)}%</p>
            <button
              type="button"
              onClick={() => exporting.handle.cancel()}
              className="mt-5 rounded-full border border-linia px-5 py-2 text-sm hover:border-white"
            >
              Cancel·la
            </button>
            {pickMimeType()?.includes("webm") && (
              <p className="mt-4 text-xs text-boira">
                Aquest navegador exporta en WebM. Per a MP4, fes servir Chrome o Safari actualitzats.
              </p>
            )}
          </div>
        </div>
      )}
    </Shell>
  );
}

const STEPS = ["Puja", "Revisa", "Exporta"] as const;

function Shell({ children, actions, step }: { children: React.ReactNode; actions?: React.ReactNode; step: 1 | 2 | 3 }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-linia px-4 py-4 lg:px-6">
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
          <Logo />
          <ol className="m-0 flex list-none items-center gap-1 p-0 text-sm font-semibold" aria-label="Passos">
            {STEPS.map((label, i) => {
              const n = i + 1;
              const state = n < step ? "done" : n === step ? "now" : "next";
              return (
                <li key={label} className="flex items-center gap-1" aria-current={state === "now" ? "step" : undefined}>
                  {i > 0 && <span aria-hidden="true" className="mx-1 h-0.5 w-4 bg-linia" />}
                  <span
                    className={`rounded-full px-3 py-1.5 ${
                      state === "now" ? "bg-mel text-tinta" : state === "done" ? "text-white" : "text-boira"
                    }`}
                  >
                    {n}. {label}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
        {actions}
      </header>
      {children}
    </div>
  );
}

function ErrorBox({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="mb-4 mt-4 rounded-xl border border-red-400/50 bg-red-500/10 px-4 py-3 text-sm text-red-200">
      {children}
    </p>
  );
}
