"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CueList } from "./CueList";
import { Player, type PlayerHandle, type WordRef } from "./Player";
import { StylePanel } from "./StylePanel";
import { buildCuesFromWords, cueAt, regroupCues } from "@/lib/cues";
import { demoCues } from "@/lib/demo";
import { canExportFast, exportBurnedVideo, pickMimeType, type ExportHandle } from "@/lib/exportVideo";
import { DEFAULT_STYLE } from "@/lib/styles";
import { downloadBlob, loadProject, loadStyle, saveProject, saveStyle } from "@/lib/storage";
import { parseSubtitles, toSRT, toVTT } from "@/lib/subtitles";
import {
  LimitReachedError,
  LoginRequiredError,
  NoKeyError,
  transcribeFile,
  type TranscribeStage,
} from "@/lib/transcribe";
import Link from "next/link";
import { LoginForm } from "./LoginForm";
import { UsageMeter } from "./UsageMeter";
import { minutes, remainingSeconds } from "@/lib/plans";
import { useAccount, type Account } from "@/lib/useAccount";
import type { Cue, SubtitleStyle } from "@/lib/types";

type Phase = "pick" | "setup" | "working" | "edit";
type Snapshot = { cues: Cue[]; style: SubtitleStyle };

export function Editor() {
  const [file, setFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string>("");
  const [phase, setPhase] = useState<Phase>("pick");
  const [cues, setCuesRaw] = useState<Cue[]>([]);
  // Recuperem l'últim estil que va fer servir la persona.
  const [style, setStyleRaw] = useState<SubtitleStyle>(() => {
    const saved = typeof window !== "undefined" ? loadStyle() : null;
    return saved ? { ...DEFAULT_STYLE, ...saved } : DEFAULT_STYLE;
  });
  // Desfer i refer: guarden text i estil junts, com a qualsevol editor.
  const [past, setPast] = useState<Snapshot[]>([]);
  const [future, setFuture] = useState<Snapshot[]>([]);
  const current = useRef<Snapshot>({ cues, style });
  useEffect(() => {
    current.current = { cues, style };
  }, [cues, style]);
  // Els canvis seguits del mateix tipus (arrossegar, lliscar una barra) compten com un sol pas.
  const lastRecord = useRef<{ kind: string; at: number }>({ kind: "", at: 0 });
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [progress, setProgress] = useState<TranscribeStage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [noKey, setNoKey] = useState(false);
  const [vocabulary, setVocabulary] = useState("");
  const [tab, setTab] = useState<"text" | "style">("text");
  const [selectedWord, setSelectedWord] = useState<WordRef | null>(null);
  const [shortcuts, setShortcuts] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [exporting, setExporting] = useState<{ fraction: number; handle: ExportHandle } | null>(null);
  const account = useAccount();
  const player = useRef<PlayerHandle>(null);
  const srtInput = useRef<HTMLInputElement>(null);

  useEffect(() => () => void (videoUrl && URL.revokeObjectURL(videoUrl)), [videoUrl]);

  // Desa automàticament.
  useEffect(() => {
    if (file && phase === "edit") saveProject(file, cues, style);
  }, [file, phase, cues, style]);
  useEffect(() => saveStyle(style), [style]);

  const record = useCallback((kind: string) => {
    const now = performance.now();
    const last = lastRecord.current;
    lastRecord.current = { kind, at: now };
    if (kind !== "text" && last.kind === kind && now - last.at < 700) return;
    setPast((p) => [...p.slice(-79), current.current]);
    setFuture([]);
  }, []);

  const setCues = useCallback(
    (next: Cue[], rec = true) => {
      if (rec) record("text");
      setCuesRaw(next);
    },
    [record],
  );

  const setStyle = useCallback(
    (next: SubtitleStyle) => {
      record("style");
      setStyleRaw(next);
    },
    [record],
  );

  const undo = useCallback(() => {
    if (!past.length) return;
    setFuture((f) => [current.current, ...f].slice(0, 80));
    const prev = past[past.length - 1];
    setPast(past.slice(0, -1));
    setCuesRaw(prev.cues);
    setStyleRaw(prev.style);
    lastRecord.current = { kind: "", at: 0 };
  }, [past]);

  const redo = useCallback(() => {
    if (!future.length) return;
    setPast((p) => [...p, current.current]);
    const [next, ...rest] = future;
    setFuture(rest);
    setCuesRaw(next.cues);
    setStyleRaw(next.style);
    lastRecord.current = { kind: "", at: 0 };
  }, [future]);

  // Dreceres de teclat, com als editors de vídeo. No fan res mentre escrius.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase !== "edit") return;
      const target = e.target as HTMLElement;
      const typing =
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT" ||
        (target.tagName === "INPUT" && !["checkbox", "range", "color"].includes((target as HTMLInputElement).type)) ||
        target.isContentEditable;
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (mod && key === "z") {
        if (typing) return;
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (mod && key === "y") {
        if (typing) return;
        e.preventDefault();
        redo();
        return;
      }
      if (typing || mod || e.altKey) return;
      // El subtítol sobre el vídeo i la línia de temps ja fan servir les fletxes.
      const ownsArrows = target.getAttribute("role") === "slider" || target.getAttribute("role") === "group";
      if (e.key === " " && target.tagName !== "BUTTON") {
        e.preventDefault();
        player.current?.toggle();
      } else if (key === "k") {
        player.current?.toggle();
      } else if (key === "m") {
        player.current?.toggleMute();
      } else if ((key === "j" || key === "l") && player.current) {
        player.current.seek(player.current.time + (key === "j" ? -5 : 5));
      } else if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && !ownsArrows && player.current) {
        e.preventDefault();
        const step = e.shiftKey ? 5 : 1;
        player.current.seek(player.current.time + (e.key === "ArrowLeft" ? -step : step));
      } else if (e.key === "?") {
        setShortcuts((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, undo, redo]);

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
    setPast([]);
    setFuture([]);
    setPhase("setup");
  };

  const startTranscription = async () => {
    if (!file) return;
    setError(null);
    setPhase("working");
    try {
      const words = await transcribeFile(file, setProgress, {
        vocabulary,
        token: account.session?.access_token,
        onUsage: account.setUsage,
      });
      if (!words.length) {
        setError("No hem sentit cap paraula. Té veu, aquest vídeo?");
        setPhase("setup");
        return;
      }
      setCues(buildCuesFromWords(words, { maxWords: style.maxWords }), false);
      setPhase("edit");
    } catch (e) {
      if (e instanceof NoKeyError) setNoKey(true);
      else if (e instanceof LoginRequiredError) {
        setError("Entra al teu compte per transcriure.");
        void account.signOut();
      } else if (e instanceof LimitReachedError) {
        setError("T'has quedat sense minuts aquest mes. El dia 1 es tornen a omplir.");
        void account.refreshUsage();
      } else setError(e instanceof Error ? e.message : "Alguna cosa ha fallat.");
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

  // Minuts: si el vídeo no hi cap, ho diem abans de començar (el servidor també ho comprova).
  const needsLogin = account.enabled && !account.loading && !account.session;
  const leftSeconds = account.usage ? remainingSeconds(account.usage) : Infinity;
  const tooLong = duration > 0 && duration > leftSeconds + 5;

  // ---------- Pantalles ----------

  if (phase === "pick") {
    return (
      <Shell step={1} account={account}>
        <div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-5 py-12">
          <h1 className="font-display m-0 text-center text-[clamp(32px,5vw,44px)] leading-tight">Quin vídeo subtitulem?</h1>
          <p className="mx-auto mb-0 mt-3 max-w-[30em] text-center text-[15px] leading-relaxed text-tinta/65">
            El vídeo no surt del teu dispositiu: els subtítols s&apos;hi enganxen allà mateix. Només n&apos;enviem
            l&apos;àudio per transcriure&apos;l.
          </p>
          <label
            onDragEnter={() => setDragOver(true)}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              chooseFile(e.dataTransfer.files[0]);
            }}
            className={`ed-panel group mt-10 flex cursor-pointer flex-col items-center justify-center gap-1 px-6 py-16 text-center transition-[transform,background-color,box-shadow] duration-(--pl-soft-dur) ease-(--pl-soft) focus-within:ring-4 focus-within:ring-mel/60 ${
              dragOver ? "scale-[1.02] bg-mel/25" : "hover:-translate-y-0.5"
            }`}
          >
            <span
              aria-hidden="true"
              className="mb-4 grid h-16 w-16 place-items-center rounded-[20px] bg-bitxo text-paper shadow-[0_8px_20px_-8px_rgb(255_74_28/0.7)] transition-transform duration-(--pl-settle-dur) ease-(--pl-settle) group-hover:-translate-y-1"
            >
              <UploadIcon size={28} />
            </span>
            <span className="text-lg font-bold">{dragOver ? "Deixa'l anar" : "Arrossega el vídeo aquí"}</span>
            <span className="text-sm text-tinta/60">
              o <span className="font-semibold text-tinta underline decoration-tinta/30 underline-offset-2">tria&apos;l del dispositiu</span> · MP4, MOV o WebM
            </span>
            <input
              type="file"
              accept="video/*,audio/*"
              className="sr-only"
              onChange={(e) => chooseFile(e.target.files?.[0])}
            />
          </label>
          {error && (
            <div className="mt-4">
              <ErrorBox>{error}</ErrorBox>
            </div>
          )}
        </div>
      </Shell>
    );
  }

  return (
    <Shell
      step={exporting ? 3 : 2}
      account={account}
      actions={
        phase === "edit" && (
          <div className="flex items-center gap-2">
            <div className="hidden items-center sm:flex" role="group" aria-label="Historial">
              <IconAction label="Desfés" shortcut="⌘Z" onClick={undo} disabled={!past.length}>
                <UndoIcon />
              </IconAction>
              <IconAction label="Refés" shortcut="⇧⌘Z" onClick={redo} disabled={!future.length}>
                <UndoIcon flip />
              </IconAction>
            </div>
            <span className="hidden items-center gap-1 px-2 text-xs font-medium text-tinta/50 md:flex" aria-live="polite">
              <CheckIcon /> Desat
            </span>
            <DownloadMenu
              onSrt={() => downloadBlob(new Blob([toSRT(cues)], { type: "text/plain" }), `${baseName}.srt`)}
              onVtt={() => downloadBlob(new Blob([toVTT(cues)], { type: "text/vtt" }), `${baseName}.vtt`)}
              disabled={!cues.length}
            />
            <button type="button" onClick={startExport} disabled={!!exporting || !cues.length} className="ed-btn ed-btn-primary">
              Exporta el vídeo
            </button>
          </div>
        )
      }
    >
      <div
        className={`mx-auto grid w-full max-w-[1320px] flex-1 gap-4 px-3 pb-6 pt-3 sm:gap-6 sm:px-5 sm:pt-5 ${
          phase === "edit" ? "lg:grid-cols-[minmax(0,1fr)_420px]" : "items-start lg:grid-cols-[minmax(0,1fr)_400px]"
        }`}
      >
        {/* L'escenari: fosc, perquè el vídeo sigui el protagonista. Al mòbil queda enganxat a dalt mentre edites. */}
        <section
          className={`ed-stage flex min-w-0 flex-col overflow-hidden ${
            phase === "edit" ? "sticky top-[57px] z-20 lg:static" : ""
          }`}
          aria-label="Vídeo"
        >
          <div className="flex flex-1 flex-col items-center justify-center px-3 pb-3 pt-3 sm:px-6 sm:pt-6">
            {videoUrl && (
              <Player
                ref={player}
                src={videoUrl}
                cues={cues}
                style={style}
                time={time}
                duration={duration}
                activeId={activeId}
                onTime={setTime}
                onDuration={setDuration}
                onStyleChange={phase === "edit" ? setStyle : undefined}
                onCuesChange={setCues}
                selectedWord={selectedWord}
                onSelectWord={setSelectedWord}
              />
            )}
          </div>
          <div className="hidden items-center gap-3 border-t border-white/10 px-5 py-3 text-sm text-paper/70 sm:flex">
            <FileIcon />
            <span className="min-w-0 flex-1 truncate font-semibold text-paper" title={file?.name}>
              {file?.name}
            </span>
            {phase === "edit" && (
              <button type="button" onClick={() => setShortcuts(true)} className="rounded-full px-2.5 py-1 text-xs font-semibold hover:bg-white/10">
                Dreceres <kbd className="ml-1 rounded bg-white/10 px-1.5 font-sans">?</kbd>
              </button>
            )}
            {phase !== "working" && (
              <button type="button" onClick={() => setPhase("pick")} className="rounded-full px-2.5 py-1 text-xs font-semibold hover:bg-white/10">
                Canvia de vídeo
              </button>
            )}
          </div>
        </section>

        <aside className={`ed-panel flex min-h-0 flex-col p-4 sm:p-5 ${phase === "edit" ? "lg:h-[calc(100dvh-6.5rem)]" : ""}`}>
          {phase !== "edit" && (
            <div className="mb-5">
              <h1 className="m-0 text-[22px] font-bold leading-tight tracking-tight">
                {phase === "working" ? "Escoltant el vídeo…" : "Com fem els subtítols?"}
              </h1>
              <p className="m-0 mt-1 text-sm text-tinta/60">
                {phase === "working" ? "Pots anar mirant el vídeo mentrestant." : "Tria com vols començar. Després ho podràs retocar tot."}
              </p>
            </div>
          )}

          {error && <ErrorBox>{error}</ErrorBox>}

          {phase === "setup" && (
            <div className="flex flex-col gap-3">
              {saved && saved.cues.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setCues(saved.cues, false);
                    setStyleRaw({ ...DEFAULT_STYLE, ...saved.style });
                    setPhase("edit");
                  }}
                  className="ed-row group flex w-full items-center gap-3 rounded-2xl bg-mel/30 p-3.5 text-left"
                >
                  <span aria-hidden="true" className="grid h-10 w-10 flex-none place-items-center rounded-xl bg-mel">
                    <UndoIcon />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">Continua on ho vas deixar</span>
                    <span className="pl-num block text-sm text-tinta/60">
                      {saved.cues.length} subtítols ·{" "}
                      {new Date(saved.savedAt).toLocaleString("ca", { dateStyle: "medium", timeStyle: "short" })}
                    </span>
                  </span>
                  <ChevronIcon />
                </button>
              )}

              <div className="rounded-2xl border border-tinta/10 bg-white p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="m-0 text-base font-bold">Transcriu-lo en català</h2>
                    <p className="m-0 mt-0.5 text-sm text-tinta/60">Escoltem el vídeo i t&apos;escrivim els subtítols paraula a paraula.</p>
                  </div>
                  <span className="flex-none rounded-full bg-mel px-2.5 py-0.5 text-[11px] font-bold">Recomanat</span>
                </div>
                <label className="mt-4 block text-sm font-semibold">
                  Noms o paraules difícils <span className="font-normal text-tinta/50">(opcional)</span>
                  <input
                    value={vocabulary}
                    onChange={(e) => setVocabulary(e.target.value)}
                    placeholder="p. ex. Picalletra, Vilafranca, Txell"
                    className="ed-field mt-1.5 w-full text-base font-normal"
                  />
                  <span className="mt-1 block text-xs font-normal text-tinta/50">Separa&apos;ls amb comes. Ens ajuda a escriure&apos;ls bé.</span>
                </label>
                {needsLogin ? (
                  <div className="mt-5 border-t border-tinta/10 pt-4">
                    <p className="mb-3 text-sm font-semibold">
                      Entra per transcriure: tens 30 minuts gratis cada mes. El vídeo no es perd, et quedes aquí.
                    </p>
                    <LoginForm next="/editor" compact />
                  </div>
                ) : (
                  <>
                    {tooLong && account.usage && (
                      <p className="mb-0 mt-4 rounded-xl bg-crema-2 px-4 py-3 text-sm">
                        Aquest vídeo fa <strong>{minutes(duration)} min</strong> i aquest mes et{" "}
                        {Math.floor(leftSeconds / 60) === 1 ? "queda" : "queden"}{" "}
                        <strong>{Math.floor(leftSeconds / 60)} min</strong>. Retalla&apos;l o espera al dia 1, quan es
                        renoven els minuts.
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={startTranscription}
                      disabled={account.loading || tooLong}
                      className="ed-btn ed-btn-primary ed-btn-lg mt-5 w-full"
                    >
                      Fes-me els subtítols
                    </button>
                    {account.usage && !tooLong && duration > 0 && (
                      <p className="pl-num mb-0 mt-2.5 text-center text-xs text-tinta/55">
                        Gastarà uns {minutes(duration)} min dels {Math.floor(leftSeconds / 60)} que et queden aquest mes.
                      </p>
                    )}
                  </>
                )}
              </div>

              {noKey && (
                <div className="rounded-2xl border border-tinta/10 bg-white p-4 text-sm">
                  <p className="m-0 font-bold">La transcripció automàtica encara no està activada.</p>
                  <p className="m-0 mt-1 text-tinta/60">Mentrestant, pots provar l&apos;editor amb uns subtítols d&apos;exemple.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setCues(demoCues(duration, style.maxWords), false);
                      setPhase("edit");
                    }}
                    className="ed-btn ed-btn-primary mt-3"
                  >
                    Prova amb subtítols d&apos;exemple
                  </button>
                </div>
              )}

              <div className="overflow-hidden rounded-2xl border border-tinta/10 bg-white">
                <OptionRow title="Ja tinc un fitxer .srt o .vtt" text="Importa'ls i retoca'ls" onClick={() => srtInput.current?.click()}>
                  <UploadIcon />
                </OptionRow>
                <div className="ml-[60px] h-px bg-tinta/10" />
                <OptionRow
                  title="Començo en blanc"
                  text="Escriu-los tu mateix"
                  onClick={() => {
                    setCues([], false);
                    setPhase("edit");
                  }}
                >
                  <PenIcon />
                </OptionRow>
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
            <div role="status" aria-live="polite">
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-semibold">
                  {progress?.stage === "transcribing" ? "Transcrivint" : "Traient l'àudio del vídeo"}
                </span>
                {progress?.stage === "transcribing" && (
                  <span className="pl-num text-tinta/55">
                    {progress.done} de {progress.total}
                  </span>
                )}
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-tinta/10">
                <div
                  className="h-full rounded-full bg-bitxo transition-[width] duration-(--pl-soft-dur) ease-(--pl-soft)"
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
              <div className="ed-seg mb-4" role="group" aria-label="Què edites">
                {(["text", "style"] as const).map((t) => (
                  <button key={t} type="button" onClick={() => setTab(t)} aria-pressed={tab === t}>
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
                  selectedWord={selectedWord}
                  onSelectWord={setSelectedWord}
                />
              ) : (
                <StylePanel
                  style={style}
                  onChange={setStyle}
                  onRegroup={(maxWords) => setCues(regroupCues(cues, maxWords))}
                  onPreset={(next) => {
                    // Un sol pas de desfer. Mantenim el tall de la persona, tret que l'estil sigui
                    // d'una paraula a la vegada (o se'n surti): llavors tornem a tallar.
                    record("preset");
                    lastRecord.current = { kind: "", at: 0 };
                    const single = next.maxWords === 1 || style.maxWords === 1;
                    const maxWords = single ? next.maxWords : style.maxWords;
                    if (maxWords !== style.maxWords && cues.length) setCuesRaw(regroupCues(cues, maxWords));
                    setStyleRaw({ ...next, maxWords });
                  }}
                />
              )}
            </>
          )}
        </aside>
      </div>

      {exporting && (
        <div className="pl-fade-in fixed inset-0 z-50 grid place-items-center bg-tinta/50 p-6 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="export-title">
          <div className="ed-panel pl-rise w-full max-w-sm p-7 text-center">
            <Ring fraction={exporting.fraction} />
            <h2 id="export-title" className="m-0 mt-5 text-lg font-bold">
              Enganxant els subtítols…
            </h2>
            <p className="mb-0 mt-1.5 text-sm text-tinta/60">
              {canExportFast()
                ? "Es fa al teu dispositiu. Sol anar més ràpid que la durada del vídeo. Deixa aquesta pestanya oberta."
                : "Es fa al teu dispositiu i tarda el mateix que dura el vídeo. No canviïs de pestanya mentrestant."}
            </p>
            <button type="button" onClick={() => exporting.handle.cancel()} className="ed-btn mt-6">
              Cancel·la
            </button>
            {!canExportFast() && pickMimeType()?.includes("webm") && (
              <p className="mb-0 mt-4 text-xs text-tinta/55">
                Aquest navegador exporta en WebM. Per a MP4, fes servir Chrome o Safari actualitzats.
              </p>
            )}
          </div>
        </div>
      )}

      {shortcuts && <ShortcutsSheet onClose={() => setShortcuts(false)} />}
    </Shell>
  );
}

const STEPS = ["Puja", "Revisa", "Exporta"] as const;

function Shell({
  children,
  actions,
  step,
  account,
}: {
  children: React.ReactNode;
  actions?: React.ReactNode;
  step: 1 | 2 | 3;
  account: Account;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <header className="sticky top-0 z-30 border-b border-tinta/10 bg-paper/85 backdrop-blur-xl backdrop-saturate-150">
        <div className="flex min-h-14 items-center justify-between gap-3 px-3 py-2 sm:px-5">
          <div className="flex min-w-0 items-center gap-6">
            <Link href="/" aria-label="Picalletra, torna a l'inici" className="flex-none">
              <LogoMark />
            </Link>
            <ol className="m-0 hidden list-none items-center gap-1 p-0 text-[13px] font-semibold md:flex" aria-label="Passos">
              {STEPS.map((label, i) => {
                const n = i + 1;
                const state = n < step ? "done" : n === step ? "now" : "next";
                return (
                  <li key={label} className="flex items-center gap-1" aria-current={state === "now" ? "step" : undefined}>
                    {i > 0 && <span aria-hidden="true" className="mx-1 h-px w-4 bg-tinta/20" />}
                    <span
                      className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 ${
                        state === "now" ? "bg-tinta text-paper" : state === "done" ? "text-tinta" : "text-tinta/40"
                      }`}
                    >
                      {state === "done" ? <CheckIcon /> : null}
                      {label}
                      {state === "done" && <span className="sr-only"> (fet)</span>}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
          <div className="flex items-center gap-2">
            {actions}
            <AccountBadge account={account} />
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}

/** Només la icona del logo: a l'editor, el nom sencer ocupa massa. */
function LogoMark() {
  return (
    <span className="flex items-center gap-2">
      <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-bitxo text-[15px] font-black tracking-[-0.08em] text-tinta">
        LL
      </span>
      <span className="hidden text-[17px] font-bold tracking-tight lg:inline">
        pica<span className="text-bitxo">ll</span>etra
      </span>
    </span>
  );
}

function ErrorBox({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="m-0 mb-4 flex items-start gap-3 rounded-2xl bg-[#FDE8E3] px-4 py-3 text-sm font-medium text-[#8F1D08]">
      <span aria-hidden="true" className="grid h-5 w-5 flex-none place-items-center rounded-full bg-[#C2290C] text-[11px] font-bold text-white">
        !
      </span>
      <span>{children}</span>
    </p>
  );
}

/** Al capdamunt: minuts que queden i enllaç al compte, o «Entra». */
function AccountBadge({ account }: { account: Account }) {
  if (!account.enabled || account.loading) return null;
  if (!account.session) {
    return (
      <Link href="/entra?next=/editor" className="ed-btn">
        Entra
      </Link>
    );
  }
  return (
    <Link href="/compte" className="flex items-center gap-2 rounded-full py-1 pl-2 pr-1 hover:bg-tinta/5" title="El meu compte">
      <span className="hidden lg:block">{account.usage ? <UsageMeter usage={account.usage} compact /> : null}</span>
      <span className="sr-only">El meu compte</span>
      <span aria-hidden="true" className="grid h-8 w-8 place-items-center rounded-full bg-mel text-sm font-bold uppercase">
        {account.email?.[0] ?? "?"}
      </span>
    </Link>
  );
}

function OptionRow({
  title,
  text,
  onClick,
  children,
}: {
  title: string;
  text: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button type="button" onClick={onClick} className="ed-row flex w-full items-center gap-3 px-3.5 py-3 text-left">
      <span aria-hidden="true" className="grid h-9 w-9 flex-none place-items-center rounded-xl bg-crema-2 text-tinta">
        {children}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold leading-tight">{title}</span>
        <span className="block text-xs text-tinta/55">{text}</span>
      </span>
      <ChevronIcon />
    </button>
  );
}

function IconAction({
  label,
  shortcut,
  onClick,
  disabled,
  children,
}: {
  label: string;
  shortcut: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={`${label} · ${shortcut}`}
      className="pl-press grid h-9 w-9 place-items-center rounded-full text-tinta hover:bg-tinta/5 disabled:opacity-30 disabled:hover:bg-transparent"
    >
      {children}
    </button>
  );
}

/** Un sol botó «Baixa els subtítols» amb un menú petit, en lloc de dos botons. */
function DownloadMenu({ onSrt, onVtt, disabled }: { onSrt: () => void; onVtt: () => void; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("pointerdown", close);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", close);
    };
  }, [open]);
  const pick = (fn: () => void) => () => {
    fn();
    setOpen(false);
  };
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={open}
        className="ed-btn"
        title="Baixa només els subtítols"
      >
        <DownloadIcon />
        <span className="hidden sm:inline">Subtítols</span>
      </button>
      {open && (
        <div role="menu" className="ed-panel pl-rise absolute right-0 top-[calc(100%+6px)] z-40 w-60 p-1.5">
          <MenuItem onClick={pick(onSrt)} title=".srt" text="Per a Premiere, CapCut, YouTube…" />
          <MenuItem onClick={pick(onVtt)} title=".vtt" text="Per a webs i reproductors" />
        </div>
      )}
    </div>
  );
}

function MenuItem({ onClick, title, text }: { onClick: () => void; title: string; text: string }) {
  return (
    <button type="button" role="menuitem" onClick={onClick} className="flex w-full flex-col rounded-xl px-3 py-2 text-left hover:bg-tinta/5">
      <span className="text-sm font-semibold">Baixa {title}</span>
      <span className="text-xs text-tinta/55">{text}</span>
    </button>
  );
}

const SHORTCUTS: [string, string][] = [
  ["Espai o K", "Reprodueix o posa en pausa"],
  ["← →", "Endarrere o endavant 1 s (amb ⇧, 5 s)"],
  ["J  L", "Endarrere o endavant 5 s"],
  ["M", "Silencia o activa el so"],
  ["⌘Z", "Desfés"],
  ["⇧⌘Z", "Refés"],
  ["Enter", "Divideix el subtítol on tens el cursor"],
  ["?", "Mostra o amaga aquesta llista"],
];

function ShortcutsSheet({ onClose }: { onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div
      className="pl-fade-in fixed inset-0 z-50 grid place-items-center bg-tinta/40 p-6 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dreceres-title"
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="ed-panel pl-rise w-full max-w-md p-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="dreceres-title" className="m-0 text-lg font-bold">
            Dreceres de teclat
          </h2>
          <button ref={closeRef} type="button" onClick={onClose} className="ed-btn">
            Fet
          </button>
        </div>
        <dl className="m-0 divide-y divide-tinta/10">
          {SHORTCUTS.map(([k, v]) => (
            <div key={k} className="flex items-center justify-between gap-4 py-2.5 text-sm">
              <dt className="text-tinta/70">{v}</dt>
              <dd className="m-0 flex-none">
                <kbd className="rounded-md border border-tinta/15 bg-white px-2 py-0.5 font-sans text-xs font-semibold shadow-[0_1px_0_rgb(27_20_16/0.12)]">
                  {k}
                </kbd>
              </dd>
            </div>
          ))}
        </dl>
        <p className="mb-0 mt-3 text-xs text-tinta/50">Al Windows, fes servir Ctrl en lloc de ⌘.</p>
      </div>
    </div>
  );
}

/** Anell de progrés, com el de les descàrregues de l'iPhone. */
function Ring({ fraction }: { fraction: number }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const pct = Math.round(fraction * 100);
  return (
    <div className="relative mx-auto h-[72px] w-[72px]" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
      <svg viewBox="0 0 64 64" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="32" cy="32" r={r} fill="none" stroke="currentColor" strokeOpacity={0.1} strokeWidth="6" />
        <circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          stroke="var(--bitxo)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - fraction)}
          className="transition-[stroke-dashoffset] duration-(--pl-soft-dur) ease-(--pl-soft)"
        />
      </svg>
      <span className="pl-num absolute inset-0 grid place-items-center text-sm font-bold">{pct}%</span>
    </div>
  );
}

const iconProps = {
  width: 18,
  height: 18,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

function UploadIcon({ size = 18 }: { size?: number }) {
  return (
    <svg {...iconProps} width={size} height={size}>
      <path d="M12 15V4M7 9l5-5 5 5M5 15v4h14v-4" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg {...iconProps} width={16} height={16}>
      <path d="M12 4v11M7 10l5 5 5-5M5 19h14" />
    </svg>
  );
}

function PenIcon() {
  return (
    <svg {...iconProps}>
      <path d="M4 20l4-1 11-11-3-3L5 16l-1 4zM14 7l3 3" />
    </svg>
  );
}

function UndoIcon({ flip = false }: { flip?: boolean }) {
  return (
    <svg {...iconProps} style={flip ? { transform: "scaleX(-1)" } : undefined}>
      <path d="M9 14L4 9l5-5" />
      <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg {...iconProps} width={14} height={14} strokeWidth={2.8}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg {...iconProps} width={16} height={16} className="flex-none text-tinta/35">
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}

function FileIcon() {
  return (
    <svg {...iconProps} className="flex-none">
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="M10 9.5v5l4-2.5z" fill="currentColor" />
    </svg>
  );
}
